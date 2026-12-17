
import type { WhatsAppJid } from "../types/whatsapp.types.js";

const ALLOWED_JID_DOMAINS = new Set([
    "s.whatsapp.net",
    "g.us",
    "lid",
]);

export function normalizeWhatsAppJid(
    recipient: string,
): WhatsAppJid {
    const value = recipient.trim();

    if (!value) {
        throw new Error("WhatsApp recipient is required.");
    }

    // Validate an already formatted WhatsApp JID.
    if (value.includes("@")) {
        const parts = value.split("@");

        if (parts.length !== 2 || !parts[0] || !parts[1]) {
            throw new Error("Invalid WhatsApp JID.");
        }

        const [identifier, domain] = parts;

        if (!ALLOWED_JID_DOMAINS.has(domain)) {
            throw new Error("Unsupported WhatsApp JID domain.");
        }

        if (!/^[a-zA-Z0-9._-]+$/.test(identifier)) {
            throw new Error("Invalid WhatsApp JID identifier.");
        }

        return value;
    }

    // Normalize a phone number into a WhatsApp user JID.
    const phoneNumber = value.replace(/\D/g, "");

    if (!/^\d{7,15}$/.test(phoneNumber)) {
        throw new Error("Invalid phone number.");
    }

    return `${phoneNumber}@s.whatsapp.net`;
}

export function isWhatsAppJid(
    value: string,
): boolean {
    try {
        normalizeWhatsAppJid(value);
        return true;
    } catch {
        return false;
    }
}

export function extractPhoneNumber(
    jid: WhatsAppJid,
): string | null {
    const [identifier, domain] = jid.split("@");

    if (domain !== "s.whatsapp.net") {
        return null;
    }

    return identifier ?? null;
}
