export function normalizeCollegeIdentity(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function sameCollegeIdentity(left, right) {
  return normalizeCollegeIdentity(left.name) === normalizeCollegeIdentity(right.name)
    && normalizeCollegeIdentity(left.city) === normalizeCollegeIdentity(right.city)
    && normalizeCollegeIdentity(left.state) === normalizeCollegeIdentity(right.state);
}
