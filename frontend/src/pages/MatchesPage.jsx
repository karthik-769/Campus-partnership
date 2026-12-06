import React from "react";
import { Link } from "react-router-dom";
import { Card, Empty, ErrorBanner, Page, Pill, useLoad } from "../components/ui.jsx";
import { fetchSummary } from "../services/api.js";

export default function MatchesPage() {
  const { data, error } = useLoad(fetchSummary);
  return (
    <Page title="Matches" subtitle="Colleges ranked by their latest opportunity score">
      <ErrorBanner message={error} />
      <Card>
        {!data ? <p className="muted">Loading…</p> : !data.matches.length ? <Empty>No scores yet. <Link to="/agent">Run the agent</Link> to rank colleges.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>College</th><th>City</th><th>Branches</th><th>Category</th><th>Data coverage</th><th>Score</th></tr></thead>
            <tbody>{data.matches.map((match) => (
              <tr key={match.college._id}>
                <td><Link to={`/colleges/${match.college._id}`}>{match.college.name}</Link></td>
                <td>{match.college.city}</td>
                <td>{match.college.branches?.join(", ")}</td>
                <td>{match.category} <span className="muted">({match.status})</span></td>
                <td>{match.dataCoverage}%</td>
                <td><Pill>{match.score ?? "Unknown"}</Pill></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
    </Page>
  );
}
