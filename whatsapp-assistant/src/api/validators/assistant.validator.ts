export interface AssistantMessageBody {
  message: string;
  whatsappUserId: string;
  customerId?: string | null;
}

export function validateAssistantMessageBody(
  body: unknown,
): string | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Request body must be a valid JSON object.";
  }

  const data = body as Record<string, unknown>;

  if (
    typeof data.message !== "string" ||
    !data.message.trim()
  ) {
    return "Message is required.";
  }

  if (data.message.length > 5000) {
    return "Message cannot exceed 5000 characters.";
  }

  if (
    typeof data.whatsappUserId !== "string" ||
    !data.whatsappUserId.trim()
  ) {
    return "WhatsApp user ID is required.";
  }

  if (
    data.customerId !== undefined &&
    data.customerId !== null &&
    typeof data.customerId !== "string"
  ) {
    return "Customer ID must be a string or null.";
  }

  return null;
}