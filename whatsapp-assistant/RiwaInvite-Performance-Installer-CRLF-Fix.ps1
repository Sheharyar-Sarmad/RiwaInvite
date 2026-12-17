[CmdletBinding()]
param(
    [string]$ProjectRoot = "C:\Users\Dell\Desktop\riwainvite\whatsapp-assistant",
    [switch]$CheckOnly,
    [switch]$SkipDockerBuild
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Write-Step([string]$Message) { Write-Host "`n==> $Message" -ForegroundColor Cyan }
function Assert-Text([string]$Text, [string]$Needle, [string]$File) {
    if (-not $Text.Contains($Needle)) { throw "Expected source anchor was not found in $File. No files have been changed. Your source may differ from the reviewed dump." }
}
function Replace-Once([string]$Text, [string]$Old, [string]$New, [string]$File) {
    $count = ([regex]::Matches($Text, [regex]::Escape($Old))).Count
    if ($count -ne 1) { throw "Expected exactly one patch anchor in $File; found $count. No files have been changed." }
    return $Text.Replace($Old, $New)
}
function Read-Utf8([string]$Path) {
    return [System.IO.File]::ReadAllText($Path, [System.Text.UTF8Encoding]::new($false))
}
function Write-Utf8Atomic([string]$Path, [string]$Text) {
    $tmp = "$Path.riwa-perf.tmp"
    [System.IO.File]::WriteAllText($tmp, $Text, [System.Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $tmp -Destination $Path -Force
}

Write-Step "RiwaInvite performance patch preflight"
if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) { throw "Project root not found: $ProjectRoot" }
$ProjectRoot = (Resolve-Path -LiteralPath $ProjectRoot).Path
$srcRoot = Join-Path $ProjectRoot "src"
if (-not (Test-Path -LiteralPath $srcRoot -PathType Container)) { throw "Expected src folder not found: $srcRoot" }

$relativeFiles = @(
    "src\ai\schemas\intent.schema.ts",
    "src\ai\extractors\intent.extractor.ts",
    "src\storefront\nodes.ts",
    "src\storefront\repository.ts",
    "src\storefront\screens.ts",
    "src\ai\orchestration\nodes\catalog.node.ts",
    "src\whatsapp\auth\auth.store.ts"
)
$original = @{}
$lineEndings = @{}
foreach ($rel in $relativeFiles) {
    $full = Join-Path $ProjectRoot $rel
    if (-not (Test-Path -LiteralPath $full -PathType Leaf)) { throw "Required file missing: $full" }
    $raw = Read-Utf8 $full
    $lineEndings[$rel] = if ($raw.Contains("`r`n")) { "`r`n" } else { "`n" }
    # Normalize only in memory so exact anchors work with either Windows or Unix line endings.
    $original[$rel] = $raw.Replace("`r`n", "`n")
}

# All transformations are prepared in memory first. No writes occur until every
# source anchor has been validated, preventing half-applied patches.
$patched = @{}
foreach ($key in $original.Keys) { $patched[$key] = $original[$key] }

# 1) Carry an explicit requested result count through structured intent.
$f = "src\ai\schemas\intent.schema.ts"
$old = '    maxPrice: z.number().nonnegative().nullable(),'
$new = @'
    maxPrice: z.number().nonnegative().nullable(),

    // Explicit customer count (bounded to keep WhatsApp responses concise).
    requestedCount: z.number().int().min(1).max(10).nullable().default(null),
'@
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

# 2) Teach the intent model to extract count and recency without guessing.
$f = "src\ai\extractors\intent.extractor.ts"
$old = 'FILTERS:' + "`n" + '- isPremium is true only when Premium is requested.'
$new = @'
COUNT AND SORT:
- Extract an explicitly requested number of results into requestedCount.
- Examples: "latest 2 Baraat templates" => requestedCount 2.
- Accept only a clear integer from 1 through 10; otherwise use null.
- "latest", "newest", or "recent" means newest first.
- Do not invent a count when the customer did not specify one.

FILTERS:
- isPremium is true only when Premium is requested.
'@
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

# 3) Respect requestedCount in the catalog database query.
$f = "src\ai\orchestration\nodes\catalog.node.ts"
$old = '                limit: 10,'
$new = '                limit: intent.requestedCount ?? 10,'
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

# 4a) Preserve requestedCount in the catalog presentation path.
$f = "src\storefront\nodes.ts"
$old = '            if (!filtered && searched.length === 1) {'
$new = '            if (!filtered && intent?.requestedCount == null && searched.length === 1) {'
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f
$old = '            const shown = found.slice(0, 5);'
$new = '            const shown = found.slice(0, intent?.requestedCount ?? 5);'
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

# 4) Fast deterministic path for "latest N <real category> templates".
# It uses existing database category resolution, avoiding Groq for this common request.
$f = "src\storefront\nodes.ts"
$anchor = '    if (text.length <= 60) {' + "`n" + '        const categoryId = await screens.findCategoryId(message);'
$replacement = @'
    // Deterministic low-latency path for explicit "latest N category templates".
    // The category is still resolved against published database categories.
    const latestMatch = /^(?:show|view|see|get|send)?\s*(?:me\s*)?(?:the\s*)?(?:latest|newest|most recent)\s+(\d{1,2})\s+(.+?)\s+(?:templates?|designs?|invitations?)$/i.exec(message);
    if (latestMatch) {
        const requestedCount = Number(latestMatch[1]);
        if (requestedCount >= 1 && requestedCount <= 10) {
            const categoryId = await screens.findCategoryId(latestMatch[2]!);
            if (categoryId) return done(await screens.categoryPage(categoryId, 0, requestedCount));
        }
    }

    if (text.length <= 60) {
        const categoryId = await screens.findCategoryId(message);
'@
Assert-Text $patched[$f] $anchor $f
$patched[$f] = Replace-Once $patched[$f] $anchor $replacement $f

# 5) Use createdAt DESC in the storefront category query. The schema confirms
# templates.createdAt exists; this does not require a migration or new index.
$f = "src\storefront\repository.ts"
$old = 'import { and, asc, eq, ilike } from "drizzle-orm";'
$new = 'import { and, desc, eq, ilike } from "drizzle-orm";'
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f
$old = '.orderBy(asc(templates.name), asc(templates.id))'
$new = '.orderBy(desc(templates.createdAt), desc(templates.id))'
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

# 6) Fetch Signal key records in small parallel batches instead of one Neon
# round-trip per key. Batches of 8 avoid an unbounded connection burst.
$f = "src\whatsapp\auth\auth.store.ts"
$old = @'
        for (const id of ids) {
          const stored = await whatsappAuthRepository.get(String(type), id);

          if (!stored) continue;

          const value = decryptAuthValue<SignalDataTypeMap[T]>(stored);
'@
$new = @'
        const batchSize = 8;
        for (let offset = 0; offset < ids.length; offset += batchSize) {
          const batch = ids.slice(offset, offset + batchSize);
          const records = await Promise.all(
            batch.map(async (id) => ({
              id,
              stored: await whatsappAuthRepository.get(String(type), id),
            })),
          );

          for (const { id, stored } of records) {
            if (!stored) continue;

            const value = decryptAuthValue<SignalDataTypeMap[T]>(stored);
'@
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

$old = @'
          result[id] = value;
        }

        return result;
'@
$new = @'
            result[id] = value;
          }
        }

        return result;
'@
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

# 6a) Send only media the customer explicitly requested. This avoids
# unnecessary downloads/uploads and prevents surprise videos/audio.
$f = "src\storefront\nodes.ts"
$old = '                media: screens.extraMedia(template),'
$new = @'
                media: state.intent?.mediaRequest === "images"
                    ? screens.extraMedia(template).filter((item) => item.type === "image")
                    : state.intent?.mediaRequest === "video"
                        ? screens.extraMedia(template).filter((item) => item.type === "video")
                        : state.intent?.mediaRequest === "all"
                            ? screens.extraMedia(template)
                            : [],
'@
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

# 7) Allow an exact page size and suppress the decorative category image for
# exact-count requests, so the customer sees N templates rather than N+1 cards.
$f = "src\storefront\screens.ts"
$old = 'export async function categoryPage(categoryId: string, page = 0): Promise<AssistantResponse> {'
$new = 'export async function categoryPage(categoryId: string, page = 0, requestedCount?: number): Promise<AssistantResponse> {'
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

$old = @'
    // Fetch one extra row to learn whether another page exists.
    const rows = await storefrontRepository.listByCategory(
        categoryId,
        page * TEMPLATES_PER_PAGE,
        TEMPLATES_PER_PAGE + 1,
    );
    const shown = rows.slice(0, TEMPLATES_PER_PAGE);
'@
$new = @'
    // Fetch one extra row to learn whether another page exists.
    const pageSize = requestedCount ?? TEMPLATES_PER_PAGE;
    const rows = await storefrontRepository.listByCategory(
        categoryId,
        page * pageSize,
        pageSize + 1,
    );
    const shown = rows.slice(0, pageSize);
'@
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

$old = @'
    const image = page === 0
        ? toHttpUrl(await storefrontRepository.findCategoryImage(categoryId))
        : null;
'@
$new = @'
    const image = page === 0 && requestedCount === undefined
        ? toHttpUrl(await storefrontRepository.findCategoryImage(categoryId))
        : null;
'@
Assert-Text $patched[$f] $old $f
$patched[$f] = Replace-Once $patched[$f] $old $new $f

if ($CheckOnly) {
    Write-Host "`nCHECK ONLY: all required files and all patch anchors matched." -ForegroundColor Green
    Write-Host "No files were written. No backup was created. No commands were run."
    exit 0
}

# Refuse to proceed if this is not the expected pnpm workspace.
if (-not (Test-Path (Join-Path $ProjectRoot "package.json"))) { throw "package.json not found at project root." }
if (-not (Test-Path (Join-Path $ProjectRoot "pnpm-lock.yaml"))) { throw "pnpm-lock.yaml not found. Refusing to patch an unexpected project." }
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) { throw "pnpm is not available in PATH." }

$stamp = Get-Date -Format "yyyy-MM-ddTHH-mm-ss-fff"
$backupRoot = Join-Path (Split-Path $ProjectRoot -Parent) "whatsapp-assistant-backups"
$backupDir = Join-Path $backupRoot $stamp
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null

Write-Step "Creating timestamped backup"
foreach ($rel in $relativeFiles) {
    $destination = Join-Path $backupDir $rel
    New-Item -ItemType Directory -Path (Split-Path $destination -Parent) -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $ProjectRoot $rel) -Destination $destination
}
Write-Host "Backup: $backupDir" -ForegroundColor Green

$written = [System.Collections.Generic.List[string]]::new()
try {
    Write-Step "Applying validated source patches"
    foreach ($rel in $relativeFiles) {
        if ($patched[$rel] -cne $original[$rel]) {
            $output = $patched[$rel]
            if ($lineEndings[$rel] -eq "`r`n") {
                $output = $output.Replace("`r`n", "`n").Replace("`n", "`r`n")
            }
            Write-Utf8Atomic (Join-Path $ProjectRoot $rel) $output
            $written.Add($rel)
            Write-Host "Patched $rel"
        }
    }

    Push-Location $ProjectRoot
    try {
        Write-Step "TypeScript validation"
        & pnpm exec tsc --noEmit
        if ($LASTEXITCODE -ne 0) { throw "TypeScript validation failed with exit code $LASTEXITCODE." }

        Write-Step "Application build"
        & pnpm build
        if ($LASTEXITCODE -ne 0) { throw "pnpm build failed with exit code $LASTEXITCODE." }

        if (-not $SkipDockerBuild) {
            if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
                throw "Docker CLI not found. Use -SkipDockerBuild only if you intentionally want to skip the image build."
            }
            Write-Step "Docker image build (does not start or restart containers)"
            & docker compose build
            if ($LASTEXITCODE -ne 0) { throw "docker compose build failed with exit code $LASTEXITCODE." }
        }
    }
    finally {
        Pop-Location
    }

    Write-Host "`nSUCCESS: source patch, typecheck, application build, and requested image build completed." -ForegroundColor Green
    Write-Host "No containers were started, stopped, restarted, or deployed."
    Write-Host "No database migrations or queries were run by this script."
    Write-Host "Backup retained at: $backupDir"
}
catch {
    Write-Host "`nVALIDATION FAILED: $($_.Exception.Message)" -ForegroundColor Red
    Write-Step "Rolling back only files changed by this script"
    foreach ($rel in $written) {
        $backupFile = Join-Path $backupDir $rel
        if (Test-Path -LiteralPath $backupFile) {
            Copy-Item -LiteralPath $backupFile -Destination (Join-Path $ProjectRoot $rel) -Force
            Write-Host "Restored $rel"
        }
    }
    Write-Host "Rollback complete. Backup retained at: $backupDir" -ForegroundColor Yellow
    throw
}
