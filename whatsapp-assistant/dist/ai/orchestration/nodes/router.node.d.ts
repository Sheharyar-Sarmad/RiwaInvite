import type { AssistantStateType } from "../state/assistant.state.js";
declare class RouterNode {
    execute(state: AssistantStateType): Partial<AssistantStateType>;
}
export declare const routerNode: RouterNode;
export {};
