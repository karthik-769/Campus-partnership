const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function buildCollegeFilters(query = {}) {
  const filters = {};
  const { q, city, district, state, branch, institutionType } = query;
  if (q?.trim()) {
    const search = new RegExp(escapeRegex(q.trim()), "i");
    filters.$or = [{ name: search }, { city: search }, { district: search }, { state: search }, { institutionType: search }];
  }
  for (const [key, value] of [["city", city], ["district", district], ["state", state], ["institutionType", institutionType]]) {
    if (value?.trim()) filters[key] = new RegExp(`^${escapeRegex(value.trim())}$`, "i");
  }
  if (branch?.trim()) filters.branches = { $in: [new RegExp(`^${escapeRegex(branch.trim())}$`, "i")] };
  return filters;
}
