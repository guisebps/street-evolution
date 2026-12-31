import {junctions,neighbors} from "./world.js";
const COLORS=["#d85c54","#4d91b8","#d2ad5d","#789b80","#a58ac0","#d17f48","#aeb9bd","#e1e0d8","#59636b","#8b493d"];
const MODELS=["hatch","sedan","wagon","compact","van","sedan","hatch","wagon","compact","van"];
const rand=(a,b)=>a+Math.random()*(b-a);
export function createTraffic(count=18){
  const starts=[...junctions].sort(()=>Math.random()-.5);
  return Array.from({length:count},(_,i)=>{
    const start=starts[i%starts.length],options=neighbors(start);
    const next=options[Math.floor(Math.random()*options.length)]||junctions[0];
    // Spawn along the road instead of stacking every NPC directly on a junction.
    const progress=.16+((i*.173)% .66);
    const x=start.x+(next.x-start.x)*progress;
    const y=start.y+(next.y-start.y)*progress;
    return {x,y,from:start,to:next,angle:Math.atan2(next.y-start.y,next.x-start.x),
      speed:rand(52,88),currentSpeed:0,color:COLORS[i%COLORS.length],modelType:MODELS[i%MODELS.length],wait:rand(0,1.2),length:24,width:13,routeSeed:i};
  });
}
export function updateTraffic(car,dt,player,traffic=[]){
  if(car.wait>0){car.wait=Math.max(0,car.wait-dt);return;}
  const dx=car.to.x-car.x,dy=car.to.y-car.y,d=Math.hypot(dx,dy);
  const fx=d>0.001?dx/d:Math.cos(car.angle),fy=d>0.001?dy/d:Math.sin(car.angle);
  let desiredSpeed=car.speed;
  // Slow for a player or NPC directly ahead on the same stretch of road.
  // Lateral distance keeps traffic on nearby parallel roads independent.
  for(const other of traffic){
    if(other===car)continue;
    const ox=other.x-car.x,oy=other.y-car.y;
    const ahead=ox*fx+oy*fy;
    const lateral=Math.abs(ox*fy-oy*fx);
    if(ahead>0&&ahead<112&&lateral<25){
      const safeSpeed=Math.max(0,(ahead-30)*1.25);
      desiredSpeed=Math.min(desiredSpeed,safeSpeed);
    }
  }
  if(player){
    const ox=player.x-car.x,oy=player.y-car.y;
    const ahead=ox*fx+oy*fy;
    const lateral=Math.abs(ox*fy-oy*fx);
    if(ahead>0&&ahead<125&&lateral<31){
      desiredSpeed=Math.min(desiredSpeed,Math.max(0,(ahead-34)*1.05));
    }
  }
  car.currentSpeed+= (desiredSpeed-car.currentSpeed)*Math.min(1,dt*3.5);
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
