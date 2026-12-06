import React from "react";
import { updateCollege } from "../../services/api.js";
import { labelize } from "../ui.jsx";

const profileFields = ["name", "institutionType", "website", "city", "district", "state", "branches", "departments", "studentStrengthIndicators", "placementRequirements", "internshipRequirements", "trainingRequirements", "collaborationGoals"];
const listProfileFields = new Set(["branches", "departments", "placementRequirements", "internshipRequirements", "trainingRequirements", "collaborationGoals"]);
const verificationStates = ["unknown", "verified", "unverified", "stale", "conflicting"];

export default function CollegeProfileEditor({ college, onSaved, onError }) {
  const [values, setValues] = React.useState(() => Object.fromEntries(profileFields.map((field) => [field, listProfileFields.has(field) ? (college[field] || []).join(", ") : field === "studentStrengthIndicators" ? JSON.stringify(college[field] || {}, null, 2) : college[field] ?? ""])));
  const [evidence, setEvidence] = React.useState(() => Object.fromEntries(profileFields.map((field) => [field, { sourceUrl: college.fieldProvenance?.[field]?.sourceUrl || college.source?.sourceUrl || "", retrievedAt: String(college.fieldProvenance?.[field]?.retrievedAt || college.source?.retrievedAt || "").slice(0,10), verificationStatus: college.fieldProvenance?.[field]?.verificationStatus || college.source?.verificationStatus || "unknown", dataOrigin: college.fieldProvenance?.[field]?.dataOrigin || college.source?.dataOrigin || "unknown" }])));
  const [saving, setSaving] = React.useState(false);
  function changeValue(field, value) { setValues((current) => ({ ...current, [field]: value })); }
  function changeEvidence(field, key, value) { setEvidence((current) => ({ ...current, [field]: { ...current[field], [key]: value } })); }
  async function save(event) {
    event.preventDefault(); setSaving(true); onError("");
    try {
      const payload = { ...values, fieldProvenance: Object.fromEntries(Object.entries(evidence).map(([field, meta]) => [field, { ...meta, retrievedAt: meta.retrievedAt || null }])) };
      for (const field of listProfileFields) payload[field] = String(values[field]).split(",").map((part) => part.trim()).filter(Boolean);
      try { payload.studentStrengthIndicators = JSON.parse(values.studentStrengthIndicators || "{}"); }
      catch { onError("Student strength indicators must be valid JSON."); setSaving(false); return; }
      if (payload.website === "") payload.website = null;
      const saved = await updateCollege(college._id, payload);
      onSaved(saved);
    } catch (requestError) { onError(requestError.response?.data?.details?.join(", ") || requestError.response?.data?.error || "Unable to save college profile."); }
    finally { setSaving(false); }
  }
  return <form className="card" onSubmit={save}><div className="card-head"><div><h2>Edit college facts and provenance</h2></div></div><div className="fields">{profileFields.map((field) => <label key={field}><span>{labelize(field)}{listProfileFields.has(field) ? " (comma separated)" : ""}</span>{field === "studentStrengthIndicators" ? <textarea rows="3" value={values[field]} onChange={(event) => changeValue(field, event.target.value)} /> : <input value={values[field]} onChange={(event) => changeValue(field, event.target.value)} required={["name", "city", "state"].includes(field)} />}</label>)}</div><h3>Source and verification by field</h3><div className="table-wrap"><table className="provenance"><thead><tr><th>Fact</th><th>Source URL</th><th>Retrieved</th><th>Status</th><th>Origin</th></tr></thead><tbody>{profileFields.map((field) => <tr key={field}><th>{labelize(field)}</th><td><input aria-label={`${labelize(field)} source URL`} type="url" value={evidence[field].sourceUrl} onChange={(event) => changeEvidence(field,"sourceUrl",event.target.value)} placeholder="https://..." /></td><td><input aria-label={`${labelize(field)} retrieved date`} type="date" value={evidence[field].retrievedAt} onChange={(event) => changeEvidence(field,"retrievedAt",event.target.value)} /></td><td><select aria-label={`${labelize(field)} verification`} value={evidence[field].verificationStatus} onChange={(event) => changeEvidence(field,"verificationStatus",event.target.value)}>{verificationStates.map((status) => <option key={status} value={status}>{labelize(status)}</option>)}</select></td><td><select aria-label={`${labelize(field)} data origin`} value={evidence[field].dataOrigin} onChange={(event) => changeEvidence(field,"dataOrigin",event.target.value)}>{["unknown","synthetic_demo","user_provided","public_source"].map((origin) => <option key={origin} value={origin}>{labelize(origin)}</option>)}</select></td></tr>)}</tbody></table></div><button className="button primary" disabled={saving}>{saving ? "Saving…" : "Save college profile"}</button></form>;
}
