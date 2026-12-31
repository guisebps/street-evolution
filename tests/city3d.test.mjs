import test from "node:test";
import assert from "node:assert/strict";
import { drawRooftopDetails } from "../city3d.js";

test("draws procedural rooftop equipment for a shop", () => {
  const calls = [];
  const projectedQuad = (...args) => calls.push(args);
  drawRooftopDetails({}, { x: 100, y: 200, w: 180, h: 140, type: "shop", seed: 3 }, projectedQuad);
  assert.ok(calls.length >= 4, "equipment faces and ventilation details should be drawn");
  assert.ok(calls.every(call => Array.isArray(call[0]) && call[0].length === 4));
});

test("adds rooftop aerial details to selected towers", () => {
  const calls = [];
  drawRooftopDetails({}, { x: 0, y: 0, w: 220, h: 180, type: "tower", seed: 2 },
    (...args) => calls.push(args));
  assert.ok(calls.length >= 8, "tower should include equipment and aerial geometry");
});

test("supports warehouse roofs with multiple ventilation units", () => {
  const calls = [];
  drawRooftopDetails({}, { x: 0, y: 0, w: 300, h: 260, type: "warehouse", seed: 5 },
    (...args) => calls.push(args));
  assert.ok(calls.length >= 12, "warehouse should receive several rooftop units");
});
