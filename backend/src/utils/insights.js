// Scores are kept as history, so only the newest one per college is counted.
export function latestByCollege(newestFirst) {
  const seen = new Map();
  for (const item of newestFirst) if (!seen.has(String(item.collegeId))) seen.set(String(item.collegeId), item);
  return [...seen.values()];
}

// Rates use only records that publish both counts; unknown values are left out, never zero.
function rates(metrics, key) {
  const groups = new Map();
  for (const metric of metrics) {
    if (metric.eligibleCount == null || metric.placedCount == null || metric.eligibleCount <= 0) continue;
    const group = groups.get(metric[key]) || { eligible: 0, placed: 0, records: 0 };
    group.eligible += metric.eligibleCount;
    group.placed += metric.placedCount;
    group.records += 1;
    groups.set(metric[key], group);
  }
  return [...groups].map(([name, group]) => ({ name, rate: Math.round((group.placed / group.eligible) * 100), ...group }));
}

export function placementSummary(metrics) {
  const usable = metrics.filter((metric) => metric.eligibleCount > 0 && metric.placedCount != null);
  return {
    trend: rates(usable, "academicYear").sort((a, b) => a.name.localeCompare(b.name)),
    byBranch: rates(usable, "branch").sort((a, b) => b.rate - a.rate),
    usableRecords: usable.length,
    totalRecords: metrics.length,
    syntheticRecords: usable.filter((metric) => metric.dataOrigin === "synthetic_demo").length
  };
}
