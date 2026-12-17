
export interface ApplicationEventMap {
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

    "whatsapp.message.received": {
        messageId: string;
        remoteJid: string;
        sender: string;
        text: string;
        timestamp: number | null;
    };

    "whatsapp.connection.updated": {
        status: "connected" | "disconnected" | "logged_out" | "stopped";
        error?: string;
    };
}

export type ApplicationEventName = keyof ApplicationEventMap;

export interface ApplicationEvent<
    T extends ApplicationEventName = ApplicationEventName,
> {
    id: string;
    name: T;
    occurredAt: string;
    payload: ApplicationEventMap[T];
}

export type ApplicationEventHandler<
    T extends ApplicationEventName,
> = (
    event: ApplicationEvent<T>,
) => void | Promise<void>;
