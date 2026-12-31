import test from "node:test";
import assert from "node:assert/strict";
import {updateVehicleMotion} from "../driving.js";

const car=(overrides={})=>({x:0,y:0,angle:0,speed:0,vx:0,vy:0,...overrides});
const controls=(overrides={})=>({left:false,right:false,accelerate:false,brake:false,drift:false,...overrides});

test("acceleration builds forward speed and velocity",()=>{
 const p=car();
 updateVehicleMotion(p,controls({accelerate:true}),.5);
 assert.equal(p.speed,77.5);
 assert.ok(p.vx>0);
 assert.equal(p.vy,0);
});

test("brake first stops forward motion, then engages reverse",()=>{
 const p=car({speed:100,vx:100});
 updateVehicleMotion(p,controls({brake:true}),.5);
 assert.equal(p.speed,0);
 updateVehicleMotion(p,controls({brake:true}),.5);
 assert.equal(p.speed,-46);
 assert.ok(p.vx<0);
});

test("accelerating while reversing first brings the car to a stop",()=>{
 const p=car({speed:-50,vx:-50});
 updateVehicleMotion(p,controls({accelerate:true}),.1);
 assert.equal(p.speed,-25);
 updateVehicleMotion(p,controls({accelerate:true}),.1);
 assert.equal(p.speed,0);
});

test("drift creates more lateral velocity than normal cornering",()=>{
 const normal=car({speed:160,vx:160});
 const drifting=car({speed:160,vx:160});
 const normalResult=updateVehicleMotion(normal,controls({right:true}),.1);
 const driftResult=updateVehicleMotion(drifting,controls({right:true,drift:true}),.1);
 assert.equal(normalResult.drifting,false);
 assert.equal(driftResult.drifting,true);
 const lateral=p=>Math.abs(-p.vx*Math.sin(p.angle)+p.vy*Math.cos(p.angle));
 assert.ok(lateral(drifting)>lateral(normal));
});

test("coasting gradually reduces forward speed",()=>{
 const p=car({speed:100,vx:100});
 updateVehicleMotion(p,controls(),.5);
 assert.equal(p.speed,85);
});

test("high-speed steering is capped instead of snapping the car around",()=>{
 const p=car({speed:285,vx:285});
 updateVehicleMotion(p,controls({right:true}),.5);
 assert.ok(p.yawRate>0&&p.yawRate<=1.16);
 assert.ok(p.angle<=.58);
});

test("steering direction reverses while backing up",()=>{
 const p=car({speed:-70,vx:-70});
 updateVehicleMotion(p,controls({right:true}),.1);
 assert.ok(p.yawRate<0);
 assert.ok(p.angle<0);
});

test("yaw settles smoothly after the steering control is released",()=>{
 const p=car({speed:180,vx:180});
 updateVehicleMotion(p,controls({right:true}),.1);
 const before=p.yawRate;
 updateVehicleMotion(p,controls(),.1);
 assert.ok(p.yawRate>=0&&p.yawRate<before);
});
