
export interface ContextCandidate {
    id: string;
    content: string;
    metadata: Record<string, unknown>;

    // Scores supplied by retrieval/reranking.
    rrfScore?: number;
    rerankScore?: number;

    denseRank?: number;
    sparseRank?: number;
}


export interface ContextSource {
    sourceId: string;
    chunkId: string;

    documentId?: string | undefined;
    documentKey?: string | undefined;
    documentTitle?: string | undefined;
    documentVersion?: string | undefined;

    section?: string | undefined;
    heading?: string | undefined;

    pageStart?: number | undefined;
    pageEnd?: number | undefined;
}

export interface ContextChunk {
    id: string;
    content: string;
    score: number | null;
    source: ContextSource;
    metadata: Record<string, unknown>;
}

export interface ContextBuilderOptions {
    maxChunks?: number;
    maxTokens?: number;
    minScore?: number;
    includeScores?: boolean;
}

export interface BuiltContext {
    query: string;
    context: string;
    chunks: ContextChunk[];
    sources: ContextSource[];
    statistics: {
        inputChunks: number;
        selectedChunks: number;
        duplicateChunksRemoved: number;
        filteredChunks: number;
        estimatedTokens: number;
        maxTokens: number;
        truncated: boolean;
    };
}
