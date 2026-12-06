import mongoose from "mongoose";

const trainingProgramSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    skills: [{ type: String, trim: true }],
    targetBranches: [{ type: String, trim: true }],
    targetAudience: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    deliveryMode: { type: String, required: true, trim: true },
    expectedOutcomes: [{ type: String, trim: true }],
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    dataOrigin: { type: String, enum: ["configured", "synthetic_demo"], default: "configured" }
  },
  { timestamps: true }
);

export default mongoose.model("TrainingProgram", trainingProgramSchema);
