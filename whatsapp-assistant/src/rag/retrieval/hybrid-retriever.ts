
import { performance } from "node:perf_hooks";

import {
    fusionService,
    type RetrievalCandidate,
    type RankedCandidate,
} from "./fusion.service.js";

import { embeddingModel } from "../../ai/models/embedding.model.js";

import {
    knowledgeRepository,
} from "../../database/repositories/knowledge.repository.js";

export interface HybridRetrievalOptions {
    limit?: number;
    candidateLimit?: number;
    minSimilarity?: number;
    mode?: "customer" | "staging";
    denseWeight?: number;
    sparseWeight?: number;
    rrfK?: number;
}

export interface HybridRetrievalTimings {
    embeddingMs: number;
    denseMs: number;
    sparseMs: number;
    databaseWallMs: number;
    fusionMs: number;
}

export interface HybridRetrievalResult {
    query: string;
    results: RankedCandidate[];
    denseCount: number;
    sparseCount: number;
    totalCandidates: number;
    topSimilarity: number | null;
    timings: HybridRetrievalTimings;
}

export class HybridRetriever {
    async retrieve(
        query: string,
        options: HybridRetrievalOptions = {},
    ): Promise<HybridRetrievalResult> {
        const normalizedQuery = query.trim();

        if (!normalizedQuery) {
            throw new Error("Retrieval query cannot be empty.");
        }

        const {
            limit = 5,
            candidateLimit = 20,
            minSimilarity = 0.3,
            mode = "customer",
            denseWeight = 1,
            sparseWeight = 1,
            rrfK = 60,
        } = options;

        if (
            !Number.isInteger(limit) ||
            limit <= 0 ||
            !Number.isInteger(candidateLimit) ||
            candidateLimit <= 0
        ) {
            throw new Error(
                "Retrieval limits must be positive integers.",
            );
        }

        if (
            !Number.isFinite(minSimilarity) ||
            minSimilarity < -1 ||
            minSimilarity > 1
        ) {
            throw new Error(
                "Minimum similarity must be between -1 and 1.",
            );
        }

        // 1. Generate query embedding.
        const embeddingStartedAt = performance.now();

        const queryEmbedding =
            await embeddingModel.generateEmbedding(normalizedQuery);

        const embeddingMs = Math.round(
            performance.now() - embeddingStartedAt,
        );

        // 2. Run dense and sparse database retrieval concurrently.
        const databaseStartedAt = performance.now();

        const denseStartedAt = performance.now();

        const densePromise = knowledgeRepository
            .searchDenseChunks(queryEmbedding, {
                limit: candidateLimit,
                minSimilarity,
                mode,
            })
            .then((results) => ({
                results,
                durationMs: Math.round(
                    performance.now() - denseStartedAt,
                ),
            }));

        const sparseStartedAt = performance.now();

        const sparsePromise = knowledgeRepository
            .searchSparseChunks(normalizedQuery, {
                limit: candidateLimit,
                mode,
            })
            .then((results) => ({
                results,
                durationMs: Math.round(
                    performance.now() - sparseStartedAt,
                ),
            }));

        const [denseResult, sparseResult] = await Promise.all([
            densePromise,
            sparsePromise,
        ]);

        const databaseWallMs = Math.round(
            performance.now() - databaseStartedAt,
        );

        const denseResults = denseResult.results;
        const sparseResults = sparseResult.results;

        // 3. Preserve document metadata from the repository.
        const denseCandidates: RetrievalCandidate[] =
            denseResults.map((result) => ({
                id: result.id,
                content: result.content,
                similarity: result.similarity,
                metadata: {
                    ...(result.metadata ?? {}),
                    documentId: result.documentId,
                    documentTitle: result.documentTitle,
                    documentKey: result.documentKey,
                    documentVersion: result.documentVersion,
                    chunkIndex: result.chunkIndex,
                },
            }));

        const sparseCandidates: RetrievalCandidate[] =
            sparseResults.map((result) => ({
                id: result.id,
                content: result.content,
                metadata: {
                    ...(result.metadata ?? {}),
                    documentId: result.documentId,
                    documentTitle: result.documentTitle,
                    documentKey: result.documentKey,
                    documentVersion: result.documentVersion,
                    chunkIndex: result.chunkIndex,
                },
            }));

        // 4. Fuse rankings using Reciprocal Rank Fusion.
        const fusionStartedAt = performance.now();

        const fusedResults = fusionService.fuse(
            denseCandidates,
            sparseCandidates,
            {
                k: rrfK,
                denseWeight,
                sparseWeight,
            },
        );

        const fusionMs = Math.round(
            performance.now() - fusionStartedAt,
        );

        // 5. Keep the highest-ranked results.
        const results = fusedResults.slice(0, limit);

        return {
            query: normalizedQuery,
            results,
            denseCount: denseResults.length,
            sparseCount: sparseResults.length,
            totalCandidates: fusedResults.length,

            topSimilarity:
                typeof denseResults[0]?.similarity === "number" &&
                Number.isFinite(denseResults[0].similarity)
                    ? denseResults[0].similarity
                    : null,

            timings: {
                embeddingMs,
                denseMs: denseResult.durationMs,
                sparseMs: sparseResult.durationMs,
                databaseWallMs,
                fusionMs,
            },
        };
    }
}

export const hybridRetriever = new HybridRetriever();
