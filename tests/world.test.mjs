import test from "node:test";
import assert from "node:assert/strict";
import {
  WORLD, districts, verticalRoads, horizontalRoads, connectorRoads,
  junctions, roadEdges, buildings, parks, districtAt, onRoad,
  circleIntersectsRect, isWithinWorld, buildingAt
} from "../world.js";

test("world dimensions and districts are valid", () => {
  assert.ok(WORLD.width > 0 && WORLD.height > 0);
  assert.ok(districts.length >= 5);
  assert.equal(districtAt(100, 100), "CENTRO ANTIGO");
  assert.equal(districtAt(25200, 22500), "SERRA DA EVOLUÇÃO");
  assert.equal(districtAt(3000, 27000), "PORTO INDUSTRIAL");
});

test("every road edge joins two known junctions", () => {
  const keys = new Set(junctions.map(p => `${p.x}:${p.y}`));
  assert.ok(roadEdges.length > 0);
  for (const edge of roadEdges) {
    assert.ok(keys.has(`${edge.a.x}:${edge.a.y}`), "edge start must be a junction");
    assert.ok(keys.has(`${edge.b.x}:${edge.b.y}`), "edge end must be a junction");
    assert.ok(edge.length > 0);
  }
});

test("the NPC navigation graph is fully connected", () => {
  const key = p => `${p.x}:${p.y}`;
  const visited = new Set([key(junctions[0])]);
  const queue = [junctions[0]];
  while (queue.length) {
    const current = queue.shift();
    for (const edge of roadEdges) {
      let next = null;
      if (key(edge.a) === key(current)) next = edge.b;
      else if (key(edge.b) === key(current)) next = edge.a;
      if (next && !visited.has(key(next))) {
        visited.add(key(next));
        queue.push(next);
      }
    }
  }
  assert.equal(visited.size, junctions.length, "all junctions must be reachable");
});

test("road geometry is recognised at road centres", () => {
  for (const road of verticalRoads) assert.equal(onRoad(road.x, 1200), true);
  for (const road of horizontalRoads) assert.equal(onRoad(1200, road.y), true);
  for (const road of connectorRoads) {
    const x = (road.a.x + road.b.x) / 2;
    const y = (road.a.y + road.b.y) / 2;
    assert.equal(onRoad(x, y), true);
  }
});

test("generated buildings stay inside the world and clear parks", () => {
  assert.ok(buildings.length > 0);
  for (const b of buildings) {
    assert.ok(b.x >= 0 && b.y >= 0);
    assert.ok(b.x + b.w <= WORLD.width && b.y + b.h <= WORLD.height);
    for (const p of parks) {
      const overlaps = b.x < p.x + p.w && b.x + b.w > p.x &&
        b.y < p.y + p.h && b.y + b.h > p.y;
      assert.equal(overlaps, false, `building ${b.id} overlaps a park`);
    }
  }
});



test("expanded road network includes motorway, scenic bends and a roundabout", () => {
  assert.ok(connectorRoads.some(road => road.kind === "motorway"));
  assert.ok(connectorRoads.some(road => road.kind === "scenic"));
  assert.ok(connectorRoads.some(road => road.kind === "mountain"));
  assert.ok(connectorRoads.some(road => road.kind === "urban"));
  assert.ok(connectorRoads.some(road => road.kind === "roundabout"));
  assert.ok(connectorRoads.filter(road => road.kind === "motorway").length >= 6);
  assert.ok(connectorRoads.filter(road => road.kind === "roundabout").length >= 8);
});

test("motorway ramps connect the high-speed route to the city grid", () => {
  const ramps = connectorRoads.filter(road => road.kind === "ramp");
  assert.ok(ramps.length >= 3);
  const keys = new Set(junctions.map(node => `${node.x}:${node.y}`));
  for (const ramp of ramps) {
    assert.ok(keys.has(`${ramp.a.x}:${ramp.a.y}`));
    assert.ok(keys.has(`${ramp.b.x}:${ramp.b.y}`));
  }
});

test("map expansion preserves realistic road widths", () => {
  assert.equal(verticalRoads[0].width, 118);
  assert.equal(horizontalRoads[0].width, 118);
  assert.ok(connectorRoads.find(road => road.kind === "motorway").width > 200);
});

test("vehicle footprint detects rectangle corners without square false positives", () => {
  const obstacle={x:100,y:100,w:40,h:40};
  assert.equal(circleIntersectsRect(90,90,14,obstacle),false);
  assert.equal(circleIntersectsRect(90,100,14,obstacle),true);
  assert.equal(circleIntersectsRect(120,120,14,obstacle),true);
});

test("world bounds keep the complete vehicle footprint inside the map", () => {
  assert.equal(isWithinWorld(18,18,18),true);
  assert.equal(isWithinWorld(17,100,18),false);
  assert.equal(isWithinWorld(WORLD.width-18,100,18),true);
  assert.equal(isWithinWorld(WORLD.width-17,100,18),false);
});

test("expanded city adds long arterials and new connected districts", () => {
  assert.equal(WORLD.width, 30000);
  assert.equal(WORLD.height, 30000);
  assert.ok(verticalRoads.length >= 7);
  assert.ok(horizontalRoads.length >= 6);
  assert.ok(connectorRoads.length >= 7);
  assert.ok(districts.some(d => d.name === "ESTRADA NACIONAL"));
  assert.ok(districts.some(d => d.name === "SERRA DA EVOLUÇÃO"));
  assert.ok(connectorRoads.filter(road => road.kind === "mountain").length >= 60);
  assert.ok(connectorRoads.filter(road => road.kind === "urban").length >= 40);
  assert.ok(districts.some(d => d.name === "PORTO INDUSTRIAL"));
  assert.ok(roadEdges.some(edge => edge.length > 700), "new long routes should support high-speed driving");
});

test("the playable map is exactly three kilometres by three kilometres", () => {
  assert.equal(WORLD.width / 10, 3000);
  assert.equal(WORLD.height / 10, 3000);
});

test("mountain pass is a continuous winding road linked to the main network", () => {
  const mountain = connectorRoads.filter(road => road.kind === "mountain");
  assert.ok(mountain.length >= 60);
  const keys = new Set(junctions.map(node => `${node.x}:${node.y}`));
  for (const road of mountain) {
    assert.ok(keys.has(`${road.a.x}:${road.a.y}`));
    assert.ok(keys.has(`${road.b.x}:${road.b.y}`));
  }
});

test("every non-mountain district receives a populated building set",()=>{
  for(const district of districts.filter(d=>d.id!=="hills")){
    const count=buildings.filter(b=>b.district===district.name).length;
    assert.ok(count>=8,`${district.name} should contain buildings, found ${count}`);
  }
  assert.ok(buildings.length>=100,`city should contain a dense building population, found ${buildings.length}`);
});

test("generated building footprints never intrude into road corridors",()=>{
  for(const b of buildings){
    for(const road of verticalRoads){
      const overlaps=b.x<road.x+road.width/2+55&&b.x+b.w>road.x-road.width/2-55;
      assert.equal(overlaps,false,`${b.id} intrudes into a vertical road`);
    }
    for(const road of horizontalRoads){
      const overlaps=b.y<road.y+road.width/2+55&&b.y+b.h>road.y-road.width/2-55;
      assert.equal(overlaps,false,`${b.id} intrudes into a horizontal road`);
    }
  }
});

test("initial player spawn is on a clear downtown road",()=>{
  const x=2020*(WORLD.width/9600),y=960*(WORLD.height/8000);
  assert.equal(onRoad(x,y),true);
  assert.equal(buildingAt(x,y,18),undefined);
});

test("downtown spawn has nearby visible building fronts",()=>{
  const x=2020*(WORLD.width/9600),y=960*(WORLD.height/8000);
  const nearby=buildings.some(b=>
    b.x+b.w>x-1500&&b.x<x+1500&&
    b.y+b.h>y+250&&b.y<y+2600
  );
  assert.equal(nearby,true,"the initial road should have buildings within the chase-camera view");
});


test("city infill density and building variety remain healthy", () => {
  assert.ok(buildings.length >= 100, `expected a dense city, got ${buildings.length} buildings`);
  const districtsWithBuildings = new Set(buildings.map(building => building.district));
  assert.ok(districtsWithBuildings.size >= 7);
  assert.ok(buildings.some(building => building.type === "tower"));
  assert.ok(buildings.some(building => building.type === "warehouse"));
});
