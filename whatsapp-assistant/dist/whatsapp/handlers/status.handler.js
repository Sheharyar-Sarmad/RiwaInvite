export function registerWhatsAppStatusHandler(socket, config) {
    socket.ev.on("messages.update", (updates) => {
        for (const update of updates) {
            const remoteJid = update.key.remoteJid;
            const messageId = update.key.id;
            if (!remoteJid || !messageId) {
                continue;
            }
            const statusUpdate = {
                messageId,
                remoteJid,
                ...(update.update.status !== undefined
                    ? { status: update.update.status }
                    : {}),
            };
            void Promise.resolve(config.onStatusUpdate(statusUpdate)).catch((error) => {
                console.error("WhatsApp message status processing failed:", error);
            });
        }
    });
}
//# sourceMappingURL=status.handler.js.map