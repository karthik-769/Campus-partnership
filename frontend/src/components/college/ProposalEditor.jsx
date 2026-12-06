import React from "react";
import { downloadProposalPdf, errorText, updateProposal } from "../../services/api.js";
import { Card, labelize, Pill } from "../ui.jsx";

const LONG = ["collegeIntroduction", "scope"];
const SHORT = ["audience", "duration", "deliveryMode"];
const LISTS = ["identifiedNeeds", "collaborationActivities", "expectedOutcomes", "studentBenefits", "partnerBenefits", "implementationPlan", "scheduleAssumptions", "commercials", "nextSteps"];
const itemText = (item) => (typeof item === "string" ? item : item?.statement || item?.explanation || item?.description || item?.name || "");

function toDraft(sections = {}) {
  const draft = {};
  for (const key of [...LONG, ...SHORT, "dataNote"]) draft[key] = sections[key] || "";
  for (const key of LISTS) draft[key] = Array.isArray(sections[key]) ? sections[key].map(itemText).join("\n") : sections[key] || "";
  const programs = Array.isArray(sections.recommendedPrograms) ? sections.recommendedPrograms : String(sections.recommendedPrograms || "").split("\n").filter(Boolean);
  draft.recommendedPrograms = programs.map((program) => {
    const item = typeof program === "string" ? { name: program } : program;
    return { ...item, departments: Array.isArray(item.departments) ? item.departments.join(", ") : item.departments || "" };
  });
  return draft;
}

export default function ProposalEditor({ proposal, onSaved, onError }) {
  const [draft, setDraft] = React.useState(() => toDraft(proposal.sections));
  const [dirty, setDirty] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { setDraft(toDraft(proposal.sections)); setDirty(false); }, [proposal]);

  const set = (key, value) => { setDraft((current) => ({ ...current, [key]: value })); setDirty(true); };
  const setProgram = (index, key, value) => set("recommendedPrograms", draft.recommendedPrograms.map((program, i) => (i === index ? { ...program, [key]: value } : program)));

  async function run(action, fallback) {
    setBusy(true); onError("");
    try { await action(); }
    catch (error) { onError(errorText(error, fallback)); }
    finally { setBusy(false); }
  }
  const save = () => run(async () => onSaved(await updateProposal(proposal._id, { sections: { ...proposal.sections, ...draft } })), "Unable to save proposal.");
  const decide = (status) => run(async () => onSaved(await updateProposal(proposal._id, { status })), "Unable to update proposal.");

  const area = (key, rows) => <label key={key}><span>{labelize(key)}{LISTS.includes(key) ? " (one per line)" : ""}</span><textarea rows={rows} value={draft[key]} onChange={(event) => set(key, event.target.value)} /></label>;
  return (
    <Card title={proposal.title} aside={<Pill tone={proposal.status === "approved" ? "good" : proposal.status === "rejected" ? "bad" : "warn"}>v{proposal.version} · {labelize(proposal.status)}{proposal.approvedBy ? ` by ${proposal.approvedBy}` : ""}</Pill>}>
      <div className="stack">
        {LONG.map((key) => area(key, 2))}
        <h3>Recommended programs</h3>
        {draft.recommendedPrograms.map((program, index) => (
          <div className="program fields" key={index}>
            {["name", "description", "departments", "duration", "audience", "deliveryMode"].map((key) => <label key={key}><span>{labelize(key)}</span><input value={program[key] || ""} onChange={(event) => setProgram(index, key, event.target.value)} /></label>)}
            <button type="button" className="button" onClick={() => set("recommendedPrograms", draft.recommendedPrograms.filter((_, i) => i !== index))}>Remove program</button>
          </div>
        ))}
        <button type="button" className="button start" onClick={() => set("recommendedPrograms", [...draft.recommendedPrograms, { name: "", description: "", departments: "" }])}>Add program</button>
        <div className="fields">{SHORT.map((key) => <label key={key}><span>{labelize(key)}</span><input value={draft[key]} onChange={(event) => set(key, event.target.value)} /></label>)}</div>
        <div className="split">{LISTS.map((key) => area(key, 4))}</div>
        {area("dataNote", 2)}
        <div className="actions">
          <button type="button" className="button primary" onClick={save} disabled={busy || !dirty}>Save as new version</button>
          <button type="button" className="button" onClick={() => decide("approved")} disabled={busy || dirty || proposal.status === "approved"}>Approve</button>
          <button type="button" className="button" onClick={() => decide("rejected")} disabled={busy || dirty || proposal.status === "rejected"}>Reject</button>
          <button type="button" className="button" onClick={() => run(() => downloadProposalPdf(proposal), "Unable to download the PDF.")} disabled={busy || dirty}>Download PDF</button>
          {dirty && <span className="muted">Save your changes before approving or downloading.</span>}
        </div>
        {proposal.versions?.length > 0 && <details><summary>Earlier versions ({proposal.versions.length})</summary><ul className="bullets">{proposal.versions.map((item) => <li key={item.version}>v{item.version}, replaced {new Date(item.savedAt).toLocaleString()} by {item.savedBy}</li>)}</ul></details>}
      </div>
    </Card>
  );
}
