
import type { WASocket } from "@whiskeysockets/baileys";

import { whatsappConnectionManager } from "../connection/connection.manager.js";

export interface WhatsAppContact {
    jid: string;
    phoneNumber: string | null;
    name: string | null;
}

export class WhatsAppContactService {
    private getSocket(): WASocket {
        const socket = whatsappConnectionManager.getSocket();

        if (!socket || whatsappConnectionManager.getStatus() !== "connected") {
            throw new Error("WhatsApp is not connected.");
        }

        return socket;
    }

    normalizeJid(jid: string): string {
        const value = jid.trim();

        if (!value) {
            throw new Error("WhatsApp JID is required.");
        }

        if (
            value.endsWith("@s.whatsapp.net") ||
            value.endsWith("@g.us")
        ) {
            return value;
        }

        const digits = value.replace(/\D/g, "");

        if (!/^\d{7,15}$/.test(digits)) {
            throw new Error("Invalid WhatsApp identifier.");
        }

        return `${digits}@s.whatsapp.net`;
    }

    extractPhoneNumber(jid: string): string | null {
        const normalized = jid.trim();

        if (!normalized.endsWith("@s.whatsapp.net")) {
            return null;
        }

        const phoneNumber = normalized.split("@")[0];

        return phoneNumber || null;
    }

    async checkWhatsAppNumber(
        phoneNumbers: string[],
    ): Promise<WhatsAppContact[]> {
        if (phoneNumbers.length === 0) {
            return [];
        }

        if (phoneNumbers.length > 100) {
            throw new Error("Maximum 100 contacts per request.");
        }

        const socket = this.getSocket();

        const results = await socket.onWhatsApp(
            ...phoneNumbers.map((number) => {
                const digits = number.replace(/\D/g, "");

                if (!/^\d{7,15}$/.test(digits)) {
                    throw new Error("Invalid phone number.");
                }

                return digits;
            }),
        );

        return (results ?? []).map((result) => ({
            jid: result.jid,
            phoneNumber: this.extractPhoneNumber(result.jid),
            name: null,
        }));
    }
}

export const whatsappContactService =
    new WhatsAppContactService();
