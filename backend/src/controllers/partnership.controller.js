import mongoose from "mongoose";
import College from "../models/College.js";
import OutreachMessage from "../models/OutreachMessage.js";
import Partnership from "../models/Partnership.js";
import Proposal from "../models/Proposal.js";
import { suggestFollowUp } from "../services/followUp.service.js";
import { validatePartnershipActivity } from "../utils/partnershipActivityPolicy.js";

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export const getPartnership = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const item = await Partnership.findOne({ collegeId: req.params.collegeId }).populate("proposalHistory", "title version status").lean();
  const [outreach, hasProposal] = await Promise.all([
    OutreachMessage.findOne({ collegeId: req.params.collegeId, channel: "email", archivedAt: null }).sort({ createdAt: -1 }).lean(),
    Proposal.exists({ collegeId: req.params.collegeId })
  ]);
  res.json({ item, suggestion: suggestFollowUp({ status: item?.status, outreach, hasProposal: Boolean(hasProposal) }) });
});

export const upsertPartnership = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const college = await College.exists({ _id: req.params.collegeId });
  if (!college) return res.status(404).json({ error: "College not found" });
  const permitted = ["status", "owner", "notes", "nextAction", "lastContactDate", "nextFollowUpDate"];
  const invalid = Object.keys(req.body).filter((key) => !permitted.includes(key));
  if (invalid.length) return res.status(400).json({ error: "Unsupported partnership fields", details: invalid });

  const item = await Partnership.findOneAndUpdate(
    { collegeId: req.params.collegeId },
    { $set: { ...req.body, collegeId: req.params.collegeId } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate("proposalHistory", "title version status");
  res.status(200).json(item);
});

export const addPartnershipActivity = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  if (!await College.exists({ _id: req.params.collegeId })) return res.status(404).json({ error: "College not found" });
  const { summary, occurredAt } = req.body;
  const channel = req.body.channel || "note";
  const validationError = validatePartnershipActivity(req.body);
  if (validationError) return res.status(400).json({ error: validationError });
  const parsedDate = occurredAt ? new Date(occurredAt) : new Date();
  const item = await Partnership.findOneAndUpdate(
    { collegeId: req.params.collegeId },
    { $setOnInsert: { collegeId: req.params.collegeId, status: "identified" }, $push: { communicationHistory: { channel, type: "manual_outcome", summary: summary.trim(), occurredAt: parsedDate, createdBy: req.admin?.email || "admin", archivedAt: null } } },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
  );
  res.status(201).json({ activity: item.communicationHistory.at(-1), partnership: item });
});

export const listPartnerships = asyncRoute(async (_req, res) => {
  const items = await Partnership.find().populate("collegeId", "name city state").sort({ nextFollowUpDate: 1 }).lean();
  res.json({ items });
});
