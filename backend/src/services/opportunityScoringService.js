export const DEFAULT_SCORE_WEIGHTS = Object.freeze({
  placement_gap: 30,
  student_opportunity: 20,
  data_freshness: 15,
  recruiter_activity: 15,
  training_need: 20
});
export const SCORE_WEIGHTS = DEFAULT_SCORE_WEIGHTS;

export function validateScoreWeights(weights) {
  if (!weights || typeof weights !== "object" || Array.isArray(weights)) throw new Error("weights must be an object");
  const expected = Object.keys(DEFAULT_SCORE_WEIGHTS);
  const received = Object.keys(weights);
  const missing = expected.filter((key) => !received.includes(key));
  const unexpected = received.filter((key) => !expected.includes(key));
  if (missing.length || unexpected.length) throw new Error(`Invalid score weights. Missing: ${missing.join(", ") || "none"}; unexpected: ${unexpected.join(", ") || "none"}`);
  for (const name of expected) {
    if (!Number.isInteger(weights[name]) || weights[name] < 0 || weights[name] > 100) throw new Error(`Weight for ${name} must be an integer from 0 to 100`);
  }
  if (Object.values(weights).reduce((sum, weight) => sum + weight, 0) !== 100) throw new Error("Score weights must total 100");
  return Object.fromEntries(expected.map((name) => [name, weights[name]]));
}


function categoryFor(score) {
  if (score == null) return "unknown";
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 50) return "Moderate";
  if (score >= 30) return "Low";
  return "Poor";
}

function round(value) {
  return Number(value.toFixed(2));
}

export function calculateOpportunityScore(scoreFactors, configuredWeights = DEFAULT_SCORE_WEIGHTS) {
  if (!Array.isArray(scoreFactors)) throw new Error("score_factors must be an array");
  const weights = validateScoreWeights(configuredWeights);

  const expected = Object.keys(weights);
  const received = scoreFactors.map((factor) => factor.name);
  const duplicates = received.filter((name, index) => received.indexOf(name) !== index);
  const missing = expected.filter((name) => !received.includes(name));
  const unexpected = received.filter((name) => !expected.includes(name));

  if (duplicates.length || missing.length || unexpected.length) {
    throw new Error(`Invalid score factors. Missing: ${missing.join(", ") || "none"}; duplicates: ${duplicates.join(", ") || "none"}; unexpected: ${unexpected.join(", ") || "none"}`);
  }

  const totalWeight = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  if (totalWeight !== 100) throw new Error("Score weights must total 100");

  const factors = scoreFactors.map((factor) => {
    if (!Number.isInteger(factor.rating) || factor.rating < 0 || factor.rating > 5) {
      throw new Error(`Rating for ${factor.name} must be an integer from 0 to 5`);
    }

    const weight = weights[factor.name];
    const evidence = Array.isArray(factor.evidence) ? factor.evidence : [];
    const unknown = factor.rating === 0 && evidence.length === 0;
    const weightedScore = unknown ? null : round((factor.rating / 5) * weight);

    return {
      name: factor.name,
      rating: factor.rating,
      weight,
      weightedScore,
      unknown,
      explanation: factor.explanation || "No explanation provided",
      evidence
    };
  });

  const knownFactors = factors.filter((factor) => !factor.unknown);
  const knownWeight = knownFactors.reduce((sum, factor) => sum + factor.weight, 0);
  const weightedTotal = knownFactors.reduce((sum, factor) => sum + factor.weightedScore, 0);
  const dataCoverage = round((knownWeight / totalWeight) * 100);
  const provisionalScore = knownWeight ? round((weightedTotal / knownWeight) * 100) : null;
  const complete = knownWeight === totalWeight;
  const finalScore = complete ? weightedTotal : null;
  const displayScore = finalScore ?? provisionalScore;

  return {
    factors,
    score: finalScore,
    provisionalScore,
    displayScore,
    category: categoryFor(displayScore),
    status: complete ? "complete" : "provisional",
    dataCoverage,
    knownWeight,
    totalWeight,
    scoringVersion: "v2",
    weights
  };
}
