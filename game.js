import {WORLD,districts,districtAt,verticalRoads,horizontalRoads,connectorRoads,buildings,parks,circleIntersectsRect,isWithinWorld} from "./world.js";
import {createTraffic,updateTraffic} from "./traffic.js";
import {updateVehicleMotion,speedKmh} from "./driving.js";
import {drawVehicleMesh} from "./vehicle3d.js";
import {drawWebGLVehicle} from "./webgl3d.js";
import {drawRooftopDetails} from "./city3d.js";

const $=id=>document.getElementById(id);
const canvas=$("game"),ctx=canvas.getContext("2d"),mini=$("miniMap"),mctx=mini.getContext("2d"),full=$("fullMap"),fctx=full.getContext("2d");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MAP_SCALE_X=WORLD.width/9600,MAP_SCALE_Y=WORLD.height/8000;
const scalePoint=([x,y])=>[x*MAP_SCALE_X,y*MAP_SCALE_Y];
let width=innerWidth,height=innerHeight,dpr=1,last=performance.now(),camera={x:2020*MAP_SCALE_X,y:960*MAP_SCALE_Y},cameraZoom=1,cameraHeading=Math.PI/2;
const input={left:false,right:false,accelerate:false,brake:false,drift:false};
const player={x:2020*MAP_SCALE_X,y:960*MAP_SCALE_Y,angle:Math.PI/2,speed:0,vx:0,vy:0,yawRate:0,damage:0,driftScore:0};
const traffic=createTraffic(32);
const miniStaticCanvas=document.createElement("canvas");miniStaticCanvas.width=300;miniStaticCanvas.height=240;
const miniStaticContext=miniStaticCanvas.getContext("2d");let miniStaticReady=false;
let race=null,mode="free",barriers=[],toastTimer=0,steeringInput=0;
function resize(){
 dpr=Math.min(devicePixelRatio||1,2);width=innerWidth;height=innerHeight;
 canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 const r=full.getBoundingClientRect();if(r.width){full.width=r.width*dpr;full.height=r.height*dpr;fctx.setTransform(dpr,0,0,dpr,0,0);}
}
addEventListener("resize",resize);
function bindControls(){
 document.querySelectorAll("[data-control]").forEach(button=>{
  const key=button.dataset.control;
  const down=e=>{e.preventDefault();input[key]=true;button.classList.add("active");try{button.setPointerCapture(e.pointerId)}catch{}};
  const up=e=>{e.preventDefault();input[key]=false;button.classList.remove("active")};
  button.addEventListener("pointerdown",down);
  ["pointerup","pointercancel","lostpointercapture"].forEach(type=>button.addEventListener(type,up));
 });
 const map={ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right",ArrowUp:"accelerate",w:"accelerate",ArrowDown:"brake",s:"brake",Shift:"drift"};
 addEventListener("keydown",e=>{if(map[e.key]){input[map[e.key]]=true;e.preventDefault()}});
 addEventListener("keyup",e=>{if(map[e.key])input[map[e.key]]=false});
}
function collision(x,y){
 // Test the car footprint, not only its centre, against the world and obstacles.
 if(!isWithinWorld(x,y,18))return "limite da cidade";
 if(buildings.some(b=>circleIntersectsRect(x,y,17,b)))return "edifício";
 if(barriers.some(b=>circleIntersectsRect(x,y,15,b)))return "barreira";
 return null;
}
function update(dt){
 const {steer,drifting}=updateVehicleMotion(player,input,dt);
 steeringInput=steer;
 let nx=player.x+player.vx*dt,ny=player.y+player.vy*dt;
 // Resolve impacts per axis so the car does not get trapped inside a building.
 let impact=collision(nx,player.y);
 if(impact){
  // Off-centre contact adds a small yaw impulse instead of a perfectly flat bounce.
  player.yawRate+=clamp(player.vy/220,-.18,.18)*2.5;
  nx=player.x;player.vx*=-.24;player.speed*=.78;
 }
 const sideImpact=collision(nx,ny);
 if(sideImpact){
  player.yawRate-=clamp(player.vx/220,-.18,.18)*2.5;
  ny=player.y;player.vy*=-.24;player.speed*=.78;impact=impact||sideImpact;
 }
 if(impact){player.damage=clamp(player.damage+Math.max(1,Math.abs(player.speed)*.025),0,100);say("Impacto: "+impact);}
 player.x=clamp(nx,22,WORLD.width-22);player.y=clamp(ny,22,WORLD.height-22);
 // Traffic is solid: contact transfers momentum and costs speed.
 for(const car of traffic){
  updateTraffic(car,dt,player,traffic);
  const dx=player.x-car.x,dy=player.y-car.y,gap=Math.hypot(dx,dy),minimum=29;
  if(gap<minimum&&gap>0.001){
   const normalX=dx/gap,normalY=dy/gap,overlap=minimum-gap;
   const candidateX=player.x+normalX*overlap,candidateY=player.y+normalY*overlap;
   // Traffic separation must not push the player through a wall or outside the map.
   if(!collision(candidateX,candidateY)){player.x=candidateX;player.y=candidateY;}
   else{player.vx*=-.2;player.vy*=-.2;}
   player.vx=player.vx*.48+normalX*34;player.vy=player.vy*.48+normalY*34;
   const headingX=Math.cos(player.angle),headingY=Math.sin(player.angle);
   const impactSide=headingX*normalY-headingY*normalX;
   player.yawRate+=clamp(impactSide*.16,-.16,.16)*3;
   const trafficSpeed=(car.currentSpeed||car.speed)*.62;
   const relativeSpeed=Math.hypot(player.vx-Math.cos(car.angle)*trafficSpeed,player.vy-Math.sin(car.angle)*trafficSpeed);
   player.speed*=clamp(.84-relativeSpeed*.0015,.58,.82);
   player.damage=clamp(player.damage+clamp(relativeSpeed*.055,1.5,8),0,100);
   if(!player.lastTrafficHit||performance.now()-player.lastTrafficHit>900){say("Colisão com trânsito!");player.lastTrafficHit=performance.now();}
  }
 }
 if(drifting)player.driftScore+=player.speed*dt*.12;
 if(race){
  const target=race.points[race.index];
  if(Math.hypot(player.x-target[0],player.y-target[1])<76){
   race.index++;
   if(race.index>=race.points.length){say(race.boss?"Circuito de boss concluído!":"Corrida concluída!");setTimeout(stopRace,1600);}
   else say(`Checkpoint ${race.index}/${race.points.length}`);
  }
  $("checkpointText").textContent=`CHECKPOINT ${Math.min(race.index+1,race.points.length)}/${race.points.length}`;
  $("raceProgress").style.width=(race.index/race.points.length*100)+"%";
 }
 // Smooth chase camera: position and heading ease independently to soften fast turns.
 const lookAhead=clamp(player.speed*.42,-84,236);
 const cameraTargetX=player.x+Math.cos(player.angle)*lookAhead;
 const cameraTargetY=player.y+Math.sin(player.angle)*lookAhead;
 const cameraEase=1-Math.exp(-dt*3.2);
 camera.x+=(cameraTargetX-camera.x)*cameraEase;camera.y+=(cameraTargetY-camera.y)*cameraEase;
 const headingDelta=Math.atan2(Math.sin(player.angle-cameraHeading),Math.cos(player.angle-cameraHeading));
 cameraHeading+=headingDelta*(1-Math.exp(-dt*4.4));
 const targetZoom=1.08-clamp(Math.abs(player.speed)/900,0,.2);
 cameraZoom+=(targetZoom-cameraZoom)*(1-Math.exp(-dt*2.2));
 $("district").textContent="CIDADE 01 · "+districtAt(player.x,player.y);
 const displayedSpeed=speedKmh(Math.hypot(player.vx,player.vy));
 $("speed").textContent=displayedSpeed;
 const magnitude=displayedSpeed;
 const gear=player.speed< -2?"R":magnitude<4?"N":magnitude<40?"1":magnitude<75?"2":magnitude<110?"3":magnitude<140?"4":"5";
 $("gear").textContent=gear+" · "+(gear==="R"?"MARCHA-ATRÁS":gear==="N"?"NEUTRO":"MUDANÇA");
 $("damageValue").textContent=Math.round(player.damage)+"%";
 $("damageBar").style.width=player.damage+"%";
 $("damageBar").classList.toggle("critical",player.damage>=70);
 toastTimer=Math.max(0,toastTimer-dt);
}
function worldTransform(c,xOffset,yOffset,scale=1){c.save();c.translate(xOffset,yOffset);c.scale(scale,scale);}
function drawVehicle(c,x,y,angle,color,playerCar=false,steering=0,damage=0){
 c.save();c.translate(x,y);c.rotate(angle);
 // Four visible tyres; the front pair follows steering input.
 for(const wx of [-10,10])for(const wy of [-13,13]){
  c.save();c.translate(wx,wy);if(wx>0)c.rotate(steering*.42);
  c.fillStyle="#090d10";c.fillRect(-5,-4,10,8);
  c.fillStyle="#465057";c.fillRect(-3,-3,6,6);c.restore();
 }
 c.fillStyle="#080d11";c.fillRect(-18,-12,38,25);
 c.fillStyle=color;c.fillRect(-17,-10,34,20);
 c.fillStyle="#1b303a";c.fillRect(-6,-8,14,16);
 c.fillStyle="#a9c5cc";c.fillRect(7,-7,7,14);
 c.fillStyle="#e9d8a4";c.fillRect(14,-8,3,4);c.fillRect(14,4,3,4);
 c.fillStyle="#e46b58";c.fillRect(-17,-8,3,5);c.fillRect(-17,3,3,5);
 if(playerCar){
  c.fillStyle="#f1d08a";c.fillRect(-3,-10,5,20);
  c.fillStyle="#fff4d0";c.fillRect(15,-7,2,4);c.fillRect(15,3,2,4);
  c.fillStyle=input.brake?"#ff3e36":"#8c3434";c.fillRect(-18,-9,3,6);c.fillRect(-18,3,3,6);
  if(damage>8){
   c.strokeStyle=damage>65?"#17191a":"#d5c6a5";c.lineWidth=damage>65?2.5:1.2;
   c.beginPath();c.moveTo(-12,-7);c.lineTo(-7,-3);c.lineTo(-10,1);c.lineTo(-5,5);c.stroke();
   if(damage>28){c.beginPath();c.moveTo(5,7);c.lineTo(9,3);c.lineTo(7,-1);c.stroke();}
   if(damage>55){c.fillStyle="#17191a";c.fillRect(-16,-7,4,5);c.fillRect(10,4,5,4);}
  }
 }
 c.restore();
}
function drawCity(c,offsetX,offsetY,scale=1,includePlayer=true,includeCars=true){
 worldTransform(c,offsetX,offsetY,scale);
 c.fillStyle="#2d4638";c.fillRect(0,0,WORLD.width,WORLD.height);
 districts.forEach(d=>{c.fillStyle=d.color;c.fillRect(d.x,d.y,d.w,d.h)});
 // Topographic contour rings and scattered pine silhouettes distinguish the mountain district.
 const mountain=districts.find(d=>d.id==="hills");
 if(mountain){
  c.save();c.beginPath();c.rect(mountain.x,mountain.y,mountain.w,mountain.h);c.clip();
  for(let i=0;i<9;i++){
   const cx=mountain.x+mountain.w*(.18+(i%3)*.31),cy=mountain.y+mountain.h*(.16+Math.floor(i/3)*.31);
   c.beginPath();c.ellipse(cx,cy,mountain.w*(.12+(i%2)*.035),mountain.h*(.075+(i%3)*.018),-.22+i*.07,0,Math.PI*2);
   c.strokeStyle=i%2?"#a4ad7a44":"#c4c08a38";c.lineWidth=7;c.stroke();
  }
  for(let i=0;i<190;i++){
   const x=mountain.x+((i*197+73)%Math.floor(mountain.w)),y=mountain.y+((i*313+41)%Math.floor(mountain.h));
   if(connectorRoads.some(r=>{const dx=r.b.x-r.a.x,dy=r.b.y-r.a.y,t=clamp(((x-r.a.x)*dx+(y-r.a.y)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(x-r.a.x-t*dx,y-r.a.y-t*dy)<r.width*.8;}))continue;
   c.fillStyle=i%3?"#203e30":"#52704a";c.beginPath();c.moveTo(x,y-48);c.lineTo(x-25,y+18);c.lineTo(x+25,y+18);c.closePath();c.fill();
  }
  c.restore();
 }
 // Road surfaces, sidewalks, lane markings and junction crosswalks.
 for(const r of verticalRoads){
  c.fillStyle="#a49e8c";c.fillRect(r.x-r.width/2-9,0,r.width+18,WORLD.height);
  c.fillStyle="#363d40";c.fillRect(r.x-r.width/2,0,r.width,WORLD.height);
  c.fillStyle="#c9c1a8";c.fillRect(r.x-r.width/2+5,0,3,WORLD.height);c.fillRect(r.x+r.width/2-8,0,3,WORLD.height);
  c.strokeStyle="#c6bda3";c.lineWidth=3;c.setLineDash([26,23]);c.beginPath();c.moveTo(r.x,0);c.lineTo(r.x,WORLD.height);c.stroke();c.setLineDash([]);
 }
 for(const r of horizontalRoads){
  c.fillStyle="#a49e8c";c.fillRect(0,r.y-r.width/2-9,WORLD.width,r.width+18);
  c.fillStyle="#363d40";c.fillRect(0,r.y-r.width/2,WORLD.width,r.width);
  c.fillStyle="#c9c1a8";c.fillRect(0,r.y-r.width/2+5,WORLD.width,3);c.fillRect(0,r.y+r.width/2-8,WORLD.width,3);
  c.strokeStyle="#c6bda3";c.lineWidth=3;c.setLineDash([26,23]);c.beginPath();c.moveTo(0,r.y);c.lineTo(WORLD.width,r.y);c.stroke();c.setLineDash([]);
 }
 // Diagonal connectors: layered shoulders, asphalt, edge paint and broken centre lines.
 c.save();c.lineCap="round";
 for(const r of connectorRoads){
  c.beginPath();c.moveTo(r.a.x,r.a.y);c.lineTo(r.b.x,r.b.y);
  c.strokeStyle="#a49e8c";c.lineWidth=r.width+18;c.stroke();
  c.strokeStyle="#363d40";c.lineWidth=r.width;c.stroke();
  const dx=r.b.x-r.a.x,dy=r.b.y-r.a.y,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
  c.strokeStyle="#c9c1a8";c.lineWidth=3;c.setLineDash([]);
  c.beginPath();c.moveTo(r.a.x+nx*(r.width/2-8),r.a.y+ny*(r.width/2-8));c.lineTo(r.b.x+nx*(r.width/2-8),r.b.y+ny*(r.width/2-8));c.stroke();
  c.beginPath();c.moveTo(r.a.x-nx*(r.width/2-8),r.a.y-ny*(r.width/2-8));c.lineTo(r.b.x-nx*(r.width/2-8),r.b.y-ny*(r.width/2-8));c.stroke();
  c.strokeStyle=r.kind==="motorway"?"#f0d98a":"#c6bda3";c.lineWidth=r.kind==="motorway"?5:3;c.setLineDash([26,23]);
  c.beginPath();c.moveTo(r.a.x,r.a.y);c.lineTo(r.b.x,r.b.y);c.stroke();c.setLineDash([]);
  if(r.kind==="motorway")for(const lane of [-.22,.22]){
   c.strokeStyle="#e5dfc7";c.lineWidth=2;c.setLineDash([20,28]);
   c.beginPath();c.moveTo(r.a.x+nx*r.width*lane,r.a.y+ny*r.width*lane);c.lineTo(r.b.x+nx*r.width*lane,r.b.y+ny*r.width*lane);c.stroke();
  }
  c.setLineDash([]);
 }
 c.restore();
 // Crosswalks at every junction.
 c.fillStyle="#d8d5c6a0";
 for(const v of verticalRoads)for(const h of horizontalRoads){
  for(let i=-3;i<=3;i++){c.fillRect(v.x+i*13-3,h.y-h.width/2+8,6,17);c.fillRect(v.x+i*13-3,h.y+h.width/2-25,6,17);}
 }
 // Buildings with roof variation and small readable details.
 for(const b of buildings){
  c.fillStyle="#18282a";c.fillRect(b.x+9,b.y+10,b.w,b.h);
  const palette=b.type==="warehouse"?["#77766d","#66665f"]:b.type==="tower"?["#607175","#53666a"]:b.type==="shop"?["#a0805f","#8e7057"]:["#778373","#667666"];
  c.fillStyle=palette[b.seed%2];c.fillRect(b.x,b.y,b.w,b.h);
  c.strokeStyle="#c4c0a766";c.lineWidth=4;c.strokeRect(b.x+2,b.y+2,b.w-4,b.h-4);
  if(b.type==="warehouse"){
   c.fillStyle="#494e4b";for(let x=b.x+18;x<b.x+b.w-15;x+=38)c.fillRect(x,b.y+15,20,9);
   c.fillStyle="#aa9069";c.fillRect(b.x+b.w*.35,b.y+b.h-22,b.w*.3,22);
  }else{
   c.fillStyle="#28414b";for(let x=b.x+13;x<b.x+b.w-10;x+=25)for(let y=b.y+13;y<b.y+b.h-10;y+=25)c.fillRect(x,y,10,12);
   c.fillStyle="#d0b181";c.fillRect(b.x+b.w*.44,b.y+b.h-20,18,20);
  }
 }
 for(const p of parks){
  c.fillStyle="#315b43";c.fillRect(p.x,p.y,p.w,p.h);c.strokeStyle="#b9ac8c";c.lineWidth=11;c.strokeRect(p.x+18,p.y+18,p.w-36,p.h-36);
  c.strokeStyle="#b9ad91";c.lineWidth=8;c.beginPath();c.moveTo(p.x+25,p.y+p.h/2);c.lineTo(p.x+p.w-25,p.y+p.h/2);c.stroke();
  for(let i=0;i<14;i++){const x=p.x+35+(i*47)%(p.w-65),y=p.y+35+(i*61)%(p.h-65);c.fillStyle="#1c3c2b";c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.fill();c.fillStyle="#5c8050";c.beginPath();c.arc(x-3,y-4,9,0,Math.PI*2);c.fill();}
 }
 // Labels and district landmarks.
 c.font="900 40px system-ui";c.fillStyle="#ffffff55";
 c.fillText("CENTRO ANTIGO",80*MAP_SCALE_X,115*MAP_SCALE_Y);c.fillText("ZONA COMERCIAL",2180*MAP_SCALE_X,115*MAP_SCALE_Y);
 c.fillText("BAIRRO RESIDENCIAL",100*MAP_SCALE_X,2700*MAP_SCALE_Y);c.fillText("ZONA INDUSTRIAL",2500*MAP_SCALE_X,2700*MAP_SCALE_Y);
 c.fillText("SERRA DA EVOLUÇÃO",3740*MAP_SCALE_X,1770*MAP_SCALE_Y);
 c.fillText("AVENIDAS CENTRAIS",1280*MAP_SCALE_X,1220*MAP_SCALE_Y);
 // Temporary event road closures only during boss events.
 for(const b of barriers){c.fillStyle="#d7d0bc";c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle="#d34e42";c.lineWidth=7;c.setLineDash([13,9]);c.strokeRect(b.x,b.y,b.w,b.h);c.setLineDash([]);}
 if(race){
  race.points.forEach((p,i)=>{c.beginPath();c.arc(p[0],p[1],78,0,Math.PI*2);c.strokeStyle=i===race.index?"#ffe18a":"#ffe18a55";c.lineWidth=i===race.index?10:4;c.stroke();c.fillStyle="#ffe18a";c.font="bold 28px system-ui";c.fillText(String(i+1),p[0]-8,p[1]+10);});
 }
 if(includeCars){for(const car of traffic)drawVehicle(c,car.x,car.y,car.angle,car.color,false);}
 if(includePlayer)drawVehicle(c,player.x,player.y,player.angle,"#bd4147",true,steeringInput,player.damage);
 c.restore();
}
function perspectiveProject(x,y,z=0){
 const forwardX=Math.cos(cameraHeading),forwardY=Math.sin(cameraHeading);
 const rightX=-forwardY,rightY=forwardX;
 const cameraX=camera.x-forwardX*112,cameraY=camera.y-forwardY*112;
 const dx=x-cameraX,dy=y-cameraY;
 const depth=dx*forwardX+dy*forwardY;
 const lateral=dx*rightX+dy*rightY;
 if(depth<24||depth>2600||Math.abs(lateral)>1900)return null;
 const focal=Math.max(width*.88,420)*cameraZoom;
 const speedFactor=clamp(Math.abs(player.speed)/260,0,1);
 const horizon=height*(.365-speedFactor*.012),denom=depth+54;
 return {x:width*.5+lateral*focal/denom,y:horizon+(118-z)*focal/denom,depth};
}
function projectedQuad(points,fill,stroke=null,lineWidth=1){
 const p=points.map(v=>perspectiveProject(v.x,v.y,v.z||0));
 if(p.some(v=>!v))return null;
 ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)ctx.lineTo(p[i].x,p[i].y);ctx.closePath();
 if(fill){ctx.fillStyle=fill;ctx.fill();}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke();}
 return p;
}
function roadStrip(a,b,roadWidth,kind){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1)return;
 const nx=-dy/len,ny=dx/len,steps=Math.max(1,Math.ceil(len/180));
 const forwardX=Math.cos(cameraHeading),forwardY=Math.sin(cameraHeading),rightX=-forwardY,rightY=forwardX;
 const cameraX=camera.x-forwardX*112,cameraY=camera.y-forwardY*112;
 for(let i=steps-1;i>=0;i--){
  const t0=i/steps,t1=(i+1)/steps;
  const ax=a.x+dx*t0,ay=a.y+dy*t0,bx=a.x+dx*t1,by=a.y+dy*t1;
  const mx=(ax+bx)*.5-cameraX,my=(ay+by)*.5-cameraY;
  const depth=mx*forwardX+my*forwardY,lateral=mx*rightX+my*rightY;
  if(depth<0||depth>2700||Math.abs(lateral)>2200)continue;
  const half=roadWidth*.5,outer=half+10;
  const quad=(w)=>[
   {x:ax+nx*w,y:ay+ny*w},{x:bx+nx*w,y:by+ny*w},
   {x:bx-nx*w,y:by-ny*w},{x:ax-nx*w,y:ay-ny*w}
  ];
  projectedQuad(quad(outer),"#9a9585");
  projectedQuad(quad(half),"#30383b");
  projectedQuad([{x:ax+nx*(half-7),y:ay+ny*(half-7)},{x:bx+nx*(half-7),y:by+ny*(half-7)},{x:bx+nx*(half-11),y:by+ny*(half-11)},{x:ax+nx*(half-11),y:ay+ny*(half-11)}],"#c5bda5");
  projectedQuad([{x:ax-nx*(half-7),y:ay-ny*(half-7)},{x:bx-nx*(half-7),y:by-ny*(half-7)},{x:bx-nx*(half-11),y:by-ny*(half-11)},{x:ax-nx*(half-11),y:ay-ny*(half-11)}],"#c5bda5");
  if(kind==="motorway"){
   for(const lane of [-.22,.22])if(i%2===0){
    const offset=roadWidth*lane;
    projectedQuad([{x:ax+nx*offset-1.5,y:ay+ny*offset-1.5},{x:bx+nx*offset-1.5,y:by+ny*offset-1.5},{x:bx+nx*offset+1.5,y:by+ny*offset+1.5},{x:ax+nx*offset+1.5,y:ay+ny*offset+1.5}],"#e6dfc5");
   }
  }else if(i%2===0)projectedQuad([{x:ax+nx*1.5,y:ay+ny*1.5},{x:bx+nx*1.5,y:by+ny*1.5},{x:bx-nx*1.5,y:by-ny*1.5},{x:ax-nx*1.5,y:ay-ny*1.5}],"#c9bd91");
 }
}
function drawPerspectiveVehicle(car){
 const p=perspectiveProject(car.x,car.y,0);if(!p)return;
 const scale=clamp(230/(p.depth+90),.075,1.55);
 if(p.y<height*.34||p.y>height*1.25)return;
 drawVehicleMesh(ctx,car,p,scale,-(car.angle-cameraHeading));
}
function drawProjectedPark(park){
 const corners=[
  {x:park.x,y:park.y,z:0},{x:park.x+park.w,y:park.y,z:0},
  {x:park.x+park.w,y:park.y+park.h,z:0},{x:park.x,y:park.y+park.h,z:0}
 ];
 projectedQuad(corners,"#426b49","#8e9876",2);
 // A pale footpath gives parks a readable shape from the driving camera.
 projectedQuad([
  {x:park.x+18,y:park.y+park.h*.48,z:1},
  {x:park.x+park.w-18,y:park.y+park.h*.48,z:1},
  {x:park.x+park.w-18,y:park.y+park.h*.56,z:1},
  {x:park.x+18,y:park.y+park.h*.56,z:1}
 ],"#b6aa8a");
 const count=Math.max(5,Math.round((park.w+park.h)/48));
 for(let i=0;i<count;i++){
  const tx=park.x+28+((i*73+park.y*.13)%(Math.max(1,park.w-56)));
  const ty=park.y+28+((i*47+park.x*.09)%(Math.max(1,park.h-56)));
  const base=perspectiveProject(tx,ty,0),top=perspectiveProject(tx,ty,43);
  if(!base||!top||base.y<height*.32||base.y>height*1.08)continue;
  const scale=clamp(210/(base.depth+75),.08,1.35);
  const radius=15*scale;
  ctx.fillStyle="#243d2d88";ctx.beginPath();ctx.ellipse(base.x+radius*.3,base.y+radius*.35,radius*1.15,radius*.48,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#604b37";ctx.lineWidth=Math.max(1,5*scale);ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(top.x,top.y);ctx.stroke();
  const canopyY=top.y-radius*.55;
  ctx.fillStyle=i%3===0?"#31583b":i%3===1?"#3c6843":"#496f45";
  ctx.beginPath();ctx.arc(top.x,canopyY,radius,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#78905a";ctx.beginPath();ctx.arc(top.x-radius*.24,canopyY-radius*.25,radius*.48,0,Math.PI*2);ctx.fill();
 }
}
function drawStreetFurniture(){
 // Streetlights are placed on alternating sides of major streets, with distance culling.
 const lamp=(x,y,side)=>{
  const base=perspectiveProject(x,y,0),top=perspectiveProject(x,y,82);
  if(!base||!top||base.y<height*.30||base.y>height*1.12)return;
  const s=clamp(240/(base.depth+90),.07,1.35);
  ctx.strokeStyle="#263238";ctx.lineWidth=Math.max(1.2,4*s);
  ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(top.x,top.y);ctx.stroke();
  const armX=top.x+side*13*s,armY=top.y-3*s;
  ctx.strokeStyle="#354348";ctx.lineWidth=Math.max(1,3*s);
  ctx.beginPath();ctx.moveTo(top.x,top.y);ctx.lineTo(armX,armY);ctx.stroke();
  ctx.fillStyle="#f1d89a";ctx.beginPath();ctx.ellipse(armX,armY,Math.max(1.5,5*s),Math.max(1,2.4*s),0,0,Math.PI*2);ctx.fill();
 };
 for(const r of verticalRoads){
  const first=Math.max(0,Math.floor((camera.y-2100)/520)*520);
  for(let y=first;y<Math.min(WORLD.height,camera.y+2400);y+=520){
   const side=((Math.floor(y/520)+Math.floor(r.x/300))%2)?1:-1;
   lamp(r.x+side*(r.width/2+28),y,side);
  }
 }
 for(const r of horizontalRoads){
  const first=Math.max(0,Math.floor((camera.x-2100)/520)*520);
  for(let x=first;x<Math.min(WORLD.width,camera.x+2400);x+=520){
   const side=((Math.floor(x/520)+Math.floor(r.y/300))%2)?1:-1;
   lamp(x,r.y+side*(r.width/2+28),side);
  }
 }
 // Direction boards at selected junctions add road-reading cues without clutter.
 const signs=[];
 for(const v of verticalRoads)for(const h of horizontalRoads){
  const p=perspectiveProject(v.x+v.width*.5+22,h.y+h.width*.5+20,0);
  if(p&&p.depth<1250&&p.y>height*.34&&p.y<height*1.05)signs.push({x:p.x,y:p.y,depth:p.depth});
 }
 signs.sort((a,b)=>b.depth-a.depth);
 for(const p of signs.slice(0,7)){
  const s=clamp(210/(p.depth+110),.12,.8),w=34*s,h=13*s;
  ctx.fillStyle="#245447";ctx.strokeStyle="#d8d1b5";ctx.lineWidth=Math.max(.7,1.2*s);
  ctx.fillRect(p.x-w/2,p.y-h*2,w,h);ctx.strokeRect(p.x-w/2,p.y-h*2,w,h);
  ctx.fillStyle="#f0e5c4";ctx.fillRect(p.x-w*.34,p.y-h*1.72,w*.68,Math.max(.7,h*.12));
 }
}
function renderPerspective(){
 const sky=ctx.createLinearGradient(0,0,0,height*.55);sky.addColorStop(0,"#7c9aab");sky.addColorStop(.68,"#c0bba4");sky.addColorStop(1,"#65715f");
 ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
 const horizon=height*.365;
 ctx.fillStyle="#405b43";ctx.fillRect(0,horizon,width,height-horizon);
 // Three layered terrain ridges create an actual depth silhouette at the horizon.
 const ridge=(base,amp,phase,color)=>{
  ctx.beginPath();ctx.moveTo(0,horizon+base);
  for(let x=0;x<=width+12;x+=12){
   const y=horizon+base-amp*(.48+.28*Math.sin(x*.009+phase)+.16*Math.sin(x*.021+phase*1.7)+.08*Math.cos(x*.037));
   ctx.lineTo(x,y);
  }
  ctx.lineTo(width,horizon+base+height*.18);ctx.lineTo(0,horizon+base+height*.18);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
 };
 const mountainView=districtAt(player.x,player.y)==="SERRA DA EVOLUÇÃO";
 ridge(-8,mountainView?210:112,1.1,"#52675d");
 ridge(20,mountainView?160:82,2.4,"#68745c");
 ridge(58,mountainView?108:54,.3,"#7d805e");
 // Distant buildings remain in front of the terrain layers.
 ctx.fillStyle="#45544e";
 for(let i=0;i<22;i++){const x=i*width/21-18,hh=14+(i*29%58);ctx.fillRect(x,horizon-hh+20,width/28,hh);}
 // Ground blocks and buildings are projected into the same chase-camera space.
 const visibleBuildings=[];
 for(const b of buildings){
  const center=perspectiveProject(b.x+b.w/2,b.y+b.h/2);
  if(center&&center.depth<1700&&Math.abs(center.x-width/2)<width*.95)visibleBuildings.push({b,depth:center.depth});
 }
 visibleBuildings.sort((a,b)=>b.depth-a.depth);
 for(const item of visibleBuildings){
  const b=item.b,base=[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}];
  const heightBase=b.type==="tower"?205:b.type==="warehouse"?112:b.type==="shop"?148:120;
  const height3d=heightBase+((b.seed||0)%5)*9;
  const bottom=base.map(v=>({...v,z:0})),top=base.map(v=>({...v,z:height3d}));
  const palettes=b.type==="warehouse"?["#77766d","#817c70","#6f7770"]:b.type==="tower"?["#607175","#6b7880","#66766d"]:b.type==="shop"?["#9a795d","#a17d68","#8e876c"]:["#74806d","#7c806f","#6e8279"];
  const tint=palettes[Math.abs(b.seed||0)%palettes.length];
  const bp=bottom.map(v=>perspectiveProject(v.x,v.y,v.z)),tp=top.map(v=>perspectiveProject(v.x,v.y,v.z));
  if(bp.every(Boolean)&&tp.every(Boolean)){
   ctx.beginPath();ctx.moveTo(bp[0].x,bp[0].y);ctx.lineTo(bp[1].x,bp[1].y);ctx.lineTo(tp[1].x,tp[1].y);ctx.lineTo(tp[0].x,tp[0].y);ctx.closePath();ctx.fillStyle="#253033";ctx.fill();
   ctx.beginPath();ctx.moveTo(bp[1].x,bp[1].y);ctx.lineTo(bp[2].x,bp[2].y);ctx.lineTo(tp[2].x,tp[2].y);ctx.lineTo(tp[1].x,tp[1].y);ctx.closePath();ctx.fillStyle="#303c3d";ctx.fill();
   ctx.beginPath();for(let i=0;i<4;i++){const p=tp[i];if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.closePath();ctx.fillStyle=tint;ctx.fill();
   // Repeated facade windows give the city readable architectural scale.
   const rows=b.type==="warehouse"?2:Math.max(3,Math.min(6,Math.floor(height3d/25)));
   const cols=b.type==="warehouse"?5:Math.max(2,Math.min(5,Math.floor(b.w/48)));
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const u=(col+1)/(cols+1),v=(row+1)/(rows+1);
    const x0=b.x+b.w*u-b.w/(cols+1)*.19,x1=b.x+b.w*u+b.w/(cols+1)*.19;
    const z0=height3d*v-height3d/(rows+1)*.2,z1=height3d*v+height3d/(rows+1)*.2;
    const front=[{x:x0,y:b.y,z:z0},{x:x1,y:b.y,z:z0},{x:x1,y:b.y,z:z1},{x:x0,y:b.y,z:z1}];
    projectedQuad(front,b.type==="warehouse"?"#34464a":"#a8c0bb","#26383a",.7);
    for(const sideX of [b.x,b.x+b.w]){
     const side=[{x:sideX,y:b.y+b.h*u-b.h/(cols+1)*.19,z:z0},{x:sideX,y:b.y+b.h*u+b.h/(cols+1)*.19,z:z0},{x:sideX,y:b.y+b.h*u+b.h/(cols+1)*.19,z:z1},{x:sideX,y:b.y+b.h*u-b.h/(cols+1)*.19,z:z1}];
     projectedQuad(side,b.type==="warehouse"?"#34464a":"#91aaa8","#26383a",.7);
    }
   }
   // Rooftop parapet and a small sign break up otherwise flat building tops.
   const roofEdge=bottom.map(v=>({...v,z:height3d+3}));
   projectedQuad(roofEdge,"#59645e","#d1c5a366",1.2);
   drawRooftopDetails(ctx,b,projectedQuad);
   if(b.type==="shop"&&b.w>130){
    const signX=b.x+b.w*.5,signY=b.y+b.h*.08;
    projectedQuad([{x:signX-22,y:signY,z:height3d*.72},{x:signX+22,y:signY,z:height3d*.72},{x:signX+22,y:signY,z:height3d*.9},{x:signX-22,y:signY,z:height3d*.9}],"#c18a56","#473d32",1);
   }
  }
 }
 for(const r of verticalRoads)roadStrip({x:r.x,y:0},{x:r.x,y:WORLD.height},r.width,r.kind);
 for(const r of horizontalRoads)roadStrip({x:0,y:r.y},{x:WORLD.width,y:r.y},r.width,r.kind);
 for(const r of connectorRoads)roadStrip(r.a,r.b,r.width,r.kind);
 drawStreetFurniture();
 // Parks and trees add scale and recognizable landmarks beside the road network.
 for(const park of parks)drawProjectedPark(park);
 // Event barriers are drawn as projected warning boards across their closed street.
 for(const b of barriers)projectedQuad([{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}],"#d94e42","#f4d9a0",3);
 const visibleTraffic=traffic.map(car=>({car,projection:perspectiveProject(car.x,car.y,0)})).filter(item=>item.projection).sort((a,b)=>b.projection.depth-a.projection.depth);
 for(const item of visibleTraffic)drawPerspectiveVehicle(item.car,false);
 // Full player vehicle mesh: a 1998 Corolla XLi-inspired sedan.
 const playerScreen={x:width*.5,y:height*.815};
 const playerScale=Math.min(width*.0055,height*.008,2.0);
 const playerAngle=clamp(steeringInput*.10+player.yawRate*.06,-.2,.2);
 const playerOptions={type:"corolla",steering:steeringInput,brake:input.brake,perspective:.0018};
 if(!drawWebGLVehicle(ctx,{modelType:"corolla",color:"#9b303b"},playerScreen,playerScale,playerAngle,playerOptions)){
  drawVehicleMesh(ctx,{modelType:"corolla",color:"#9b303b"},playerScreen,playerScale,playerAngle,playerOptions);
 }
 // Subtle road-side vignette focuses attention on the vanishing point.
 const vignette=ctx.createLinearGradient(0,0,width,0);vignette.addColorStop(0,"#0a111b88");vignette.addColorStop(.2,"#0a111b00");vignette.addColorStop(.8,"#0a111b00");vignette.addColorStop(1,"#0a111b88");
 ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
}
function render(){
 ctx.clearRect(0,0,width,height);renderPerspective();
 const miniScale=Math.min(300/WORLD.width,240/WORLD.height);
 const miniOffsetX=(300-WORLD.width*miniScale)/2;
 if(!miniStaticReady){drawCity(miniStaticContext,miniOffsetX,0,miniScale,false,false);miniStaticReady=true;}
 mctx.clearRect(0,0,300,240);mctx.drawImage(miniStaticCanvas,0,0);
 for(const car of traffic){mctx.fillStyle=car.color;mctx.beginPath();mctx.arc(miniOffsetX+car.x*miniScale,car.y*miniScale,1.25,0,Math.PI*2);mctx.fill();}
 // Player marker points in the direction of travel; a frame shows the camera area.
 mctx.save();mctx.translate(miniOffsetX+player.x*miniScale,player.y*miniScale);mctx.rotate(player.angle);
 mctx.fillStyle="#ffe18a";mctx.strokeStyle="#101820";mctx.lineWidth=2;mctx.beginPath();mctx.moveTo(8,0);mctx.lineTo(-5,-5);mctx.lineTo(-5,5);mctx.closePath();mctx.fill();mctx.stroke();mctx.restore();
 const viewW=Math.min(300,width*miniScale),viewH=Math.min(240,height*miniScale);
 mctx.strokeStyle="#ffffffaa";mctx.lineWidth=1.5;mctx.strokeRect(clamp(miniOffsetX+camera.x*miniScale-viewW/2,miniOffsetX,miniOffsetX+WORLD.width*miniScale-viewW),clamp(camera.y*miniScale-viewH/2,0,240-viewH),viewW,viewH);
}
function drawFullMap(){
 const r=full.getBoundingClientRect();if(!r.width)return;
 const scale=Math.min(r.width/WORLD.width,r.height/WORLD.height);
 fctx.clearRect(0,0,r.width,r.height);drawCity(fctx,(r.width-WORLD.width*scale)/2,(r.height-WORLD.height*scale)/2,scale,true,true);
}
function bindUI(){
 $("mapButton").onclick=()=>{$("mapOverlay").classList.add("open");resize();drawFullMap();};
 $("miniMapButton").onclick=()=>$("mapButton").click();
 $("closeMap").onclick=()=>$("mapOverlay").classList.remove("open");
 $("raceButton").onclick=()=>mode==="free"?startRace(false):stopRace();
 $("bossButton").onclick=()=>mode==="boss"?stopRace():startRace(true);
}
function startRace(boss){
 mode=boss?"boss":"race";
 const points=(boss?[[2020,780],[3280,780],[4500,1860],[5880,3020],[3280,4220],[2020,3020]]:[[2020,1860],[3280,1860],[4500,3020],[3280,4220],[2020,4220],[840,3020]]).map(scalePoint);
 race={boss,points,index:0};
 barriers=boss?[{x:1940,y:760,w:160,h:40},{x:4420,y:1840,w:160,h:40},{x:3260,y:4100,w:40,h:160},{x:840,y:2900,w:40,h:160}].map(b=>({x:b.x*MAP_SCALE_X,y:b.y*MAP_SCALE_Y,w:b.w*MAP_SCALE_X,h:b.h*MAP_SCALE_Y})):[];
 $("raceHud").classList.add("visible");$("raceTitle").textContent=boss?"BOSS CIRCUIT":"CORRIDA NORMAL";
 $("raceButton").textContent="SAIR DA CORRIDA";$("checkpointText").textContent=`CHECKPOINT 1/${points.length}`;$("raceProgress").style.width="0%";
 $("modeLabel").textContent=boss?"EVENTO BOSS · CIRCUITO FECHADO":"RACE MODE · TRÂNSITO ATIVO";
 say(boss?"Evento de boss: ruas selecionadas encerradas.":"Corrida normal: trânsito da cidade ativo.");
}
function stopRace(){mode="free";race=null;barriers=[];$("raceHud").classList.remove("visible");$("raceButton").textContent="CORRIDA NORMAL";$("modeLabel").textContent="FREE ROAM · EXPLORAÇÃO LIVRE";say("Regressaste ao Free Roam.");}
function say(message){$("toast").textContent=message;toastTimer=2.8;}
function loop(now){const dt=Math.min((now-last)/1000,.04);last=now;update(dt);render();requestAnimationFrame(loop);}
bindControls();bindUI();resize();requestAnimationFrame(loop);
