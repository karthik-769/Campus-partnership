import Partnership from "../models/Partnership.js";

const EARLY_STAGES = ["identified", "researching", "recommended"];

export async function recordPartnershipActivity(collegeId, type, summary, { referenceId = null, createdBy = "admin", channel = "email", advanceTo = null } = {}) {
  const item = await Partnership.findOneAndUpdate(
    { collegeId },
    {
      $setOnInsert: { collegeId, status: "identified", owner: createdBy },
      ...(type === "email_sent" ? { $set: { lastContactDate: new Date() } } : {}),
      $push: { communicationHistory: { channel, type, summary, referenceId, occurredAt: new Date(), createdBy, archivedAt: null } }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  // Only move early pipeline stages forward; never overwrite a stage a person chose later.
  if (advanceTo) await Partnership.updateOne({ collegeId, status: { $in: EARLY_STAGES } }, { $set: { status: advanceTo } });
  return item;
}
