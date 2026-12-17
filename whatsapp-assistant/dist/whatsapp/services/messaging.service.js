import { whatsappConnectionManager, } from "../connection/connection.manager.js";
import { normalizeWhatsAppJid, } from "../utils/jid.utils.js";
export class WhatsAppMessagingService {
    getSocket() {
        const socket = whatsappConnectionManager.getSocket();
        if (!socket ||
            whatsappConnectionManager.getStatus() !== "connected") {
            throw new Error("WhatsApp is not connected.");
        }
        return socket;
    }
    validateText(text, fieldName = "Message") {
        if (!text.trim()) {
            throw new Error(`${fieldName} cannot be empty.`);
        }
        if (text.length > 4096) {
            throw new Error(`${fieldName} exceeds the supported text length.`);
        }
    }
    async sendPayload(recipient, payload) {
        const socket = this.getSocket();
        const remoteJid = normalizeWhatsAppJid(recipient);
        // Baileys' public message union may not expose these
        // legacy interactive payload shapes.
        const result = await socket.sendMessage(remoteJid, payload);
        if (!result?.key.id) {
            throw new Error("WhatsApp did not return a message ID.");
        }
        return {
            messageId: result.key.id,
            remoteJid,
        };
    }
    async sendText(recipient, text) {
        this.validateText(text);
        return this.sendPayload(recipient, {
            text: text.trim(),
        });
    }
    async sendButtons(recipient, text, buttons, footer) {
        this.validateText(text);
        if (buttons.length < 1 || buttons.length > 3) {
            throw new Error("WhatsApp button messages require 1 to 3 buttons.");
        }
        for (const button of buttons) {
            if (!button.id.trim() || button.id.length > 256) {
                throw new Error("Invalid WhatsApp button ID.");
            }
            if (!button.title.trim() || button.title.length > 20) {
                throw new Error("Button titles must contain 1 to 20 characters.");
            }
        }
        const payload = {
            text: text.trim(),
            footer: footer?.trim() || undefined,
            buttons: buttons.map((button) => ({
                buttonId: button.id,
                buttonText: {
                    displayText: button.title,
                },
                type: 1,
            })),
            headerType: 1,
        };
        return this.sendPayload(recipient, payload);
    }
    async sendList(recipient, text, buttonText, sections, footer) {
        this.validateText(text);
        if (!buttonText.trim() || buttonText.length > 20) {
            throw new Error("List button text must contain 1 to 20 characters.");
        }
        const totalRows = sections.reduce((total, section) => total + section.rows.length, 0);
        if (sections.length < 1 ||
            totalRows < 1 ||
            totalRows > 10) {
            throw new Error("A WhatsApp list requires 1 to 10 rows.");
        }
        for (const section of sections) {
            if (!section.title.trim() || section.title.length > 24) {
                throw new Error("Invalid list section title.");
            }
            for (const row of section.rows) {
                if (!row.id.trim() || row.id.length > 256) {
                    throw new Error("Invalid list row ID.");
                }
                if (!row.title.trim() || row.title.length > 24) {
                    throw new Error("List row titles must contain 1 to 24 characters.");
                }
                if (row.description &&
                    row.description.length > 72) {
                    throw new Error("List row descriptions cannot exceed 72 characters.");
                }
            }
        }
        const payload = {
            text: text.trim(),
            footer: footer?.trim() || undefined,
            title: "RiwaInvite",
            buttonText: buttonText.trim(),
            sections: sections.map((section) => ({
                title: section.title,
                rows: section.rows.map((row) => ({
                    rowId: row.id,
                    title: row.title,
                    description: row.description,
                })),
            })),
        };
        return this.sendPayload(recipient, payload);
    }
    async sendTyping(recipient) {
        const socket = this.getSocket();
        const remoteJid = normalizeWhatsAppJid(recipient);
        await socket.sendPresenceUpdate("composing", remoteJid);
    }
    async sendPaused(recipient) {
        const socket = this.getSocket();
        const remoteJid = normalizeWhatsAppJid(recipient);
        await socket.sendPresenceUpdate("paused", remoteJid);
    }
}
export const whatsappMessagingService = new WhatsAppMessagingService();
//# sourceMappingURL=messaging.service.js.map