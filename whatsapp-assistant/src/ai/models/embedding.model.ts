
import {
    env as transformersEnv,
    pipeline,
    type FeatureExtractionPipeline,
} from "@huggingface/transformers";

import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

class EmbeddingModel {
    private extractor: FeatureExtractionPipeline | null = null;

    private initializationPromise:
        Promise<FeatureExtractionPipeline> | null = null;

    private readonly modelName = "Xenova/all-MiniLM-L6-v2";

    private readonly dimensions = 384;

    private readonly cacheDirectory = resolve(
        process.env.TRANSFORMERS_CACHE_DIR ??
        "./.cache/transformers",
    );

    private async getExtractor(): Promise<FeatureExtractionPipeline> {
        if (this.extractor) {
            return this.extractor;
        }

        if (!this.initializationPromise) {
            this.initializationPromise = (async () => {
                await mkdir(this.cacheDirectory, {
                    recursive: true,
                });

                // Use a predictable cache location.
                transformersEnv.cacheDir = this.cacheDirectory;

                const extractor = await pipeline(
                    "feature-extraction",
                    this.modelName,
                    {
                        dtype: "fp32",
                    },
                );

                this.extractor = extractor;

                return extractor;
            })();
        }

        try {
            return await this.initializationPromise;
        } catch (error) {
            this.initializationPromise = null;
            throw error;
        }
    }

    /**
     * Initializes the model before customer requests arrive.
     */
    async initialize(): Promise<void> {
        await this.getExtractor();
    }

    /**
     * Initializes the model and performs a real inference.
     */
    async warmup(): Promise<void> {
        await this.generateEmbedding(
            "RiwaInvite startup embedding warmup",
        );
    }

    async generateEmbedding(text: string): Promise<number[]> {
        const normalizedText = text.trim();

        if (!normalizedText) {
            throw new Error("Text cannot be empty.");
        }

        const extractor = await this.getExtractor();

        const output = await extractor(normalizedText, {
            pooling: "mean",
            normalize: true,
        });

        const embedding = Array.from(
            output.data as Float32Array,
        );

        if (
            embedding.length !== this.dimensions ||
            !embedding.every(Number.isFinite)
        ) {
            throw new Error(
                `Invalid embedding output. Expected ${this.dimensions} finite dimensions, received ${embedding.length}.`,
            );
        }

        return embedding;
    }

    async generateEmbeddings(texts: string[]): Promise<number[][]> {
        if (texts.length === 0) {
            return [];
        }

        // Ensure the model is initialized once before processing.
        await this.getExtractor();

        return Promise.all(
            texts.map((text) => this.generateEmbedding(text)),
        );
    }
}

export const embeddingModel = new EmbeddingModel();
