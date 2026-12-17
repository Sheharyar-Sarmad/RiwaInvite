declare class IngestionService {
    ingestPdf(filePath: string): Promise<{
        success: boolean;
        message: string;
        documentId: string;
        skipped: boolean;
        title?: never;
        version?: never;
        pageCount?: never;
        chunkCount?: never;
        embeddingModel?: never;
        embeddingDimensions?: never;
        visibility?: never;
        approvalStatus?: never;
        active?: never;
    } | {
        success: boolean;
        message: string;
        documentId: string;
        title: string;
        version: "1.1";
        pageCount: number;
        chunkCount: number;
        embeddingModel: "Xenova/all-MiniLM-L6-v2";
        embeddingDimensions: 384;
        visibility: "customer";
        approvalStatus: "approved";
        active: true;
        skipped: boolean;
    }>;
}
export declare const ingestionService: IngestionService;
export {};
