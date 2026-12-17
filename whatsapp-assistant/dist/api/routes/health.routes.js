import { Router } from "express";
const router = Router();
router.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        service: "riwainvite-whatsapp-assistant",
        status: "healthy",
        timestamp: new Date().toISOString(),
    });
});
export default router;
//# sourceMappingURL=health.routes.js.map