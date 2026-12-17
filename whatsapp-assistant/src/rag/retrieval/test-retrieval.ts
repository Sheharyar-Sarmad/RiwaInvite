
import { hybridRetriever } from "./hybrid-retriever.js";

async function testRetrieval(): Promise<void> {
    console.log("\n========================================");
    console.log("   RIWAINVITE HYBRID RETRIEVAL TEST");
    console.log("========================================\n");

    // The currently ingested document is draft/inactive.
    // Staging mode is strictly for private development testing.
    const query = "What is the refund and cancellation policy?";

    console.log("Query:", query);
    console.log("Retrieval mode: staging\n");

    try {
        const startTime = performance.now();

        const result = await hybridRetriever.retrieve(query, {
            limit: 10,
            candidateLimit: 20,
            minSimilarity: 0.2,
            mode: "staging",
            denseWeight: 1,
            sparseWeight: 1,
            rrfK: 60,
        });

        const executionTime = performance.now() - startTime;

        console.log("========== RETRIEVAL SUMMARY ==========\n");

        console.log({
            query: result.query,
            denseResults: result.denseCount,
            sparseResults: result.sparseCount,
            totalUniqueCandidates: result.totalCandidates,
            finalResults: result.results.length,
            executionTimeMs: Number(executionTime.toFixed(2)),
        });

        console.log("\n========== RANKED RESULTS ==========\n");

        if (result.results.length === 0) {
            console.warn(
                "No results found. Check document ingestion, search filters, and query relevance.",
            );
            return;
        }

        result.results.forEach((item, index) => {
            console.log(`\n----------- RESULT ${index + 1} -----------`);

            console.log({
                chunkId: item.id,
                rrfScore: Number(item.rrfScore.toFixed(6)),
                denseRank: item.denseRank ?? "Not found",
                sparseRank: item.sparseRank ?? "Not found",
                metadata: item.metadata,
            });

            console.log("\nContent:\n");
            console.log(item.content);
        });

        console.log("\n========================================");
        console.log("       RETRIEVAL TEST COMPLETED");
        console.log("========================================\n");

    } catch (error) {
        console.error("\nRETRIEVAL TEST FAILED:");

        if (error instanceof Error) {
            console.error(error.message);
            console.error(error.stack);
        } else {
            console.error(error);
        }

        process.exitCode = 1;
    }
}

testRetrieval();
