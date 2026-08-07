/* Photo focal point — a CSS object-position value like "52% 22%" stored per
 * person, so an admin can reframe a photo without re-cropping the file.
 *
 * Shared by the API (trust boundary — see api/_lib/schemas.js) and the admin
 * picker, so both agree on exactly what a valid value is. No React, no DOM.
 */

/* The site-wide framing used when nobody has picked a focal point. Matches the
 * long-standing default in components/Img.jsx — changing it moves every
 * unadjusted image on the site, so it lives here in one place. */
export const DEFAULT_POS = "center 30%";

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

/* Build a stored value from fractions (0..1) of the preview box. */
export function posFromFraction(fx, fy) {
  return `${clamp(fx * 100)}% ${clamp(fy * 100)}%`;
}

/* Accept only "N% M%" with both parts in 0..100. Anything else -> "" ("use the
 * default"), so a malformed value can never reach the page as broken CSS. */
export function normalizePos(value) {
  const m = /^\s*(\d{1,3})%\s+(\d{1,3})%\s*$/.exec(String(value ?? ""));
  if (!m) return "";
  const x = Number(m[1]);
  const y = Number(m[2]);
  if (x > 100 || y > 100) return "";
  return `${x}% ${y}%`;
}

/* What Img should actually render for a (possibly empty/invalid) stored value. */
export function posOrDefault(value) {
  return normalizePos(value) || DEFAULT_POS;
}

/* Where the admin picker should draw its crosshair, as {x, y} percentages.
 * An unset value shows the crosshair on DEFAULT_POS ("center 30%") so the
 * marker always starts where the photo is actually framed today. */
export function posToPercent(value) {
  const m = /^(\d{1,3})% (\d{1,3})%$/.exec(normalizePos(value));
  return m ? { x: Number(m[1]), y: Number(m[2]) } : { x: 50, y: 30 };
}
