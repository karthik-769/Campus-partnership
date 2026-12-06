import React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Analysis from "../components/college/Analysis.jsx";
import Contacts from "../components/college/Contacts.jsx";
import EmailEditor from "../components/college/EmailEditor.jsx";
import FollowUp from "../components/college/FollowUp.jsx";
import Placements from "../components/college/Placements.jsx";
import ProfileEditor from "../components/college/ProfileEditor.jsx";
import ProposalEditor from "../components/college/ProposalEditor.jsx";
import { Card, Empty, ErrorBanner, labelize, Page } from "../components/ui.jsx";
import { analyzeCollege, calculateScore, errorText, fetchAnalyses, fetchCollege, fetchOutreach, fetchPartnership, fetchProposals, fetchScores, generateEmailDraft, generateProposal } from "../services/api.js";

const TABS = [["profile", "Profile"], ["placements", "Placements"], ["analysis", "Analysis"], ["proposal", "Proposal and email"], ["followup", "Follow-up"]];

export default function CollegeDetailsPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([key]) => key === params.get("tab")) ? params.get("tab") : "profile";
  const [data, setData] = React.useState(null);
  const [loadError, setLoadError] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState("");
  const [editing, setEditing] = React.useState(false);

  const patch = React.useCallback((changes) => setData((current) => ({ ...current, ...changes })), []);
  const loadPartnership = React.useCallback(async () => {
    const result = await fetchPartnership(id);
    patch({ partnership: result.item, suggestion: result.suggestion });
  }, [id, patch]);

  React.useEffect(() => {
    setData(null); setLoadError("");
    Promise.all([fetchCollege(id), fetchAnalyses(id), fetchScores(id), fetchProposals(id), fetchOutreach(id), fetchPartnership(id)])
      .then(([college, analyses, scores, proposals, outreach, partnership]) => setData({
        college,
        analysis: analyses.items[0] || null,
        score: scores.items[0] || null,
        proposal: proposals.items[0] || null,
        outreach: outreach.items.find((item) => item.channel === "email" && !item.archivedAt) || null,
        archived: outreach.items.filter((item) => item.archivedAt || item.channel !== "email"),
        partnership: partnership.item,
        suggestion: partnership.suggestion
      }))
      .catch((requestError) => setLoadError(errorText(requestError, "Unable to load college profile.")));
  }, [id]);

  if (!data) return <Page title="College profile">{loadError ? <ErrorBanner message={loadError} /> : <p className="muted">Loading profile…</p>}<Link to="/colleges">Back to colleges</Link></Page>;
  const { college, analysis, score, proposal, outreach } = data;

  // A failed action shows a message but keeps the page and any unsaved work on screen.
  async function run(name, action, fallback, nextTab) {
    setBusy(name); setError("");
    try {
      patch(await action());
      if (nextTab) setParams({ tab: nextTab }, { replace: true });
      await loadPartnership();
    } catch (requestError) { setError(errorText(requestError, fallback)); }
    finally { setBusy(""); }
  }
  const afterChange = (changes) => { patch(changes); loadPartnership().catch(() => {}); };
  const reloadCollege = async () => patch({ college: await fetchCollege(id) });

  return (
    <Page title={college.name} subtitle={[college.city, college.district, college.state].filter(Boolean).join(", ")} actions={<>
      <button type="button" className="button primary" disabled={Boolean(busy)} onClick={() => run("analyze", async () => ({ analysis: await analyzeCollege(id) }), "Unable to analyze college.", "analysis")}>{busy === "analyze" ? "Analyzing…" : "Analyze"}</button>
      <button type="button" className="button" disabled={Boolean(busy) || !analysis} onClick={() => run("score", async () => ({ score: await calculateScore(id) }), "Unable to calculate score.", "analysis")}>{busy === "score" ? "Scoring…" : "Calculate score"}</button>
      <button type="button" className="button" disabled={Boolean(busy) || !analysis} onClick={() => run("proposal", async () => ({ proposal: await generateProposal(id) }), "Unable to generate proposal.", "proposal")}>{busy === "proposal" ? "Generating…" : "Generate proposal"}</button>
    </>}>
      <ErrorBanner message={error} onClose={() => setError("")} />
      <div className="tabs" role="tablist">{TABS.map(([key, label]) => <button type="button" role="tab" aria-selected={tab === key} key={key} onClick={() => setParams({ tab: key }, { replace: true })}>{label}</button>)}</div>

      <div className="tab-panel" hidden={tab !== "profile"}>
        <div className="split">
          <Card title="Departments and branches"><p>{college.departments?.join(", ") || "Unknown"}</p><p className="muted">{college.branches?.join(" · ") || "Unknown"}</p></Card>
          <Card title="Needs and goals"><p><strong>Training:</strong> {college.trainingRequirements?.join(", ") || "Not recorded"}</p><p><strong>Placement:</strong> {college.placementRequirements?.join(", ") || "Not recorded"}</p><p><strong>Collaboration:</strong> {college.collaborationGoals?.join(", ") || "Not recorded"}</p></Card>
        </div>
        <Card title="Profile data quality" aside={<button type="button" className="button" onClick={() => setEditing((value) => !value)}>{editing ? "Close editor" : "Edit college"}</button>}>
          <div className="quality">{Object.entries(college.dataQuality || {}).map(([field, quality]) => <div key={field}><strong>{labelize(field)}</strong><span className={`pill quality-${quality.status}`}>{labelize(quality.status)}</span><small>{quality.sourceUrl ? <a href={quality.sourceUrl} target="_blank" rel="noreferrer">Source</a> : "No source"}{quality.retrievedAt ? ` · ${String(quality.retrievedAt).slice(0, 10)}` : ""} · {labelize(quality.dataOrigin)}</small></div>)}</div>
        </Card>
        {editing && <ProfileEditor college={college} onSaved={(saved) => { patch({ college: { ...college, ...saved } }); setEditing(false); }} onError={setError} />}
        <Contacts collegeId={id} initialContacts={college.contacts || []} onError={setError} onChanged={(contacts) => patch({ college: { ...college, contacts } })} />
      </div>

      <div className="tab-panel" hidden={tab !== "placements"}><Placements collegeId={id} metrics={college.placementMetrics} onSaved={reloadCollege} onError={setError} /></div>
      <div className="tab-panel" hidden={tab !== "analysis"}><Analysis analysis={analysis} score={score} /></div>

      <div className="tab-panel" hidden={tab !== "proposal"}>
        {!proposal ? <Card><Empty>{analysis ? "Choose “Generate proposal” above." : "Analyze the college first, then generate a proposal."}</Empty></Card> : <>
          <ProposalEditor proposal={proposal} onSaved={(saved) => afterChange({ proposal: saved })} onError={setError} />
          <Card title="Email draft" aside={<button type="button" className="button" disabled={Boolean(busy)} onClick={() => run("email", async () => ({ outreach: await generateEmailDraft(id) }), "Unable to generate email draft.")}>{outreach ? "New draft from proposal" : "Generate email draft"}</button>}>
            {outreach ? <EmailEditor message={outreach} onSaved={(saved) => afterChange({ outreach: saved })} onError={setError} /> : <Empty>No email draft yet.</Empty>}
          </Card>
        </>}
      </div>

      <div className="tab-panel" hidden={tab !== "followup"}><FollowUp collegeId={id} partnership={data.partnership} suggestion={data.suggestion} archived={data.archived} onChanged={loadPartnership} onError={setError} /></div>
    </Page>
  );
}
