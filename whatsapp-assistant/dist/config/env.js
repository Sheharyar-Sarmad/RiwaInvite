import "dotenv/config";
import { z } from "zod";
const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),
    PORT: z.coerce.number().int().positive().default(3001),
    GROQ_API_KEY: z.string().min(1),
    LLM_MODEL: z.string().min(1).default("openai/gpt-oss-120b"),
    LLM_FALLBACK_MODEL: z.string().min(1),
    POSTGRES_URL: z.string().min(1),
});
class EnvironmentConfig {
    config;
    constructor() {
        this.config = envSchema.parse(process.env);
    }
    get nodeEnv() {
        return this.config.NODE_ENV;
    }
    get port() {
        return this.config.PORT;
    }
    get groqApiKey() {
        return this.config.GROQ_API_KEY;
    }
    get llmModel() {
        return this.config.LLM_MODEL;
    }
    get llmFallbackModel() {
        return this.config.LLM_FALLBACK_MODEL;
    }
    get postgresUrl() {
        return this.config.POSTGRES_URL;
    }
    get isDevelopment() {
        return this.nodeEnv === "development";
    }
    get isProduction() {
        return this.nodeEnv === "production";
    }
    get isTest() {
        return this.nodeEnv === "test";
    }
}
export const env = new EnvironmentConfig();
//# sourceMappingURL=env.js.map