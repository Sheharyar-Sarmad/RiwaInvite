import { ChatGroq } from "@langchain/groq";
declare class GroqModelProvider {
    private readonly primaryModel;
    private readonly fallbackModel;
    constructor();
    getModel(): import("@langchain/core/runnables").RunnableWithFallbacks<import("@langchain/core/language_models/base").BaseLanguageModelInput, import("@langchain/core/messages").AIMessageChunk<import("@langchain/core/messages").MessageStructure<import("@langchain/core/messages").MessageToolSet>>>;
    getPrimaryModel(): ChatGroq;
    getFallbackModel(): ChatGroq;
}
export declare const groqProvider: GroqModelProvider;
export declare const groqModel: import("@langchain/core/runnables").RunnableWithFallbacks<import("@langchain/core/language_models/base").BaseLanguageModelInput, import("@langchain/core/messages").AIMessageChunk<import("@langchain/core/messages").MessageStructure<import("@langchain/core/messages").MessageToolSet>>>;
export {};
