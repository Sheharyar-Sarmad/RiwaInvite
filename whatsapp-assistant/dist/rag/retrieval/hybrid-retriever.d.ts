import { type RankedCandidate } from "./fusion.service.js";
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
export declare class HybridRetriever {
    retrieve(query: string, options?: HybridRetrievalOptions): Promise<HybridRetrievalResult>;
}
export declare const hybridRetriever: HybridRetriever;
