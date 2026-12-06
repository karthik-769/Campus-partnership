import mongoose from "mongoose";
import College from "../models/College.js";
import CollegeAnalysis from "../models/CollegeAnalysis.js";
import { runCollegeAnalysis } from "../services/analysis.service.js";
import { recordPartnershipActivity } from "../services/partnershipActivity.js";

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export const analyzeCollege = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const college = await College.findById(req.params.collegeId).lean();
  if (!college) return res.status(404).json({ error: "College not found" });

  let saved;
  try {
    saved = await runCollegeAnalysis(college);
  } catch (error) {
    if (!error.status) throw error;
    return res.status(error.status).json({ error: "College analysis failed", details: error.message });
  }
  await recordPartnershipActivity(college._id, "analysis", "College analysis completed", { referenceId: saved._id, createdBy: req.admin.email, channel: "note" });
  res.status(201).json(saved);
});

export const listCollegeAnalyses = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const items = await CollegeAnalysis.find({ collegeId: req.params.collegeId }).sort({ createdAt: -1 }).lean();
  res.json({ items });
});
