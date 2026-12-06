import College from "../models/College.js";
import OpportunityScore from "../models/OpportunityScore.js";
import OutreachMessage from "../models/OutreachMessage.js";
import Partnership from "../models/Partnership.js";
import PlacementMetric from "../models/PlacementMetric.js";
import Proposal from "../models/Proposal.js";
import TrainingProgram from "../models/TrainingProgram.js";
import { latestByCollege, placementSummary } from "../utils/insights.js";

export async function getDashboardSummary(_req, res, next) {
  try {
    const today = new Date(); today.setHours(23, 59, 59, 999);
    const sevenDays = new Date(today); sevenDays.setDate(sevenDays.getDate() + 7);
    const active = { $nin: ["rejected", "partnership_approved"] };
    const [colleges, scores, metrics, partnerships, trainingPrograms, pendingProposals, awaitingApproval, approvedOutreach] = await Promise.all([
      College.find().select("name city state branches source").lean(),
      OpportunityScore.find().sort({ createdAt: -1 }).lean(),
      PlacementMetric.find().lean(),
      Partnership.find().lean(),
      TrainingProgram.countDocuments({ status: "active" }),
      Proposal.countDocuments({ status: { $in: ["draft", "under_review"] } }),
      OutreachMessage.countDocuments({ channel: "email", archivedAt: null, approvalState: "draft" }),
      OutreachMessage.countDocuments({ approvalState: "approved" })
    ]);

    const byId = new Map(colleges.map((college) => [String(college._id), college]));
    const matches = latestByCollege(scores)
      .filter((score) => byId.has(String(score.collegeId)))
      .map((score) => ({ college: byId.get(String(score.collegeId)), score: score.displayScore, category: score.category, status: score.status, dataCoverage: score.dataCoverage }))
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    const count = (items, key) => Object.entries(items.reduce((all, item) => ({ ...all, [item[key]]: (all[item[key]] || 0) + 1 }), {})).map(([name, value]) => ({ name, value }));
    const withDate = partnerships
      .filter((item) => item.nextFollowUpDate && !["rejected", "partnership_approved"].includes(item.status) && byId.has(String(item.collegeId)))
      .map((item) => ({ ...item, communicationHistory: undefined, collegeId: byId.get(String(item.collegeId)) }))
      .sort((a, b) => a.nextFollowUpDate - b.nextFollowUpDate);
    const due = withDate.filter((item) => item.nextFollowUpDate <= today);
    const upcoming = withDate.filter((item) => item.nextFollowUpDate > today && item.nextFollowUpDate <= sevenDays);

    res.json({
      metrics: {
        totalColleges: colleges.length,
        trainingPrograms,
        analyzedColleges: matches.length,
        strongMatches: matches.filter((match) => ["Excellent", "Strong"].includes(match.category)).length,
        pendingProposals,
        awaitingApproval,
        approvedOutreach,
        activePartnerships: partnerships.filter((item) => item.status === "partnership_approved").length,
        followUpsDue: due.length,
        followUpsUpcoming: upcoming.length
      },
      matches,
      placement: placementSummary(metrics),
      scoreCategories: count(matches, "category"),
      partnershipStatuses: count(partnerships.filter((item) => byId.has(String(item.collegeId))), "status"),
      followUps: { due, upcoming, scheduled: withDate },
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
}
