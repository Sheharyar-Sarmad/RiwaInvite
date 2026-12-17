import "dotenv/config";
import { z } from "zod";
declare const envSchema: z.ZodObject<{
    NODE_ENV: z.ZodDefault<z.ZodEnum<{
        development: "development";
        production: "production";
        test: "test";
    }>>;
    PORT: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    GROQ_API_KEY: z.ZodString;
    LLM_MODEL: z.ZodDefault<z.ZodString>;
    LLM_FALLBACK_MODEL: z.ZodString;
    POSTGRES_URL: z.ZodString;
}, z.core.$strip>;
type EnvConfig = z.infer<typeof envSchema>;
declare class EnvironmentConfig {
    private readonly config;
    constructor();
    get nodeEnv(): EnvConfig["NODE_ENV"];
    get port(): number;
    get groqApiKey(): string;
    get llmModel(): string;
    get llmFallbackModel(): string;
    get postgresUrl(): string;
    get isDevelopment(): boolean;
    get isProduction(): boolean;
    get isTest(): boolean;
}
export declare const env: EnvironmentConfig;
export {};
