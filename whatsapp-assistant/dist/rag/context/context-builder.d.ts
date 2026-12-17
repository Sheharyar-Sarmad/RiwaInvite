import type { BuiltContext, ContextBuilderOptions, ContextCandidate } from "./context.types.js";
export declare class ContextBuilder {
    build(query: string, candidates: ContextCandidate[], options?: ContextBuilderOptions): BuiltContext;
}
export declare const contextBuilder: ContextBuilder;
