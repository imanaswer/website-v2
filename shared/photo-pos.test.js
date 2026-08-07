import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_POS, posFromFraction, normalizePos, posOrDefault, posToPercent } from "./photo-pos.js";

test("posFromFraction maps 0..1 to whole percentages", () => {
  assert.equal(posFromFraction(0.5, 0.22), "50% 22%");
  assert.equal(posFromFraction(0, 0), "0% 0%");
  assert.equal(posFromFraction(1, 1), "100% 100%");
});

test("posFromFraction clamps values dragged outside the box", () => {
  assert.equal(posFromFraction(-0.4, 1.9), "0% 100%");
});

test("normalizePos accepts well-formed values", () => {
  assert.equal(normalizePos("52% 22%"), "52% 22%");
  assert.equal(normalizePos("  7%   100%  "), "7% 100%");
});

test("normalizePos rejects anything else", () => {
  for (const bad of ["", null, undefined, "center 30%", "50%", "50px 20px",
                     "101% 50%", "50% 200%", "red; background:url(x)", "-5% 10%"]) {
    assert.equal(normalizePos(bad), "", `expected "" for ${JSON.stringify(bad)}`);
  }
});

test("posOrDefault falls back to the site default, never to broken CSS", () => {
  assert.equal(posOrDefault("40% 15%"), "40% 15%");
  assert.equal(posOrDefault(""), DEFAULT_POS);
  assert.equal(posOrDefault("nonsense"), DEFAULT_POS);
});

test("posToPercent puts the crosshair on the stored point", () => {
  assert.deepEqual(posToPercent("40% 15%"), { x: 40, y: 15 });
});

test("posToPercent falls back to where DEFAULT_POS actually frames the photo", () => {
  assert.deepEqual(posToPercent(""), { x: 50, y: 30 });
  assert.deepEqual(posToPercent("junk"), { x: 50, y: 30 });
});

/* Round-trip: dragging to a spot then reading it back must land on that spot,
 * or the crosshair would drift away from the cursor on every edit. */
test("posFromFraction -> posToPercent round-trips", () => {
  const { x, y } = posToPercent(posFromFraction(0.63, 0.18));
  assert.deepEqual({ x, y }, { x: 63, y: 18 });
});
