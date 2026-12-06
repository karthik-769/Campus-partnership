import mongoose from "mongoose";

const placementMetricSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, index: true },
    academicYear: { type: String, required: true, trim: true },
    branch: { type: String, required: true, trim: true },
    eligibleCount: { type: Number, min: 0, default: null },
    placedCount: { type: Number, min: 0, default: null },
    placementRate: { type: Number, min: 0, max: 100, default: null },
    recruiterNames: [{ type: String, trim: true }],
    packageMetrics: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    sourceUrl: { type: String, default: null, trim: true },
    retrievedAt: { type: Date, default: null },
    confidence: { type: String, enum: ["high", "medium", "low", "unknown"], default: "unknown" },
    verificationStatus: {
      type: String,
      enum: ["verified", "unverified", "stale", "conflicting", "unknown"],
      default: "unknown"
    },
    dataOrigin: {
      type: String,
      enum: ["public_source", "user_provided", "synthetic_demo"],
      default: "synthetic_demo"
    }
  },
  { timestamps: true }
);

placementMetricSchema.index({ collegeId: 1, academicYear: 1, branch: 1 }, { unique: true });

export default mongoose.model("PlacementMetric", placementMetricSchema);
