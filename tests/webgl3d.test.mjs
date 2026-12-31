import test from "node:test";
import assert from "node:assert/strict";
import { buildVehicleMesh } from "../vehicle3d.js";
import { createVehicleTriangleData } from "../webgl3d.js";

test("converts the Corolla mesh into valid WebGL triangles", () => {
  const mesh = buildVehicleMesh("corolla", "#9b303b");
  const vertices = createVehicleTriangleData(mesh, 2, 0);
  assert.ok(vertices.length > 0);
  assert.equal(vertices.length % 21, 0, "each triangle must contain three 7-float vertices");
  assert.ok(Array.from(vertices).every(Number.isFinite));
});

test("steering changes the projected WebGL geometry", () => {
  const mesh = buildVehicleMesh("corolla", "#9b303b");
  const straight = createVehicleTriangleData(mesh, 2, 0);
  const turned = createVehicleTriangleData(mesh, 2, 0.18);
  assert.equal(straight.length, turned.length);
  assert.notDeepEqual(Array.from(straight.slice(0, 30)), Array.from(turned.slice(0, 30)));
});

test("keeps all generated colour channels within WebGL range", () => {
  const vertices = createVehicleTriangleData(buildVehicleMesh("corolla", "#9b303b"), 1.8);
  for (let i = 3; i < vertices.length; i += 7) {
    for (let channel = 0; channel < 4; channel++) {
      assert.ok(vertices[i + channel] >= 0 && vertices[i + channel] <= 1);
    }
  }
});
