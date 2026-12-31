import test from "node:test";
import assert from "node:assert/strict";
import {buildVehicleMesh,VEHICLE_TYPES,vehicleProfile} from "../vehicle3d.js";

test("the player Corolla mesh has body, cabin, bumpers, lights and four wheels",()=>{
 const mesh=buildVehicleMesh("corolla","#9b303b");
 assert.equal(mesh.type,"corolla");
 assert.ok(mesh.faces.length>=25);
 assert.equal(mesh.width,31);
 assert.equal(mesh.length,58);
 assert.ok(mesh.faces.some(face=>face.c==="#9b303b"));
});

test("NPC vehicle profiles provide visibly different body proportions",()=>{
 assert.deepEqual(VEHICLE_TYPES,["corolla","hatch","sedan","wagon","van","compact"]);
 const lengths=VEHICLE_TYPES.slice(1).map(type=>vehicleProfile(type).length);
 assert.ok(new Set(lengths).size>=4);
 assert.ok(vehicleProfile("van").width>vehicleProfile("compact").width);
});

test("unknown vehicle profile safely falls back to a sedan mesh",()=>{
 assert.equal(buildVehicleMesh("unknown").type,"sedan");
});
