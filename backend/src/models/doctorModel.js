import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema({
  walletAddress: { type: String, required: true, unique: true },
  name: String,
  specialization: String,
  hospital: String,
  email: String,
  createdAt: { type: Date, default: Date.now }
});

const Doctor = mongoose.model("Doctor", doctorSchema);
export default Doctor;
