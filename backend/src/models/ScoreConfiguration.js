import mongoose from "mongoose";

const scoreConfigurationSchema = new mongoose.Schema({
  key: { type: String, default: "default", unique: true },
  weights: { type: mongoose.Schema.Types.Mixed, required: true },
  updatedBy: { type: String, default: "admin" }
}, { timestamps: true });

export default mongoose.model("ScoreConfiguration", scoreConfigurationSchema);
