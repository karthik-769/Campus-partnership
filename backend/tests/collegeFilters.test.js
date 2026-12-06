import test from "node:test";
import assert from "node:assert/strict";
import { buildCollegeFilters } from "../src/utils/collegeFilters.js";

test("builds exact geography, type, and case-insensitive branch filters", () => {
  const filters = buildCollegeFilters({ city: "Hyderabad", district: "Rangareddy", state: "Telangana", institutionType: "Engineering college", branch: "CSE" });
  assert.equal(filters.city.test("hyderabad"), true);
  assert.equal(filters.district.test("RANGAREDDY"), true);
  assert.equal(filters.state.test("telangana"), true);
  assert.equal(filters.institutionType.test("ENGINEERING COLLEGE"), true);
  assert.equal(filters.branches.$in[0].test("cse"), true);
});

test("escapes search input instead of treating it as a regular expression", () => {
  const filters = buildCollegeFilters({ q: "CSE.*" });
  assert.equal(filters.$or[0].name.test("CSE anything"), false);
  assert.equal(filters.$or[0].name.test("CSE.*"), true);
});
