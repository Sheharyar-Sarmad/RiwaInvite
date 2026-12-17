export class WhatsAppConnectionState {
    snapshot = {
        status: "disconnected",
        reconnectAttempts: 0,
        lastConnectedAt: null,
        lastDisconnectedAt: null,
        lastError: null,
    };
    getStatus() {
        return this.snapshot.status;
    }
    getSnapshot() {
        return { ...this.snapshot };
    }
    setStatus(status) {
        this.snapshot.status = status;
        if (status === "connected") {
            this.snapshot.lastConnectedAt = new Date().toISOString();
            this.snapshot.reconnectAttempts = 0;
            this.snapshot.lastError = null;
        }
        if (status === "disconnected" || status === "logged_out") {
            this.snapshot.lastDisconnectedAt = new Date().toISOString();
        }
    }
    setReconnectAttempts(attempts) {
        this.snapshot.reconnectAttempts = attempts;
    }
    setError(error) {
        this.snapshot.lastError = error;
    }
    resetReconnectAttempts() {
        this.snapshot.reconnectAttempts = 0;
    }
}
export const whatsappConnectionState = new WhatsAppConnectionState();
//# sourceMappingURL=connection.state.js.map