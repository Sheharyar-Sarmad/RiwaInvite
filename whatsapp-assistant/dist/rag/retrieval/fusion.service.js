export class FusionService {
    fuse(denseResults, sparseResults, options = {}) {
        const { k = 60, denseWeight = 1, sparseWeight = 1, } = options;
        // Validate RRF configuration.
        if (!Number.isFinite(k) || k <= 0) {
            throw new Error("RRF constant must be a positive finite number.");
        }
        if (!Number.isFinite(denseWeight) ||
            denseWeight < 0 ||
            !Number.isFinite(sparseWeight) ||
            sparseWeight < 0 ||
            (denseWeight === 0 && sparseWeight === 0)) {
            throw new Error("RRF weights must be non-negative finite numbers, and at least one must be positive.");
        }
        const results = new Map();
        const addResults = (candidates, source, weight) => {
            if (weight === 0) {
                return;
            }
            candidates.forEach((candidate, index) => {
                const rank = index + 1;
                let existing = results.get(candidate.id);
                if (!existing) {
                    existing = {
                        id: candidate.id,
                        content: candidate.content,
                        metadata: candidate.metadata,
                        rrfScore: 0,
                    };
                    results.set(candidate.id, existing);
                }
                // Reciprocal Rank Fusion score.
                existing.rrfScore += weight / (k + rank);
                if (source === "dense") {
                    existing.denseRank = rank;
                    // Avoid explicitly assigning undefined
                    // with exactOptionalPropertyTypes enabled.
                    if (candidate.similarity !== undefined) {
                        existing.similarity = candidate.similarity;
                    }
                }
                else {
                    existing.sparseRank = rank;
                }
            });
        };
        // Combine dense and sparse rankings.
        addResults(denseResults, "dense", denseWeight);
        addResults(sparseResults, "sparse", sparseWeight);
        // Return candidates in descending RRF score order.
        return Array.from(results.values()).sort((a, b) => b.rrfScore - a.rrfScore);
    }
}
export const fusionService = new FusionService();
//# sourceMappingURL=fusion.service.js.map