import CollegeAnalysis from "../models/CollegeAnalysis.js";
import OpportunityScore from "../models/OpportunityScore.js";
import PlacementMetric from "../models/PlacementMetric.js";
import ScoreConfiguration from "../models/ScoreConfiguration.js";
import TrainingProgram from "../models/TrainingProgram.js";
import { env } from "../config/env.js";
import { calculateOpportunityScore, DEFAULT_SCORE_WEIGHTS } from "./opportunityScoringService.js";

async function callAiService(payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 295000);
  try {
    const response = await fetch(`${env.aiServiceUrl}/analyze/college`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(typeof body.detail === "object" ? JSON.stringify(body.detail) : body.detail || "AI service returned an error");
      error.status = response.status;
      throw error;
    }
    return body;
  } catch (error) {
    if (error.name === "AbortError") { error.status = 504; error.message = "AI analysis timed out"; }
    else if (!error.status) { error.status = 503; error.message = "AI service is not reachable. Start FastAPI, and check Gemini or Ollama."; }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function runCollegeAnalysis(college) {
  const [placementMetrics, trainingPrograms] = await Promise.all([
    PlacementMetric.find({ collegeId: college._id }).lean(),
    TrainingProgram.find({ status: "active" }).lean()
  ]);
  const analysis = await callAiService({ college, placement_metrics: placementMetrics, training_programs: trainingPrograms });
  return CollegeAnalysis.create({
    collegeId: college._id,
    analysis,
    scoreFactors: analysis.score_factors,
    evidenceConfidence: analysis.evidence_confidence,
    modelName: analysis.model_used || "unknown",
    promptVersion: "v1"
  });
}

export async function saveScore(collegeId, analysis) {
  const config = await ScoreConfiguration.findOne({ key: "default" }).lean();
  const result = calculateOpportunityScore(analysis.scoreFactors, config?.weights || DEFAULT_SCORE_WEIGHTS);
  return OpportunityScore.create({ collegeId, analysisId: analysis._id, ...result });
}
