import mongoose from "mongoose";
const schema = new mongoose.Schema({ walletAddress: { type: String, required: true, unique: true, lowercase: true }, name: String, specialization: String, hospital: String, email: String }, { timestamps: true });
export default mongoose.model("Doctor", schema);
