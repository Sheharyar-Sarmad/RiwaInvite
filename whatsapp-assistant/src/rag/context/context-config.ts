import type { ContextBuilderOptions } from "./context.types.js";

export const DEFAULT_CONTEXT_CONFIG: Required<ContextBuilderOptions> = {
    maxChunks: 5,
    maxTokens: 3000,
    minScore: Number.NEGATIVE_INFINITY,
    includeScores: false,
};

// Approximation only, not exact model-token accounting.
export function estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
}