import mongoose from "mongoose";

const opportunityScoreSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, index: true },
    analysisId: { type: mongoose.Schema.Types.ObjectId, ref: "CollegeAnalysis", required: true },
    factors: { type: [mongoose.Schema.Types.Mixed], required: true },
    score: { type: Number, default: null },
    provisionalScore: { type: Number, default: null },
    displayScore: { type: Number, default: null },
    category: { type: String, required: true },
    status: { type: String, enum: ["complete", "provisional"], required: true },
    dataCoverage: { type: Number, required: true },
    scoringVersion: { type: String, required: true },
    weights: { type: mongoose.Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);

export default mongoose.model("OpportunityScore", opportunityScoreSchema);
