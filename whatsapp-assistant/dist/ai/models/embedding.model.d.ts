declare class EmbeddingModel {
    private extractor;
    private initializationPromise;
    private readonly modelName;
    private readonly dimensions;
    private readonly cacheDirectory;
    private getExtractor;
    /**
     * Initializes the model before customer requests arrive.
     */
    initialize(): Promise<void>;
    /**
     * Initializes the model and performs a real inference.
     */
    warmup(): Promise<void>;
    generateEmbedding(text: string): Promise<number[]>;
    generateEmbeddings(texts: string[]): Promise<number[][]>;
}
export declare const embeddingModel: EmbeddingModel;
export {};
