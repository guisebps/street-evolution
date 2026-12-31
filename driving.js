// Arcade driving: softer launch, longer high-speed pull and controlled handling.
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export const VEHICLE_TUNING=Object.freeze({acceleration:128,reverseAcceleration:92,topSpeed:360,reverseTopSpeed:78});
export function updateVehicleMotion(player,input,dt){
 const steer=(input.right?1:0)-(input.left?1:0);
 if(input.brake){if(player.speed>0)player.speed=Math.max(0,player.speed-310*dt);else player.speed=Math.max(-VEHICLE_TUNING.reverseTopSpeed,player.speed-VEHICLE_TUNING.reverseAcceleration*dt);}
 else if(input.accelerate){if(player.speed<0)player.speed=Math.min(0,player.speed+250*dt);else player.speed=Math.min(VEHICLE_TUNING.topSpeed,player.speed+VEHICLE_TUNING.acceleration*dt);}
 else{if(player.speed>0)player.speed=Math.max(0,player.speed-30*dt);else if(player.speed<0)player.speed=Math.min(0,player.speed+26*dt);}
 const drifting=Boolean(input.drift&&steer!==0&&player.speed>42),speedFactor=clamp((Math.abs(player.speed)-8)/72,0,1),direction=player.speed<0?-1:1;
 const maxYawRate=drifting?1.42:1.16,targetYawRate=steer*direction*maxYawRate*speedFactor,yawResponse=drifting?4.2:7.5;
 player.yawRate=Number.isFinite(player.yawRate)?player.yawRate:0;player.yawRate+=(targetYawRate-player.yawRate)*Math.min(1,yawResponse*dt);
 if(!steer||speedFactor===0)player.yawRate*=Math.exp(-dt*2.8);player.angle+=player.yawRate*dt;
 const fx=Math.cos(player.angle),fy=Math.sin(player.angle);
 let forwardSpeed=player.vx*fx+player.vy*fy,lateralSpeed=-player.vx*fy+player.vy*fx;
 const forwardGrip=drifting?3.8:8.5,lateralGrip=drifting?1.7:8.2,lateralTarget=drifting?steer*Math.min(112,Math.abs(player.speed)*.46):0;
 forwardSpeed+=(player.speed-forwardSpeed)*Math.min(1,forwardGrip*dt);lateralSpeed+=(lateralTarget-lateralSpeed)*Math.min(1,lateralGrip*dt);
 player.vx=fx*forwardSpeed-fy*lateralSpeed;player.vy=fy*forwardSpeed+fx*lateralSpeed;return {steer,drifting};
}
