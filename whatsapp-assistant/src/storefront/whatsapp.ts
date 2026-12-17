import { createHash } from "node:crypto";

import {
    decryptPollVote,
    jidNormalizedUser,
    normalizeMessageContent,
    type WAMessage,
    type WASocket,
} from "@whiskeysockets/baileys";

import type { AssistantResponse, WhatsAppMedia } from "../ai/orchestration/state/assistant.state.js";
import { whatsappMediaService } from "../whatsapp/services/media.service.js";
import { whatsappMessagingService } from "../whatsapp/services/messaging.service.js";

import { optionLabel, type Menu } from "./session.js";

interface SentPoll {
    chat: string;
    secret: Uint8Array;
    options: { id: string; label: string }[];
}

const MAX_POLLS = 2_000;
const MAX_MEDIA = 10;

const polls = new Map<string, SentPoll>();

async function sendMenu(socket: WASocket, jid: string, menu: Menu): Promise<void> {
    const options = menu.options.slice(0, 12).map((option, index) => ({
        id: option.id,
        label: optionLabel(option, index),
    }));

    try {
        const sent = await socket.sendMessage(jid, {
            poll: {
                name: menu.title,
                values: options.map((option) => option.label),
                selectableCount: 1,
            },
        });

        const secret = sent?.message?.messageContextInfo?.messageSecret;

        if (sent?.key.id && secret) {
            polls.set(sent.key.id, { chat: jid, secret, options });

            if (polls.size > MAX_POLLS) {
                polls.delete(polls.keys().next().value!);
            }
        }
    } catch (error) {
        console.error("[Storefront] Poll failed, sending a numbered list:", error);

        await whatsappMessagingService.sendText(
            jid,
            [menu.title, ...options.map((option) => option.label), "", "Reply with a number."].join("\n"),
        );
    }
}

/** Returns the chosen option when an incoming message is a vote on one of our menus. */
export function readPollSelection(
    message: WAMessage,
    me: { id?: string; lid?: string } | undefined,
): { type: "poll"; id: string; title: string } | null {
    const update = normalizeMessageContent(message.message)?.pollUpdateMessage;
    const pollId = update?.pollCreationMessageKey?.id;

    if (!update?.vote || !pollId) return null;

    const poll = polls.get(pollId);
    const expired = { type: "poll" as const, id: "home", title: "Main menu" };

    if (!poll) return expired;

    const key = message.key as { remoteJid?: string | null; remoteJidAlt?: string; participant?: string | null };
    const unique = (values: (string | null | undefined)[]) =>
        [...new Set(values.filter((value): value is string => Boolean(value)).map((value) => jidNormalizedUser(value)))];

    // A vote is only accepted from the chat that received the poll.
    const voters = unique([key.remoteJid, key.remoteJidAlt, key.participant]);
    if (!voters.includes(jidNormalizedUser(poll.chat))) return null;

    // WhatsApp may encrypt with phone-number or LID addresses, so try both.
    for (const creator of unique([me?.id, me?.lid])) {
        for (const voter of voters) {
            try {
                const vote = decryptPollVote(update.vote as Parameters<typeof decryptPollVote>[0], {
                    pollCreatorJid: creator,
                    pollMsgId: pollId,
                    pollEncKey: poll.secret,
                    voterJid: voter,
                });

                const hashes = (vote.selectedOptions ?? []).map((hash) => Buffer.from(hash).toString("hex"));
                const chosen = poll.options.find((option) =>
                    hashes.includes(createHash("sha256").update(option.label).digest("hex")));

                // An empty selection means the customer removed their vote.
                return chosen ? { type: "poll", id: chosen.id, title: chosen.label } : null;
            } catch {
                // Wrong address pair: try the next one.
            }
        }
    }

    console.warn("[Storefront] Could not decrypt a poll vote.");
    return expired;
}

async function sendAttachment(jid: string, item: WhatsAppMedia): Promise<void> {
    if (item.type === "image") {
        await whatsappMediaService.sendImageFromUrl(jid, item.url, item.caption);
    } else if (item.type === "video") {
        await whatsappMediaService.sendVideoFromUrl(jid, item.url, item.caption);
    } else if (item.type === "audio") {
        await whatsappMediaService.sendAudioFromUrl(jid, item.url, item.mimeType);
    } else {
        await whatsappMediaService.sendDocumentFromUrl(
            jid, item.url, item.filename ?? "riwainvite-document", item.mimeType ?? "application/pdf");
    }
}

/** Sends in reading order: text, cards, extra media, then the menu. */
export async function deliverResponse(
    socket: WASocket,
    jid: string,
    response: AssistantResponse,
): Promise<void> {
    for (let start = 0; start < response.text.length; start += 4000) {
        await whatsappMessagingService.sendText(jid, response.text.slice(start, start + 4000));
    }

    for (const card of response.cards ?? []) {
        if (card.imageUrl) {
            try {
                await whatsappMediaService.sendImageFromUrl(jid, card.imageUrl, card.text);
                continue;
            } catch (error) {
                console.error("[Storefront] Card image failed, sending text:", error);
            }
        }

        await whatsappMessagingService.sendText(jid, card.text);
    }

    for (const item of response.media.slice(0, MAX_MEDIA)) {
        try {
            await sendAttachment(jid, item);
        } catch (error) {
            console.error(`[Storefront] Failed to send ${item.type}:`, error);
        }
    }

    if (response.menu) {
        await sendMenu(socket, jid, response.menu);
    }
}

const queues = new Map<string, Promise<void>>();

/** Keeps one customer's replies from interleaving. */
export function inOrder(userId: string, task: () => Promise<void>): Promise<void> {
    const next = (queues.get(userId) ?? Promise.resolve()).then(task, task);

    queues.set(userId, next);

    return next.finally(() => {
        if (queues.get(userId) === next) queues.delete(userId);
    });
}
