import React from "react";
import { Card, ErrorBanner, Page, Pill } from "../components/ui.jsx";
import { fetchScoringSettings, saveScoringSettings } from "../services/api.js";

const factorLabels = {
  placement_gap: "Placement gap",
  student_opportunity: "Student opportunity",
  data_freshness: "Data freshness",
  recruiter_activity: "Recruiter activity",
  training_need: "Training need"
};
const defaults = { placement_gap: 30, student_opportunity: 20, data_freshness: 15, recruiter_activity: 15, training_need: 20 };

export default function SettingsPage() {
  const [weights, setWeights] = React.useState(defaults);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const total = Object.values(weights).reduce((sum, value) => sum + (Number(value) || 0), 0);

  React.useEffect(() => {
    fetchScoringSettings().then((settings) => setWeights(settings.weights || defaults))
      .catch((requestError) => setError(requestError.response?.data?.error || "Could not load scoring settings."))
      .finally(() => setLoading(false));
  }, []);

  function update(name, value) { setWeights((current) => ({ ...current, [name]: value === "" ? "" : Number(value) })); }
  async function save(event) {
    event.preventDefault();
    setError(""); setMessage("");
    if (total !== 100 || Object.values(weights).some((weight) => !Number.isInteger(weight) || weight < 0 || weight > 100)) {
      setError("Use whole-number weights from 0 to 100 that add up to exactly 100.");
      return;
    }
    setSaving(true);
    try { const saved = await saveScoringSettings(weights); setWeights(saved.weights); setMessage("Scoring weights saved."); }
    catch (requestError) { setError(requestError.response?.data?.details || requestError.response?.data?.error || "Could not save scoring settings."); }
    finally { setSaving(false); }
  }

  return (
    <Page title="Opportunity scoring" subtitle="Adjust factor importance. New calculations use these weights.">
      <ErrorBanner message={error} />{message && <div className="banner success" role="status">{message}</div>}
      <Card title="Factor weights" aside={<Pill tone={total === 100 ? "good" : "bad"}>{total} / 100</Pill>} className="narrow">
        <form onSubmit={save}>
          {loading ? <p className="muted">Loading scoring settings…</p> : <div className="weights">{Object.entries(factorLabels).map(([name, label]) => <label key={name}><span>{label}</span><input type="number" min="0" max="100" step="1" value={weights[name]} onChange={(event) => update(name, event.target.value)} required /><span>%</span></label>)}</div>}
          <p className="muted">Rating × weight ÷ 5 contributes the factor’s points. Missing evidence stays unknown and lowers coverage; it is not scored as zero.</p>
          <button className="button primary" disabled={loading || saving || total !== 100}>{saving ? "Saving…" : "Save weights"}</button>
        </form>
      </Card>
    </Page>
  );
}
