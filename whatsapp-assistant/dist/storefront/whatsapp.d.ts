import { type WAMessage, type WASocket } from "@whiskeysockets/baileys";
import type { AssistantResponse } from "../ai/orchestration/state/assistant.state.js";
/** Returns the chosen option when an incoming message is a vote on one of our menus. */
export declare function readPollSelection(message: WAMessage, me: {
    id?: string;
    lid?: string;
} | undefined): {
    type: "poll";
    id: string;
    title: string;
} | null;
/** Sends in reading order: text, cards, extra media, then the menu. */
export declare function deliverResponse(socket: WASocket, jid: string, response: AssistantResponse): Promise<void>;
/** Keeps one customer's replies from interleaving. */
export declare function inOrder(userId: string, task: () => Promise<void>): Promise<void>;
