import React from "react";
import { Link } from "react-router-dom";
import { BranchBars, TrendChart } from "../components/charts.jsx";
import { Card, ErrorBanner, labelize, Page, Rows, shortDate, Stat, useLoad } from "../components/ui.jsx";
import { fetchSummary } from "../services/api.js";

export default function DashboardPage() {
  const { data, error } = useLoad(fetchSummary);
  if (!data) return <Page title="Partnership overview">{error ? <ErrorBanner message={error} /> : <p className="muted">Loading…</p>}</Page>;
  const { metrics, matches, placement, followUps } = data;
  return (
    <Page title="Partnership overview" subtitle="Colleges, opportunities and next actions" actions={<Link className="button primary" to="/agent">Run agent</Link>}>
      <div className="stats">
        <Stat value={metrics.totalColleges} label="Colleges" />
        <Stat value={metrics.trainingPrograms} label="Training programmes" />
        <Stat value={metrics.awaitingApproval} label="Emails awaiting approval" />
        <Stat value={metrics.strongMatches} label="Strong matches" tinted />
      </div>
      <div className="split">
        <Card title="Placement trend">
          <TrendChart data={placement.trend} />
          <p className="muted">Placed ÷ eligible across {placement.usableRecords} records{placement.syntheticRecords ? ` (${placement.syntheticRecords} are demo data)` : ""}</p>
        </Card>
        <Card title="Best opportunities" aside={<Link to="/matches">View all</Link>}>
          <Rows empty="No scores yet. Run the agent to rank colleges." items={matches.slice(0, 5).map((match) => ({ key: match.college._id, title: <Link to={`/colleges/${match.college._id}`}>{match.college.name}</Link>, sub: `${match.college.city} · ${match.category}, ${match.dataCoverage}% data coverage`, badge: match.score == null ? "?" : Math.round(match.score) }))} />
        </Card>
        <Card title="Placement by branch"><BranchBars data={placement.byBranch.slice(0, 6)} /></Card>
        <Card title="Upcoming follow-ups" aside={<Link to="/followups">Pipeline</Link>}>
          <Rows empty="Nothing is due in the next 7 days." items={[...followUps.due, ...followUps.upcoming].slice(0, 5).map((item) => ({ key: item._id, title: <Link to={`/colleges/${item.collegeId._id}`}>{item.nextAction || "Follow up"}</Link>, sub: `${item.collegeId.name} · ${labelize(item.status)}`, badge: shortDate(item.nextFollowUpDate) }))} />
        </Card>
      </div>
    </Page>
  );
}
