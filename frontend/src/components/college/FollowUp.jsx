import React from "react";
import { addPartnershipActivity, errorText, savePartnership } from "../../services/api.js";
import { Card, Empty, labelize, Pill } from "../ui.jsx";

const STAGES = ["identified", "researching", "recommended", "proposal_drafted", "contacted", "response_received", "meeting_scheduled", "negotiation", "partnership_approved", "rejected", "on_hold"];
const blank = { status: "identified", owner: "", notes: "", nextAction: "", nextFollowUpDate: "" };

export default function FollowUp({ collegeId, partnership, suggestion, archived, onChanged, onError }) {
  const [draft, setDraft] = React.useState(partnership || blank);
  const [activity, setActivity] = React.useState({ summary: "", channel: "note" });
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => setDraft(partnership || blank), [partnership]);
  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  async function run(action, fallback) {
    setSaving(true); onError("");
    try { await action(); await onChanged(); }
    catch (error) { onError(errorText(error, fallback)); }
    finally { setSaving(false); }
  }
  const save = () => run(() => savePartnership(collegeId, { status: draft.status, owner: draft.owner || "", notes: draft.notes || "", nextAction: draft.nextAction || "", nextFollowUpDate: draft.nextFollowUpDate || null }), "Unable to save follow-up.");
  const log = (event) => { event.preventDefault(); run(async () => { await addPartnershipActivity(collegeId, activity); setActivity({ summary: "", channel: "note" }); }, "Unable to record activity."); };

  const timeline = [
    ...(partnership?.communicationHistory || []),
    ...archived.map((entry) => ({ summary: `${labelize(entry.channel)} outreach archived · ${entry.subject || entry.body}`, occurredAt: entry.createdAt, type: "archived" }))
  ].sort((a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0));

  return (
    <>
      <Card title="Follow-up pipeline" aside={<button type="button" className="button primary" onClick={save} disabled={saving}>Save</button>}>
        {suggestion && <div className="banner info"><span>Suggested next step: <strong>{suggestion.action}</strong> by {suggestion.date}</span><button type="button" className="link-button" onClick={() => setDraft((current) => ({ ...current, nextAction: suggestion.action, nextFollowUpDate: suggestion.date }))}>Use suggestion</button></div>}
        <div className="fields">
          <label><span>Stage</span><select value={draft.status || "identified"} onChange={(event) => set("status", event.target.value)}>{STAGES.map((stage) => <option key={stage} value={stage}>{labelize(stage)}</option>)}</select></label>
          <label><span>Owner</span><input value={draft.owner || ""} onChange={(event) => set("owner", event.target.value)} placeholder="Staff member" /></label>
          <label><span>Next action</span><input value={draft.nextAction || ""} onChange={(event) => set("nextAction", event.target.value)} placeholder="What happens next?" /></label>
          <label><span>Follow-up date</span><input type="date" value={draft.nextFollowUpDate ? String(draft.nextFollowUpDate).slice(0, 10) : ""} onChange={(event) => set("nextFollowUpDate", event.target.value)} /></label>
        </div>
        <label><span>Notes</span><textarea rows="3" value={draft.notes || ""} onChange={(event) => set("notes", event.target.value)} /></label>
      </Card>
      <Card title="Activity timeline">
        <form className="fields" onSubmit={log}>
          <label><span>Type</span><select value={activity.channel} onChange={(event) => setActivity((current) => ({ ...current, channel: event.target.value }))}><option value="note">Meeting or other outcome</option><option value="email">Email outcome</option></select></label>
          <label><span>Outcome</span><input value={activity.summary} onChange={(event) => setActivity((current) => ({ ...current, summary: event.target.value }))} required /></label>
          <button className="button" disabled={saving}>Add to timeline</button>
        </form>
        {timeline.length ? <ul className="rows">{timeline.map((entry, index) => (
          <li key={entry._id || index}><div><strong>{entry.summary}</strong><span>{entry.createdBy ? `${entry.createdBy} · ` : ""}{entry.occurredAt ? new Date(entry.occurredAt).toLocaleString() : "Date unknown"}</span></div><Pill>{labelize(entry.type || "activity")}</Pill></li>
        ))}</ul> : <Empty>No activity recorded yet.</Empty>}
      </Card>
    </>
  );
}
