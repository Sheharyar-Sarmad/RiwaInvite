import type { AssistantStateType } from "../state/assistant.state.js";
declare class IntentNode {
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
}
export declare const intentNode: IntentNode;
export {};
