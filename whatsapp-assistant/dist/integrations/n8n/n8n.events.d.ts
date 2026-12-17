import type { N8NDeliveryResult, N8NEventPayloadMap } from "./n8n.types.js";
export declare class N8NEventService {
    customerLeadCreated(payload: N8NEventPayloadMap["customer.lead.created"]): Promise<N8NDeliveryResult>;
    orderCreated(payload: N8NEventPayloadMap["order.created"]): Promise<N8NDeliveryResult>;
    paymentConfirmed(payload: N8NEventPayloadMap["payment.confirmed"]): Promise<N8NDeliveryResult>;
    appointmentRequested(payload: N8NEventPayloadMap["appointment.requested"]): Promise<N8NDeliveryResult>;
    humanHandoffRequested(payload: N8NEventPayloadMap["human.handoff.requested"]): Promise<N8NDeliveryResult>;
}
export declare const n8nEvents: N8NEventService;
