import type { AssistantStateType } from "../state/assistant.state.js";
declare class GreetingNode {
    private readonly prompt;
    private readonly chain;
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
}
export declare const greetingNode: GreetingNode;
export {};
