import { ingestionService } from "./ingestion.service.js";
async function main() {
    console.log("Starting RiwaInvite knowledge ingestion...\n");
    const result = await ingestionService.ingestPdf("knowledge/riwainvite-customer-knowledge-v1.1.pdf");
    console.log("\n========== INGESTION RESULT ==========");
    console.log(result);
    console.log("\n======================================");
}
main().catch((error) => {
    console.error("\nINGESTION FAILED:");
    console.error(error);
    process.exitCode = 1;
});
//# sourceMappingURL=ingest-knowledge.js.map