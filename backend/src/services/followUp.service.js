const DAY = 86400000;

function plan(action, days, now) {
  return { action, date: new Date(now.getTime() + days * DAY).toISOString().slice(0, 10) };
}

export function suggestFollowUp({ status = "identified", outreach = null, hasProposal = false, now = new Date() } = {}) {
  if (["rejected", "partnership_approved"].includes(status)) return null;
  if (status === "on_hold") return plan("Check whether the college is ready to resume", 30, now);
  if (status === "negotiation") return plan("Confirm scope, schedule and commercial terms", 3, now);
  if (status === "meeting_scheduled") return plan("Prepare the meeting agenda and confirm attendees", 2, now);
  if (status === "response_received") return plan("Reply and propose an introductory meeting", 2, now);
  if (outreach?.approvalState === "sent") return plan("Follow up if the college has not replied", 5, now);
  if (outreach?.approvalState === "approved") return plan("Send the approved email", 1, now);
  if (outreach?.approvalState === "rejected") return plan("Revise the rejected email draft", 2, now);
  if (outreach) return plan("Review and approve the email draft", 1, now);
  if (hasProposal) return plan("Review the proposal and draft the email", 1, now);
  return plan("Run the analysis and prepare a proposal", 2, now);
}
