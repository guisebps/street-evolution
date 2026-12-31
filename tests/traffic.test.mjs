import test from "node:test";
import assert from "node:assert/strict";
import {createTraffic,updateTraffic} from "../traffic.js";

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

test("generated NPCs start on valid road junctions",()=>{
  const cars=createTraffic(20);
  assert.equal(cars.length,20);
  for(const car of cars){
    assert.ok(car.from&&car.to);
    assert.ok(Math.hypot(car.to.x-car.from.x,car.to.y-car.from.y)>0);
  }
});
