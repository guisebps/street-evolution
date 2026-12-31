// Vehicle motion in world coordinates.
// Scale: 10 world units = 1 metre. Speed is stored in world units/second.
// Display conversion: world units/s * 0.36 = km/h.
export const WORLD_UNITS_PER_METRE=10;
export const KMH_PER_WORLD_UNIT_PER_SECOND=3.6/WORLD_UNITS_PER_METRE;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const approach=(value,target,amount)=>value<target?Math.min(target,value+amount):Math.max(target,value-amount);

export const VEHICLE_TUNING=Object.freeze({
  acceleration:12,             // 1.2 m/s², deliberately progressive
  reverseAcceleration:6,       // 0.6 m/s²
  serviceBrakeDeceleration:48,// 4.8 m/s²
  coastDeceleration:1.4,       // rolling + drivetrain resistance
  reverseCoastDeceleration:3.0,
  topSpeed:180/0.36,           // 180 km/h in world units/s
  reverseTopSpeed:22/0.36      // 22 km/h
});

export function speedKmh(worldUnitsPerSecond){
  return Math.round(Math.abs(worldUnitsPerSecond)*KMH_PER_WORLD_UNIT_PER_SECOND);
}

export function updateVehicleMotion(player,input,dt){
  const steer=(input.right?1:0)-(input.left?1:0);
  const tune=VEHICLE_TUNING;
  if(input.brake){
    if(player.speed>0)player.speed=Math.max(0,player.speed-tune.serviceBrakeDeceleration*dt);
    else player.speed=Math.max(-tune.reverseTopSpeed,player.speed-tune.reverseAcceleration*dt);
  }else if(input.accelerate){
    if(player.speed<0)player.speed=Math.min(0,player.speed+tune.serviceBrakeDeceleration*.58*dt);
    else player.speed=Math.min(tune.topSpeed,player.speed+tune.acceleration*dt);
  }else if(player.speed>0){
    const aerodynamicDrag=player.speed*player.speed*0.000018;
    player.speed=Math.max(0,player.speed-(tune.coastDeceleration+aerodynamicDrag)*dt);
  }else if(player.speed<0){
    const aerodynamicDrag=player.speed*player.speed*0.000018;
    player.speed=Math.min(0,player.speed+(tune.reverseCoastDeceleration+aerodynamicDrag)*dt);
  }

  const drifting=Boolean(input.drift&&steer!==0&&player.speed>42);
  const speedFactor=clamp((Math.abs(player.speed)-8)/110,0,1);
  const direction=player.speed<0?-1:1;
  // Steering is speed-sensitive: yaw rate falls at very low speed, then
  // lateral tyre force builds progressively rather than snapping direction.
  const maxYawRate=drifting?1.18:.92;
  const targetYawRate=steer*direction*maxYawRate*speedFactor;
  const yawResponse=drifting?3.2:5.2;
  player.yawRate=Number.isFinite(player.yawRate)?player.yawRate:0;
  player.yawRate+=(targetYawRate-player.yawRate)*Math.min(1,yawResponse*dt);
  if(!steer||speedFactor===0)player.yawRate*=Math.exp(-dt*2.4);
  player.angle+=player.yawRate*dt;

  const fx=Math.cos(player.angle),fy=Math.sin(player.angle);
  let forwardSpeed=player.vx*fx+player.vy*fy;
  let lateralSpeed=-player.vx*fy+player.vy*fx;
  const forwardGrip=drifting?3.2:5.8;
  const lateralGrip=drifting?1.35:4.8;
  const lateralTarget=drifting?steer*Math.min(90,Math.abs(player.speed)*.28):0;
  forwardSpeed+=(player.speed-forwardSpeed)*Math.min(1,forwardGrip*dt);
  lateralSpeed+=(lateralTarget-lateralSpeed)*Math.min(1,lateralGrip*dt);
  player.vx=fx*forwardSpeed-fy*lateralSpeed;
  player.vy=fy*forwardSpeed+fx*lateralSpeed;
  return {steer,drifting};
}
