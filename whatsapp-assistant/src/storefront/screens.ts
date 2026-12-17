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

export async function categoryPage(categoryId: string, page = 0, requestedCount?: number): Promise<AssistantResponse> {
    const category = (await catalogRepository.getPublishedCategories())
        .find((item) => item.id === categoryId);

    if (!category) {
        return categories();
    }

    // Fetch one extra row to learn whether another page exists.
    const pageSize = requestedCount ?? TEMPLATES_PER_PAGE;
    const rows = await storefrontRepository.listByCategory(
        categoryId,
        page * pageSize,
        pageSize + 1,
    );
    const shown = rows.slice(0, pageSize);

    if (shown.length === 0) {
        return categories();
    }

    const cards = shown.map((template) => templateCard(template));
    const image = page === 0 && requestedCount === undefined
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
