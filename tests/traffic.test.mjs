import test from "node:test";
import assert from "node:assert/strict";
import {createTraffic,updateTraffic} from "../traffic.js";
import {onRoad} from "../world.js";

test("NPC traffic slows behind another car on the same road",()=>{
  const following={x:100,y:100,from:{x:100,y:100},to:{x:300,y:100},angle:0,speed:80,currentSpeed:0,wait:0};
  const leading={x:155,y:100,from:{x:155,y:100},to:{x:300,y:100},angle:0,speed:80,currentSpeed:0,wait:0};
  updateTraffic(following,.1,null,[following,leading]);
  assert.ok(following.currentSpeed<following.speed);
});

test("NPC traffic does not brake for a car on a nearby parallel road",()=>{
  const following={x:100,y:100,from:{x:100,y:100},to:{x:300,y:100},angle:0,speed:80,currentSpeed:0,wait:0};
  const parallel={x:155,y:145,from:{x:155,y:145},to:{x:300,y:145},angle:0,speed:80,currentSpeed:0,wait:0};
  updateTraffic(following,.1,null,[following,parallel]);
  assert.ok(following.currentSpeed>0);
  assert.ok(following.currentSpeed>10);
});

test("generated NPCs start on valid road junction links",()=>{
  const cars=createTraffic(20);
  assert.equal(cars.length,20);
  for(const car of cars){
    assert.ok(car.from&&car.to);
    assert.ok(Math.hypot(car.to.x-car.from.x,car.to.y-car.from.y)>0);
  }
});

test("generated NPCs spawn along roads instead of stacked on junctions",()=>{
  const cars=createTraffic(20);
  for(const car of cars){
    assert.ok(onRoad(car.x,car.y),"NPC spawn must be on a drivable road");
    assert.ok(Math.hypot(car.x-car.from.x,car.y-car.from.y)>10,"NPC should be clear of its starting junction");
    assert.ok(Math.hypot(car.x-car.to.x,car.y-car.to.y)>10,"NPC should be clear of its next junction");
  }
});

test("NPC spawn positions keep a safe minimum gap",()=>{
  const cars=createTraffic(32);
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)
    assert.ok(Math.hypot(cars[i].x-cars[j].x,cars[i].y-cars[j].y) >=47,
      "NPCs should not spawn on top of each other");
});

test("NPCs stop instead of moving into an occupied position",()=>{
  const moving={x:100,y:100,from:{x:100,y:100},to:{x:300,y:100},angle:0,speed:80,currentSpeed:80,wait:0};
  const blocker={x:125,y:100,from:{x:125,y:100},to:{x:300,y:100},angle:0,speed:80,currentSpeed:0,wait:0};
  updateTraffic(moving,.1,null,[moving,blocker]);
  assert.equal(moving.x,100);
});
