import { ethers } from "ethers";
import { contract, provider, signerAddress } from "../utils/contract.js";
import AccessLog from "../models/accessLogModel.js";
import Patient from "../models/patientModel.js";
import Doctor from "../models/doctorModel.js";

const validAddress = (value) => typeof value === "string" && ethers.isAddress(value);
const badAddress = (res) => res.status(400).json({ error: "A valid patient and doctor address are required" });

export async function giveConsent(req, res) {
  const { patient, doctor } = req.body ?? {};
  if (!validAddress(patient) || !validAddress(doctor)) return badAddress(res);
  if (patient.toLowerCase() !== signerAddress.toLowerCase()) {
    return res.status(403).json({ error: "Configured backend signer must match patient address" });
  }
  try {
    const tx = await contract.giveConsent(doctor);
    const receipt = await tx.wait();
    await AccessLog.create({ patientAddress: patient, doctorAddress: doctor, action: "GRANTED", transactionHash: tx.hash });
    res.status(201).json({ message: "Consent granted", transactionHash: tx.hash, blockNumber: receipt.blockNumber });
  } catch (error) { console.error(error); res.status(502).json({ error: error.shortMessage || "Blockchain transaction failed" }); }
}

export async function revokeConsent(req, res) {
  const { patient } = req.body ?? {};
  if (!validAddress(patient)) return badAddress(res);
  if (patient.toLowerCase() !== signerAddress.toLowerCase()) return res.status(403).json({ error: "Configured backend signer must match patient address" });
  try {
    const tx = await contract.revokeConsent();
    const receipt = await tx.wait();
    await AccessLog.create({ patientAddress: patient, doctorAddress: "", action: "REVOKED", transactionHash: tx.hash });
    res.json({ message: "All consent revoked", transactionHash: tx.hash, blockNumber: receipt.blockNumber });
  } catch (error) { console.error(error); res.status(502).json({ error: error.shortMessage || "Blockchain transaction failed" }); }
}

export async function getConsentStatus(req, res) {
  const { patient } = req.params;
  const { doctor } = req.query;
  if (!validAddress(patient) || !validAddress(doctor)) return res.status(400).json({ error: "Valid patient and doctor query addresses are required" });
  try {
    const readContract = contract.connect(provider);
    const granted = await readContract.checkConsent(patient, { from: doctor });
    res.json({ patient, doctor, granted });
  } catch (error) { console.error(error); res.status(502).json({ error: "Unable to read consent from blockchain" }); }
}

export async function upsertPatient(req, res) {
  try { res.json(await Patient.findOneAndUpdate({ walletAddress: req.body.walletAddress.toLowerCase() }, req.body, { upsert: true, new: true, runValidators: true })); }
  catch (e) { res.status(400).json({ error: e.message }); }
}
export async function upsertDoctor(req, res) {
  try { res.json(await Doctor.findOneAndUpdate({ walletAddress: req.body.walletAddress.toLowerCase() }, req.body, { upsert: true, new: true, runValidators: true })); }
  catch (e) { res.status(400).json({ error: e.message }); }
}
export async function getPatientDashboard(req, res) {
  try { res.json(await AccessLog.find({ patientAddress: req.params.patientAddress.toLowerCase() }).sort({ createdAt: -1 }).limit(100)); }
  catch (e) { res.status(500).json({ error: e.message }); }
}
export async function getDoctorDashboard(req, res) {
  try { res.json(await AccessLog.find({ doctorAddress: req.params.doctorAddress.toLowerCase() }).sort({ createdAt: -1 }).limit(100)); }
  catch (e) { res.status(500).json({ error: e.message }); }
}
