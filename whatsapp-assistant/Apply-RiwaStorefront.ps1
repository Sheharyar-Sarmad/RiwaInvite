# RiwaInvite WhatsApp storefront update.
#   -CheckOnly            validate against your real project without changing its source
#   -RestoreFrom <folder> undo an install from a backup folder
# Never starts, stops or recreates containers, and never touches the database or WhatsApp auth data.
param([switch]$CheckOnly, [string]$RestoreFrom)
$ErrorActionPreference = 'Stop'
$root = 'C:\Users\Dell\Desktop\riwainvite\whatsapp-assistant'
if ($env:RIWA_ROOT) { $root = $env:RIWA_ROOT }
if (-not (Test-Path (Join-Path $root 'package.json'))) { throw "package.json not found in $root" }
Set-Location $root

$work = Join-Path ([IO.Path]::GetTempPath()) ('riwa-' + [guid]::NewGuid())
$payload = Join-Path $work 'storefront'
New-Item -ItemType Directory -Path $payload | Out-Null
function Save($path, $text) { [IO.File]::WriteAllText($path, $text + "`n", (New-Object Text.UTF8Encoding $false)) }

Save (Join-Path $payload 'format.ts') @'
export const PASSWORD_POLICY =
    "Forgot your password? RiwaInvite currently does not support password recovery. " +
    "Passwords cannot be recovered or reset through this option. " +
    "For further information, please contact us through our official WhatsApp channel.";

export function isPasswordRecoveryQuestion(message: string): boolean {
    const text = message.toLowerCase();
    const word = "(?:password|passward|pasword|passwrd)";
    const lost = "(?:forgot|forgotten|forget|lost|reset|recover|recovery|retrieve|bhool|bhul)";

    return new RegExp(`${lost}[^.?!]{0,40}${word}|${word}[^.?!]{0,40}${lost}`).test(text);
}

/** Formats a database numeric value as PKR without converting or rounding it. */
export function formatPkr(value: unknown): string {
    const match = /^(\d+)(?:\.(\d+))?$/.exec(String(value ?? "").trim());

    if (!match) {
        return "Price not available";
    }

    const whole = match[1]!.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const fraction = match[2] && /[1-9]/.test(match[2]) ? `.${match[2]}` : "";

    return `PKR ${whole}${fraction}`;
}

/** Last line of defence for model-written and knowledge-base text. */
export function enforcePkr(text: string): string {
    return text
        .replace(/₹\s*/g, "PKR ")
        .replace(/\bIndian\s+Rupees?\b/gi, "Pakistani Rupees")
        .replace(/\bINR\b/g, "PKR")
        .replace(/\bRs\.?\s*(?=\d)/g, "PKR ");
}

export function toHttpUrl(value: unknown): string | null {
    if (typeof value !== "string") {
        return null;
    }

    let candidate = value.trim();
    const markdown = /^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i.exec(candidate);

    if (markdown?.[1]) {
        candidate = markdown[1];
    }

    try {
        const { protocol } = new URL(candidate);
        return protocol === "https:" || protocol === "http:" ? candidate : null;
    } catch {
        return null;
    }
}
'@

Save (Join-Path $payload 'nodes.ts') @'
import type {
    AssistantResponse,
    AssistantStateType,
} from "../ai/orchestration/state/assistant.state.js";

import { enforcePkr, isPasswordRecoveryQuestion, PASSWORD_POLICY } from "./format.js";
import { getSession, optionLabel, saveSession, type MenuOption } from "./session.js";
import { storefrontRepository } from "./repository.js";
import * as screens from "./screens.js";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const HOW_QUESTION = "How does RiwaInvite work?";

const GREETING = /^(hi+|hello+|hey+|salam|salaam|aoa|assalam ?o ?alaikum|assalamualaikum|as salamu alaikum|good (morning|afternoon|evening)|start|menu|main menu|shop|store)$/;
const BROWSE = /^(show |view |see |browse )?(me )?(all )?(the |your )?(invitation )?(categories|templates|catalog|catalogue|designs|categories and templates)$/;
const PLAN_LIST = /^(show |view |see )?(me )?(all )?(the |your )?(subscription |pricing )?(plans|subscriptions|packages)$/;

function normalize(message: string): string {
    return message.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

/** Selection IDs are only shapes to look up: every record is re-read from the database. */
async function openSelection(id: string): Promise<AssistantResponse> {
    if (id === "plans") return screens.plans();

    const list = /^cats:(\d{1,3})$/.exec(id);
    if (list) return screens.categories(Number(list[1]));

    const category = new RegExp(`^cat:(${UUID}):(\\d{1,3})$`, "i").exec(id);
    if (category) return screens.categoryPage(category[1]!, Number(category[2]));

    const template = new RegExp(`^tpl:(${UUID})$`, "i").exec(id);
    if (template) return screens.templateById(template[1]!);

    return screens.home();
}

function findOption(userId: string, message: string): MenuOption | undefined {
    const options = getSession(userId)?.options ?? [];
    const text = message.trim().toLowerCase();

    if (/^\d{1,2}$/.test(text)) {
        return options[Number(text) - 1];
    }

    return options.find((option, index) =>
        option.title.toLowerCase() === text || optionLabel(option, index).toLowerCase() === text);
}

/** Runs before the LLM. Returns a response for anything it can answer from data alone. */
async function handleCommand(
    state: AssistantStateType,
): Promise<Partial<AssistantStateType>> {
    const message = state.userMessage.trim();
    const done = (response: AssistantResponse) => ({ response, error: null });

    if (!state.selectionId && isPasswordRecoveryQuestion(message)) {
        return done({ text: PASSWORD_POLICY, media: [] });
    }

    const selected = state.selectionId ?? findOption(state.whatsappUserId, message)?.id;

    if (selected === "how") return { userMessage: HOW_QUESTION };
    if (selected) return done(await openSelection(selected));

    const text = normalize(message);

    if (GREETING.test(text)) return done(screens.home());
    if (BROWSE.test(text)) return done(await screens.categories());
    if (PLAN_LIST.test(text)) return done(await screens.plans());

    // One message asking for both the catalog and the plans.
    if (/\b(categor\w*|templates?)\b/.test(text) && /\b(subscription plans?|packages)\b/.test(text)) {
        const plans = await screens.plans();
        const categories = await screens.categories();
        const menu = categories.menu!;

        if (/how .*works?\b/.test(text)) {
            menu.options.splice(menu.options.length - 1, 0, { id: "how", title: "How RiwaInvite works" });
        }

        return done({ ...plans, menu });
    }

    if (text.length <= 60) {
        const categoryId = await screens.findCategoryId(message);
        if (categoryId) return done(await screens.categoryPage(categoryId));

        const template = await storefrontRepository.findTemplateByExactName(message);
        if (template) return done(await screens.templateById(template.id));
    }

    return {};
}

export const storefrontNode = {
    async execute(state: AssistantStateType): Promise<Partial<AssistantStateType>> {
        try {
            return await handleCommand(state);
        } catch (error) {
            console.error("[Storefront] Command failed:", error);

            return {
                response: {
                    text: "I'm having trouble loading that right now. Please try again shortly.",
                    media: [],
                },
                error: "Storefront lookup failed.",
                requiresHumanHandoff: true,
            };
        }
    },
};

/** Turns retrieved records into cards and menus without letting the LLM write prices. */
async function present(state: AssistantStateType): Promise<AssistantResponse | null> {
    const failed = (text: string): AssistantResponse =>
        ({ text, media: [], menu: screens.homeMenu });

    if (state.response) {
        return state.response;
    }

    switch (state.route) {
        case "catalog": {
            if (state.error) return failed("I'm having trouble retrieving our templates right now. Please try again shortly.");

            const intent = state.intent;
            const found = state.catalogResults as screens.TemplateLike[];
            const searched = state.catalogDiagnostics?.categoriesSearched ?? [];
            const filtered = intent?.isPremium != null || intent?.maxPrice != null;

            // A plain category request shows the whole category, page by page.
            if (!filtered && searched.length === 1) {
                const id = await screens.findCategoryId(searched[0]!);
                if (id) return screens.categoryPage(id);
            }

            if (!filtered && searched.length === 0 && !intent?.keywords.length) {
                return screens.categories();
            }

            if (found.length === 0) return failed("I couldn't find published templates matching those details.");

            const shown = found.slice(0, 5);

            return {
                text: "Here are some matching designs.",
                media: [],
                cards: shown.map((template) => screens.templateCard(template)),
                menu: {
                    title: "Select a design for full details",
                    options: [
                        ...shown.map((template) => ({ id: `tpl:${template.id}`, title: template.name })),
                        { id: "cats:0", title: "Invitation categories" },
                        { id: "home", title: "Main menu" },
                    ],
                },
            };
        }

        case "template_details": {
            const template = state.templateDetails as
                (screens.TemplateLike & Parameters<typeof screens.extraMedia>[0]) | null;

            if (!template) return failed("I couldn't find that published template. Please check the name or browse the categories.");

            return {
                text: "",
                cards: [screens.templateCard(template, true)],
                media: screens.extraMedia(template),
                menu: screens.detailMenu(),
            };
        }

        case "subscription": {
            const plans = state.subscriptionResults as screens.PlanLike[];

            if (state.error && plans.length === 0) {
                return failed("I couldn't retrieve that subscription information. Please check the plan name or try again shortly.");
            }

            return screens.planList(plans, state.error ? "Only some of the requested plans could be retrieved." : "");
        }

        default:
            return screens.home();
    }
}

export const presentNode = {
    async execute(state: AssistantStateType): Promise<Partial<AssistantStateType>> {
        const isNewCustomer = !getSession(state.whatsappUserId);
        let response: AssistantResponse | null;

        try {
            response = await present(state);
        } catch (error) {
            console.error("[Storefront] Presentation failed:", error);
            response = { text: "I'm having trouble loading that right now. Please try again shortly.", media: [] };
        }

        if (!response) return {};

        // First contact always ends with a way into the storefront.
        const menu = response.menu ?? (isNewCustomer ? screens.homeMenu : null);
        saveSession(state.whatsappUserId, menu?.options);

        return { response: { ...response, text: enforcePkr(response.text), menu } };
    },
};
'@

Save (Join-Path $payload 'repository.ts') @'
import { and, asc, eq, ilike } from "drizzle-orm";

import { db } from "../database/database.js";
import { templateCategories, templates } from "../database/schema/index.js";

const fields = {
    id: templates.id,
    name: templates.name,
    description: templates.description,
    thumbnailUrl: templates.thumbnailUrl,
    galleryUrls: templates.galleryUrls,
    videoUrls: templates.videoUrls,
    musicUrls: templates.musicUrls,
    isPremium: templates.isPremium,
    price: templates.price,
    categoryName: templateCategories.name,
};

function publishedTemplates() {
    return db
        .select(fields)
        .from(templates)
        .innerJoin(templateCategories, eq(templates.categoryId, templateCategories.id));
}

const published = eq(templates.status, "published");

export const storefrontRepository = {
    async findTemplateById(id: string) {
        const [row] = await publishedTemplates()
            .where(and(published, eq(templates.id, id)))
            .limit(1);

        return row ?? null;
    },

    async findTemplateByExactName(name: string) {
        // Escape LIKE wildcards so customer text is matched literally.
        const literal = name.replace(/[\\%_]/g, "\\$&");
        const rows = await publishedTemplates()
            .where(and(published, ilike(templates.name, literal)))
            .limit(2);

        return rows.length === 1 ? rows[0]! : null;
    },

    listByCategory(categoryId: string, offset: number, limit: number) {
        return publishedTemplates()
            .where(and(published, eq(templates.categoryId, categoryId)))
            .orderBy(asc(templates.name), asc(templates.id))
            .limit(limit)
            .offset(offset);
    },

    async findCategoryImage(categoryId: string) {
        const [row] = await db
            .select({ thumbnailUrl: templateCategories.thumbnailUrl })
            .from(templateCategories)
            .where(eq(templateCategories.id, categoryId))
            .limit(1);

        return row?.thumbnailUrl ?? null;
    },
};
'@

Save (Join-Path $payload 'screens.ts') @'
import { catalogRepository } from "../database/repositories/catalog.repository.js";
import { subscriptionService } from "../services/subscription.service.js";
import { categoryNormalizerService } from "../services/category-normalizer.service.js";
import type { AssistantResponse, WhatsAppMedia } from "../ai/orchestration/state/assistant.state.js";

import { enforcePkr, formatPkr, toHttpUrl } from "./format.js";
import type { Menu, MenuOption } from "./session.js";
import { storefrontRepository } from "./repository.js";

export interface Card {
    text: string;
    imageUrl: string | null;
}

const CATEGORIES_PER_PAGE = 10;
const TEMPLATES_PER_PAGE = 5;

const HOME: MenuOption = { id: "home", title: "Main menu" };
const CATEGORIES: MenuOption = { id: "cats:0", title: "Invitation categories" };
const PLANS: MenuOption = { id: "plans", title: "Subscription plans" };
const HOW: MenuOption = { id: "how", title: "How RiwaInvite works" };

export const homeMenu: Menu = {
    title: "What would you like to see? Tap one or reply with its number.",
    options: [CATEGORIES, PLANS, HOW],
};

function reply(
    text: string,
    extra: { cards?: Card[]; menu?: Menu; media?: WhatsAppMedia[] } = {},
): AssistantResponse {
    return { text, media: extra.media ?? [], cards: extra.cards ?? [], menu: extra.menu ?? null };
}

export interface TemplateLike {
    id: string;
    name: string;
    description: string | null;
    thumbnailUrl: string | null;
    isPremium: boolean | null;
    price: string;
    categoryName: string;
}

export function templateCard(template: TemplateLike, full = false): Card {
    const description = enforcePkr(template.description?.trim() ?? "");
    const short = !full && description.length > 160
        ? `${description.slice(0, 157).trimEnd()}...`
        : description.slice(0, 1500);

    return {
        imageUrl: toHttpUrl(template.thumbnailUrl),
        text: [
            `*${template.name}*`,
            `Category: ${template.categoryName}`,
            template.isPremium === null ? "" : `Design tier: ${template.isPremium ? "Premium" : "Simple"}`,
            `Price: ${formatPkr(template.price)}`,
            short,
            `https://riwainvite.com/template/${template.id}`,
        ].filter(Boolean).join("\n"),
    };
}

export function home(): AssistantResponse {
    return reply(
        "Welcome to RiwaInvite! Browse our invitation designs, check prices and view subscription plans.",
        { menu: homeMenu },
    );
}

export async function categories(page = 0): Promise<AssistantResponse> {
    const all = await catalogRepository.getPublishedCategories();

    if (all.length === 0) {
        return reply("There are no published invitation categories at the moment.", { menu: homeMenu });
    }

    const start = page * CATEGORIES_PER_PAGE < all.length ? page * CATEGORIES_PER_PAGE : 0;
    const options: MenuOption[] = all
        .slice(start, start + CATEGORIES_PER_PAGE)
        .map((category) => ({ id: `cat:${category.id}:0`, title: category.name }));

    if (start + CATEGORIES_PER_PAGE < all.length) {
        options.push({ id: `cats:${start / CATEGORIES_PER_PAGE + 1}`, title: "More categories" });
    }

    options.push(HOME);

    return reply("", { menu: { title: "Choose an invitation category", options } });
}

export async function categoryPage(categoryId: string, page = 0): Promise<AssistantResponse> {
    const category = (await catalogRepository.getPublishedCategories())
        .find((item) => item.id === categoryId);

    if (!category) {
        return categories();
    }

    // Fetch one extra row to learn whether another page exists.
    const rows = await storefrontRepository.listByCategory(
        categoryId,
        page * TEMPLATES_PER_PAGE,
        TEMPLATES_PER_PAGE + 1,
    );
    const shown = rows.slice(0, TEMPLATES_PER_PAGE);

    if (shown.length === 0) {
        return categories();
    }

    const cards = shown.map((template) => templateCard(template));
    const image = page === 0
        ? toHttpUrl(await storefrontRepository.findCategoryImage(categoryId))
        : null;

    if (image) {
        cards.unshift({ imageUrl: image, text: `*${category.name} collection*` });
    }

    const options: MenuOption[] = shown.map((template) => ({
        id: `tpl:${template.id}`,
        title: template.name,
    }));

    if (rows.length > TEMPLATES_PER_PAGE) {
        options.push({ id: `cat:${categoryId}:${page + 1}`, title: `More ${category.name} designs` });
    }

    options.push(CATEGORIES, HOME);

    return reply(`${category.name} invitations`, {
        cards,
        menu: { title: "Select a design for full details", options },
    });
}

export function detailMenu(): Menu {
    return { title: "What next?", options: [CATEGORIES, PLANS, HOME] };
}

export function extraMedia(template: {
    name: string;
    galleryUrls: unknown;
    videoUrls: unknown;
    musicUrls: unknown;
}): WhatsAppMedia[] {
    const urls = (value: unknown) =>
        (Array.isArray(value) ? value : [])
            .map(toHttpUrl)
            .filter((url): url is string => url !== null);

    return [
        ...urls(template.videoUrls).map((url): WhatsAppMedia => (
            { type: "video", url, caption: `${template.name} - Video Preview` })),
        ...urls(template.galleryUrls).map((url): WhatsAppMedia => (
            { type: "image", url, caption: `${template.name} - Gallery Preview` })),
        ...urls(template.musicUrls).map((url): WhatsAppMedia => ({ type: "audio", url })),
    ];
}

export async function templateById(id: string): Promise<AssistantResponse> {
    const template = await storefrontRepository.findTemplateById(id);

    if (!template) {
        return reply("That design is no longer available.", { menu: homeMenu });
    }

    return reply("", {
        cards: [templateCard(template, true)],
        media: extraMedia(template),
        menu: detailMenu(),
    });
}

export interface PlanLike {
    name: string;
    description: string | null;
    price: string;
    durationDays: number;
    maxSimpleTemplates: number | null;
    maxPremiumTemplates: number | null;
    allowsCustomSlug: boolean | null;
}

export function planList(plans: PlanLike[], note = ""): AssistantResponse {
    const blocks = plans.map((plan) => [
        `*${plan.name}* - ${formatPkr(plan.price)}`,
        `Duration: ${plan.durationDays} days`,
        plan.maxSimpleTemplates === null ? "" : `Simple templates: ${plan.maxSimpleTemplates}`,
        plan.maxPremiumTemplates === null ? "" : `Premium templates: ${plan.maxPremiumTemplates}`,
        plan.allowsCustomSlug === null ? "" : `Custom link: ${plan.allowsCustomSlug ? "Yes" : "No"}`,
        enforcePkr(plan.description?.trim() ?? ""),
    ].filter(Boolean).join("\n"));

    const text = blocks.length
        ? [note, "Subscription plans", ...blocks].filter(Boolean).join("\n\n")
        : "There are currently no active subscription plans to display.";

    return reply(text, { menu: { title: "What next?", options: [CATEGORIES, HOME] } });
}

export async function plans(): Promise<AssistantResponse> {
    return planList((await subscriptionService.getActivePlans()).plans);
}

const FILLER = /\b(show|me|view|see|browse|open|send|please|pls|i|want|the|your|all|invitation|invitations|invite|invites|template|templates|design|designs|cards?|category)\b/g;

function clean(value: string): string {
    return value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(FILLER, " ").replace(/\s+/g, " ").trim();
}

/** Matches "show walima templates" against the categories actually in the database. */
export async function findCategoryId(message: string): Promise<string | null> {
    const wanted = clean(message);

    if (!wanted) {
        return null;
    }

    const alias = categoryNormalizerService.normalizeCategory(wanted)?.toLowerCase();
    const match = (await catalogRepository.getPublishedCategories()).find((category) => {
        const name = clean(category.name);
        return name === wanted || name === alias ||
            (alias !== undefined && categoryNormalizerService.normalizeCategory(name)?.toLowerCase() === alias);
    });

    return match?.id ?? null;
}
'@

Save (Join-Path $payload 'session.ts') @'
export interface MenuOption {
    id: string;
    title: string;
}

export interface Menu {
    title: string;
    options: MenuOption[];
}

const SESSION_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_SESSIONS = 5_000;

// In memory only: menus expire after six hours and on restart.
const sessions = new Map<string, { options: MenuOption[]; seenAt: number }>();

export function getSession(userId: string) {
    const session = sessions.get(userId);

    if (session && Date.now() - session.seenAt > SESSION_TTL_MS) {
        sessions.delete(userId);
        return undefined;
    }

    return session;
}

export function saveSession(userId: string, options?: MenuOption[]): void {
    const previous = getSession(userId)?.options ?? [];

    sessions.delete(userId);
    sessions.set(userId, { options: options ?? previous, seenAt: Date.now() });

    if (sessions.size > MAX_SESSIONS) {
        sessions.delete(sessions.keys().next().value!);
    }
}

/** Option labels are numbered so that typing the number also works. */
export function optionLabel(option: MenuOption, index: number): string {
    return `${index + 1}. ${option.title}`.slice(0, 100);
}
'@

Save (Join-Path $payload 'whatsapp.ts') @'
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
'@

Save (Join-Path $work 'patch.mjs') @'
// Applies the storefront update. Every edit is verified before any file is written.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

const argv = process.argv.slice(2);
const restoring = argv[0] === "--restore";
const [payload, root, journal] = restoring ? [] : argv;
const O = "src/ai/orchestration/";
const planned = new Map();
const problems = [];

// Restores edited files and removes added ones. The backup itself is kept.
if (restoring) {
    const [backup, target] = argv.slice(1);
    const { changed, added } = JSON.parse(readFileSync(join(backup, "journal.json"), "utf8"));
    for (const path of changed) copyFileSync(join(backup, path), join(target, path));
    for (const path of added) rmSync(join(target, path), { force: true });
    const dir = join(target, "src/storefront");
    if (existsSync(dir) && readdirSync(dir).length === 0) rmSync(dir, { recursive: true });
    console.log(`Restored ${changed.length} files and removed ${added.length}. Backup kept: ${backup}`);
    process.exit(0);
}

function load(path) {
    if (!planned.has(path)) {
        const raw = readFileSync(join(root, path), "utf8");
        planned.set(path, {
            bom: raw.startsWith("\uFEFF"),
            crlf: raw.includes("\r\n"),
            text: raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"),
        });
    }
    return planned.get(path);
}

// Whitespace-tolerant so that indentation differences do not matter.
const pattern = (anchor) =>
    new RegExp(anchor.trim().split(/\s+/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"), "g");

function find(path, anchor) {
    const matches = [...load(path).text.matchAll(pattern(anchor))];
    if (matches.length !== 1) {
        problems.push(`${path}: expected 1 match, found ${matches.length}: ${anchor.split("\n")[0]}`);
        return null;
    }
    return matches[0];
}

function splice(path, start, end, value) {
    const file = load(path);
    file.text = file.text.slice(0, start) + value + file.text.slice(end);
}

function replace(path, anchor, value) {
    const m = find(path, anchor);
    if (m) splice(path, m.index, m.index + m[0].length, value);
}
const after = (path, anchor, value) => {
    const m = find(path, anchor);
    if (m) splice(path, m.index + m[0].length, m.index + m[0].length, value);
};
// Replaces from the start anchor up to (not including) the end anchor.
function range(path, from, to, value) {
    const a = find(path, from);
    const b = find(path, to);
    if (!a || !b) return;
    if (b.index <= a.index) return problems.push(`${path}: anchors out of order`);
    splice(path, a.index, b.index, value);
}

// One signature per edit. An install counts only if every one of them is present.
const SIGNATURES = {
    [O + "state/assistant.state.ts"]: ["selectionId: Annotation<string | null>()", "menu?: {"],
    [O + "assistant.orchestrator.ts"]: ["selectionId?: string | null;", "selectionId: request.selectionId ?? null,"],
    [O + "graphs/assistant.graph.ts"]: ["storefront/nodes.js", '.addNode("present"', '.addEdge(START, "storefront")', '.addEdge("present", END)'],
    [O + "nodes/response.node.ts"]: ["PASSWORD POLICY (overrides any other source):"],
    [O + "nodes/greeting.node.ts"]: ["PASSWORD POLICY (overrides any other source):"],
    "src/whatsapp/handlers/message.handler.ts": ["storefront/whatsapp.js", '| "poll";', "readPollSelection(message, socket.user)"],
    "src/whatsapp/connection/connection.manager.ts": ["storefront/whatsapp.js", "selectionId: message.interaction?.id ?? null,", "await deliverResponse("],
};
const lf = (file) => readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const names = readdirSync(payload);
const found = Object.entries(SIGNATURES).flatMap(([path, list]) => list.map((s) => lf(join(root, path)).includes(s)));
const folder = join(root, "src/storefront");

if (existsSync(folder) || found.some(Boolean)) {
    const complete = found.every(Boolean) && names.every((name) =>
        existsSync(join(folder, name)) && lf(join(folder, name)) === lf(join(payload, name)));
    if (complete) {
        console.log("Verified: the complete storefront is already installed. No source files changed.");
        process.exit(0);
    }
    console.error("ABORTED: a partial or different storefront install exists. Nothing was changed.\n" +
        "Restore it first with -RestoreFrom <backup folder>.");
    process.exit(1);
}

const STATE = O + "state/assistant.state.ts";
replace(STATE, "export interface AssistantResponse {",
    `export interface AssistantResponse {
    cards?: { text: string; imageUrl: string | null }[];
    menu?: { title: string; options: { id: string; title: string }[] } | null;`);
after(STATE, "userMessage: Annotation<string>(),", `

    selectionId: Annotation<string | null>(),`);

const ORCH = O + "assistant.orchestrator.ts";
after(ORCH, "customerId?: string | null;", `
    selectionId?: string | null;`);
after(ORCH, "userMessage: message,", `
            selectionId: request.selectionId ?? null,`);

const GRAPH = O + "graphs/assistant.graph.ts";
after(GRAPH, `import { responseNode } from "../nodes/response.node.js";`, `
import { storefrontNode, presentNode } from "../../../storefront/nodes.js";`);
after(GRAPH, "// Register nodes", `
    .addNode("storefront", (state) => storefrontNode.execute(state))
    .addNode("present", (state) => presentNode.execute(state))`);
range(GRAPH, "// Initial flow", ".compile();", `// Menus, selections and policy answers are resolved before any LLM call
    .addEdge(START, "storefront")
    .addConditionalEdges(
        "storefront",
        (state) => state.response ? "present" : "classify_intent",
        { present: "present", classify_intent: "classify_intent" }
    )
    .addEdge("classify_intent", "router")

    // Route by extracted intent
    .addConditionalEdges(
        "router",
        (state) => state.route ?? "fallback",
        {
            catalog: "catalog",
            template_details: "template_details",
            subscription: "subscription",
            knowledge: "knowledge",
            greeting: "greeting",
            fallback: "fallback",
        }
    )

    .addEdge("catalog", "present")
    .addEdge("template_details", "present")
    .addEdge("subscription", "present")
    .addEdge("knowledge", "generate_response")
    .addEdge("generate_response", "present")
    .addEdge("greeting", "present")
    .addEdge("fallback", "present")
    .addEdge("present", END)

    `);

const POLICY = `PASSWORD POLICY (overrides any other source):
- RiwaInvite does not offer password recovery. Passwords cannot be recovered or reset.
- Never give reset steps, links or emails. Direct the customer to the official RiwaInvite WhatsApp channel.
- All prices are in Pakistani Rupees, written as PKR. Never use any other currency.

`;
replace(O + "nodes/response.node.ts", "VERIFIED RIWAINVITE POLICIES:", POLICY + "VERIFIED RIWAINVITE POLICIES:");
replace(O + "nodes/greeting.node.ts", "BEHAVIOR RULES:", POLICY + "BEHAVIOR RULES:");

const HANDLER = "src/whatsapp/handlers/message.handler.ts";
replace(HANDLER, `| "native_flow";`, `| "native_flow"
    | "poll";`);
replace(HANDLER, "const interaction = extractInteraction(message);",
    `const interaction =
        extractInteraction(message) ?? readPollSelection(message, socket.user);`);
after(HANDLER, `} from "@whiskeysockets/baileys";`, `

import { readPollSelection } from "../../storefront/whatsapp.js";`);

const MANAGER = "src/whatsapp/connection/connection.manager.ts";
range(MANAGER, "import { whatsappMessagingService,", "import { registerWhatsAppConnectionHandler,",
    `import {
    deliverResponse,
    inOrder,
} from "../../storefront/whatsapp.js";

`);
range(MANAGER, "import type { WhatsAppMedia, }", "const DEFAULT_CONFIG:", "");
range(MANAGER, "const MAX_MEDIA_PER_RESPONSE", "export class WhatsAppConnectionManager", "");
range(MANAGER, "private async handleIncomingMessage(", "private onQrReceived?:",
    `private async handleIncomingMessage(
        message: WhatsAppIncomingMessage,
    ): Promise<void> {
        await inOrder(message.sender, async () => {
            try {
                console.log(\`[Assistant] Processing message: \${message.messageId}\`);

                const result = await assistantOrchestrator.processMessage({
                    message: message.text || message.interaction?.title || "menu",
                    whatsappUserId: message.sender,
                    customerId: null,
                    selectionId: message.interaction?.id ?? null,
                });

                if (!result.response || !this.socket) {
                    console.warn(\`[Assistant] No reply sent for \${message.messageId}.\`);
                    return;
                }

                await deliverResponse(this.socket, message.remoteJid, result.response);

                console.log(\`[Assistant] Reply sent for \${message.messageId}.\`);
            } catch (error) {
                console.error(
                    \`[Assistant] Message processing failed for \${message.messageId}:\`,
                    error,
                );
            }
        });
    }

    `);

if (problems.length) {
    console.error("PATCH ABORTED. Nothing was changed.\n- " + problems.join("\n- "));
    process.exit(1);
}

const backup = join(root, "..", "whatsapp-assistant-backups", new Date().toISOString().replace(/[:.]/g, "-"));
for (const path of planned.keys()) {
    mkdirSync(dirname(join(backup, path)), { recursive: true });
    copyFileSync(join(root, path), join(backup, path));
}
writeFileSync(join(backup, "journal.json"), JSON.stringify({
    changed: [...planned.keys()],
    added: names.map((name) => "src/storefront/" + name),
}));
if (journal) writeFileSync(journal, backup);
console.log("Backup:", backup);

for (const [path, file] of planned) {
    const text = file.crlf ? file.text.replace(/\n/g, "\r\n") : file.text;
    writeFileSync(join(root, path), (file.bom ? "\uFEFF" : "") + text);
    console.log("updated", path);
}
mkdirSync(folder, { recursive: true });
for (const name of names) {
    copyFileSync(join(payload, name), join(folder, name));
    console.log("added   src/storefront/" + name);
}
for (const [path, list] of Object.entries(SIGNATURES)) {
    if (!list.every((s) => lf(join(root, path)).includes(s))) {
        console.error("Verification failed after writing:", path);
        process.exit(1);
    }
}
'@

Save (Join-Path $work 'probe.mjs') @'
// Checks the INSTALLED Baileys for every poll API the storefront relies on. Sends nothing.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createCipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import * as baileys from "@whiskeysockets/baileys";

const root = process.argv[2];
const read = (path) => readFileSync(join(root, path), "utf8");
const declared = JSON.parse(read("package.json")).dependencies?.["@whiskeysockets/baileys"];
const version = JSON.parse(read("node_modules/@whiskeysockets/baileys/package.json")).version;
console.log(`Baileys declared "${declared}", installed ${version}`);
assert.ok(declared, "Baileys is not listed in package.json dependencies");
assert.match(version, /^(6\.7\.|7\.)/, "Only Baileys 6.7.x and 7.x are supported");

const v = version.replace(/[.+]/g, "\\$&");
const lock = read("pnpm-lock.yaml");
assert.ok(
    new RegExp(`@whiskeysockets/baileys@${v}|@whiskeysockets/baileys'?:\\s+specifier:[^\\n]*\\s+version: ${v}`).test(lock),
    `pnpm-lock.yaml does not record the installed version ${version}`,
);

const { generateWAMessage, decryptPollVote, jidNormalizedUser, normalizeMessageContent, proto } = baileys;
for (const fn of [generateWAMessage, decryptPollVote, jidNormalizedUser, normalizeMessageContent]) {
    assert.equal(typeof fn, "function", "A required Baileys export is missing");
}

const me = "920000000000@s.whatsapp.net", voter = "920000000001@s.whatsapp.net";
const sent = await generateWAMessage(voter, { poll: { name: "t", values: ["a", "b"], selectableCount: 1 } }, { userJid: me });
const secret = sent.message?.messageContextInfo?.messageSecret;
assert.equal(secret?.length, 32, "Sent poll has no message secret");

const id = sent.key.id, hash = createHash("sha256").update("b").digest();
const k0 = createHmac("sha256", Buffer.alloc(32)).update(secret).digest();
const key = createHmac("sha256", k0).update(Buffer.concat(
    [Buffer.from(id), Buffer.from(me), Buffer.from(voter), Buffer.from("Poll Vote"), Buffer.from([1])])).digest();
const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key, iv);
cipher.setAAD(Buffer.from(`${id}\u0000${voter}`));
const encPayload = Buffer.concat([
    cipher.update(proto.Message.PollVoteMessage.encode({ selectedOptions: [hash] }).finish()), cipher.final(), cipher.getAuthTag()]);
const vote = decryptPollVote({ encPayload, encIv: iv }, { pollCreatorJid: me, pollMsgId: id, pollEncKey: secret, voterJid: voter });
assert.equal(Buffer.from(vote.selectedOptions[0]).toString("hex"), hash.toString("hex"));
console.log("Poll creation, message secret and vote decryption: OK (offline)");
'@

function Stage($name, [scriptblock]$command) {
    Write-Host "`n=== $name ===" -ForegroundColor Cyan
    $global:LASTEXITCODE = 1
    & $command
    if ($LASTEXITCODE -ne 0) { throw "$name FAILED (exit code $LASTEXITCODE)" }
    Write-Host "$name succeeded" -ForegroundColor Green
}

$patcher = Join-Path $work 'patch.mjs'
$journal = Join-Path $work 'backup.txt'
if ($RestoreFrom) {
    Stage 'Restore source' { node $patcher --restore (Resolve-Path $RestoreFrom).Path $root }
    Write-Host 'dist and the Docker image were not rebuilt.'
    return
}

# Preflight: patch a COPY of your real source inside the project (so node_modules resolves).
$check = Join-Path $root '.riwa-check'
if (Test-Path $check) { throw "Remove the leftover folder first: $check" }
$copy = Join-Path $check 'app'
try {
    New-Item -ItemType Directory -Path $copy | Out-Null
    Copy-Item (Join-Path $root 'src') $copy -Recurse
    Copy-Item (Join-Path $root 'package.json') $copy
    Copy-Item (Join-Path $root 'tsconfig*.json') $copy
    Copy-Item (Join-Path $work 'probe.mjs') $copy
    Stage 'Preflight: installed Baileys' { node (Join-Path $copy 'probe.mjs') $root }
    Stage 'Preflight: patch a copy of your source' { node $patcher $payload $copy }
    Stage 'Preflight: type-check the patched copy' { pnpm exec tsc --noEmit -p (Join-Path $copy 'tsconfig.json') }
}
finally {
    # Also discards the throwaway backup made while patching the copy.
    Remove-Item $check -Recurse -Force -ErrorAction SilentlyContinue
}
if ($CheckOnly) {
    Write-Host "`nCHECK PASSED. Your source, dist and Docker image were not changed." -ForegroundColor Green
    return
}

$dist = Join-Path $root 'dist'
$hadDist = Test-Path $dist
if ($hadDist) { Copy-Item $dist (Join-Path $work 'dist') -Recurse }
$ok = $false
try {
    Stage 'Apply source changes' { node $patcher $payload $root $journal }
    Stage 'TypeScript check' { pnpm exec tsc --noEmit }
    Stage 'Build dist' { pnpm build }
    Stage 'Docker image build' { docker compose build }
    $ok = $true
}
finally {
    # Runs on failure and on Ctrl+C.
    if (-not $ok -and (Test-Path $journal)) {
        $backup = (Get-Content $journal -Raw).Trim()
        node $patcher --restore $backup $root
        if ($LASTEXITCODE -ne 0) { Write-Host "RESTORE FAILED. Restore by hand from $backup" -ForegroundColor Red }
        if (Test-Path $dist) { Remove-Item $dist -Recurse -Force }
        if ($hadDist) { Copy-Item (Join-Path $work 'dist') $dist -Recurse }
        Write-Host 'Source and dist returned to their previous state.' -ForegroundColor Yellow
    }
}
Remove-Item $work -Recurse -Force
Write-Host "`nAll stages succeeded. No containers were started, stopped or recreated." -ForegroundColor Green