function stringArray(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) return null;
  return value.map((item) => String(item).trim()).filter(Boolean);
}

export function validateCollegePayload(payload, { partial = false } = {}) {
  const errors = [];
  const requiredFields = ["name", "city", "state"];
  if (Object.hasOwn(payload, "phone")) errors.push("Phone numbers are not supported");
  if (payload.contacts?.some?.((contact) => Object.hasOwn(contact, "phone"))) errors.push("Contact phone numbers are not supported");

  if (!partial) {
    for (const field of requiredFields) {
      if (!payload[field] || !String(payload[field]).trim()) {
        errors.push(`${field} is required`);
      }
    }
  }

  for (const field of [
    "branches",
    "departments",
    "placementRequirements",
    "internshipRequirements",
    "trainingRequirements",
    "collaborationGoals"
  ]) {
    if (payload[field] !== undefined && stringArray(payload[field]) === null) {
      errors.push(`${field} must be an array of strings`);
    }
  }

  if (payload.fieldProvenance !== undefined && (!payload.fieldProvenance || typeof payload.fieldProvenance !== "object" || Array.isArray(payload.fieldProvenance))) {
    errors.push("fieldProvenance must be an object keyed by college profile field");
  }
  const allowedVerification = ["verified", "unverified", "stale", "conflicting", "unknown"];
  if (payload.fieldProvenance && typeof payload.fieldProvenance === "object") {
    for (const [field, evidence] of Object.entries(payload.fieldProvenance)) {
      if (!evidence || typeof evidence !== "object" || Array.isArray(evidence)) errors.push(`fieldProvenance.${field} must be an object`);
      else if (evidence.verificationStatus && !allowedVerification.includes(evidence.verificationStatus)) errors.push(`fieldProvenance.${field}.verificationStatus is invalid`);
      else if (evidence.retrievedAt && Number.isNaN(new Date(evidence.retrievedAt).getTime())) errors.push(`fieldProvenance.${field}.retrievedAt must be a valid date`);
    }
  }

  return errors;
}
