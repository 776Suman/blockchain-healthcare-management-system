import mongoose from "mongoose";

const patientSchema = new mongoose.Schema({
  walletAddress: { type: String, required: true, unique: true },
  name: String,
  age: Number,
  email: String,
  phone: String,
  createdAt: { type: Date, default: Date.now }
});

const Patient = mongoose.model("Patient", patientSchema);
export default Patient;
