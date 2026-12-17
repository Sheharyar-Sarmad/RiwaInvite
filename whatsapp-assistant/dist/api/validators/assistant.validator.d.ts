export interface AssistantMessageBody {
    message: string;
    whatsappUserId: string;
    customerId?: string | null;
}
export declare function validateAssistantMessageBody(body: unknown): string | null;
