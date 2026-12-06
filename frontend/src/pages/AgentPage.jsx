import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Card, ErrorBanner, labelize, Page, Pill } from "../components/ui.jsx";
import { approveOutreach, errorText, fetchAgentRun, fetchAgentRuns, rejectOutreach, startAgentRun } from "../services/api.js";

const SAMPLE = "Find 5 engineering colleges in Hyderabad with CSE/IT programs.";
const STATUS = { running: "Running", awaiting_approval: "Waiting for your approval", completed_with_errors: "Finished with some errors", failed: "Failed" };
const MARK = { done: "✓", failed: "!", running: "", pending: "", waiting: "…" };

export default function AgentPage() {
  const [params, setParams] = useSearchParams();
  const runId = params.get("run");
  const [request, setRequest] = React.useState(SAMPLE);
  const [reuse, setReuse] = React.useState(true);
  const [run, setRun] = React.useState(null);
  const [history, setHistory] = React.useState([]);
  const [error, setError] = React.useState("");
  const [starting, setStarting] = React.useState(false);

  const refresh = React.useCallback(async () => {
    if (!runId) return;
    try { setRun(await fetchAgentRun(runId)); }
    catch (err) { setError(errorText(err, "Unable to load the run.")); }
  }, [runId]);

  React.useEffect(() => { setRun(null); refresh(); }, [refresh]);
  React.useEffect(() => { fetchAgentRuns().then((data) => setHistory(data.items)).catch(() => {}); }, [runId, run?.status]);
  React.useEffect(() => {
    if (run?.status !== "running") return undefined;
    const timer = setTimeout(refresh, 1500);
    return () => clearTimeout(timer);
  }, [run, refresh]);

  async function start(event) {
    event.preventDefault(); setError(""); setStarting(true);
    try { const created = await startAgentRun(request, reuse); setParams({ run: created._id }); }
    catch (err) { setError(errorText(err, "Unable to start the agent.")); }
    finally { setStarting(false); }
  }

  const running = starting || run?.status === "running";
  return (
    <Page title="Run agent" subtitle="One request: shortlist, analyze, score and draft. Nothing is sent without your approval.">
      <ErrorBanner message={error} onClose={() => setError("")} />
      <Card>
        <form onSubmit={start} className="agent-form">
          <label><span>What should the agent look for?</span><textarea rows="2" maxLength="300" value={request} onChange={(event) => setRequest(event.target.value)} required /></label>
          <div className="actions">
            <label className="check"><input type="checkbox" checked={reuse} onChange={(event) => setReuse(event.target.checked)} /> Reuse saved analyses when data is unchanged</label>
            <button className="button primary" disabled={running}>{running ? "Agent is working…" : "Run agent"}</button>
          </div>
          <p className="muted">Searches your saved college records (up to 5 per run). Gemini answers in seconds when a key is set; the local fallback can take a minute or two per college.</p>
        </form>
      </Card>

      {run && <>
        <Card title="Steps" aside={<Pill tone={run.status === "failed" ? "bad" : run.status === "running" ? "" : "good"}>{STATUS[run.status]}</Pill>}>
          <p className="muted">“{run.request}”</p>
          <ol className="steps">
            {run.steps.map((step, index) => (
              <li key={step.key} className={step.status}>
                <span className="step-mark">{MARK[step.status] || index + 1}</span>
                <div>
                  <strong>{step.label}</strong>
                  {step.detail && <p>{step.detail}</p>}
                  {step.log.length > 0 && <details><summary>Activity ({step.log.length})</summary><ul>{step.log.map((line, i) => <li key={i}>{line}</li>)}</ul></details>}
                </div>
              </li>
            ))}
          </ol>
          <ErrorBanner message={run.error} />
        </Card>
        {run.results.map((result, index) => <Result key={result.collegeId} rank={index + 1} result={result} onChanged={refresh} onError={setError} />)}
      </>}

      {history.length > 0 && <Card title="Recent runs">
        <ul className="rows">{history.map((item) => (
          <li key={item._id}><div><button type="button" className="link-button" onClick={() => setParams({ run: item._id })}>{item.request}</button><span>{new Date(item.createdAt).toLocaleString()}</span></div><Pill>{STATUS[item.status]}</Pill></li>
        ))}</ul>
      </Card>}
    </Page>
  );
}

function Result({ rank, result, onChanged, onError }) {
  const [busy, setBusy] = React.useState(false);
  const message = result.outreach;
  async function decide(action) {
    setBusy(true); onError("");
    try { await action(message._id); await onChanged(); }
    catch (err) { onError(errorText(err, "Unable to update the email.")); }
    finally { setBusy(false); }
  }
  return (
    <Card title={`${rank}. ${result.name}`} aside={result.score != null && <Pill>{Math.round(result.score)} / 100 · {result.category}</Pill>}>
      <p className="muted">{result.city} · {result.branches?.join(", ")} · {labelize(result.dataOrigin || "unknown")} · {labelize(result.verificationStatus || "unknown")}</p>
      <ErrorBanner message={result.error} />
      {result.sources && <div className="facts">
        <div><span>Sources</span>{result.sources.length ? result.sources.map((source) => <p key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.url}</a>{source.retrievedAt && ` (retrieved ${String(source.retrievedAt).slice(0, 10)})`}</p>) : <p>No source link recorded: unverified</p>}</div>
        <div><span>Placement indicators</span>{result.placement.length ? result.placement.map((item) => <p key={item.branch}>{item.academicYear} {item.branch}: {item.placed ?? "?"} / {item.eligible ?? "?"} placed ({item.rate == null ? "unknown" : `${item.rate}%`})</p>) : <p>Unknown</p>}</div>
        <div><span>Missing or flagged</span><p>{[...result.missingFields, ...result.flaggedFields].map(labelize).join(", ") || "Nothing flagged"}</p></div>
        <div><span>Suggested training</span><p>{result.programs?.join(", ") || "Not available"}</p></div>
      </div>}
      {result.factors && <div className="chips">{result.factors.map((factor) => <span key={factor.name}>{labelize(factor.name)}: <strong>{factor.unknown ? "unknown" : `${factor.weightedScore}/${factor.weight}`}</strong></span>)}</div>}
      {message && <div className="approval">
        <details><summary>Email draft: {message.subject}</summary><pre>{message.body}</pre></details>
        <div className="actions">
          <Pill tone={message.approvalState === "approved" || message.approvalState === "sent" ? "good" : message.approvalState === "rejected" ? "bad" : "warn"}>{labelize(message.approvalState)}{message.approvedBy ? ` by ${message.approvedBy}` : message.rejectedBy ? ` by ${message.rejectedBy}` : ""}</Pill>
          {message.approvalState === "draft" && <button type="button" className="button primary" disabled={busy} onClick={() => decide(approveOutreach)}>Approve</button>}
          {message.approvalState === "draft" && <button type="button" className="button" disabled={busy} onClick={() => decide(rejectOutreach)}>Reject</button>}
          {message.approvalState === "approved" && <button type="button" className="button" disabled={busy} onClick={() => decide(rejectOutreach)}>Cancel approval</button>}
          <Link className="button" to={`/colleges/${result.collegeId}?tab=proposal`}>Edit proposal and email</Link>
        </div>
      </div>}
    </Card>
  );
}
