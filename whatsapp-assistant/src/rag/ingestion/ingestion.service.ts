
import { createHash } from "node:crypto";
import path from "node:path";

import { documentLoader } from "./document-loader.js";
import { textChunker } from "./text-chunker.js";

import { embeddingModel } from "../../ai/models/embedding.model.js";

import {
    knowledgeRepository,
} from "../../database/repositories/knowledge.repository.js";

// --------------------------------------------------
// DOCUMENT CONFIGURATION
// --------------------------------------------------

const DOCUMENT_CONFIG = {
    filename: "riwainvite-customer-knowledge-v1.1.pdf",
    documentKey: "riwainvite-customer-knowledge-v1.1",
    version: "1.1",

    visibility: "customer",
    approvalStatus: "approved",
    active: true,

    embeddingModel: "Xenova/all-MiniLM-L6-v2",
    embeddingDimensions: 384,
} as const;

// --------------------------------------------------
// CHUNKING CONFIGURATION
// --------------------------------------------------

const CHUNKING_CONFIG = {
    chunkSize: 900,
    chunkOverlap: 0,
} as const;

// --------------------------------------------------
// EMBEDDING CONFIGURATION
// --------------------------------------------------

const EMBEDDING_BATCH_SIZE = 16;

// --------------------------------------------------
// INGESTION SERVICE
// --------------------------------------------------

class IngestionService {
    async ingestPdf(filePath: string) {
        // 1. Validate input.
        if (!filePath.trim()) {
            throw new Error("A PDF file path is required.");
        }

        const filename = path.basename(filePath);

        if (filename !== DOCUMENT_CONFIG.filename) {
            throw new Error(
                `Only ${DOCUMENT_CONFIG.filename} can be ingested into customer knowledge.`,
            );
        }

        // 2. Load PDF and extract individual pages.
        const document = await documentLoader.load(filePath);

        if (!document.content.trim()) {
            throw new Error(
                "The customer knowledge PDF contains no extractable text.",
            );
        }

        if (document.pages.length === 0) {
            throw new Error(
                "The PDF loader did not return page-level content.",
            );
        }

        // 3. Generate a deterministic content hash.
        const contentHash = createHash("sha256")
            .update(document.content)
            .digest("hex");

        // 4. Avoid ingesting the exact same document twice.
        const existingDocument =
            await knowledgeRepository.findDocumentByHash(
                contentHash,
            );

        if (existingDocument) {
            return {
                success: true,
                message:
                    "This document has already been ingested. Existing document state was not modified.",
                documentId: existingDocument.id,
                skipped: true,
            };
        }

        // 5. Generate page-aware, section-aware chunks.
        const chunks = textChunker.split(
            document.pages,
            CHUNKING_CONFIG,
        );

        if (chunks.length === 0) {
            throw new Error(
                "No usable text chunks were generated from the PDF.",
            );
        }

        // 6. Generate embeddings in bounded batches.
        const embeddings: number[][] = [];

        for (
            let start = 0;
            start < chunks.length;
            start += EMBEDDING_BATCH_SIZE
        ) {
            const batch = chunks.slice(
                start,
                start + EMBEDDING_BATCH_SIZE,
            );

            const batchEmbeddings =
                await embeddingModel.generateEmbeddings(
                    batch.map((chunk) => chunk.content),
                );

            if (batchEmbeddings.length !== batch.length) {
                throw new Error(
                    `Embedding count mismatch in batch starting at ${start}.`,
                );
            }

            embeddings.push(...batchEmbeddings);
        }

        // 7. Validate the embedding count.
        if (embeddings.length !== chunks.length) {
            throw new Error(
                "Generated embedding count does not match chunk count.",
            );
        }

        // 8. Validate every embedding.
        for (let index = 0; index < embeddings.length; index++) {
            const embedding = embeddings[index];

            if (
                !embedding ||
                embedding.length !==
                    DOCUMENT_CONFIG.embeddingDimensions
            ) {
                throw new Error(
                    `Invalid embedding dimensions at index ${index}. Expected 384.`,
                );
            }

            if (!embedding.every(Number.isFinite)) {
                throw new Error(
                    `Embedding at index ${index} contains invalid numeric values.`,
                );
            }
        }

        // 9. Store the approved customer-facing document.
        const storedDocument =
            await knowledgeRepository.createDocument({
                documentKey: DOCUMENT_CONFIG.documentKey,
                title: document.title,
                source: document.source,
                contentHash,

                version: DOCUMENT_CONFIG.version,
                visibility: DOCUMENT_CONFIG.visibility,
                approvalStatus:
                    DOCUMENT_CONFIG.approvalStatus,
                active: DOCUMENT_CONFIG.active,

                metadata: {
                    extension: document.extension,
                    pageCount: document.pageCount,
                    fileSize: document.fileSize,
                    lastModified: document.lastModified,
                    chunkCount: chunks.length,

                    embeddingModel:
                        DOCUMENT_CONFIG.embeddingModel,
                    embeddingDimensions:
                        DOCUMENT_CONFIG.embeddingDimensions,

                    approvalStatus:
                        DOCUMENT_CONFIG.approvalStatus,
                    active: DOCUMENT_CONFIG.active,
                    approvedForCustomers: true,

                    ingestedAt: new Date().toISOString(),
                },
            });

        if (!storedDocument) {
            throw new Error(
                "Failed to create the knowledge document record.",
            );
        }

        try {
            // 10. Associate every chunk with its embedding.
            const chunkRecords = chunks.map((chunk, index) => {
                const embedding = embeddings[index];

                if (!embedding) {
                    throw new Error(
                        `Missing embedding for chunk ${index}.`,
                    );
                }

                return {
                    documentId: storedDocument.id,
                    chunkIndex: chunk.chunkIndex,
                    content: chunk.content,
                    embedding,

                    metadata: {
                        documentKey:
                            DOCUMENT_CONFIG.documentKey,
                        documentVersion:
                            DOCUMENT_CONFIG.version,

                        visibility:
                            DOCUMENT_CONFIG.visibility,
                        approvalStatus:
                            DOCUMENT_CONFIG.approvalStatus,
                        active: DOCUMENT_CONFIG.active,

                        section: chunk.section,
                        heading: chunk.heading,
                        parentHeading: chunk.parentHeading,
                        chunkType: chunk.chunkType,

                        pageStart: chunk.pageStart,
                        pageEnd: chunk.pageEnd,

                        source: document.title,
                        contentHash,
                    },
                };
            });

            // 11. Insert all chunks into Neon.
            await knowledgeRepository.createChunks(
                chunkRecords,
            );
        } catch (error) {
            // 12. Remove the parent document if chunk insertion fails.
            // The database FK must have ON DELETE CASCADE.
            try {
                await knowledgeRepository.deleteDocument(
                    storedDocument.id,
                );
            } catch (rollbackError) {
                throw new AggregateError(
                    [error, rollbackError],
                    "Chunk storage failed and document rollback also failed.",
                );
            }

            throw error;
        }

        // 13. Return ingestion summary.
        return {
            success: true,

            message:
                "RiwaInvite customer knowledge v1.1 ingested as approved and active.",

            documentId: storedDocument.id,
            title: document.title,
            version: DOCUMENT_CONFIG.version,

            pageCount: document.pageCount,
            chunkCount: chunks.length,

            embeddingModel: DOCUMENT_CONFIG.embeddingModel,
            embeddingDimensions:
                DOCUMENT_CONFIG.embeddingDimensions,

            visibility: DOCUMENT_CONFIG.visibility,
            approvalStatus:
                DOCUMENT_CONFIG.approvalStatus,
            active: DOCUMENT_CONFIG.active,

            skipped: false,
        };
    }
}

export const ingestionService = new IngestionService();
