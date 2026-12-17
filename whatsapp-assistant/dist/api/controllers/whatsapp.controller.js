import { whatsappConnectionManager, } from "../../whatsapp/connection/connection.manager.js";
export function getWhatsAppStatus(_req, res) {
    res.status(200).json({
        success: true,
        data: {
            status: whatsappConnectionManager.getStatus(),
            connected: whatsappConnectionManager.getStatus() === "connected",
            timestamp: new Date().toISOString(),
        },
    });
}
export async function connectWhatsApp(_req, res, next) {
    try {
        await whatsappConnectionManager.start();
        res.status(202).json({
            success: true,
            message: "WhatsApp connection initialization started.",
            status: whatsappConnectionManager.getStatus(),
            instructions: "Check the server terminal for the WhatsApp pairing QR code.",
        });
    }
    catch (error) {
        next(error);
    }
}
export async function disconnectWhatsApp(_req, res, next) {
    try {
        await whatsappConnectionManager.stop();
        res.status(200).json({
            success: true,
            message: "WhatsApp disconnected successfully.",
            status: whatsappConnectionManager.getStatus(),
        });
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=whatsapp.controller.js.map