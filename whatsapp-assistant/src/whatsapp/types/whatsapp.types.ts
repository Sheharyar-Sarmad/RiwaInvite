
import type { WAMessage, WAMessageKey } from "@whiskeysockets/baileys";

export type WhatsAppJid = string;

export interface DownloadedWhatsAppMedia {
    buffer: Buffer;
    mimetype: string;
    fileName: string | null;
    size: number;
}

export interface WhatsAppIncomingMessage {
    messageId: string;
    remoteJid: WhatsAppJid;
    sender: WhatsAppJid;
    senderName: string | null;
    text: string;
    timestamp: number | null;
}

export interface WhatsAppMessageStatusUpdate {
    key: WAMessageKey;
    status?: WAMessage["status"];
}

export interface WhatsAppSendResult {
    messageId: string | null;
    remoteJid: WhatsAppJid;
}

export interface WhatsAppContact {
    jid: WhatsAppJid;
    phoneNumber: string | null;
    name: string | null;
}

export type WhatsAppMediaKind =
    | "image"
    | "video"
    | "audio"
    | "document"
    | "sticker";
