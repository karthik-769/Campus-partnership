import ScoreConfiguration from "../models/ScoreConfiguration.js";
import { DEFAULT_SCORE_WEIGHTS, validateScoreWeights } from "../services/opportunityScoringService.js";

export async function getScoringSettings(_req, res, next) {
  try {
    const saved = await ScoreConfiguration.findOne({ key: "default" }).lean();
    res.json({ weights: saved?.weights || DEFAULT_SCORE_WEIGHTS, updatedAt: saved?.updatedAt || null });
  } catch (error) { next(error); }
}

export async function updateScoringSettings(req, res, next) {
  try {
    const weights = validateScoreWeights(req.body.weights);
    const saved = await ScoreConfiguration.findOneAndUpdate(
      { key: "default" },
      { $set: { weights, updatedBy: req.admin?.email || "admin" } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();
    res.json({ weights: saved.weights, updatedAt: saved.updatedAt });
  } catch (error) {
    if (error.message?.includes("weights") || error.message?.includes("Weight") || error.message?.includes("total 100")) {
      return res.status(400).json({ error: "Invalid scoring configuration", details: error.message });
    }
    next(error);
  }
}
