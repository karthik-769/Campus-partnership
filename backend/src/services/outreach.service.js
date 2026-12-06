const list = (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0] || "");

export function buildEmailDraft({ college, proposal, metrics = [] }) {
  const sections = proposal?.sections || {};
  const raw = Array.isArray(sections.recommendedPrograms) ? sections.recommendedPrograms : String(sections.recommendedPrograms || "").split("\n");
  const programs = raw.map((program) => (typeof program === "string" ? { name: program.trim() } : program)).filter((program) => program?.name);
  const lead = programs[0];
  const contact = college.contacts?.find((item) => item.officialChannel && item.verificationStatus === "verified");

  const programName = lead?.name || "industry-aligned training program";
  const branches = lead?.departments?.length ? lead.departments : college.branches || [];
  const skills = (lead?.matchedNeeds?.length ? lead.matchedNeeds : college.trainingRequirements || []).slice(0, 3);
  const basis = metrics.length ? `the available placement information for ${college.name}` : skills.length ? `the training requirements recorded for ${college.name}` : `our initial research on ${college.name}`;
  const opening = `Based on ${basis}, we recommend a focused ${programName} program for ${branches.length ? list(branches) : "your"} students${skills.length ? ` to strengthen ${list(skills)}` : ""}.`;

  const details = [["Audience", sections.audience || lead?.audience], ["Duration", sections.duration || lead?.duration], ["Delivery", sections.deliveryMode || lead?.deliveryMode]]
    .filter(([, value]) => value && !/to be confirmed/i.test(value))
    .map(([label, value]) => `- ${label}: ${value}`);
  const others = programs.slice(1).map((program) => program.name);

  const body = [
    `Dear ${contact?.name || "College Partnership Team"},`,
    opening,
    details.length ? `Proposed format (open to discussion):\n${details.join("\n")}` : null,
    others.length ? `We can also discuss ${list(others)}.` : null,
    "These are proposed discussion topics, not confirmed offers. Would you be open to a short introductory discussion about your priorities, student cohort and schedule?",
    "Regards,\n[Authorized sender name]\n[Organization name]\n[Verified contact details]"
  ].filter(Boolean).join("\n\n");

  return {
    subject: `${lead?.name ? `${lead.name} for` : "Partnership discussion with"} ${college.name}`,
    body,
    recipient: contact?.officialChannel || null
  };
}
