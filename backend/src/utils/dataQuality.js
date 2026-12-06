export const TRACKED_FIELDS = ["name", "institutionType", "website", "city", "district", "state", "branches", "departments", "studentStrengthIndicators", "placementRequirements", "internshipRequirements", "trainingRequirements", "collaborationGoals"];

const plain = (value) => (value instanceof Map ? Object.fromEntries(value) : value);

export function withDataQuality(college) {
  const now = Date.now();
  const provenance = plain(college.fieldProvenance || {});
  const dataQuality = Object.fromEntries(TRACKED_FIELDS.map((field) => {
    const value = plain(college[field]);
    const missing = value == null || value === "" || (Array.isArray(value) && value.length === 0) || (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0);
    const evidence = provenance[field];
    const status = evidence?.verificationStatus || college.source?.verificationStatus || "unknown";
    const retrievedAt = evidence?.retrievedAt || college.source?.retrievedAt || null;
    const stale = retrievedAt && now - new Date(retrievedAt).getTime() > 365 * 86400000;
    return [field, { status: missing ? "missing" : status === "conflicting" ? "conflicting" : status === "stale" || stale ? "stale" : status, sourceUrl: evidence?.sourceUrl || college.source?.sourceUrl || null, retrievedAt, dataOrigin: evidence?.dataOrigin || college.source?.dataOrigin || "unknown" }];
  }));
  const contacts = Array.isArray(college.contacts) ? college.contacts.map(({ phone: _removedPhone, ...contact }) => ({ ...contact, officialChannel: contact.officialChannel && /^\S+@\S+\.\S+$/.test(contact.officialChannel) ? contact.officialChannel : null })) : college.contacts;
  return { ...college, contacts, studentStrengthIndicators: plain(college.studentStrengthIndicators), fieldProvenance: provenance, dataQuality };
}
