import mongoose from "mongoose";

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, index: true },
  industry: { type: String, default: "", trim: true, index: true },
  location: { type: String, default: "", trim: true },
  website: { type: String, default: "", trim: true },
  description: { type: String, default: "" },
  relevantDepartments: [{ type: String, trim: true }],
  technologies: [{ type: String, trim: true }],
  services: [{ type: String, trim: true }],
  collaborationAreas: [{ type: String, trim: true }],
  contact: {
    name: { type: String, default: "", trim: true },
    designation: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    address: { type: String, default: "", trim: true }
  },
  sourceUrl: { type: String, default: "", trim: true },
  verificationStatus: { type: String, enum: ["verified", "unverified", "unknown"], default: "unverified" },
  dataOrigin: { type: String, enum: ["user_provided", "public_source", "synthetic_demo"], default: "user_provided" }
}, { timestamps: true });

companySchema.index({ name: "text", industry: "text", location: "text" });
export default mongoose.model("Company", companySchema);
