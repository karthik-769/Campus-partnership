export function emailOnlyRequestError(payload = {}) {
  if (payload.channel && payload.channel !== "email") return "Only email outreach is supported";
  if (Object.hasOwn(payload, "phone")) return "Phone numbers are not supported";
  if (payload.recipient && !/^\S+@\S+\.\S+$/.test(payload.recipient)) return "recipient must be an email address";
  return null;
}

export function isArchivedOutreach(message) {
  return message.channel !== "email" || Boolean(message.archivedAt);
}
