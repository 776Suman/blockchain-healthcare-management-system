import mongoose from "mongoose";
const accessLogSchema = new mongoose.Schema({
  doctorAddress: { type: String, lowercase: true, default: "" },
  patientAddress: { type: String, required: true, lowercase: true },
  action: { type: String, enum: ["GRANTED", "REVOKED"], required: true },
  transactionHash: { type: String, required: true }
}, { timestamps: true });
export default mongoose.model("AccessLog", accessLogSchema);
