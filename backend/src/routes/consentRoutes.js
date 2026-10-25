import express from "express";
import { giveConsent, revokeConsent } from "../controllers/consentController.js";

const router = express.Router();

router.post("/give", giveConsent);
router.post("/revoke", revokeConsent);

export default router;
