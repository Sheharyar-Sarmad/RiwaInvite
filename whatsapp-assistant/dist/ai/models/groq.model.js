import { ChatGroq } from "@langchain/groq";
import { env } from "../../config/env.js";
class GroqModelProvider {
    primaryModel;
    fallbackModel;
    constructor() {
        this.primaryModel = new ChatGroq({
            apiKey: env.groqApiKey,
            model: env.llmModel,
            temperature: 0,
            maxTokens: 2048,
            maxRetries: 2,
        });
        this.fallbackModel = new ChatGroq({
            apiKey: env.groqApiKey,
            model: env.llmFallbackModel,
            temperature: 0,
            maxTokens: 2048,
            maxRetries: 2,
        });
    }
    getModel() {
        return this.primaryModel.withFallbacks({
            fallbacks: [this.fallbackModel],
        });
    }
    getPrimaryModel() {
        return this.primaryModel;
    }
    getFallbackModel() {
        return this.fallbackModel;
    }
}
export const groqProvider = new GroqModelProvider();
export const groqModel = groqProvider.getModel();
//# sourceMappingURL=groq.model.js.map