import { randomUUID } from "node:crypto";
import { assistantGraph } from "./graphs/assistant.graph.js";
class AssistantOrchestrator {
    async processMessage(request) {
        const message = request.message?.trim();
        const whatsappUserId = request.whatsappUserId?.trim();
        if (!message) {
            throw new Error("Customer message cannot be empty.");
        }
        if (!whatsappUserId) {
            throw new Error("WhatsApp user ID is required.");
        }
        const initialState = {
            requestId: randomUUID(),
            userMessage: message,
            selectionId: request.selectionId ?? null,
            whatsappUserId,
            customerId: request.customerId ?? null,
            intent: null,
            route: null,
            catalogResults: [],
            catalogDiagnostics: null,
            templateDetails: null,
            subscriptionResults: [],
            knowledgeContext: "",
            retrievalDiagnostics: {
                status: "not_run",
                query: "",
                mode: null,
                denseCount: 0,
                sparseCount: 0,
                returnedCount: 0,
                executionTimeMs: 0,
                sources: [],
                topSimilarity: null,
                error: null,
            },
            media: [],
            response: null,
            error: null,
            requiresHumanHandoff: false,
        };
        return assistantGraph.invoke(initialState);
    }
}
export const assistantOrchestrator = new AssistantOrchestrator();
//# sourceMappingURL=assistant.orchestrator.js.map