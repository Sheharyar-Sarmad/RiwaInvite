
export interface NormalizedCategories {
    categories: string[];
    eventType: string | null;
}

const CATEGORY_ALIASES: Record<string, string> = {
    nikah: "Nikah",
    nikkah: "Nikah",
    nikaah: "Nikah",

    mehndi: "Mehndi",
    mehendi: "Mehndi",
    mayun: "Mehndi",

    baraat: "Baraat",
    barat: "Baraat",
    barath: "Baraat",

    walima: "Walima",
    walimah: "Walima",
    waleema: "Walima",
    walimahh: "Walima",

    engagement: "Engagement",
    mangni: "Engagement",

    anniversary: "Anniversary",
    birthday: "Birthday",
    christmas: "Christmas",
    "baby shower": "Baby Shower",
};

const EVENT_EXPANSIONS: Record<string, string[]> = {
    wedding: [
        "Nikah",
        "Mehndi",
        "Baraat",
        "Walima",
        "Engagement",
    ],
    shaadi: [
        "Nikah",
        "Mehndi",
        "Baraat",
        "Walima",
        "Engagement",
    ],
    marriage: [
        "Nikah",
        "Mehndi",
        "Baraat",
        "Walima",
        "Engagement",
    ],
    "wedding ceremony": [
        "Nikah",
        "Mehndi",
        "Baraat",
        "Walima",
        "Engagement",
    ],
};

function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFKC")
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function unique(values: string[]): string[] {
    return [...new Set(values)];
}

class CategoryNormalizerService {
    normalizeCategory(value: string): string | null {
        const normalized = normalizeText(value);

        if (!normalized) {
            return null;
        }

        return CATEGORY_ALIASES[normalized] ?? null;
    }

    normalizeCategories(values: string[]): string[] {
        return unique(
            values
                .map((value) => this.normalizeCategory(value))
                .filter((value): value is string => value !== null),
        );
    }

    expandEvent(value: string | null): NormalizedCategories {
        if (!value) {
            return {
                categories: [],
                eventType: null,
            };
        }

        const normalized = normalizeText(value);
        const expansion = EVENT_EXPANSIONS[normalized];

        if (expansion) {
            return {
                categories: [...expansion],
                eventType: normalized,
            };
        }

        const category = this.normalizeCategory(normalized);

        return {
            categories: category ? [category] : [],
            eventType: category ? null : normalized,
        };
    }

    resolve(input: {
        category?: string | null;
        categories?: string[];
        eventType?: string | null;
        message?: string;
    }): NormalizedCategories {
        const explicitCategories = this.normalizeCategories([
            ...(input.categories ?? []),
            ...(input.category ? [input.category] : []),
        ]);

        const event = this.expandEvent(input.eventType ?? null);

        const combined = unique([
            ...explicitCategories,
            ...event.categories,
        ]);

        // If the customer explicitly names a category, preserve it.
        if (combined.length > 0) {
            return {
                categories: combined,
                eventType: event.eventType,
            };
        }

        // Detect broad wedding terminology in the original message.
        const message = normalizeText(input.message ?? "");

        for (const [phrase, categories] of Object.entries(EVENT_EXPANSIONS)) {
            if (
                message === phrase ||
                message.includes(`${phrase} `) ||
                message.includes(` ${phrase}`)
            ) {
                return {
                    categories: [...categories],
                    eventType: phrase,
                };
            }
        }

        // Detect known category spellings in the original message.
        const detected = Object.entries(CATEGORY_ALIASES)
            .filter(([alias]) => {
                return (
                    message === alias ||
                    message.includes(` ${alias} `) ||
                    message.startsWith(`${alias} `) ||
                    message.endsWith(` ${alias}`)
                );
            })
            .map(([, canonical]) => canonical);

        return {
            categories: unique(detected),
            eventType: null,
        };
    }
}

export const categoryNormalizerService =
    new CategoryNormalizerService();
