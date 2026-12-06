export function validatePartnershipActivity(payload = {}) {
  if (!payload.summary?.trim()) return "summary is required";
  const channel = payload.channel || "note";
  if (!["email", "note"].includes(channel)) return "Only email and note activities are supported";
  if (payload.occurredAt && Number.isNaN(new Date(payload.occurredAt).getTime())) return "occurredAt must be a valid date";
  return null;
}
