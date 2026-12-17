export const DEFAULT_CONTEXT_CONFIG = {
    maxChunks: 5,
    maxTokens: 3000,
    minScore: Number.NEGATIVE_INFINITY,
    includeScores: false,
};
// Approximation only, not exact model-token accounting.
export function estimateTokens(text) {
    return Math.ceil(text.length / 4);
}
//# sourceMappingURL=context-config.js.map