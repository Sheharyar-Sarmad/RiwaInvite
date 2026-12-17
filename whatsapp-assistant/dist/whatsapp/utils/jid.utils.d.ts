import type { WhatsAppJid } from "../types/whatsapp.types.js";
export declare function normalizeWhatsAppJid(recipient: string): WhatsAppJid;
export declare function isWhatsAppJid(value: string): boolean;
export declare function extractPhoneNumber(jid: WhatsAppJid): string | null;
