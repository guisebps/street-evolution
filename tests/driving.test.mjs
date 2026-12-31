import test from "node:test";
import assert from "node:assert/strict";
import {
  updateVehicleMotion,VEHICLE_TUNING,VEHICLE_PROFILES,
  speedKmh,KMH_PER_WORLD_UNIT_PER_SECOND
} from "../driving.js";

const car=(overrides={})=>({x:0,y:0,angle:0,speed:0,vx:0,vy:0,...overrides});
const controls=(overrides={})=>({left:false,right:false,accelerate:false,brake:false,drift:false,...overrides});

test("coordinate scale converts world velocity to real km/h",()=>{
 assert.equal(KMH_PER_WORLD_UNIT_PER_SECOND,.36);
 assert.equal(speedKmh(100),36);
 assert.equal(speedKmh(-100),36);
});

test("the first reference car is the 1998 Corolla 1.6 manual profile",()=>{
 const profile=VEHICLE_PROFILES.corolla1998_16_manual;
 assert.equal(profile.powerKw,81);
 assert.equal(profile.massKg,1140);
 assert.equal(profile.torqueNm,142);
 assert.equal(profile.maxSpeedKmh,150);
 assert.equal(profile.zeroTo100KmhSeconds,10.2);
});

test("initial acceleration follows the Corolla low-speed engine band",()=>{
 const p=car();
 updateVehicleMotion(p,controls({accelerate:true}),1);
 assert.equal(p.speed,20.46);
 assert.ok(p.speed<31,"launch throttle should build progressively rather than hit full low-speed torque instantly");
 assert.ok(p.vx>0);
 assert.equal(p.vy,0);
});

test("0-100 km/h acceleration is close to the reference 10.2 seconds",()=>{
 const p=car();
 let elapsed=0;
 while(speedKmh(p.speed)<100&&elapsed<20){
  updateVehicleMotion(p,controls({accelerate:true}),.01);
  elapsed+=.01;
 }
 assert.ok(elapsed>=10&&elapsed<=10.6, `0-100 took ${elapsed.toFixed(2)} s`);
});

test("top speed is limited to the requested 150 km/h",()=>{
 assert.equal(speedKmh(VEHICLE_TUNING.topSpeed),150);
 const p=car({speed:VEHICLE_TUNING.topSpeed-1});
 updateVehicleMotion(p,controls({accelerate:true}),5);
 assert.equal(speedKmh(p.speed),150);
});

test("brake first stops forward motion, then engages reverse",()=>{
 const p=car({speed:100,vx:100});
 updateVehicleMotion(p,controls({brake:true}),2);
 assert.equal(p.speed,0);
 updateVehicleMotion(p,controls({brake:true}),1);
 assert.equal(p.speed,-12);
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

test("handbrake drift only engages once the car has enough speed",()=>{
 const slow=car({speed:60,vx:60});
 const fast=car({speed:120,vx:120});
 const drift=controls({right:true,drift:true});
 const slowResult=updateVehicleMotion(slow,drift,.2);
 const fastResult=updateVehicleMotion(fast,drift,.2);
 assert.equal(slowResult.drifting,false);
 assert.equal(fastResult.drifting,true);
 assert.ok(Math.abs(-fast.vx*Math.sin(fast.angle)+fast.vy*Math.cos(fast.angle))>0);
});

test("coasting reduces speed slowly through rolling resistance",()=>{
 const p=car({speed:100,vx:100});
 updateVehicleMotion(p,controls(),1);
 assert.equal(p.speed,98.2);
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
