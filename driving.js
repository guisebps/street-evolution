// Vehicle dynamics use SI units internally: 10 world units = 1 metre.
export const WORLD_UNITS_PER_METRE=10;
export const KMH_PER_WORLD_UNIT_PER_SECOND=3.6/WORLD_UNITS_PER_METRE;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

// Individual vehicle profiles keep the physics tied to each car's specifications.
// First reference: 1998 Corolla 1.6 16v manual; game-specific limiter requested at 150 km/h.
export const VEHICLE_PROFILES=Object.freeze({
  corolla1998_16_manual:Object.freeze({
    id:"corolla1998_16_manual",
    label:"Toyota Corolla 1.6 16v manual saloon (1998/99 reference)",
    engine:"4A-FE 1.6 16v",
    powerKw:81,
    torqueNm:142,
    massKg:1140,
    maxSpeedKmh:150,
    zeroTo100KmhSeconds:10.2,
    accelerationBands:Object.freeze([
      Object.freeze({untilKmh:60,metresPerSecondSquared:3.1}),
      Object.freeze({untilKmh:100,metresPerSecondSquared:2.3}),
      Object.freeze({untilKmh:130,metresPerSecondSquared:1.35}),
      Object.freeze({untilKmh:150,metresPerSecondSquared:.65})
    ]),
    reverseAcceleration:1.2,
    serviceBrakeDeceleration:7.0,
    coastDeceleration:.18,
    reverseCoastDeceleration:.25,
    reverseTopSpeedKmh:28,
    steeringYawRate:.82,
    driftYawRate:1.08
  })
});
export const DEFAULT_VEHICLE_PROFILE=VEHICLE_PROFILES.corolla1998_16_manual;
export const VEHICLE_TUNING=Object.freeze({
  acceleration:DEFAULT_VEHICLE_PROFILE.accelerationBands[0].metresPerSecondSquared*WORLD_UNITS_PER_METRE,
  reverseAcceleration:DEFAULT_VEHICLE_PROFILE.reverseAcceleration*WORLD_UNITS_PER_METRE,
  serviceBrakeDeceleration:DEFAULT_VEHICLE_PROFILE.serviceBrakeDeceleration*WORLD_UNITS_PER_METRE,
  coastDeceleration:DEFAULT_VEHICLE_PROFILE.coastDeceleration*WORLD_UNITS_PER_METRE,
  reverseCoastDeceleration:DEFAULT_VEHICLE_PROFILE.reverseCoastDeceleration*WORLD_UNITS_PER_METRE,
  topSpeed:DEFAULT_VEHICLE_PROFILE.maxSpeedKmh/KMH_PER_WORLD_UNIT_PER_SECOND,
  reverseTopSpeed:DEFAULT_VEHICLE_PROFILE.reverseTopSpeedKmh/KMH_PER_WORLD_UNIT_PER_SECOND
});

export function speedKmh(worldUnitsPerSecond){
  return Math.round(Math.abs(worldUnitsPerSecond)*KMH_PER_WORLD_UNIT_PER_SECOND);
}
function accelerationForSpeed(worldUnitsPerSecond,profile){
  const kmh=speedKmh(worldUnitsPerSecond);
  const band=profile.accelerationBands.find(item=>kmh<item.untilKmh)||profile.accelerationBands[profile.accelerationBands.length-1];
  const launch=clamp(kmh/14,0,1);
  const launchEase=0.66+0.34*(launch*launch*(3-2*launch));
  return band.metresPerSecondSquared*launchEase*WORLD_UNITS_PER_METRE;
}

export function updateVehicleMotion(player,input,dt,profile=DEFAULT_VEHICLE_PROFILE){
  const steer=(input.right?1:0)-(input.left?1:0);
  if(input.brake){
    if(player.speed>0)player.speed=Math.max(0,player.speed-profile.serviceBrakeDeceleration*WORLD_UNITS_PER_METRE*dt);
    else player.speed=Math.max(-profile.reverseTopSpeedKmh/KMH_PER_WORLD_UNIT_PER_SECOND,player.speed-profile.reverseAcceleration*WORLD_UNITS_PER_METRE*dt);
  }else if(input.accelerate){
    if(player.speed<0)player.speed=Math.min(0,player.speed+profile.serviceBrakeDeceleration*WORLD_UNITS_PER_METRE*.58*dt);
    else{
      const limit=profile.maxSpeedKmh/KMH_PER_WORLD_UNIT_PER_SECOND;
      player.speed=Math.min(limit,player.speed+accelerationForSpeed(player.speed,profile)*dt);
    }
  }else if(player.speed>0){
    player.speed=Math.max(0,player.speed-profile.coastDeceleration*WORLD_UNITS_PER_METRE*dt);
  }else if(player.speed<0){
    player.speed=Math.min(0,player.speed+profile.reverseCoastDeceleration*WORLD_UNITS_PER_METRE*dt);
  }

  const drifting=Boolean(input.drift&&steer!==0&&Math.abs(player.speed)>75);
  // Steering authority builds progressively with road speed instead of reaching
  // its maximum at ordinary city speeds; this keeps high-speed lanes controllable.
  const speedFactor=clamp((Math.abs(player.speed)-10)/190,0,1);
  const direction=player.speed<0?-1:1;
  const maxYawRate=drifting?profile.driftYawRate:profile.steeringYawRate;
  const targetYawRate=steer*direction*maxYawRate*speedFactor;
  const yawResponse=drifting?2.55:4.6;
  player.yawRate=Number.isFinite(player.yawRate)?player.yawRate:0;
  player.yawRate+=(targetYawRate-player.yawRate)*Math.min(1,yawResponse*dt);
  if(!steer||speedFactor===0)player.yawRate*=Math.exp(-dt*2.4);

  player.angle+=player.yawRate*dt;
  const fx=Math.cos(player.angle),fy=Math.sin(player.angle);
  let forwardSpeed=player.vx*fx+player.vy*fy;
  let lateralSpeed=-player.vx*fy+player.vy*fx;
  const forwardGrip=drifting?2.65:6.4;
  // Normal tyres quickly settle lateral slip; handbrake drift deliberately
  // releases rear grip and lets the car carry a controlled slide.
  const lateralGrip=drifting?1.05:6.8;
  const lateralTarget=drifting?steer*Math.min(105,Math.abs(player.speed)*.34):0;
  forwardSpeed+=(player.speed-forwardSpeed)*Math.min(1,forwardGrip*dt);
  lateralSpeed+=(lateralTarget-lateralSpeed)*Math.min(1,lateralGrip*dt);
  player.vx=fx*forwardSpeed-fy*lateralSpeed;
  player.vy=fy*forwardSpeed+fx*lateralSpeed;
  return {steer,drifting};
}
