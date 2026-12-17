
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { PDFParse } from "pdf-parse";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export interface LoadedPage {
    pageNumber: number;
    content: string;
}

export interface LoadedDocument {
    title: string;
    source: string;
    content: string;
    pages: LoadedPage[];
    extension: ".pdf";
    pageCount: number;
    fileSize: number;
    lastModified: string;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;

// --------------------------------------------------
// DOCUMENT LOADER
// --------------------------------------------------

class DocumentLoader {
    async load(filePath: string): Promise<LoadedDocument> {
        if (!filePath.trim()) {
            throw new Error("A PDF file path is required.");
        }

        const resolvedPath = path.resolve(filePath);

        if (path.extname(resolvedPath).toLowerCase() !== ".pdf") {
            throw new Error("Only PDF documents are supported.");
        }

        const fileStats = await stat(resolvedPath);

        if (!fileStats.isFile()) {
            throw new Error("The provided path is not a file.");
        }

        if (fileStats.size === 0) {
            throw new Error("The PDF file is empty.");
        }

        if (fileStats.size > MAX_FILE_SIZE) {
            throw new Error(
                "The PDF exceeds the maximum allowed size of 25 MB.",
            );
        }

        const buffer = await readFile(resolvedPath);

        const parser = new PDFParse({
            data: new Uint8Array(buffer),
        });

        try {
            const result = await parser.getText();

            if (!Number.isFinite(result.total) || result.total <= 0) {
                throw new Error(
                    "Unable to determine the PDF page count.",
                );
            }

            // Extract individual pages where supported by parser output.
            const pages: LoadedPage[] = (result.pages ?? [])
                .map((page, index) => ({
                    pageNumber: page.num ?? index + 1,
                    content: (page.text ?? "")
                        .replace(/\r\n/g, "\n")
                        .replace(/\r/g, "\n")
                        .replace(/\u0000/g, "")
                        .trim(),
                }))
                .filter((page) => page.content.length > 0);

            const content = pages.length > 0
                ? pages.map((page) => page.content).join("\n\n")
                : result.text
                    .replace(/\r\n/g, "\n")
                    .replace(/\r/g, "\n")
                    .replace(/\u0000/g, "")
                    .trim();

            if (!content) {
                throw new Error(
                    "No extractable text found. This PDF may contain scanned pages.",
                );
            }

            return {
                title: path.basename(
                    resolvedPath,
                    path.extname(resolvedPath),
                ),
                source: resolvedPath,
                content,
                pages,
                extension: ".pdf",
                pageCount: result.total,
                fileSize: fileStats.size,
                lastModified: fileStats.mtime.toISOString(),
            };
        } finally {
            await parser.destroy();
        }
    }
}

export const documentLoader = new DocumentLoader();
