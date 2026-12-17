import { randomUUID } from "node:crypto";
import { getN8NConfig } from "./n8n.config.js";
export class N8NClient {
    async sendEvent(eventName, payload) {
        const config = getN8NConfig();
        const event = {
            id: randomUUID(),
            event: eventName,
            timestamp: new Date().toISOString(),
            source: "riwainvite-whatsapp-assistant",
            payload,
        };
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), config.timeoutMs);
        try {
            const response = await fetch(config.webhookUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-riwainvite-webhook-secret": config.webhookSecret,
                    "x-riwainvite-event-id": event.id,
                },
                body: JSON.stringify(event),
                signal: controller.signal,
            });
            const responseText = await response.text();
            let responseBody = null;
            if (responseText) {
                try {
                    const parsed = JSON.parse(responseText);
                    if (typeof parsed === "object" &&
                        parsed !== null &&
                        !Array.isArray(parsed)) {
                        responseBody = parsed;
                    }
                }
                catch {
                    responseBody = null;
                }
            }
            if (!response.ok) {
                throw new Error(`n8n webhook returned HTTP ${response.status}.`);
            }
            return {
                success: true,
                statusCode: response.status,
                response: responseBody,
            };
        }
        catch (error) {
            if (error instanceof Error && error.name === "AbortError") {
                throw new Error("n8n webhook request timed out.");
            }
            throw error;
        }
        finally {
            clearTimeout(timeout);
        }
    }
}
export const n8nClient = new N8NClient();
//# sourceMappingURL=n8n.client.js.map