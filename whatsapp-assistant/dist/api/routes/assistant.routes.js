import { Router } from "express";
import { sendAssistantMessage, } from "../controllers/assistant.controller.js";
import { validateAssistantRequest, } from "../middlewares/validation.middleware.js";
const router = Router();
router.post("/messages", validateAssistantRequest, sendAssistantMessage);
export default router;
//# sourceMappingURL=assistant.routes.js.map