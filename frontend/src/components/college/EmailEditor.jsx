import React from "react";
import { approveOutreach, errorText, rejectOutreach, sendOutreach, updateOutreach } from "../../services/api.js";
import { labelize, Pill } from "../ui.jsx";

export default function EmailEditor({ message, onSaved, onError }) {
  const [draft, setDraft] = React.useState(message);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setDraft(message), [message]);

  const dirty = ["recipient", "subject", "body"].some((key) => (draft[key] || "") !== (message[key] || ""));
  const sent = message.approvalState === "sent";
  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  async function run(action, fallback) {
    setBusy(true); onError("");
    try { onSaved(await action()); }
    catch (error) { onError(errorText(error, fallback)); }
    finally { setBusy(false); }
  }
  const send = () => window.confirm(`Send this email to ${message.recipient}?`) && run(() => sendOutreach(message._id), "Unable to send email.");
  const who = message.sentAt ? `Sent ${new Date(message.sentAt).toLocaleString()}` : message.approvedBy ? `by ${message.approvedBy}, ${new Date(message.approvedAt).toLocaleString()}` : message.rejectedBy ? `by ${message.rejectedBy}, ${new Date(message.rejectedAt).toLocaleString()}` : "";

  return (
    <div className="stack">
      <div className="actions"><Pill tone={["approved", "sent"].includes(message.approvalState) ? "good" : message.approvalState === "rejected" ? "bad" : "warn"}>{labelize(message.approvalState)}</Pill><span className="muted">{who}</span></div>
      <label><span>Verified recipient email</span><input type="email" value={draft.recipient || ""} onChange={(event) => set("recipient", event.target.value)} placeholder="Must match a verified contact" disabled={sent} /></label>
      <label><span>Subject</span><input value={draft.subject} onChange={(event) => set("subject", event.target.value)} disabled={sent} /></label>
      <label><span>Body</span><textarea rows="12" value={draft.body} onChange={(event) => set("body", event.target.value)} disabled={sent} /></label>
      <div className="actions">
        <button type="button" className="button" disabled={busy || sent || !dirty} onClick={() => run(() => updateOutreach(message._id, { recipient: draft.recipient, subject: draft.subject, body: draft.body }), "Unable to save email draft.")}>Save draft</button>
        <button type="button" className="button" disabled={busy || sent || dirty || message.approvalState === "approved"} onClick={() => run(() => approveOutreach(message._id), "Unable to approve email.")}>Approve sending</button>
        <button type="button" className="button" disabled={busy || sent || dirty || message.approvalState === "rejected"} onClick={() => run(() => rejectOutreach(message._id), "Unable to reject email.")}>{message.approvalState === "approved" ? "Cancel approval" : "Reject"}</button>
        <button type="button" className="button primary" disabled={busy || dirty || message.approvalState !== "approved"} onClick={send}>Send approved email</button>
        {dirty && <span className="muted">Save before approving.</span>}
      </div>
    </div>
  );
}
