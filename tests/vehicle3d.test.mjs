import test from "node:test";
import assert from "node:assert/strict";
import {buildVehicleMesh,VEHICLE_TYPES,vehicleProfile} from "../vehicle3d.js";

test("the player Corolla mesh has body, cabin, bumpers, lights and four wheels",()=>{
 const mesh=buildVehicleMesh("corolla","#9b303b");
 assert.equal(mesh.type,"corolla");
 assert.ok(mesh.faces.length>=25);
 assert.equal(mesh.width,31);
 assert.equal(mesh.length,58);
 assert.equal(mesh.color,"#9b303b");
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

test("vehicle meshes expose separate glass, details and visible wheel layers",()=>{
 const mesh=buildVehicleMesh("corolla","#9b303b");
 const layers=new Set(mesh.faces.map(part=>part.layer));
 assert.ok(layers.has("glass"));
 assert.ok(layers.has("details"));
 assert.ok(layers.has("wheel"));
 assert.ok(mesh.faces.filter(part=>part.layer==="wheel").length>=48);
});

test("front and rear roof glazing remains visible from the chase camera",()=>{
 const mesh=buildVehicleMesh("corolla","#9b303b");
 const glass=mesh.faces.filter(part=>part.layer==="glass");
 assert.ok(glass.length>=6);
 assert.ok(glass.some(part=>part.v.every(point=>point[2]>29)));
});

test("vehicle mesh includes bonnet, door shut-lines and grille detailing",()=>{
 const mesh=buildVehicleMesh("corolla","#9b303b");
 const details=mesh.faces.filter(part=>part.layer==="details");
 assert.ok(details.length>=24);
 assert.ok(details.some(part=>part.c==="#11191d"));
});
