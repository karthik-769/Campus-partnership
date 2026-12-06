import React from "react";
import { BranchBars, TrendChart } from "../components/charts.jsx";
import { Card, ErrorBanner, Page, Stat, useLoad } from "../components/ui.jsx";
import { fetchSummary } from "../services/api.js";

export default function PlacementsPage() {
  const { data, error } = useLoad(fetchSummary);
  return (
    <Page title="Placements" subtitle="Only records with both eligible and placed counts are included">
      <ErrorBanner message={error} />
      {data && <>
        <div className="stats">
          <Stat value={data.placement.totalRecords} label="Placement records" />
          <Stat value={data.placement.usableRecords} label="With both counts" />
          <Stat value={data.placement.totalRecords - data.placement.usableRecords} label="Incomplete (left out)" />
          <Stat value={data.placement.syntheticRecords} label="Demo records used" tinted />
        </div>
        <Card title="Placement rate by academic year"><TrendChart data={data.placement.trend} /></Card>
        <Card title="Placement rate by branch"><BranchBars data={data.placement.byBranch} /></Card>
      </>}
    </Page>
  );
}
