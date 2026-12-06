import mongoose from "mongoose";
import College from "../models/College.js";
import CollegeAnalysis from "../models/CollegeAnalysis.js";
import OpportunityScore from "../models/OpportunityScore.js";
import { saveScore } from "../services/analysis.service.js";

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export const calculateScore = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const college = await College.exists({ _id: req.params.collegeId });
  if (!college) return res.status(404).json({ error: "College not found" });

  const analysis = req.body.analysisId
    ? await CollegeAnalysis.findOne({ _id: req.body.analysisId, collegeId: req.params.collegeId }).lean()
    : await CollegeAnalysis.findOne({ collegeId: req.params.collegeId }).sort({ createdAt: -1 }).lean();

  if (!analysis) return res.status(404).json({ error: "Run an AI analysis before calculating a score" });

  let saved;
  try {
    saved = await saveScore(req.params.collegeId, analysis);
  } catch (error) {
    if (!/factor|Rating|weight/i.test(error.message)) throw error;
    return res.status(422).json({ error: "Score calculation failed", details: error.message });
  }
  res.status(201).json(saved);
});

export const listScores = asyncRoute(async (req, res) => {
  if (!validId(req.params.collegeId)) return res.status(400).json({ error: "Invalid college id" });
  const items = await OpportunityScore.find({ collegeId: req.params.collegeId }).sort({ createdAt: -1 }).lean();
  res.json({ items });
});
