export type RetrievalMode = "customer" | "staging";
export interface CreateKnowledgeDocumentInput {
    documentKey: string;
    title: string;
    source?: string | null;
    contentHash: string;
    version: string;
    visibility: "customer" | "assistant_policy" | "internal";
    approvalStatus: "draft" | "approved" | "rejected";
    active?: boolean;
    checkedOn?: string | null;
    metadata?: Record<string, unknown>;
}
export interface CreateKnowledgeChunkInput {
    documentId: string;
    chunkIndex: number;
    content: string;
    embedding: number[];
    metadata?: Record<string, unknown>;
}
export interface KnowledgeSearchOptions {
    limit?: number;
    minSimilarity?: number;
    mode?: RetrievalMode;
}
export interface SparseSearchOptions {
    limit?: number;
    mode?: RetrievalMode;
}
export interface DenseSearchResult {
    id: string;
    documentId: string;
    chunkIndex: number;
    content: string;
    metadata: Record<string, unknown>;
    documentTitle: string;
    documentKey: string;
    documentVersion: string;
    similarity: number;
}
export interface SparseSearchResult {
    id: string;
    documentId: string;
    chunkIndex: number;
    content: string;
    metadata: Record<string, unknown>;
    documentTitle: string;
    documentKey: string;
    documentVersion: string;
    lexicalScore: number;
}
declare class KnowledgeRepository {
    createDocument(input: CreateKnowledgeDocumentInput): Promise<{
        metadata: Record<string, unknown>;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        documentKey: string;
        title: string;
        source: string | null;
        contentHash: string;
        version: string;
        visibility: string;
        approvalStatus: string;
        active: boolean;
        checkedOn: string | null;
    } | null>;
    createChunks(inputs: CreateKnowledgeChunkInput[]): Promise<{
        metadata: Record<string, unknown>;
        id: string;
        createdAt: Date;
        documentId: string;
        chunkIndex: number;
        content: string;
        embedding: number[] | null;
    }[]>;
    findDocumentByHash(contentHash: string): Promise<{
        id: string;
        documentKey: string;
        title: string;
        source: string | null;
        contentHash: string;
        version: string;
        visibility: string;
        approvalStatus: string;
        active: boolean;
        checkedOn: string | null;
        metadata: Record<string, unknown>;
        createdAt: Date;
        updatedAt: Date;
    } | null>;
    searchDenseChunks(queryEmbedding: number[], options?: KnowledgeSearchOptions): Promise<DenseSearchResult[]>;
    searchSparseChunks(query: string, options?: SparseSearchOptions): Promise<SparseSearchResult[]>;
    searchSimilarChunks(queryEmbedding: number[], options?: KnowledgeSearchOptions): Promise<DenseSearchResult[]>;
    deleteDocument(documentId: string): Promise<{
        id: string;
    } | null>;
    deleteDocumentByHash(contentHash: string): Promise<{
        id: string;
    } | null>;
    getDocumentChunks(documentId: string): Promise<{
        id: string;
        documentId: string;
        chunkIndex: number;
        content: string;
        embedding: number[] | null;
        metadata: Record<string, unknown>;
        createdAt: Date;
    }[]>;
}
export declare const knowledgeRepository: KnowledgeRepository;
export {};
