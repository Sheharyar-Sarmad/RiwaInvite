import { DEFAULT_CONTEXT_CONFIG, estimateTokens } from "./context-config.js";
// --------------------------------------------------
// METADATA HELPERS
// --------------------------------------------------
function getString(metadata, ...keys) {
    for (const key of keys) {
        const value = metadata[key];
        if (typeof value === "string" && value.trim()) {
            return value.trim();
        }
    }
    return undefined;
}
function getNumber(metadata, ...keys) {
    for (const key of keys) {
        const value = metadata[key];
        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }
    }
    return undefined;
}
function normalizeContent(content) {
    return content.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}
function getCandidateScore(candidate) {
    const score = candidate.rerankScore ?? candidate.rrfScore;
    return typeof score === "number" && Number.isFinite(score) ? score : null;
}
// --------------------------------------------------
// SOURCE EXTRACTION
// --------------------------------------------------
function buildSource(candidate) {
    const metadata = candidate.metadata;
    return {
        sourceId: getString(metadata, "source", "documentKey", "sourceId") ??
            "unknown-source",
        chunkId: candidate.id,
        documentId: getString(metadata, "documentId"),
        documentKey: getString(metadata, "documentKey"),
        documentTitle: getString(metadata, "documentTitle", "title"),
        documentVersion: getString(metadata, "documentVersion", "version"),
        section: getString(metadata, "section"),
        heading: getString(metadata, "heading", "parentHeading"),
        pageStart: getNumber(metadata, "pageStart"),
        pageEnd: getNumber(metadata, "pageEnd"),
    };
}
// --------------------------------------------------
// CONTEXT FORMATTING
// --------------------------------------------------
function formatChunk(chunk, includeScores) {
    const source = chunk.source;
    const lines = [
        `[Source: ${source.sourceId}]`,
        `[Chunk ID: ${source.chunkId}]`,
    ];
    if (source.documentTitle) {
        lines.push(`[Document: ${source.documentTitle}]`);
    }
    if (source.documentVersion) {
        lines.push(`[Version: ${source.documentVersion}]`);
    }
    if (source.section) {
        lines.push(`[Section: ${source.section}]`);
    }
    if (source.heading) {
        lines.push(`[Heading: ${source.heading}]`);
    }
    if (source.pageStart !== undefined && source.pageEnd !== undefined) {
        lines.push(`[Pages: ${source.pageStart}-${source.pageEnd}]`);
    }
    else if (source.pageStart !== undefined) {
        lines.push(`[Page: ${source.pageStart}]`);
    }
    if (includeScores && chunk.score !== null) {
        lines.push(`[Relevance score: ${chunk.score}]`);
    }
    lines.push("", chunk.content);
    return lines.join("\n");
}
// --------------------------------------------------
// CONTEXT BUILDER
// --------------------------------------------------
export class ContextBuilder {
    build(query, candidates, options = {}) {
        const normalizedQuery = query.trim();
        if (!normalizedQuery) {
            throw new Error("Context query cannot be empty.");
        }
        if (!Array.isArray(candidates)) {
            throw new Error("Context candidates must be an array.");
        }
        const config = {
            ...DEFAULT_CONTEXT_CONFIG,
            ...options,
        };
        if (!Number.isInteger(config.maxChunks) || config.maxChunks <= 0) {
            throw new Error("maxChunks must be a positive integer.");
        }
        if (!Number.isInteger(config.maxTokens) || config.maxTokens <= 0) {
            throw new Error("maxTokens must be a positive integer.");
        }
        if (Number.isNaN(config.minScore) ||
            config.minScore === Number.POSITIVE_INFINITY) {
            throw new Error("minScore must be a valid number or negative infinity.");
        }
        // ------------------------------------------
        // 1. Validate candidates
        // ------------------------------------------
        for (const candidate of candidates) {
            if (!candidate.id || typeof candidate.id !== "string") {
                throw new Error("Every context candidate must have an ID.");
            }
            if (typeof candidate.content !== "string" || !candidate.content.trim()) {
                throw new Error(`Candidate ${candidate.id} has empty content.`);
            }
            if (!candidate.metadata ||
                typeof candidate.metadata !== "object" ||
                Array.isArray(candidate.metadata)) {
                throw new Error(`Candidate ${candidate.id} has invalid metadata.`);
            }
        }
        // ------------------------------------------
        // 2. Relevance filtering
        // ------------------------------------------
        const filteredCandidates = candidates.filter((candidate) => {
            const score = getCandidateScore(candidate);
            // When a threshold is configured, candidates
            // without scores cannot pass that threshold.
            if (config.minScore !== Number.NEGATIVE_INFINITY) {
                return score !== null && score >= config.minScore;
            }
            return true;
        });
        const filteredCount = candidates.length - filteredCandidates.length;
        // ------------------------------------------
        // 3. Deduplication
        // ------------------------------------------
        const seenIds = new Set();
        const seenContent = new Set();
        const uniqueCandidates = filteredCandidates.filter((candidate) => {
            const normalized = normalizeContent(candidate.content);
            if (seenIds.has(candidate.id) || seenContent.has(normalized)) {
                return false;
            }
            seenIds.add(candidate.id);
            seenContent.add(normalized);
            return true;
        });
        const duplicateCount = filteredCandidates.length - uniqueCandidates.length;
        // ------------------------------------------
        // 4. Build context within token budget
        // ------------------------------------------
        const selectedChunks = [];
        const contextBlocks = [];
        let remainingTokens = config.maxTokens;
        let truncated = false;
        for (const candidate of uniqueCandidates) {
            if (selectedChunks.length >= config.maxChunks) {
                break;
            }
            const chunk = {
                id: candidate.id,
                content: candidate.content.trim(),
                score: getCandidateScore(candidate),
                source: buildSource(candidate),
                metadata: candidate.metadata,
            };
            const block = formatChunk(chunk, config.includeScores);
            const separator = contextBlocks.length > 0 ? "\n\n---\n\n" : "";
            const requiredText = separator + block;
            const requiredTokens = estimateTokens(requiredText);
            if (requiredTokens <= remainingTokens) {
                selectedChunks.push(chunk);
                contextBlocks.push(block);
                remainingTokens -= requiredTokens;
                continue;
            }
            // If the next chunk exceeds the remaining budget,
            // include a partial version only when useful space remains.
            const availableCharacters = remainingTokens * 4;
            if (availableCharacters <= 0) {
                break;
            }
            const prefix = [
                `[Source: ${chunk.source.sourceId}]`,
                `[Chunk ID: ${chunk.source.chunkId}]`,
                "",
            ].join("\n");
            const contentSpace = availableCharacters - estimateTokens(prefix) * 4;
            if (contentSpace <= 0) {
                break;
            }
            const partialContent = chunk.content.slice(0, contentSpace).trimEnd();
            if (!partialContent) {
                break;
            }
            chunk.content = partialContent;
            const partialBlock = formatChunk(chunk, config.includeScores) +
                "\n[Content truncated to fit context budget]";
            const partialText = separator + partialBlock;
            if (estimateTokens(partialText) > remainingTokens) {
                break;
            }
            selectedChunks.push(chunk);
            contextBlocks.push(partialBlock);
            remainingTokens -= estimateTokens(partialText);
            truncated = true;
            break;
        }
        // ------------------------------------------
        // 5. Preserve unique source references
        // ------------------------------------------
        const sourceMap = new Map();
        for (const chunk of selectedChunks) {
            const sourceKey = [
                chunk.source.sourceId,
                chunk.source.documentKey ?? "",
                chunk.source.section ?? "",
                chunk.source.pageStart ?? "",
                chunk.source.pageEnd ?? "",
            ].join(":");
            if (!sourceMap.has(sourceKey)) {
                sourceMap.set(sourceKey, chunk.source);
            }
        }
        const context = contextBlocks.join("\n\n---\n\n");
        // ------------------------------------------
        // 6. Return structured context
        // ------------------------------------------
        return {
            query: normalizedQuery,
            context,
            chunks: selectedChunks,
            sources: Array.from(sourceMap.values()),
            statistics: {
                inputChunks: candidates.length,
                selectedChunks: selectedChunks.length,
                duplicateChunksRemoved: duplicateCount,
                filteredChunks: filteredCount,
                estimatedTokens: estimateTokens(context),
                maxTokens: config.maxTokens,
                truncated,
            },
        };
    }
}
export const contextBuilder = new ContextBuilder();
//# sourceMappingURL=context-builder.js.map