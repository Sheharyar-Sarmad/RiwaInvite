import { documentLoader } from "./document-loader.js";
async function main() {
    const document = await documentLoader.load("knowledge/riwainvite-customer-knowledge-v1.1.pdf");
    console.log("\n========== PDF SUMMARY ==========");
    console.log("Title:", document.title);
    console.log("Page count:", document.pageCount);
    console.log("Extracted pages:", document.pages.length);
    console.log("Total characters:", document.content.length);
    for (const page of document.pages) {
        console.log(`\n========== PAGE ${page.pageNumber} ==========`);
        console.log(page.content);
    }
    console.log("\n========== EXTRACTION COMPLETE ==========");
}
main().catch((error) => {
    console.error("PDF extraction failed:", error);
    process.exitCode = 1;
});
//# sourceMappingURL=inspect-knowledge-pdf.js.map