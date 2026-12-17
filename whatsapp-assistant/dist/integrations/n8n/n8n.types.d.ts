export type N8NEventName = "customer.lead.created" | "order.created" | "payment.confirmed" | "appointment.requested" | "human.handoff.requested";
export interface N8NEventPayloadMap {
    "customer.lead.created": {
        customerId: string;
        name: string;
        phoneNumber: string;
        source: "whatsapp";
    };
    "order.created": {
        orderId: string;
        customerId: string;
        amount: number;
        currency: string;
        status: string;
    };
    "payment.confirmed": {
        paymentId: string;
        orderId: string;
        customerId: string;
        amount: number;
        currency: string;
    };
    "appointment.requested": {
        customerId: string;
        phoneNumber: string;
        requestedDate?: string;
        requestedTime?: string;
        notes?: string;
    };
    "human.handoff.requested": {
        customerId: string;
        phoneNumber: string;
        conversationId: string;
        reason: string;
        lastMessage?: string;
    };
}
export interface N8NEvent<T extends N8NEventName = N8NEventName> {
    id: string;
    event: T;
    timestamp: string;
    source: "riwainvite-whatsapp-assistant";
    payload: N8NEventPayloadMap[T];
}
export interface N8NWebhookResponse {
    success?: boolean;
    message?: string;
    [key: string]: unknown;
}
export interface N8NClientConfig {
    webhookUrl: string;
    webhookSecret: string;
    timeoutMs: number;
}
export interface N8NDeliveryResult {
    success: boolean;
    statusCode: number;
    response: N8NWebhookResponse | null;
}
