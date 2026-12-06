import mongoose from "mongoose";

const collegeAnalysisSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, index: true },
    analysis: { type: mongoose.Schema.Types.Mixed, required: true },
    scoreFactors: { type: [mongoose.Schema.Types.Mixed], default: [] },
    evidenceConfidence: { type: String, default: "unknown" },
    modelName: { type: String, required: true },
    promptVersion: { type: String, default: "v1" },
    status: { type: String, enum: ["completed", "failed"], default: "completed" }
  },
  { timestamps: true }
);

export default mongoose.model("CollegeAnalysis", collegeAnalysisSchema);
