
import { intentExtractor } from "../../extractors/intent.extractor.js";

import type {
    AssistantStateType,
} from "../state/assistant.state.js";

class IntentNode {
    async execute(
        state: AssistantStateType
    ): Promise<Partial<AssistantStateType>> {

        const message = state.userMessage?.trim();

        if (!message) {
            return {
                intent: null,
                error: "Customer message cannot be empty.",
            };
        }

        try {
            const intent = await intentExtractor.extract(message);

            return {
                intent,
                error: null,
            };
        } catch (caughtError) {
            console.error(
                "[IntentNode] Intent extraction failed:",
                caughtError
            );

            return {
                intent: null,
                error: "Unable to process customer intent.",
            };
        }
    }
}

export const intentNode = new IntentNode();
