import CollegeAnalysis from "../models/CollegeAnalysis.js";
import OpportunityScore from "../models/OpportunityScore.js";
import OutreachMessage from "../models/OutreachMessage.js";
import Partnership from "../models/Partnership.js";
import PlacementMetric from "../models/PlacementMetric.js";
import Proposal from "../models/Proposal.js";

// Deleting a college removes every record that belongs to it.
export async function deleteCollegeRecords(collegeId) {
  await Promise.all([CollegeAnalysis, OpportunityScore, OutreachMessage, Partnership, PlacementMetric, Proposal].map((model) => model.deleteMany({ collegeId })));
}
