function requiredEnv(name) {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error(`${name} is not configured.`);
    }
    return value;
}
export function getN8NConfig() {
    const webhookUrl = requiredEnv("N8N_INBOUND_WEBHOOK_URL");
    const webhookSecret = requiredEnv("N8N_WEBHOOK_SECRET");
    let parsedUrl;
    try {
        parsedUrl = new URL(webhookUrl);
    }
    catch {
        throw new Error("N8N_INBOUND_WEBHOOK_URL must be a valid URL.");
    }
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("n8n webhook URL must use HTTP or HTTPS.");
    }
    return {
        webhookUrl,
        webhookSecret,
        timeoutMs: 10_000,
    };
}
//# sourceMappingURL=n8n.config.js.map