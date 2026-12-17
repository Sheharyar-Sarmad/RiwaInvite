export function registerWhatsAppConnectionHandler(socket, callbacks) {
    socket.ev.on("connection.update", (update) => {
        if (update.qr) {
            callbacks.onQr(update.qr);
        }
        if (update.connection === "open") {
            callbacks.onOpen();
        }
        if (update.connection === "close") {
            callbacks.onClose(update.lastDisconnect?.error);
        }
    });
}
//# sourceMappingURL=connection.handler.js.map