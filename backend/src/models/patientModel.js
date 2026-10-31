import mongoose from "mongoose";
const schema = new mongoose.Schema({ walletAddress: { type: String, required: true, unique: true, lowercase: true }, name: String, age: Number, email: String, phone: String }, { timestamps: true });
export default mongoose.model("Patient", schema);
