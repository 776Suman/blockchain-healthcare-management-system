import AccessLog from "../models/accessLogModel.js";
import Patient from "../models/patientModel.js";
import Doctor from "../models/doctorModel.js";
import contract from "../utils/contract.js";

// BLOCKCHAIN CONSENT

export const giveConsent = async (req, res) => {
  try {
    const { patient, doctor } = req.body;

    const tx = await contract.giveConsent(patient, doctor);
    await tx.wait();

    await AccessLog.create({
      doctorAddress: doctor,
      patientAddress: patient,
      action: "GRANTED"
    });

    res.json({ message: "Consent granted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to grant consent" });
  }
};

export const revokeConsent = async (req, res) => {
  try {
    const { patient } = req.body;

    const tx = await contract.revokeConsent(patient);
    await tx.wait();

    await AccessLog.create({
      doctorAddress: "N/A",
      patientAddress: patient,
      action: "REVOKED"
    });

    res.json({ message: "Consent revoked successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to revoke consent" });
  }
};

// LOGGING & DASHBOARDS

export const logAccess = async (req, res) => {
  try {
    const { doctorAddress, patientAddress, action } = req.body;

    const log = await AccessLog.create({
      doctorAddress,
      patientAddress,
      action
    });

    res.json(log);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to log access" });
  }
};

export const getLogs = async (req, res) => {
  try {
    const logs = await AccessLog.find().sort({ timestamp: -1 });
    res.json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch logs" });
  }
};

export const getDoctorDashboard = async (req, res) => {
  try {
    const { doctorAddress } = req.params;
    const logs = await AccessLog.find({ doctorAddress }).sort({ timestamp: -1 });
    res.json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch doctor dashboard" });
  }
};

export const getPatientDashboard = async (req, res) => {
  try {
    const { patientAddress } = req.params;
    const logs = await AccessLog.find({ patientAddress }).sort({ timestamp: -1 });
    res.json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch patient dashboard" });
  }
};
