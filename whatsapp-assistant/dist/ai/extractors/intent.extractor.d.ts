import type { CustomerIntent } from "../schemas/intent.schema.js";
declare class IntentExtractor {
    private readonly prompt;
    private readonly structuredModel;
    private createStructuredModel;
    extract(message: string): Promise<CustomerIntent>;
}
export declare const intentExtractor: IntentExtractor;
export {};
