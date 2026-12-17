import { type WASocket } from "@whiskeysockets/baileys";
export type WhatsAppIncomingInteractionType = "button" | "list" | "native_flow" | "poll";
export interface WhatsAppIncomingInteraction {
    type: WhatsAppIncomingInteractionType;
    id: string;
    title: string | null;
}
export interface WhatsAppIncomingMessage {
    messageId: string;
    remoteJid: string;
    sender: string;
    senderName: string | null;
    text: string;
    timestamp: number;
    interaction: WhatsAppIncomingInteraction | null;
}
export interface WhatsAppMessageHandlerConfig {
    onMessage: (message: WhatsAppIncomingMessage) => void | Promise<void>;
}
export declare function registerWhatsAppMessageHandler(socket: WASocket, config: WhatsAppMessageHandlerConfig): void;
