import {
    createCipheriv,
    createDecipheriv,
    randomBytes,
} from "node:crypto";

import { BufferJSON } from "@whiskeysockets/baileys";

import type {
    EncryptedAuthRecord,
} from "./auth.types.js";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;

function getEncryptionKey(): Buffer {
    const encodedKey = process.env.WHATSAPP_AUTH_ENCRYPTION_KEY;

    if (!encodedKey) {
        throw new Error(
            "WHATSAPP_AUTH_ENCRYPTION_KEY is not configured.",
        );
    }

    const key = Buffer.from(encodedKey, "base64");

    if (
        key.length !== KEY_LENGTH ||
        key.toString("base64") !== encodedKey
    ) {
        throw new Error(
            "WHATSAPP_AUTH_ENCRYPTION_KEY must be a valid base64-encoded 32-byte key.",
        );
    }

    return key;
}

export function encryptAuthValue(value: unknown): EncryptedAuthRecord {
    const key = getEncryptionKey();
    const iv = randomBytes(IV_LENGTH);

    const cipher = createCipheriv(ALGORITHM, key, iv);

    const plaintext = JSON.stringify(value, BufferJSON.replacer);

    const ciphertext = Buffer.concat([
        cipher.update(plaintext, "utf8"),
        cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return {
        ciphertext: ciphertext.toString("base64"),
        iv: iv.toString("base64"),
        authTag: authTag.toString("base64"),
    };
}

export function decryptAuthValue<T>(
    record: EncryptedAuthRecord,
): T {
    const key = getEncryptionKey();

    const decipher = createDecipheriv(
        ALGORITHM,
        key,
        Buffer.from(record.iv, "base64"),
    );

    decipher.setAuthTag(
        Buffer.from(record.authTag, "base64"),
    );

    const plaintext = Buffer.concat([
        decipher.update(
            Buffer.from(record.ciphertext, "base64"),
        ),
        decipher.final(),
    ]).toString("utf8");

    return JSON.parse(
        plaintext,
        BufferJSON.reviver,
    ) as T;
}