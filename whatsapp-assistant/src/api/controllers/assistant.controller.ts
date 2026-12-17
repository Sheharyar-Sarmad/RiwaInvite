
import type {
    Request,
    Response,
    NextFunction,
} from "express";

import { assistantOrchestrator } from "../../ai/orchestration/assistant.orchestrator.js";

import type {
    AssistantMessageBody,
} from "../validators/assistant.validator.js";

export async function sendAssistantMessage(
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> {
    try {
        const {
            message,
            whatsappUserId,
            customerId,
        } = req.body as AssistantMessageBody;

        const result = await assistantOrchestrator.processMessage({
            message,
            whatsappUserId,
            customerId: customerId ?? null,
        });

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
}
