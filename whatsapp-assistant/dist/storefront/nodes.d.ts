import type { AssistantStateType } from "../ai/orchestration/state/assistant.state.js";
export declare const storefrontNode: {
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
};
export declare const presentNode: {
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
};
