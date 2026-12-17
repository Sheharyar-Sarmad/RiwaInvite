import type { proto, WASocket } from "@whiskeysockets/baileys";
export interface WhatsAppMessageStatusUpdate {
    messageId: string;
    remoteJid: string;
    status?: proto.WebMessageInfo.Status | null;
}
export interface WhatsAppStatusHandlerConfig {
    onStatusUpdate: (update: WhatsAppMessageStatusUpdate) => void | Promise<void>;
}
export declare function registerWhatsAppStatusHandler(socket: WASocket, config: WhatsAppStatusHandlerConfig): void;
