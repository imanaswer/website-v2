/* Pure transforms for the faculty listing: normalize DB rows, derive the
 * department filter options, and produce department-grouped results after
 * search/filter/sort. No React, no DOM — unit-tested. */

export function normalizeFaculty(rows) {
  return (Array.isArray(rows) ? rows : []).map((r) => ({
    id: r.id,
    name: r.name,
    subject: r.subject || "",
    department: r.department || "Faculty",
    photo: r.photo_url || "",
    photoPos: r.photo_pos || "",
    active: r.active !== false,
  }));
}

export function departmentsOf(people) {
  const seen = [];
  for (const p of people) if (!seen.includes(p.department)) seen.push(p.department);
  return seen;
}

export function filterSortGroup(people, { query = "", department = "", sort = "default" } = {}) {
  const q = query.trim().toLowerCase();
  let list = people.filter((p) => p.active);
  if (q) list = list.filter((p) => p.name.toLowerCase().includes(q));
  if (department) list = list.filter((p) => p.department === department);

  // Group by first-seen department order — stable regardless of sort.
  const order = [];
  const map = new Map();
  for (const p of list) {
    if (!map.has(p.department)) { map.set(p.department, []); order.push(p.department); }
    map.get(p.department).push(p);
  }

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
    photo: r?.photo_url || "https://www.srigujaratividhyalaya.com/wp-content/uploads/2023/05/vimala-jayaraj.jpg",
    photoPos: r?.photo_pos || "",
  };
}
