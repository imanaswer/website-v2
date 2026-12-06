import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeFaculty, departmentsOf, filterSortGroup, isPrincipal, principalOf, departmentOf, subjectOf, DEPARTMENTS } from "./faculty.js";

const rows = [
  { id: 1, name: "Bina", subject: "Hindi", department: "Languages", photo_url: "b.jpg", active: true },
  { id: 2, name: "Asha", subject: "Physics", department: "Sciences", photo_url: "a.jpg", active: true },
  { id: 3, name: "Cara", subject: "English", department: "Languages", photo_url: "c.jpg", active: false },
];

test("normalizeFaculty maps photo_url -> photo", () => {
  const p = normalizeFaculty(rows);
  assert.equal(p[0].photo, "b.jpg");
  assert.equal(p[0].id, 1);
});

test("normalizeFaculty maps photo_pos -> photoPos, empty when unset", () => {
  const p = normalizeFaculty([
    { id: 1, name: "Bina", photo_url: "b.jpg", photo_pos: "40% 15%" },
    { id: 2, name: "Asha", photo_url: "a.jpg" },
  ]);
  assert.equal(p[0].photoPos, "40% 15%");
  assert.equal(p[1].photoPos, "");
});

test("departmentsOf is unique, first-seen order", () => {
  assert.deepEqual(departmentsOf(normalizeFaculty(rows)), ["Languages", "Mathematics & Sciences"]);
});

test("filterSortGroup drops inactive and groups by department", () => {
  const groups = filterSortGroup(normalizeFaculty(rows), { query: "", department: "", sort: "default" });
  assert.deepEqual(groups.map((g) => g.name), ["Languages", "Mathematics & Sciences"]);
  assert.deepEqual(groups[0].people.map((p) => p.name), ["Bina"]); // Cara inactive
});

test("query filters by name (case-insensitive)", () => {
  const groups = filterSortGroup(normalizeFaculty(rows), { query: "as", department: "", sort: "default" });
  assert.deepEqual(groups.flatMap((g) => g.people).map((p) => p.name), ["Asha"]);
});

test("department filter narrows to one group", () => {
  const groups = filterSortGroup(normalizeFaculty(rows), { query: "", department: "Mathematics & Sciences", sort: "default" });
  assert.deepEqual(groups.map((g) => g.name), ["Mathematics & Sciences"]);
});

test("name-asc sorts within groups", () => {
  const many = normalizeFaculty([
    { id: 1, name: "Zed", department: "X", active: true },
    { id: 2, name: "Ann", department: "X", active: true },
  ]);
  const groups = filterSortGroup(many, { query: "", department: "", sort: "name-asc" });
  assert.deepEqual(groups[0].people.map((p) => p.name), ["Ann", "Zed"]);
});

test("name sort reorders within groups but keeps department order stable", () => {
  const people = normalizeFaculty([
    { id: 1, name: "Zed", department: "Languages", active: true },
    { id: 2, name: "Bea", department: "Sciences", active: true },
    { id: 3, name: "Ann", department: "Languages", active: true },
  ]);
  const groups = filterSortGroup(people, { query: "", department: "", sort: "name-asc" });
  assert.deepEqual(groups.map((g) => g.name), ["Languages", "Mathematics & Sciences"]); // group order unchanged
  assert.deepEqual(groups[0].people.map((p) => p.name), ["Ann", "Zed"]);  // sorted within group
});

test("principalOf picks the row designated Principal, not Vice Principal", () => {
  const p = principalOf([
    { name: "V", designation: "Vice Principal", photo_url: "v.jpg" },
    { name: "P", designation: " principal ", photo_url: "p.jpg", photo_pos: "50% 10%" },
  ]);
  assert.deepEqual(p, { name: "P", photo: "p.jpg", photoPos: "50% 10%" });
  assert.equal(isPrincipal({ designation: "Vice Principal" }), false);
});

test("principalOf falls back when no Principal entry exists", () => {
  const p = principalOf(null);
  assert.equal(p.name, "Vimala Jayaraj");
  assert.ok(p.photo);
});

// The messy values actually entered on the live site.
const LIVE = [
  { name: "Poonam", subject: "English", department: "Languages" },
  { name: "Sabitha", designation: "Primary teacher", subject: "Montessori", department: "KG" },
  { name: "Vishnupriya", designation: "Primary teacher", subject: "Montessori", department: null },
  { name: "Shilpa", designation: "HSST", subject: null, department: "BUSINESS STUDIES" },
  { name: "Adita Rose", designation: "HSST", subject: null, department: "Chemistry" },
  { name: "Shamna", designation: "Hsst", subject: null, department: " mathematics " },
  { name: "Stella", designation: "HSST", subject: null, department: "English" },
  { name: "Shimna", subject: "Biology", department: "Sciences" },
  { name: "Adita Shah", subject: "Gujarathi", department: "Gujarathi" },
  { name: "Jasna", subject: "Mathematics", department: "Mathematics & Sciences" },
  { name: "Roshni", subject: "Economics", department: "Commerce" },
  { name: "Megha", subject: "Computer", department: "Computer Science" },
  { name: "Dhanya", subject: "Drawing", department: "Early Years & Arts" },
];

test("departmentOf folds live free-text values into the five departments", () => {
  assert.deepEqual(LIVE.map(departmentOf), [
    "Languages", "Early Years & Arts", "Early Years & Arts", "Commerce", "Mathematics & Sciences",
    "Mathematics & Sciences", "Languages", "Mathematics & Sciences", "Languages",
    "Mathematics & Sciences", "Commerce", "Computer Science", "Early Years & Arts",
  ]);
});

test("unknown departments are kept (tidied) and listed after the fixed ones", () => {
  assert.equal(departmentOf({ department: "PHYSICAL EDUCATION" }), "Physical Education");
  assert.equal(departmentOf({}), "Faculty");
  const people = normalizeFaculty([{ name: "Z", department: "PHYSICAL EDUCATION" }, ...LIVE]);
  assert.deepEqual(departmentsOf(people), [...DEPARTMENTS, "Physical Education"]);
  assert.deepEqual(filterSortGroup(people).map((g) => g.name), [...DEPARTMENTS, "Physical Education"]);
});

test("subjectOf falls back to a subject typed into Department, never a department name", () => {
  assert.deepEqual(LIVE.map(subjectOf), [
    "English", "Montessori", "Montessori", "Business Studies", "Chemistry", "Mathematics", "English",
    "Biology", "Gujarathi", "Mathematics", "Economics", "Computer", "Drawing",
  ]);
  assert.equal(subjectOf({ department: "Sciences" }), "");
  assert.equal(subjectOf({ department: "KG" }), "");
});
