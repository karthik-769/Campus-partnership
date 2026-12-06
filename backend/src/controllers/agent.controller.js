import mongoose from "mongoose";
import AgentRun from "../models/AgentRun.js";
import College from "../models/College.js";
import OutreachMessage from "../models/OutreachMessage.js";
import { executeRun, newSteps } from "../services/agent.service.js";
import { parseAgentRequest } from "../utils/agentRequest.js";

let busy = false;

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export const startRun = asyncRoute(async (req, res) => {
  const request = String(req.body.request || "").trim();
  if (!request) return res.status(400).json({ error: "Describe which colleges you want the agent to find" });
  if (request.length > 300) return res.status(400).json({ error: "Keep the request under 300 characters" });
  if (busy) return res.status(409).json({ error: "An agent run is already in progress" });
  busy = true;
  try {
    const [cities, districts, states] = await Promise.all(["city", "district", "state"].map((field) => College.distinct(field)));
    const criteria = parseAgentRequest(request, { cities, districts, states });
    if (criteria.unknownPlace) {
      busy = false;
      return res.status(422).json({ error: `No saved colleges are in "${criteria.unknownPlace}". Known cities: ${cities.filter(Boolean).join(", ") || "none"}.` });
    }
    const run = await AgentRun.create({ request, criteria, steps: newSteps(), createdBy: req.admin.email });
    res.status(202).json(run);
    executeRun(run, { reuse: req.body.reuse !== false }).finally(() => { busy = false; });
  } catch (error) {
    busy = false;
    throw error;
  }
});

// Attach the current approval state of each email so the run view never shows a stale one.
export const getRun = asyncRoute(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid run id" });
  const run = await AgentRun.findById(req.params.id).lean();
  if (!run) return res.status(404).json({ error: "Agent run not found" });
  const messages = await OutreachMessage.find({ _id: { $in: run.results.map((result) => result.outreachId).filter(Boolean) } }).lean();
  run.results = run.results.map((result) => ({ ...result, outreach: messages.find((message) => String(message._id) === result.outreachId) || null }));
  res.json(run);
});

export const listRuns = asyncRoute(async (_req, res) => {
  const items = await AgentRun.find().sort({ createdAt: -1 }).limit(10).select("request status createdAt finishedAt").lean();
  res.json({ items });
});
