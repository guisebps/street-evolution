import {junctions,neighbors} from "./world.js";
const COLORS=["#d85c54","#4d91b8","#d2ad5d","#789b80","#a58ac0","#d17f48","#aeb9bd"];
const rand=(a,b)=>a+Math.random()*(b-a);
export function createTraffic(count=18){
  return Array.from({length:count},(_,i)=>{
    const start=junctions[Math.floor(Math.random()*junctions.length)];
    const options=neighbors(start);
    const next=options[Math.floor(Math.random()*options.length)]||junctions[0];
    return {x:start.x,y:start.y,from:start,to:next,angle:Math.atan2(next.y-start.y,next.x-start.x),
      speed:rand(52,88),color:COLORS[i%COLORS.length],wait:rand(0,1.2),length:24,width:13,routeSeed:i};
  });
}
export function updateTraffic(car,dt,player){
  if(car.wait>0){car.wait-=dt;return;}
  const dx=car.to.x-car.x,dy=car.to.y-car.y,d=Math.hypot(dx,dy);
  const distance=car.speed*dt*.62;
  if(d<=distance+2){
    car.x=car.to.x;car.y=car.to.y;car.from=car.to;
    let options=neighbors(car.from).filter(n=>!(n.x===car.to.x&&n.y===car.to.y));
    if(options.length>1){
      // Avoid immediate U-turn when there is a forward alternative.
      const forward=options.filter(n=>Math.hypot(n.x-car.x,n.y-car.y)>40);
      if(forward.length)options=forward;
    }
    car.to=options[Math.floor(Math.random()*options.length)]||car.from;
    car.wait=rand(.15,.65);
  }else{
    car.x+=dx/d*distance;car.y+=dy/d*distance;car.angle=Math.atan2(dy,dx);
  }
  // NPCs slow near the player rather than being used as constant obstacles.
  if(player){
    const gap=Math.hypot(player.x-car.x,player.y-car.y);
    car.currentSpeed=gap<95?car.speed*.45:car.speed;
  }
}
