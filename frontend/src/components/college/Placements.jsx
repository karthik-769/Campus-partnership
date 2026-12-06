import React from "react";
import { createPlacementMetric, errorText } from "../../services/api.js";
import { Card, Empty, labelize } from "../ui.jsx";

const initialMetric = { academicYear: "2025-26", branch: "CSE", eligibleCount: "", placedCount: "", recruiterNames: "", averageLpa: "", highestLpa: "", sourceUrl: "", retrievedAt: "", confidence: "unknown", verificationStatus: "unknown" };
const number = (value) => (value === "" ? null : Number(value));

export default function Placements({ collegeId, metrics, onSaved, onError }) {
  const [metric, setMetric] = React.useState(initialMetric);
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const change = (event) => setMetric((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function submit(event) {
    event.preventDefault(); setSaving(true); onError("");
    const { averageLpa, highestLpa, ...rest } = metric;
    try {
      await createPlacementMetric(collegeId, {
        ...rest,
        eligibleCount: number(rest.eligibleCount),
        placedCount: number(rest.placedCount),
        packageMetrics: Object.fromEntries(Object.entries({ averageLpa, highestLpa }).filter(([, value]) => value !== "").map(([key, value]) => [key, Number(value)])),
        recruiterNames: rest.recruiterNames.split(",").map((item) => item.trim()).filter(Boolean),
        retrievedAt: rest.retrievedAt || null,
        dataOrigin: "user_provided"
      });
      await onSaved();
      setMetric(initialMetric); setOpen(false);
    } catch (error) { onError(errorText(error, "Unable to save placement metric.")); }
    finally { setSaving(false); }
  }

  const input = (name, label, props = {}) => <label><span>{label}</span><input name={name} value={metric[name]} onChange={change} {...props} /></label>;
  return (
    <Card title="Placement indicators" aside={<button type="button" className="button" onClick={() => setOpen((value) => !value)}>{open ? "Close" : "Add metric"}</button>}>
      <p className="muted">Unknown values stay unknown; they are never treated as zero.</p>
      {open && <form className="fields" onSubmit={submit}>
        {input("academicYear", "Academic year", { required: true })}
        {input("branch", "Branch", { required: true })}
        {input("eligibleCount", "Eligible count", { type: "number", min: 0 })}
        {input("placedCount", "Placed count", { type: "number", min: 0 })}
        {input("recruiterNames", "Recruiters, comma separated")}
        {input("averageLpa", "Average package (LPA)", { type: "number", min: 0, step: "0.1" })}
        {input("highestLpa", "Highest package (LPA)", { type: "number", min: 0, step: "0.1" })}
        {input("sourceUrl", "Source URL", { type: "url", placeholder: "https://..." })}
        {input("retrievedAt", "Retrieved date", { type: "date" })}
        <label><span>Confidence</span><select name="confidence" value={metric.confidence} onChange={change}>{["unknown", "high", "medium", "low"].map((item) => <option key={item} value={item}>{labelize(item)}</option>)}</select></label>
        <label><span>Verification status</span><select name="verificationStatus" value={metric.verificationStatus} onChange={change}>{["unknown", "verified", "unverified", "stale", "conflicting"].map((item) => <option key={item} value={item}>{labelize(item)}</option>)}</select></label>
        <button className="button primary" disabled={saving}>{saving ? "Saving…" : "Save metric"}</button>
      </form>}
      {!metrics?.length ? <Empty>No placement metrics recorded.</Empty> : (
        <div className="table-wrap"><table>
          <thead><tr>{["Year", "Branch", "Eligible", "Placed", "Rate", "Avg LPA", "Highest LPA", "Recruiters", "Source", "Retrieved", "Status"].map((head) => <th key={head}>{head}</th>)}</tr></thead>
          <tbody>{metrics.map((item) => (
            <tr key={item._id}>
              <td>{item.academicYear}</td><td>{item.branch}</td>
              <td>{item.eligibleCount ?? "Unknown"}</td><td>{item.placedCount ?? "Unknown"}</td>
              <td>{item.placementRate == null ? "Unknown" : `${item.placementRate}%`}</td>
              <td>{item.packageMetrics?.averageLpa ?? "Unknown"}</td><td>{item.packageMetrics?.highestLpa ?? "Unknown"}</td>
              <td className="wrap">{item.recruiterNames?.join(", ") || "Unknown"}</td>
              <td>{item.sourceUrl ? <a href={item.sourceUrl} target="_blank" rel="noreferrer">Open</a> : "None"}</td>
              <td>{item.retrievedAt ? item.retrievedAt.slice(0, 10) : "Unknown"}{item.freshness === "stale" ? " (stale)" : ""}</td>
              <td>{labelize(item.verificationStatus)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </Card>
  );
}
