import express from "express";
import {
  giveConsent,
  revokeConsent,
  logAccess,
  getLogs,
  getDoctorDashboard,
  getPatientDashboard
} from "../controllers/consentController.js";

const router = express.Router();

router.post("/give", giveConsent);
router.post("/revoke", revokeConsent);
router.post("/log", logAccess);
router.get("/logs", getLogs);
router.get("/doctor/:doctorAddress", getDoctorDashboard);
router.get("/patient/:patientAddress", getPatientDashboard);

export default router;
