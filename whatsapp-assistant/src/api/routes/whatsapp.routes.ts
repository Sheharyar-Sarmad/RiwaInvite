
import { Router } from "express";

import {
  getWhatsAppStatus,
  connectWhatsApp,
  disconnectWhatsApp,
} from "../controllers/whatsapp.controller.js";

const router: Router = Router();

router.get("/status", getWhatsAppStatus);

router.post("/connect", connectWhatsApp);

router.post("/disconnect", disconnectWhatsApp);

export default router;
