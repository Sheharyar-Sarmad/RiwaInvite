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
        .replace(/â‚¹\s*/g, "PKR ")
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
