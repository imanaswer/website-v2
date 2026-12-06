/* Pure transforms for the faculty listing: normalize DB rows, derive the
 * department filter options, and produce department-grouped results after
 * search/filter/sort. No React, no DOM — unit-tested. */

/* The school's departments, in the order the Faculty page shows them. The admin
 * Department field offers exactly these. Older entries typed free text (often a
 * subject, in any casing), so departmentOf() maps those words back here. */
export const DEPARTMENTS = ["Languages", "Mathematics & Sciences", "Commerce", "Computer Science", "Early Years & Arts"];

const KEYWORDS = {
  "Languages": ["languages", "language", "english", "malayalam", "hindi", "gujarathi", "gujarati", "sanskrit", "arabic", "tamil", "french"],
  "Mathematics & Sciences": ["mathematics & sciences", "mathematics and sciences", "sciences", "science", "mathematics", "maths", "math", "physics", "chemistry", "biology", "botany", "zoology", "social science", "social studies"],
  "Commerce": ["commerce", "business studies", "accountancy", "accounts", "economics"],
  "Computer Science": ["computer science", "computer", "computers", "computer applications", "it"],
  "Early Years & Arts": ["early years & arts", "early years", "kg", "lkg", "ukg", "montessori", "pre-primary", "drawing", "art", "arts", "music", "dance", "craft"],
};
const LOOKUP = new Map(Object.entries(KEYWORDS).flatMap(([dept, words]) => words.map((w) => [w, dept])));
// Department-level words: never mistaken for a teacher's subject.
const DEPT_WORDS = new Set(["languages", "language", "mathematics & sciences", "mathematics and sciences", "sciences", "science",
  "commerce", "computer science", "early years & arts", "early years", "kg", "lkg", "ukg", "faculty"]);

const key = (s) => String(s ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const titleCase = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase()
  .replace(/(^|[\s(/-])([a-z])/g, (_, pre, c) => pre + c.toUpperCase()).replace(/\bAnd\b/g, "and");

/* Canonical department for a faculty row: its department, else its subject;
 * an unrecognised department keeps its own (tidied) name so it is never dropped. */
export function departmentOf(r) {
  return LOOKUP.get(key(r?.department)) || LOOKUP.get(key(r?.subject))
    || (key(r?.department) ? titleCase(r.department) : "Faculty");
}

/* Subject shown under the name. Some entries left Subject blank and typed the
 * subject into Department instead ("BUSINESS STUDIES") — use that, tidied. */
export function subjectOf(r) {
  const s = String(r?.subject ?? "").trim();
  if (s) return s;
  const d = key(r?.department);
  return d && !DEPT_WORDS.has(d) ? titleCase(r.department) : "";
}

export function normalizeFaculty(rows) {
  return (Array.isArray(rows) ? rows : []).map((r) => ({
    id: r.id,
    name: r.name,
    subject: subjectOf(r),
    department: departmentOf(r),
    photo: r.photo_url || "",
    photoPos: r.photo_pos || "",
    active: r.active !== false,
  }));
}

/* Departments that have people: the fixed list first, in its order, then any
 * unrecognised ones in first-seen order. */
export function departmentsOf(people) {
  const extra = [];
  for (const p of people) if (!DEPARTMENTS.includes(p.department) && !extra.includes(p.department)) extra.push(p.department);
  return [...DEPARTMENTS.filter((d) => people.some((p) => p.department === d)), ...extra];
}

export function filterSortGroup(people, { query = "", department = "", sort = "default" } = {}) {
  const q = query.trim().toLowerCase();
  let list = people.filter((p) => p.active);
  if (q) list = list.filter((p) => p.name.toLowerCase().includes(q));
  if (department) list = list.filter((p) => p.department === department);

  // Group in fixed department order (departmentsOf) — stable regardless of sort.
  const map = new Map();
  for (const p of list) {
    if (!map.has(p.department)) map.set(p.department, []);
    map.get(p.department).push(p);
  }
  const order = departmentsOf(list);

  // Sort only WITHIN each group, never across groups.
  const cmp = sort === "name-asc" ? (a, b) => a.name.localeCompare(b.name)
            : sort === "name-desc" ? (a, b) => b.name.localeCompare(a.name)
            : null;
  return order.map((name) => ({ name, people: cmp ? [...map.get(name)].sort(cmp) : map.get(name) }));
}

/* The Principal is the faculty entry whose designation is exactly "Principal".
 * Their name + photo drive the Principal sections on Home, Academics and Faculty,
 * so the school can change them from the admin. Falls back to the published
 * details until such an entry exists. */
export const isPrincipal = (r) => /^principal$/i.test(String(r?.designation || "").trim());

export function principalOf(rows) {
  const r = (Array.isArray(rows) ? rows : []).find(isPrincipal);
  return {
    name: r?.name || "Vimala Jayaraj",
    photo: r?.photo_url || "/assets/photos/principal.jpg",
    photoPos: r?.photo_pos || "",
  };
}
