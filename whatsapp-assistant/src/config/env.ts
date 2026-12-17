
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

type EnvConfig = z.infer<typeof envSchema>;

class EnvironmentConfig {
    private readonly config: EnvConfig;

    constructor() {
        this.config = envSchema.parse(process.env);
    }

    get nodeEnv(): EnvConfig["NODE_ENV"] {
        return this.config.NODE_ENV;
    }

    get port(): number {
        return this.config.PORT;
    }

    get groqApiKey(): string {
        return this.config.GROQ_API_KEY;
    }

    get llmModel(): string {
        return this.config.LLM_MODEL;
    }

    get llmFallbackModel(): string {
        return this.config.LLM_FALLBACK_MODEL;
    }

    get postgresUrl(): string {
        return this.config.POSTGRES_URL;
    }

    get isDevelopment(): boolean {
        return this.nodeEnv === "development";
    }

    get isProduction(): boolean {
        return this.nodeEnv === "production";
    }

    get isTest(): boolean {
        return this.nodeEnv === "test";
    }
}

export const env = new EnvironmentConfig();
