import mongoose from "mongoose";

const partnershipSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ["identified", "researching", "recommended", "proposal_drafted", "contacted", "response_received", "meeting_scheduled", "negotiation", "partnership_approved", "rejected", "on_hold"],
      default: "identified"
    },
    owner: { type: String, default: "", trim: true },
    notes: { type: String, default: "" },
    nextAction: { type: String, default: "", trim: true },
    lastContactDate: { type: Date, default: null },
    nextFollowUpDate: { type: Date, default: null },
    communicationHistory: [{
      channel: { type: String, enum: ["email", "call", "whatsapp", "meeting", "note"] },
      summary: { type: String, required: true },
      type: { type: String, default: "manual_outcome" },
      referenceId: { type: mongoose.Schema.Types.ObjectId, default: null },
      occurredAt: { type: Date, default: Date.now },
      createdBy: { type: String, default: "admin" },
      archivedAt: { type: Date, default: null }
    }],
    proposalHistory: [{ type: mongoose.Schema.Types.ObjectId, ref: "Proposal" }]
  },
  { timestamps: true }
);

export default mongoose.model("Partnership", partnershipSchema);
