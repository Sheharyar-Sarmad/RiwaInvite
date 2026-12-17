
import { performance } from "node:perf_hooks";

import {
    hybridRetriever,
} from "../../../rag/retrieval/hybrid-retriever.js";

import {
    contextBuilder,
} from "../../../rag/context/context-builder.js";

import type {
    AssistantStateType,
} from "../state/assistant.state.js";

interface KnowledgeDiagnosticsTimings {
    embeddingMs: number;
    denseMs: number;
    sparseMs: number;
    databaseWallMs: number;
    fusionMs: number;
    contextBuilderMs: number;
}

class KnowledgeNode {
    async execute(
        state: AssistantStateType,
    ): Promise<Partial<AssistantStateType>> {
        const question = state.userMessage?.trim() ?? "";
        const startedAt = performance.now();

        const createDiagnostics = (
            status: "success" | "no_results" | "failed",
            values?: {
                denseCount?: number;
                sparseCount?: number;
                returnedCount?: number;
                sources?: string[];
                topSimilarity?: number | null;
                error?: string | null;
                timings?: KnowledgeDiagnosticsTimings;
            },
        ) => ({
            status,
            query: question,
            mode: "hybrid" as const,
            denseCount: values?.denseCount ?? 0,
            sparseCount: values?.sparseCount ?? 0,
            returnedCount: values?.returnedCount ?? 0,
            executionTimeMs: Math.round(
                performance.now() - startedAt,
            ),
            sources: values?.sources ?? [],
            topSimilarity: values?.topSimilarity ?? null,
            timings: values?.timings ?? null,
            error: values?.error ?? null,
        });

        if (!question) {
            const error = "Knowledge search question is missing.";

            return {
                knowledgeContext: "",
                error,
                retrievalDiagnostics: createDiagnostics("failed", {
                    error,
                }),
            };
        }

        try {
            // 1. Perform hybrid retrieval.
            const retrieval = await hybridRetriever.retrieve(
                question,
                {
                    mode: "customer",
                    limit: 10,
                    candidateLimit: 20,
                    minSimilarity: 0.3,
                    denseWeight: 1,
                    sparseWeight: 1,
                    rrfK: 60,
                },
            );

            // Reusable timing information.
            const retrievalTimings = {
                ...retrieval.timings,
                contextBuilderMs: 0,
            };

            // 2. No retrieved candidates.
            if (retrieval.results.length === 0) {
                return {
                    knowledgeContext: "",
                    error: null,
                    retrievalDiagnostics: createDiagnostics(
                        "no_results",
                        {
                            denseCount: retrieval.denseCount,
                            sparseCount: retrieval.sparseCount,
                            topSimilarity: retrieval.topSimilarity,
                            timings: retrievalTimings,
                        },
                    ),
                };
            }

            // 3. Construct bounded, source-aware context.
            const contextStartedAt = performance.now();

            const builtContext = contextBuilder.build(
                question,
                retrieval.results,
                {
                    maxChunks: 5,
                    maxTokens: 3000,
                    minScore: Number.NEGATIVE_INFINITY,
                    includeScores: false,
                },
            );

            const contextBuilderMs = Math.round(
                performance.now() - contextStartedAt,
            );

            const timings = {
                ...retrieval.timings,
                contextBuilderMs,
            };

            // 4. Do not send empty context to the response model.
            if (
                builtContext.chunks.length === 0 ||
                !builtContext.context.trim()
            ) {
                return {
                    knowledgeContext: "",
                    error: null,
                    retrievalDiagnostics: createDiagnostics(
                        "no_results",
                        {
                            denseCount: retrieval.denseCount,
                            sparseCount: retrieval.sparseCount,
                            topSimilarity: retrieval.topSimilarity,
                            timings,
                        },
                    ),
                };
            }

            // 5. Extract actual contributing document identifiers.
            const sources = [
                ...new Set(
                    builtContext.sources
                        .map(
                            (source) =>
                                source.documentKey ??
                                source.documentId ??
                                source.sourceId,
                        )
                        .filter(
                            (source) =>
                                source !== "unknown-source" &&
                                source.trim().length > 0,
                        ),
                ),
            ];

            // 6. Return orchestration-compatible state.
            return {
                knowledgeContext: builtContext.context,
                error: null,

                retrievalDiagnostics: createDiagnostics(
                    "success",
                    {
                        denseCount: retrieval.denseCount,
                        sparseCount: retrieval.sparseCount,
                        returnedCount:
                            builtContext.statistics.selectedChunks,
                        sources,
                        topSimilarity: retrieval.topSimilarity,
                        timings,
                    },
                ),
            };
        } catch (caughtError) {
            const error =
                "Unable to retrieve relevant business knowledge.";

            console.error(
                "[KnowledgeNode] Hybrid retrieval failed:",
                caughtError,
            );

            return {
                knowledgeContext: "",
                error,

                retrievalDiagnostics: createDiagnostics("failed", {
                    error,
                }),
            };
        }
    }
}

export const knowledgeNode = new KnowledgeNode();
