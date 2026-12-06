import React from "react";
import { Link } from "react-router-dom";
import { Card, Empty, ErrorBanner, labelize, Page, Pill, useLoad } from "../components/ui.jsx";
import { fetchPartnerships } from "../services/api.js";

export default function FollowUpsPage() {
  const { data, error } = useLoad(fetchPartnerships);
  const [stage, setStage] = React.useState("");
  const all = (data?.items || []).filter((item) => item.collegeId);
  const items = all.filter((item) => !stage || item.status === stage);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Page title="Follow-ups" subtitle="Every college in your pipeline" actions={
      <select aria-label="Filter by stage" value={stage} onChange={(event) => setStage(event.target.value)}>
        <option value="">All stages</option>
        {[...new Set(all.map((item) => item.status))].map((status) => <option key={status} value={status}>{labelize(status)}</option>)}
      </select>
    }>
      <ErrorBanner message={error} />
      <Card>
        {!data ? <p className="muted">Loading…</p> : !items.length ? <Empty>No colleges in the pipeline yet.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>College</th><th>Stage</th><th>Owner</th><th>Next action</th><th>Follow-up date</th></tr></thead>
            <tbody>{items.map((item) => {
              const date = item.nextFollowUpDate?.slice(0, 10);
              return (
                <tr key={item._id}>
                  <td><Link to={`/colleges/${item.collegeId._id}?tab=followup`}>{item.collegeId.name}</Link></td>
                  <td><Pill>{labelize(item.status)}</Pill></td>
                  <td>{item.owner || "Unassigned"}</td>
                  <td>{item.nextAction || "Not set"}</td>
                  <td>{date ? <Pill tone={date <= today ? "bad" : ""}>{date}</Pill> : "Not set"}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
      </Card>
    </Page>
  );
}
