import mongoose from "mongoose";

const proposalSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, index: true },
    analysisId: { type: mongoose.Schema.Types.ObjectId, ref: "CollegeAnalysis", required: true },
    scoreId: { type: mongoose.Schema.Types.ObjectId, ref: "OpportunityScore", default: null },
    title: { type: String, required: true, trim: true },
    sections: { type: mongoose.Schema.Types.Mixed, required: true },
    status: { type: String, enum: ["draft", "under_review", "approved", "rejected", "cancelled"], default: "draft" },
    version: { type: Number, default: 1 },
    versions: { type: [mongoose.Schema.Types.Mixed], default: [] },
    approvedBy: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    createdBy: { type: String, default: "admin" }
  },
  { timestamps: true }
);

export default mongoose.model("Proposal", proposalSchema);
