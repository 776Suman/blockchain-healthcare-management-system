import mongoose from "mongoose";

const accessLogSchema = new mongoose.Schema({
  doctorAddress: String,
  patientAddress: String,
  action: String, // GRANTED, REVOKED, REQUESTED
  timestamp: { type: Date, default: Date.now }
});

const AccessLog = mongoose.model("AccessLog", accessLogSchema);
export default AccessLog;
