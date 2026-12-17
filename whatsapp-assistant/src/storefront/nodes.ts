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

    // Deterministic low-latency path for explicit "latest N category templates".
    // The category is still resolved against published database categories.
    const latestMatch = /^(?:show|view|see|get|send)?\s*(?:me\s*)?(?:the\s*)?(?:latest|newest|most recent)\s+(\d{1,2})\s+(.+?)\s+(?:templates?|designs?|invitations?)$/i.exec(message);
    if (latestMatch) {
        const requestedCount = Number(latestMatch[1]);
        if (requestedCount >= 1 && requestedCount <= 10) {
            const categoryId = await screens.findCategoryId(latestMatch[2]!);
            if (categoryId) return done(await screens.categoryPage(categoryId, 0, requestedCount));
        }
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
            if (!filtered && intent?.requestedCount == null && searched.length === 1) {
                const id = await screens.findCategoryId(searched[0]!);
                if (id) return screens.categoryPage(id);
            }

            if (!filtered && searched.length === 0 && !intent?.keywords.length) {
                return screens.categories();
            }

            if (found.length === 0) return failed("I couldn't find published templates matching those details.");

            const shown = found.slice(0, intent?.requestedCount ?? 5);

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
                media: state.intent?.mediaRequest === "images"
                    ? screens.extraMedia(template).filter((item) => item.type === "image")
                    : state.intent?.mediaRequest === "video"
                        ? screens.extraMedia(template).filter((item) => item.type === "video")
                        : state.intent?.mediaRequest === "all"
                            ? screens.extraMedia(template)
                            : [],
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
