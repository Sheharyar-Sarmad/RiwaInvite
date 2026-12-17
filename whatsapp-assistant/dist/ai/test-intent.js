import { intentExtractor } from "./extractors/intent.extractor.js";
const testMessages = [
    "Show me premium Mehndi invitations under 5000 PKR.",
    "Tell me about your Christmas templates.",
    "What subscription plans does RiwaInvite offer?",
    "Compare your available subscription plans.",
    "What features are included in the premium plan?",
    "How can I upgrade my subscription?",
    "What is RiwaInvite?",
    "Hello!",
];
async function testIntentExtraction() {
    for (const message of testMessages) {
        console.log("CUSTOMER:", message);
        try {
            const result = await intentExtractor.extract(message);
            console.log("EXTRACTED INTENT:");
            console.dir(result, { depth: null });
        }
        catch (error) {
            console.error("EXTRACTION FAILED:", error);
        }
    }
}
await testIntentExtraction();
//# sourceMappingURL=test-intent.js.map