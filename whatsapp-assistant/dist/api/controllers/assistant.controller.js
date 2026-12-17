import { assistantOrchestrator } from "../../ai/orchestration/assistant.orchestrator.js";
export async function sendAssistantMessage(req, res, next) {
    try {
        const { message, whatsappUserId, customerId, } = req.body;
        const result = await assistantOrchestrator.processMessage({
            message,
            whatsappUserId,
            customerId: customerId ?? null,
        });
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=assistant.controller.js.map