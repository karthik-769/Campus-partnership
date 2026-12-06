import React from "react";
import { Card, Empty, labelize, Pill } from "../ui.jsx";

export function formatValue(value) {
  if (value == null) return "Unknown";
  if (typeof value !== "object") return String(value);
  if (Array.isArray(value)) return value.map(formatValue).join(", ");
  const main = value.statement || value.explanation || value.description || value.name;
  return main || Object.entries(value).map(([key, item]) => `${labelize(key)}: ${formatValue(item)}`).join(" · ");
}

function List({ title, items = [], empty }) {
  return <Card title={title}>{items.length ? <ul className="bullets">{items.map((item, index) => <li key={index}>{item?.name && item?.description ? `${item.name}: ${item.description}` : formatValue(item)}</li>)}</ul> : <Empty>{empty}</Empty>}</Card>;
}

export default function Analysis({ analysis, score }) {
  if (!analysis) return <Card><Empty>No analysis yet. Choose “Analyze” above.</Empty></Card>;
  const ai = analysis.analysis || {};
  return (
    <>
      {score && <Card title="Opportunity score" aside={<Pill>{score.category} · {score.status}</Pill>}>
        <div className="score"><strong>{score.displayScore ?? "Unknown"}</strong><span>/ 100 · data coverage {score.dataCoverage}%</span></div>
        <div className="chips">{score.factors.map((factor) => <span key={factor.name}>{labelize(factor.name)} (weight {factor.weight}): <strong>{factor.unknown ? "unknown" : factor.weightedScore}</strong></span>)}</div>
      </Card>}
      <Card title="AI analysis" aside={<Pill>Evidence: {analysis.evidenceConfidence}</Pill>}>
        <p>{formatValue(ai.college_summary)}</p>
        <p className="muted">Model suggestions from {analysis.modelName}. These are inferences, not confirmed facts.{ai.fallback_reason ? ` ${ai.fallback_reason}, so the local model was used.` : ""}</p>
      </Card>
      <div className="split">
        <List title="Identified gaps" items={ai.identified_gaps} empty="No gaps identified." />
        <List title="Recommended programs" items={ai.recommended_programs} empty="No programs recommended." />
        <List title="Opportunities" items={ai.opportunities} empty="No opportunities recommended." />
        <List title="Missing information" items={ai.missing_information} empty="Nothing reported missing." />
        <List title="Placement observations" items={ai.placement_analysis} empty="No placement observations." />
        <List title="Suggested next actions" items={ai.recommended_next_actions} empty="No next actions suggested." />
      </div>
      <Card title="Score factor ratings">
        <div className="factor-grid">{(analysis.scoreFactors || []).map((factor) => <div key={factor.name}><strong>{labelize(factor.name)}</strong><b>{factor.rating === 0 && !factor.evidence?.length ? "Unknown" : `${factor.rating}/5`}</b><p>{factor.explanation}</p></div>)}</div>
      </Card>
    </>
  );
}
