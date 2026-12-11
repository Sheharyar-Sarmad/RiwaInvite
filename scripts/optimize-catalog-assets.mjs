
import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import sharp from "sharp";

const ROOT = path.resolve("riwainvite_catalog_assets");
const APPLY = process.argv.includes("--apply");

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);
const AUDIO_EXTENSIONS = new Set([
  ".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac",
]);

const VIDEO_EXTENSIONS = new Set([".mp4"]);

const IMAGE_OPTIONS = {
  quality: 78,
  effort: 6,
  smartSubsample: true,
};

function formatMB(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit" });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

async function getMediaInfo(filePath) {
  const result = await new Promise((resolve, reject) => {
    const child = spawn(
      "ffprobe",
      [
        "-v", "error",
        "-show_entries", "format=duration,size",
        "-show_entries", "stream=codec_type,codec_name,width,height,sample_rate,channels",
        "-of", "json",
        filePath,
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    child.on("error", reject);

    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `ffprobe exited with code ${code}`));
        return;
      }

      try {
        resolve(JSON.parse(stdout));
      } catch {
        reject(new Error(`Could not read media information: ${filePath}`));
      }
    });
  });

  if (!result.streams?.length) {
    throw new Error(`No valid media streams found: ${filePath}`);
  }

  return result;
}

async function validateImage(filePath) {
  const metadata = await sharp(filePath).metadata();
  const stats = await fs.stat(filePath);

  if (!metadata.width || !metadata.height || stats.size === 0) {
    throw new Error(`Invalid image: ${filePath}`);
  }

  return stats;
}

async function validateMedia(filePath) {
  const info = await getMediaInfo(filePath);
  const stats = await fs.stat(filePath);

  if (stats.size === 0) {
    throw new Error(`Empty media file: ${filePath}`);
  }

  return { info, stats };
}

async function optimizeImage(sourcePath) {
  const extension = path.extname(sourcePath).toLowerCase();
  const outputPath = sourcePath.slice(0, -extension.length) + ".webp";

  if (await exists(outputPath)) {
    await validateImage(outputPath);
    console.log(`  Existing WebP verified: ${path.basename(outputPath)}`);
  } else {
    const tempPath = path.join(
      ROOT,
      `${path.basename(outputPath, ".webp")}.tmp-${process.pid}.webp`,
    );

    try {
      await sharp(sourcePath)
        .rotate()
        .resize({
          width: 1920,
          height: 1920,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp(IMAGE_OPTIONS)
        .toFile(tempPath);

      await validateImage(tempPath);
      await fs.copyFile(tempPath, outputPath);
      await validateImage(outputPath);

      console.log(`  Created: ${path.basename(outputPath)}`);
    } finally {
      await fs.rm(tempPath, { force: true }).catch(() => {});
    }
  }

  const originalStats = await fs.stat(sourcePath);
  const optimizedStats = await fs.stat(outputPath);

  // Delete the original only after the WebP has been verified.
  if (APPLY) {
    await fs.unlink(sourcePath);
    console.log(`  Original deleted: ${path.basename(sourcePath)}`);
  } else {
    console.log(`  Preview: would delete ${path.basename(sourcePath)}`);
  }

  return {
    before: originalStats.size,
    after: optimizedStats.size,
  };
}

async function optimizeVideo(sourcePath) {
  const parsed = path.parse(sourcePath);
  const outputPath = path.join(
    parsed.dir,
    `${parsed.name}.optimized.mp4`,
  );

  if (!(await exists(outputPath))) {
    const tempPath = path.join(
      parsed.dir,
      `${parsed.name}.tmp-${process.pid}.mp4`,
    );

    try {
      await run("ffmpeg", [
        "-y",
        "-i", sourcePath,
        "-map", "0:v:0",
        "-map", "0:a?",
        "-c:v", "libx264",
        "-crf", "29",
        "-preset", "slow",
        "-c:a", "aac",
        "-b:a", "96k",
        "-movflags", "+faststart",
        tempPath,
      ]);

      await validateMedia(tempPath);
      await fs.copyFile(tempPath, outputPath);
    } finally {
      await fs.rm(tempPath, { force: true }).catch(() => {});
    }
  }

  await validateMedia(outputPath);

  const originalStats = await fs.stat(sourcePath);
  const optimizedStats = await fs.stat(outputPath);

  if (APPLY) {
    await fs.unlink(sourcePath);
    console.log(`  Original video deleted: ${path.basename(sourcePath)}`);
  } else {
    console.log(`  Preview: would delete ${path.basename(sourcePath)}`);
  }

  return {
    before: originalStats.size,
    after: optimizedStats.size,
  };
}

async function optimizeAudio(sourcePath) {
  const parsed = path.parse(sourcePath);
  const outputPath = path.join(
    parsed.dir,
    `${parsed.name}.optimized.mp3`,
  );

  if (!(await exists(outputPath))) {
    const tempPath = path.join(
      parsed.dir,
      `${parsed.name}.tmp-${process.pid}.mp3`,
    );

    try {
      await run("ffmpeg", [
        "-y",
        "-i", sourcePath,
        "-vn",
        "-c:a", "libmp3lame",
        "-b:a", "128k",
        "-ar", "44100",
        tempPath,
      ]);

      await validateMedia(tempPath);
      await fs.copyFile(tempPath, outputPath);
    } finally {
      await fs.rm(tempPath, { force: true }).catch(() => {});
    }
  }

  await validateMedia(outputPath);

  const originalStats = await fs.stat(sourcePath);
  const optimizedStats = await fs.stat(outputPath);

  if (APPLY) {
    await fs.unlink(sourcePath);
    console.log(`  Original audio deleted: ${path.basename(sourcePath)}`);
  } else {
    console.log(`  Preview: would delete ${path.basename(sourcePath)}`);
  }

  return {
    before: originalStats.size,
    after: optimizedStats.size,
  };
}

async function main() {
  console.log("========================================");
  console.log("RIWAINVITE CATALOG ASSET OPTIMIZER");
  console.log("========================================");

  console.log(`Mode: ${APPLY ? "APPLY + CLEANUP" : "PREVIEW"}`);
  console.log(`Directory: ${ROOT}`);

  if (!(await exists(ROOT))) {
    throw new Error(`Asset directory not found: ${ROOT}`);
  }

  const files = await fs.readdir(ROOT, { withFileTypes: true });

  const imageFiles = files
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase()));

  const videoFiles = files
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => {
      const ext = path.extname(name).toLowerCase();
      return VIDEO_EXTENSIONS.has(ext) && !name.includes(".optimized.");
    });

  const audioFiles = files
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => {
      const ext = path.extname(name).toLowerCase();
      return AUDIO_EXTENSIONS.has(ext) && !name.includes(".optimized.");
    });

  console.log("\nDiscovered assets:");
  console.log(`Images: ${imageFiles.length}`);
  console.log(`Videos: ${videoFiles.length}`);
  console.log(`Audio: ${audioFiles.length}`);

  if (!APPLY) {
    console.log("\nPREVIEW ONLY: no files will be changed or deleted.");
    console.log("Run with --apply to optimize and delete originals.");
  }

  let totalBefore = 0;
  let totalAfter = 0;
  let successful = 0;
  let failed = 0;

  const tasks = [
    ...imageFiles.map((name) => ({
      type: "IMAGE",
      name,
      operation: () => optimizeImage(path.join(ROOT, name)),
    })),
    ...videoFiles.map((name) => ({
      type: "VIDEO",
      name,
      operation: () => optimizeVideo(path.join(ROOT, name)),
    })),
    ...audioFiles.map((name) => ({
      type: "AUDIO",
      name,
      operation: () => optimizeAudio(path.join(ROOT, name)),
    })),
  ];

  for (const task of tasks) {
    console.log(`\n[${task.type}] ${task.name}`);

    try {
      const result = await task.operation();

      totalBefore += result.before;
      totalAfter += result.after;
      successful++;

      console.log(`  Original: ${formatMB(result.before)}`);
      console.log(`  Optimized: ${formatMB(result.after)}`);
      console.log(
        `  Savings: ${formatMB(Math.max(0, result.before - result.after))}`,
      );
    } catch (error) {
      failed++;
      console.error(`  FAILED: ${error.message}`);
      console.error("  Original has been preserved.");
    }
  }

  console.log("\n========================================");
  console.log("OPTIMIZATION SUMMARY");
  console.log("========================================");
  console.log(`Successful: ${successful}`);
  console.log(`Failed: ${failed}`);
  console.log(`Original total: ${formatMB(totalBefore)}`);
  console.log(`Optimized total: ${formatMB(totalAfter)}`);

  if (totalBefore > 0) {
    const reduction = ((totalBefore - totalAfter) / totalBefore) * 100;
    console.log(`Size reduction: ${reduction.toFixed(1)}%`);
  }

  if (!APPLY) {
    console.log("\nPreview completed. No files were deleted.");
    console.log("Run: node scripts/optimize-catalog-assets.mjs --apply");
  } else {
    console.log("\nApply completed.");
    console.log("Only verified optimized copies were retained.");
  }

  console.log("========================================");
}

main().catch((error) => {
  console.error("\nFATAL ERROR:", error.message);
  process.exitCode = 1;
});
