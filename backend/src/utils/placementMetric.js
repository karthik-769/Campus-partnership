const STALE_AFTER_DAYS = 365;

export function calculatePlacementRate(eligibleCount, placedCount) {
  if (eligibleCount == null || placedCount == null) return null;
  if (eligibleCount <= 0 || placedCount < 0 || placedCount > eligibleCount) return null;
  return Number(((placedCount / eligibleCount) * 100).toFixed(2));
}

export function getFreshness(retrievedAt) {
  if (!retrievedAt) return "unknown";
  const ageInDays = (Date.now() - new Date(retrievedAt).getTime()) / 86400000;
  return ageInDays > STALE_AFTER_DAYS ? "stale" : "current";
}

export function withFreshness(metric) {
  return { ...metric, freshness: getFreshness(metric.retrievedAt) };
}
