import { n8nClient } from "./n8n.client.js";
export class N8NEventService {
    async customerLeadCreated(payload) {
        return n8nClient.sendEvent("customer.lead.created", payload);
    }
    async orderCreated(payload) {
        return n8nClient.sendEvent("order.created", payload);
    }
    async paymentConfirmed(payload) {
        return n8nClient.sendEvent("payment.confirmed", payload);
    }
    async appointmentRequested(payload) {
        return n8nClient.sendEvent("appointment.requested", payload);
    }
    async humanHandoffRequested(payload) {
        return n8nClient.sendEvent("human.handoff.requested", payload);
    }
}
export const n8nEvents = new N8NEventService();
//# sourceMappingURL=n8n.events.js.map