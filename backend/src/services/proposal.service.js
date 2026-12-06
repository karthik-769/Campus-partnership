const TBC = "To be confirmed with the college";
export const LIST_SECTIONS = ["identifiedNeeds", "collaborationActivities", "expectedOutcomes", "studentBenefits", "partnerBenefits", "implementationPlan", "scheduleAssumptions", "commercials", "nextSteps"];
export const TEXT_SECTIONS = ["collegeIntroduction", "scope", "audience", "duration", "deliveryMode", "scoreSummary", "dataNote"];

const norm = (value) => String(value || "").toLowerCase().trim();
const lines = (value) => String(value).split("\n").map((line) => line.trim()).filter(Boolean);

function describe(item) {
  if (typeof item === "string") return item;
  return item?.statement || item?.explanation || item?.description || item?.name || "";
}

export function matchPrograms(college, catalog = []) {
  const needs = (college.trainingRequirements || []).map(norm).filter(Boolean);
  const branches = (college.branches || []).map(norm);
  return catalog
    .map((program) => {
      const skills = (program.skills || []).map(norm);
      const matchedSkills = needs.filter((need) => skills.some((skill) => skill === need || skill.includes(need) || need.includes(skill)));
      const matchedBranches = (program.targetBranches || []).filter((branch) => branches.includes(norm(branch)));
      return { program, matchedSkills, matchedBranches, score: matchedSkills.length * 3 + matchedBranches.length };
    })
    .filter((item) => item.matchedSkills.length > 0)
    .sort((a, b) => b.score - a.score);
}

function fromCatalog({ program, matchedSkills, matchedBranches }, college) {
  const wanted = (college.trainingRequirements || []).filter((need) => matchedSkills.includes(norm(need)));
  return {
    name: program.name,
    description: (program.expectedOutcomes || []).join("; ") || `Covers ${(program.skills || []).join(", ")}`,
    departments: matchedBranches.length ? matchedBranches : program.targetBranches || [],
    matchedNeeds: wanted,
    duration: program.duration || TBC,
    audience: program.targetAudience || TBC,
    deliveryMode: program.deliveryMode || TBC,
    evidenceStatus: "inferred"
  };
}

export function buildProposal({ college, analysis, score, catalog = [], metrics = [] }) {
  const ai = analysis.analysis || {};
  const matched = matchPrograms(college, catalog).slice(0, 2).map((item) => fromCatalog(item, college));
  const suggested = (ai.recommended_programs || [])
    .filter((program) => !matched.some((item) => norm(item.name) === norm(program.name)))
    .map((program) => {
      const known = catalog.find((item) => norm(item.name) === norm(program.name));
      return {
        name: program.name || "Recommended training program",
        description: program.description || "Program details to be confirmed with the college.",
        departments: program.relevant_departments || [],
        matchedNeeds: [],
        duration: known?.duration || TBC,
        audience: known?.targetAudience || TBC,
        deliveryMode: known?.deliveryMode || TBC,
        evidenceStatus: "inferred"
      };
    });
  const programs = [...matched, ...suggested].slice(0, 3);
  const lead = programs[0];

  const gaps = (ai.identified_gaps || ai.weaknesses || []).map(describe).filter(Boolean);
  const needs = [...(college.trainingRequirements || []).map((need) => `Training requested: ${need}`), ...(college.placementRequirements || []), ...gaps];
  const activities = (ai.opportunities || []).map((item) => item.description || item.explanation).filter(Boolean);
  const dataOrigin = college.source?.dataOrigin || "unknown";
  const branches = college.branches?.join(", ") || "engineering";
  const basis = metrics.length ? "the available placement information" : "the recorded profile (no placement metrics are recorded)";

  return {
    collegeIntroduction: `This proposal is prepared for ${college.name}, located in ${college.city}, ${college.state}. It is based on ${basis}.`,
    scope: lead ? `A focused ${lead.name} program for ${branches} students.` : `Training scope for ${branches} students, to be agreed with the college.`,
    identifiedNeeds: needs.length ? [...new Set(needs)] : ["Training needs are not yet recorded"],
    recommendedPrograms: programs,
    audience: lead?.audience || TBC,
    duration: lead?.duration || TBC,
    deliveryMode: lead?.deliveryMode || TBC,
    collaborationActivities: activities.length ? activities : ["Technical workshop", "Placement preparation session", "Student project mentoring"],
    expectedOutcomes: lead?.description ? lead.description.split("; ") : ["Outcomes to be agreed with the college"],
    studentBenefits: ["Practical, industry-aligned skills", "Improved placement readiness", "Access to project and mentoring opportunities"],
    partnerBenefits: ["Early access to trained student talent", "Structured engagement with relevant departments", "Visibility through academic-industry activities"],
    implementationPlan: ["Confirm target departments and student cohort", "Finalize program scope and schedule", "Deliver the approved training", "Review outcomes and agree follow-up activities"],
    scheduleAssumptions: ["Start date to be agreed with the college", "Sessions fit around the academic calendar and examinations", "College provides a venue or online access and a coordinator"],
    commercials: ["Fee per student: [to be quoted]", "Minimum batch size: [to be confirmed]", "Payment terms: [to be confirmed]"],
    nextSteps: ["Review this editable draft", "Confirm the proposed program and audience", "Nominate an authorized college contact", "Schedule an introductory discussion"],
    scoreSummary: score ? `${score.displayScore ?? "Unknown"}/100 (${score.category}, ${score.status})` : "Opportunity score not yet calculated",
    dataNote: `This draft uses ${dataOrigin} data. Verify all facts, contacts, dates, and commercial terms before external use.`
  };
}

function normalizeProgram(program) {
  const item = typeof program === "string" ? { name: program } : program || {};
  return {
    ...item,
    name: String(item.name || "").trim(),
    departments: Array.isArray(item.departments) ? item.departments : String(item.departments || "").split(",").map((part) => part.trim()).filter(Boolean)
  };
}

// Edits arrive from text boxes, so restore the list/object shapes before saving.
export function normalizeSections(sections = {}) {
  const result = { ...sections };
  for (const key of LIST_SECTIONS) if (typeof result[key] === "string") result[key] = lines(result[key]);
  if (result.recommendedPrograms !== undefined) {
    const raw = typeof result.recommendedPrograms === "string" ? lines(result.recommendedPrograms) : result.recommendedPrograms || [];
    result.recommendedPrograms = raw.map(normalizeProgram).filter((program) => program.name);
  }
  return result;
}
