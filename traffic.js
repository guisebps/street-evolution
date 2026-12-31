import {junctions,neighbors,roadEdges} from "./world.js";
const COLORS=["#d85c54","#4d91b8","#d2ad5d","#789b80","#a58ac0","#d17f48","#aeb9bd","#e1e0d8","#59636b","#8b493d"];
const MODELS=["hatch","sedan","wagon","compact","van","sedan","hatch","wagon","compact","van"];
const rand=(a,b)=>a+Math.random()*(b-a);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function spawnCandidate(){
  const edge=roadEdges[Math.floor(Math.random()*roadEdges.length)];
  const reverse=Math.random()<.5;
  const from=reverse?edge.b:edge.a,to=reverse?edge.a:edge.b;
  const progress=rand(.18,.82);
  return {x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress,from,to,
    angle:Math.atan2(to.y-from.y,to.x-from.x)};
}

export function createTraffic(count=18){
  const cars=[];
  // Sample the whole road graph, rejecting positions too close to an existing NPC.
  // This prevents opposite-direction spawns on the same segment and stacked bots.
  for(let i=0;i<count;i++){
    let candidate=null,best=null,bestGap=-1;
    for(let attempt=0;attempt<120;attempt++){
      const next=spawnCandidate();
      const gap=cars.length?Math.min(...cars.map(other=>distance(next,other))):Infinity;
      if(gap>bestGap){bestGap=gap;best=next;}
      if(gap>=92){candidate=next;break;}
    }
    candidate=candidate||best||spawnCandidate();
    const options=neighbors(candidate.to);
    let next=options.filter(n=>!(n.x===candidate.from.x&&n.y===candidate.from.y));
    if(!next.length)next=options;
    const target=next[Math.floor(Math.random()*next.length)]||candidate.to;
    cars.push({...candidate,to:candidate.to,routeNext:target,
      speed:rand(52,88),currentSpeed:0,color:COLORS[i%COLORS.length],
      modelType:MODELS[i%MODELS.length],wait:rand(0,1.2),
      length:58,width:31,routeSeed:i});
  }
  return cars;
}

export function updateTraffic(car,dt,player,traffic=[]){
  if(car.wait>0){car.wait=Math.max(0,car.wait-dt);return;}
  const dx=car.to.x-car.x,dy=car.to.y-car.y,d=Math.hypot(dx,dy);
  const fx=d>0.001?dx/d:Math.cos(car.angle),fy=d>0.001?dy/d:Math.sin(car.angle);
  let desiredSpeed=car.speed;
  for(const other of traffic){
    if(other===car)continue;
    const ox=other.x-car.x,oy=other.y-car.y;
    const ahead=ox*fx+oy*fy,lateral=Math.abs(ox*fy-oy*fx),gap=Math.hypot(ox,oy);
    if(ahead>0&&ahead<230&&lateral<34){
      desiredSpeed=Math.min(desiredSpeed,Math.max(0,(ahead-72)*1.05));
    }else if(gap<38&&ahead>-20&&lateral<40){
      // Yield near junctions and crossing traffic before the body meshes overlap.
      desiredSpeed=0;
    }
  }
  if(player){
    const ox=player.x-car.x,oy=player.y-car.y;
    const ahead=ox*fx+oy*fy,lateral=Math.abs(ox*fy-oy*fx);
    if(ahead>0&&ahead<240&&lateral<38)
      desiredSpeed=Math.min(desiredSpeed,Math.max(0,(ahead-78)*.9));
  }
  car.currentSpeed+=(desiredSpeed-car.currentSpeed)*Math.min(1,dt*4);
  const distanceToMove=car.currentSpeed*dt*.62;
  if(d<=distanceToMove+2){
    const junctionBlocked=traffic.some(other=>other!==car&&Math.hypot(car.to.x-other.x,car.to.y-other.y)<86);
    if(junctionBlocked){car.currentSpeed=0;car.wait=Math.max(car.wait,.12);return;}
    car.x=car.to.x;car.y=car.to.y;
    const previous=car.from,arrived=car.to;
    const options=neighbors(arrived);
    let choices=options.filter(n=>!(n.x===previous.x&&n.y===previous.y));
    if(!choices.length)choices=options;
    const next=choices[Math.floor(Math.random()*choices.length)]||arrived;
    car.from=arrived;car.to=next;car.wait=rand(.18,.5);
    car.angle=Math.atan2(next.y-arrived.y,next.x-arrived.x);
  }else if(d>0.001){
    const nx=car.x+fx*distanceToMove,ny=car.y+fy*distanceToMove;
    const blocked=traffic.some(other=>{
      if(other===car)return false;
      const ox=other.x-nx,oy=other.y-ny;
      const ahead=ox*fx+oy*fy,lateral=Math.abs(ox*fy-oy*fx);
      return Math.hypot(ox,oy)<72&&ahead>-20&&lateral<38;
    });
    if(blocked){car.currentSpeed=0;car.wait=Math.max(car.wait,.08);}
    else{car.x=nx;car.y=ny;car.angle=Math.atan2(dy,dx);}
  }
}
