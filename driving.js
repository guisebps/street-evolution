// Deterministic, frame-step vehicle motion. Collision handling stays in game.js.
export function updateVehicleMotion(player,input,dt){
 const steer=(input.right?1:0)-(input.left?1:0);
 if(input.brake){
  if(player.speed>0)player.speed=Math.max(0,player.speed-310*dt);
  else player.speed=Math.max(-78,player.speed-92*dt);
 }else if(input.accelerate){
  if(player.speed<0)player.speed=Math.min(0,player.speed+250*dt);
  else player.speed=Math.min(285,player.speed+155*dt);
 }else{
  if(player.speed>0)player.speed=Math.max(0,player.speed-30*dt);
  else if(player.speed<0)player.speed=Math.min(0,player.speed+26*dt);
 }
 const drifting=Boolean(input.drift&&steer!==0&&player.speed>42);
 player.angle+=steer*dt*(player.speed/125)*(drifting?1.12:.72);
 const fx=Math.cos(player.angle),fy=Math.sin(player.angle);
 let forwardSpeed=player.vx*fx+player.vy*fy;
 let lateralSpeed=-player.vx*fy+player.vy*fx;
 const forwardGrip=drifting?3.8:8.5;
 const lateralGrip=drifting?1.7:8.2;
 const lateralTarget=drifting?steer*Math.min(112,Math.abs(player.speed)*.46):0;
 forwardSpeed+=(player.speed-forwardSpeed)*Math.min(1,forwardGrip*dt);
 lateralSpeed+=(lateralTarget-lateralSpeed)*Math.min(1,lateralGrip*dt);
 player.vx=fx*forwardSpeed-fy*lateralSpeed;
 player.vy=fy*forwardSpeed+fx*lateralSpeed;
 return {steer,drifting};
}
