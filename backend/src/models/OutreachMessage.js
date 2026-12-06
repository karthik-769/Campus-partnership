import mongoose from "mongoose";

const outreachMessageSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: "College", required: true, index: true },
    proposalId: { type: mongoose.Schema.Types.ObjectId, ref: "Proposal", default: null },
    channel: { type: String, enum: ["email", "call", "whatsapp"], required: true },
    archivedAt: { type: Date, default: null, index: true },
    recipient: { type: String, default: null, trim: true },
    subject: { type: String, default: "", trim: true },
    body: { type: String, required: true },
    approvalState: { type: String, enum: ["draft", "approved", "rejected", "sent"], default: "draft" },
    approvedBy: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    rejectedBy: { type: String, default: null },
    rejectedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    errorMessage: { type: String, default: null }
  },
  { timestamps: true }
);

export default mongoose.model("OutreachMessage", outreachMessageSchema);
