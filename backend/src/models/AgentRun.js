import mongoose from "mongoose";

const agentRunSchema = new mongoose.Schema(
  {
    request: { type: String, required: true, trim: true },
    criteria: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ["running", "awaiting_approval", "completed_with_errors", "failed"], default: "running", index: true },
    steps: { type: [mongoose.Schema.Types.Mixed], default: [] },
    results: { type: [mongoose.Schema.Types.Mixed], default: [] },
    error: { type: String, default: null },
    createdBy: { type: String, default: "admin" },
    finishedAt: { type: Date, default: null }
  },
  { timestamps: true, minimize: false }
);

export default mongoose.model("AgentRun", agentRunSchema);
