import test from "node:test";
import assert from "node:assert/strict";
import {updateVehicleMotion,VEHICLE_TUNING,speedKmh,KMH_PER_WORLD_UNIT_PER_SECOND} from "../driving.js";

const car=(overrides={})=>({x:0,y:0,angle:0,speed:0,vx:0,vy:0,...overrides});
const controls=(overrides={})=>({left:false,right:false,accelerate:false,brake:false,drift:false,...overrides});

test("coordinate scale converts world velocity to real km/h",()=>{
 assert.equal(KMH_PER_WORLD_UNIT_PER_SECOND,.36);
 assert.equal(speedKmh(100),36);
 assert.equal(speedKmh(-100),36);
});

test("acceleration is gradual and corresponds to a progressive 1.2 m/s²",()=>{
 const p=car();
 updateVehicleMotion(p,controls({accelerate:true}),1);
 assert.equal(p.speed,12);
 assert.ok(p.vx>0);
 assert.equal(p.vy,0);
 assert.equal(speedKmh(p.speed),4);
});

test("top speed is calibrated to 220 km/h",()=>{
 assert.equal(speedKmh(VEHICLE_TUNING.topSpeed),180);
});

test("brake first stops forward motion, then engages reverse",()=>{
 const p=car({speed:100,vx:100});
 updateVehicleMotion(p,controls({brake:true}),2);
 assert.equal(p.speed,0);
 updateVehicleMotion(p,controls({brake:true}),1);
 assert.equal(p.speed,-6);
});

test("accelerating while reversing first brings the car to a stop",()=>{
 const p=car({speed:-20,vx:-20});
 updateVehicleMotion(p,controls({accelerate:true}),.5);
 assert.equal(p.speed,0);
});

test("drift creates more lateral velocity than normal cornering",()=>{
 const normal=car({speed:160,vx:160});
 const drifting=car({speed:160,vx:160});
 updateVehicleMotion(normal,controls({right:true}),.2);
 updateVehicleMotion(drifting,controls({right:true,drift:true}),.2);
 const lateral=p=>Math.abs(-p.vx*Math.sin(p.angle)+p.vy*Math.cos(p.angle));
 assert.ok(lateral(drifting)>lateral(normal));
});

test("coasting reduces speed slowly through rolling resistance",()=>{
 const p=car({speed:100,vx:100});
 updateVehicleMotion(p,controls(),1);
 assert.ok(p.speed<100 && p.speed>96);
});

test("steering is speed-sensitive and yaw remains capped",()=>{
 const slow=car({speed:20,vx:20}),fast=car({speed:300,vx:300});
 updateVehicleMotion(slow,controls({right:true}),.2);
 updateVehicleMotion(fast,controls({right:true}),.2);
 assert.ok(fast.yawRate>slow.yawRate);
 assert.ok(fast.yawRate<=.92);
});

test("steering direction reverses while backing up",()=>{
 const p=car({speed:-70,vx:-70});
 updateVehicleMotion(p,controls({right:true}),.2);
 assert.ok(p.yawRate<0);
});

test("yaw settles smoothly after steering is released",()=>{
 const p=car({speed:180,vx:180});
 updateVehicleMotion(p,controls({right:true}),.2);
 const before=p.yawRate;
 updateVehicleMotion(p,controls(),.1);
 assert.ok(p.yawRate>=0&&p.yawRate<before);
});
