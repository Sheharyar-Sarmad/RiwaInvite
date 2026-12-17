
import {
    normalizeMessageContent,
    type WASocket,
    type WAMessage,
} from "@whiskeysockets/baileys";

import { readPollSelection } from "../../storefront/whatsapp.js";

export type WhatsAppIncomingInteractionType =
    | "button"
    | "list"
    | "native_flow"
    | "poll";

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
    onMessage: (
        message: WhatsAppIncomingMessage,
    ) => void | Promise<void>;
}

type MessageRecord = Record<string, unknown>;

function asRecord(value: unknown): MessageRecord | null {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        return null;
    }

    return value as MessageRecord;
}

function readString(
    value: unknown,
): string | null {
    return typeof value === "string" && value.trim()
        ? value.trim()
        : null;
}

function extractMessageText(
    message: WAMessage,
): string | null {
    const content = normalizeMessageContent(message.message);

    if (!content) {
        return null;
    }

    const text =
        content.conversation ??
        content.extendedTextMessage?.text ??
        content.imageMessage?.caption ??
        content.videoMessage?.caption ??
        content.documentMessage?.caption ??
        content.documentWithCaptionMessage
            ?.message?.documentMessage?.caption;

    return readString(text);
}

function extractInteraction(
    message: WAMessage,
): WhatsAppIncomingInteraction | null {
    const content = asRecord(
        normalizeMessageContent(message.message),
    );

    if (!content) {
        return null;
    }

    const buttonReply = asRecord(
        content.buttonsResponseMessage,
    );

    const buttonId = readString(
        buttonReply?.selectedButtonId,
    );

    if (buttonId) {
        return {
            type: "button",
            id: buttonId,
            title: readString(buttonReply?.selectedDisplayText),
        };
    }

    const listReply = asRecord(
        content.listResponseMessage,
    );

    const singleSelectReply = asRecord(
        listReply?.singleSelectReply,
    );

    const rowId = readString(
        singleSelectReply?.selectedRowId,
    );

    if (rowId) {
        return {
            type: "list",
            id: rowId,
            title: readString(listReply?.title),
        };
    }

    const templateReply = asRecord(
        content.templateButtonReplyMessage,
    );

    const templateId = readString(
        templateReply?.selectedId,
    );

    if (templateId) {
        return {
            type: "button",
            id: templateId,
            title: readString(templateReply?.selectedDisplayText),
        };
    }

    const interactiveReply = asRecord(
        content.interactiveResponseMessage,
    );

    const nativeFlowReply = asRecord(
        interactiveReply?.nativeFlowResponseMessage,
    );

    const paramsJson = readString(
        nativeFlowReply?.paramsJson,
    );

    if (paramsJson) {
        try {
            const parsed = asRecord(JSON.parse(paramsJson));

            const selectedId =
                readString(parsed?.id) ??
                readString(parsed?.row_id) ??
                readString(parsed?.button_id);

            if (selectedId) {
                return {
                    type: "native_flow",
                    id: selectedId,
                    title: readString(parsed?.title),
                };
            }
        } catch {
            // Ignore malformed native-flow parameters.
        }
    }

    return null;
}

const MAX_PROCESSED_MESSAGE_IDS = 10_000;

const processedMessageIds = new Set<string>();

function hasAlreadyProcessed(messageId: string): boolean {
    if (processedMessageIds.has(messageId)) {
        return true;
    }

    processedMessageIds.add(messageId);

    if (
        processedMessageIds.size >
        MAX_PROCESSED_MESSAGE_IDS
    ) {
        const oldestId =
            processedMessageIds.values().next().value;

        if (oldestId) {
            processedMessageIds.delete(oldestId);
        }
    }

    return false;
}

export function registerWhatsAppMessageHandler(
    socket: WASocket,
    config: WhatsAppMessageHandlerConfig,
): void {
    socket.ev.on("messages.upsert", ({ messages, type }) => {
        if (type !== "notify") {
            return;
        }

        for (const message of messages) {
            void processIncomingMessage(
                message,
                socket,
                config,
            );
        }
    });
}

async function processIncomingMessage(
    message: WAMessage,
    socket: WASocket,
    config: WhatsAppMessageHandlerConfig,
): Promise<void> {
    const remoteJid = message.key.remoteJid;
    const messageId = message.key.id;

    if (!remoteJid || !messageId || message.key.fromMe) {
        return;
    }

    if (
        remoteJid.endsWith("@g.us") ||
        remoteJid === "status@broadcast" ||
        remoteJid.endsWith("@broadcast")
    ) {
        return;
    }

    if (hasAlreadyProcessed(messageId)) {
        return;
    }

    const interaction =
        extractInteraction(message) ?? readPollSelection(message, socket.user);
    const text = extractMessageText(message);

    // A button/list reply may not contain ordinary message text.
    if (!text && !interaction) {
        return;
    }

    try {
        await socket.readMessages([message.key]);
    } catch (error) {
        console.error(
            "[WhatsApp] Failed to mark message as read:",
            error,
        );
    }

    const incomingMessage: WhatsAppIncomingMessage = {
        messageId,
        remoteJid,
        sender: remoteJid,
        senderName: message.pushName ?? null,
        text: text ?? "",
        timestamp: Number(message.messageTimestamp ?? 0),
        interaction,
    };

    try {
        await config.onMessage(incomingMessage);
    } catch (error) {
        console.error(
            "[WhatsApp] Incoming message processing failed:",
            error,
        );
    }
}
