export const MAX_COLLEGES = 5;

const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const BRANCH_PATTERNS = [
  ["CSE", /\bcse\b|computer science/i],
  ["IT", /\bIT\b|[/,]\s*it\b|information technology/],
  ["ECE", /\bece\b|electronics and communication/i],
  ["EEE", /\beee\b|electrical and electronics/i],
  ["Mechanical", /\bmech(anical)?\b/i],
  ["Civil", /\bcivil\b/i],
  ["AI-DS", /\bai[-& ]?ds\b|data science|artificial intelligence/i]
];
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const findKnown = (text, values) => [...values].filter(Boolean).sort((a, b) => b.length - a.length).find((value) => new RegExp(`\\b${escape(value)}\\b`, "i").test(text));

// Rule-based on purpose: the shortlist must be predictable and must never invent a filter.
export function parseAgentRequest(request, known = { cities: [], districts: [], states: [] }) {
  const text = String(request || "").trim();
  const amount = text.match(/\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)\b(?=[\w\s-]{0,30}?colleges?)/i)?.[1];
  const requested = amount ? NUMBER_WORDS[amount.toLowerCase()] || Number(amount) : MAX_COLLEGES;
  const city = findKnown(text, known.cities);
  const district = city ? undefined : findKnown(text, known.districts);
  const state = findKnown(text, known.states);
  const branches = BRANCH_PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
  const place = !city && !district && !state ? text.match(/\bin\s+([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?)/)?.[1] : undefined;
  return {
    limit: Math.min(Math.max(requested, 1), MAX_COLLEGES),
    requested,
    city: city || null,
    district: district || null,
    state: state || null,
    branches,
    unknownPlace: place && !BRANCH_PATTERNS.some(([, pattern]) => pattern.test(place)) ? place : null
  };
}

export function matchesCriteria(college, criteria) {
  const same = (left, right) => String(left || "").toLowerCase() === String(right).toLowerCase();
  if (criteria.city && !same(college.city, criteria.city)) return false;
  if (criteria.district && !same(college.district, criteria.district)) return false;
  if (criteria.state && !same(college.state, criteria.state)) return false;
  return !criteria.branches.length || criteria.branches.some((branch) => college.branches?.some((item) => same(item, branch)));
}
