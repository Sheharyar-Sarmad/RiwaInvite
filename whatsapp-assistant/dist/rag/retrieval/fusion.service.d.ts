export interface RetrievalCandidate {
    id: string;
    content: string;
    metadata: Record<string, unknown>;
    similarity?: number;
}
export interface RankedCandidate extends RetrievalCandidate {
    rrfScore: number;
    denseRank?: number;
    sparseRank?: number;
}
export interface FusionOptions {
    k?: number;
    denseWeight?: number;
    sparseWeight?: number;
}
export declare class FusionService {
    fuse(denseResults: RetrievalCandidate[], sparseResults: RetrievalCandidate[], options?: FusionOptions): RankedCandidate[];
}
export declare const fusionService: FusionService;
