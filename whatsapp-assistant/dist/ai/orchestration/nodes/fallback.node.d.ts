import type { AssistantStateType } from "../state/assistant.state.js";
declare class FallbackNode {
    execute(state: AssistantStateType): Partial<AssistantStateType>;
}
export declare const fallbackNode: FallbackNode;
export {};
