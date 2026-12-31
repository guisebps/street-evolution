import {junctions,neighbors} from "./world.js";
const COLORS=["#d85c54","#4d91b8","#d2ad5d","#789b80","#a58ac0","#d17f48","#aeb9bd"];
const rand=(a,b)=>a+Math.random()*(b-a);
export function createTraffic(count=18){
  const starts=[...junctions].sort(()=>Math.random()-.5);
  return Array.from({length:count},(_,i)=>{
    const start=starts[i%starts.length],options=neighbors(start);
    const next=options[Math.floor(Math.random()*options.length)]||junctions[0];
    return {x:start.x,y:start.y,from:start,to:next,angle:Math.atan2(next.y-start.y,next.x-start.x),
      speed:rand(52,88),currentSpeed:0,color:COLORS[i%COLORS.length],wait:rand(0,1.2),length:24,width:13,routeSeed:i};
  });
}
export function updateTraffic(car,dt,player){
  if(car.wait>0){car.wait=Math.max(0,car.wait-dt);return;}
  const dx=car.to.x-car.x,dy=car.to.y-car.y,d=Math.hypot(dx,dy);
  const gap=player?Math.hypot(player.x-car.x,player.y-car.y):Infinity;
  // Ease off around the player instead of passing straight through at full speed.
  car.currentSpeed=gap<100?car.speed*.35:car.speed;
  const distance=car.currentSpeed*dt*.62;
  if(d<=distance+2){
    car.x=car.to.x;car.y=car.to.y;
    const previous=car.from,arrived=car.to;
    const options=neighbors(arrived);
    let choices=options.filter(n=>!(n.x===previous.x&&n.y===previous.y));
    if(!choices.length)choices=options;
    const next=choices[Math.floor(Math.random()*choices.length)]||arrived;
    car.from=arrived;car.to=next;car.wait=rand(.12,.45);
    car.angle=Math.atan2(next.y-arrived.y,next.x-arrived.x);
  }else if(d>0.001){
    car.x+=dx/d*distance;car.y+=dy/d*distance;car.angle=Math.atan2(dy,dx);
  }
}