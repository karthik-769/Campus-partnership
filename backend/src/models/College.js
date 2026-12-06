import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
  {
    sourceUrl: { type: String, default: null, trim: true },
    retrievedAt: { type: Date, default: null },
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
  { _id: false }
);

const fieldProvenanceSchema = new mongoose.Schema({
  sourceUrl: { type: String, default: null, trim: true },
  retrievedAt: { type: Date, default: null },
  verificationStatus: { type: String, enum: ["verified", "unverified", "stale", "conflicting", "unknown"], default: "unknown" },
  dataOrigin: { type: String, enum: ["public_source", "user_provided", "synthetic_demo", "unknown"], default: "unknown" }
}, { _id: false });

const collegeSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true, trim: true },
    name: { type: String, required: true, trim: true, index: true },
    institutionType: { type: String, default: "Engineering college", trim: true },
    website: { type: String, default: null, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    district: { type: String, default: null, trim: true, index: true },
    state: { type: String, required: true, trim: true, index: true },
    branches: [{ type: String, trim: true }],
    departments: [{ type: String, trim: true }],
    studentStrengthIndicators: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {}
    },
    fieldProvenance: { type: Map, of: fieldProvenanceSchema, default: {} },
    placementRequirements: [{ type: String, trim: true }],
    internshipRequirements: [{ type: String, trim: true }],
    trainingRequirements: [{ type: String, trim: true }],
    collaborationGoals: [{ type: String, trim: true }],
    contacts: [{
      name: { type: String, default: null, trim: true },
      designation: { type: String, default: null, trim: true },
      officialChannel: { type: String, default: null, trim: true },
      address: { type: String, default: null, trim: true },
      sourceUrl: { type: String, default: null, trim: true },
      verificationStatus: { type: String, default: "unknown", trim: true }
    }],
    source: { type: sourceSchema, default: () => ({}) },
    notes: { type: String, default: null, trim: true }
  },
  { timestamps: true }
);

export default mongoose.model("College", collegeSchema);
