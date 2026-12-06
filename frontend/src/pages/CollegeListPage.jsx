import React from "react";
import { Link } from "react-router-dom";
import { Card, Empty, ErrorBanner, labelize, Page, Pill } from "../components/ui.jsx";
import { createCollege, fetchColleges } from "../services/api.js";

const initialForm = {
  name: "",
  institutionType: "Engineering college",
  website: "",
  city: "",
  district: "",
  state: "Telangana",
  branches: "CSE, IT",
  departments: "Computer Science and Engineering, Information Technology",
  trainingRequirements: "Python, SQL",
  placementRequirements: "",
  internshipRequirements: "",
  collaborationGoals: "Technical workshops, placement preparation"
};

export default function CollegeListPage() {
  const [filters, setFilters] = React.useState({ q: "", city: "", district: "", state: "", institutionType: "", branch: "" });
  const [result, setResult] = React.useState({ items: [], pagination: {} });
  const [form, setForm] = React.useState(initialForm);
  const [showForm, setShowForm] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  const loadColleges = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setResult(await fetchColleges({ ...filters, limit: 100 }));
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to load colleges.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  React.useEffect(() => { loadColleges(); }, [loadColleges]);

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submitCollege(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const arrayFields = ["branches", "departments", "placementRequirements", "internshipRequirements", "trainingRequirements", "collaborationGoals"];
      const payload = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [
          key,
          arrayFields.includes(key) ? value.split(",").map((item) => item.trim()).filter(Boolean) : value
        ])
      );
      await createCollege(payload);
      setForm(initialForm);
      setShowForm(false);
      await loadColleges();
    } catch (requestError) {
      setError(requestError.response?.data?.details?.join(", ") || requestError.response?.data?.error || "Unable to create college.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Page title="Colleges" subtitle="Search profiles, review evidence and add prospects" actions={<button type="button" className="button primary" onClick={() => setShowForm((visible) => !visible)}>{showForm ? "Close form" : "Add college"}</button>}>
      {showForm && (
        <Card title="Add college" aside={<span className="muted">Demo records must remain labelled.</span>}>
          <form className="fields" onSubmit={submitCollege}>
            {Object.keys(initialForm).map((field) => (
              <label key={field}>
                <span>{labelize(field)}</span>
                <input name={field} value={form[field]} onChange={updateForm} required={!["district", "website", "placementRequirements", "internshipRequirements", "trainingRequirements", "collaborationGoals"].includes(field)} />
              </label>
            ))}
            <button className="button primary" disabled={saving}>{saving ? "Saving…" : "Save college"}</button>
          </form>
        </Card>
      )}

      <div className="filters">
        <input name="q" value={filters.q} onChange={updateFilter} placeholder="Search name or location" />
        <input name="city" value={filters.city} onChange={updateFilter} placeholder="City" />
        <input name="district" value={filters.district} onChange={updateFilter} placeholder="District" />
        <input name="state" value={filters.state} onChange={updateFilter} placeholder="State" />
        <input name="institutionType" value={filters.institutionType} onChange={updateFilter} placeholder="Institution type" />
        <input name="branch" value={filters.branch} onChange={updateFilter} placeholder="Branch, e.g. CSE" />
      </div>

      <ErrorBanner message={error} onClose={() => setError("")} />
      {loading ? <p className="muted">Loading college records…</p> : (
        <div className="college-grid">
          {result.items.map((college) => (
            <Link className="card college-card" key={college._id} to={`/colleges/${college._id}`}>
              <div><Pill>{labelize(college.source?.dataOrigin || "unknown")}</Pill></div>
              <h2>{college.name}</h2>
              <p className="muted">{college.city}, {college.state}</p>
              <p>{college.branches?.join(" · ") || "Branches unknown"}</p>
              <p className="muted">{college.trainingRequirements?.slice(0, 3).join(", ") || "Training needs not recorded"}</p>
            </Link>
          ))}
          {!result.items.length && <Empty>No colleges match these filters.</Empty>}
        </div>
      )}
    </Page>
  );
}
