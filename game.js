import {WORLD,districtAt,verticalRoads,horizontalRoads,connectorRoads,buildings,parks} from "./world.js";
import {createTraffic,updateTraffic} from "./traffic.js";

const $=id=>document.getElementById(id);
const canvas=$("game"),ctx=canvas.getContext("2d"),mini=$("miniMap"),mctx=mini.getContext("2d"),full=$("fullMap"),fctx=full.getContext("2d");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let width=innerWidth,height=innerHeight,dpr=1,last=performance.now(),camera={x:1010,y:930},cameraZoom=1;
const input={left:false,right:false,accelerate:false,brake:false,drift:false};
const player={x:1010,y:930,angle:Math.PI/2,speed:0,vx:0,vy:0,damage:0,driftScore:0};
const traffic=createTraffic(14);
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
function pointInRect(x,y,b,pad=0){return x>b.x-pad&&x<b.x+b.w+pad&&y>b.y-pad&&y<b.y+b.h+pad}
function collision(x,y){
 if(x<22||y<22||x>WORLD.width-22||y>WORLD.height-22)return "limite da cidade";
 const building=buildings.find(b=>pointInRect(x,y,b,16));
 if(building)return "edifício";
 const barrier=barriers.find(b=>pointInRect(x,y,b,14));
 if(barrier)return "barreira";
 return null;
}
function update(dt){
 const steer=(input.right?1:0)-(input.left?1:0);
 steeringInput=steer;
 // Travão progressivo: trava a marcha para a frente e, parado, passa a marcha-atrás.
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
 const drifting=input.drift&&steer!==0&&player.speed>42;
 player.angle+=steer*dt*(player.speed/125)*(drifting?1.12:.72);
 // Resolve velocity in the car's local frame: forward grip stays firm while
 // lateral grip softens during a drift, creating controllable weight transfer.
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
 let nx=player.x+player.vx*dt,ny=player.y+player.vy*dt;
 // Resolve impacts per axis so the car does not get trapped inside a building.
 let impact=collision(nx,player.y);
 if(impact){
  // Off-centre contact adds a small yaw impulse instead of a perfectly flat bounce.
  player.angle+=clamp(player.vy/220,-.18,.18);
  nx=player.x;player.vx*=-.24;player.speed*=.78;
 }
 const sideImpact=collision(nx,ny);
 if(sideImpact){
  player.angle-=clamp(player.vx/220,-.18,.18);
  ny=player.y;player.vy*=-.24;player.speed*=.78;impact=impact||sideImpact;
 }
 if(impact){player.damage=clamp(player.damage+Math.max(1,Math.abs(player.speed)*.025),0,100);say("Impacto: "+impact);}
 player.x=clamp(nx,22,WORLD.width-22);player.y=clamp(ny,22,WORLD.height-22);
 // Traffic is solid: contact transfers momentum and costs speed.
 for(const car of traffic){
  updateTraffic(car,dt,player,traffic);
  const dx=player.x-car.x,dy=player.y-car.y,gap=Math.hypot(dx,dy),minimum=29;
  if(gap<minimum&&gap>0.001){
   const nx=dx/gap,ny=dy/gap,overlap=minimum-gap;
   player.x+=nx*overlap;player.y+=ny*overlap;
   player.vx=player.vx*.48+nx*34;player.vy=player.vy*.48+ny*34;
   const headingX=Math.cos(player.angle),headingY=Math.sin(player.angle);
   const impactSide=headingX*ny-headingY*nx;
   player.angle+=clamp(impactSide*.16,-.16,.16);
   player.speed*=.72;player.damage=clamp(player.damage+2.5,0,100);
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
 // Camera eases toward a point ahead of the car; zoom widens slightly at speed.
 const lookAhead=clamp(player.speed*.42,-42,118);
 const cameraTargetX=player.x+Math.cos(player.angle)*lookAhead;
 const cameraTargetY=player.y+Math.sin(player.angle)*lookAhead;
 const cameraEase=1-Math.exp(-dt*3.2);
 camera.x+=(cameraTargetX-camera.x)*cameraEase;camera.y+=(cameraTargetY-camera.y)*cameraEase;
 const targetZoom=1.08-clamp(Math.abs(player.speed)/900,0,.2);
 cameraZoom+=(targetZoom-cameraZoom)*(1-Math.exp(-dt*2.2));
 $("district").textContent="CIDADE 01 · "+districtAt(player.x,player.y);
 $("speed").textContent=Math.round(Math.abs(player.speed));
 const magnitude=Math.abs(player.speed);
 const gear=player.speed< -2?"R":magnitude<4?"N":magnitude<60?"1":magnitude<115?"2":magnitude<175?"3":magnitude<235?"4":"5";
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
 const zoneColors=["#34484b","#3d4942","#2e493b","#49443b","#34494b","#35433d"];
 const zones=[{x:0,y:0,w:1180,h:980},{x:1900,y:0,w:1700,h:1000},{x:0,y:1600,w:1550,h:1200},{x:2150,y:1450,w:1450,h:1350},{x:1150,y:1000,w:1050,h:650},{x:2800,y:1000,w:800,h:450}];
 zones.forEach((z,i)=>{c.fillStyle=zoneColors[i];c.fillRect(z.x,z.y,z.w,z.h)});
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
  c.strokeStyle="#c6bda3";c.lineWidth=3;c.setLineDash([26,23]);
  c.beginPath();c.moveTo(r.a.x,r.a.y);c.lineTo(r.b.x,r.b.y);c.stroke();c.setLineDash([]);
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
 c.fillText("CENTRO ANTIGO",80,115);c.fillText("ZONA COMERCIAL",2180,115);
 c.fillText("BAIRRO RESIDENCIAL",100,2700);c.fillText("ZONA INDUSTRIAL",2500,2700);
 c.fillText("AVENIDAS CENTRAIS",1280,1220);
 // Temporary event road closures only during boss events.
 for(const b of barriers){c.fillStyle="#d7d0bc";c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle="#d34e42";c.lineWidth=7;c.setLineDash([13,9]);c.strokeRect(b.x,b.y,b.w,b.h);c.setLineDash([]);}
 if(race){
  race.points.forEach((p,i)=>{c.beginPath();c.arc(p[0],p[1],78,0,Math.PI*2);c.strokeStyle=i===race.index?"#ffe18a":"#ffe18a55";c.lineWidth=i===race.index?10:4;c.stroke();c.fillStyle="#ffe18a";c.font="bold 28px system-ui";c.fillText(String(i+1),p[0]-8,p[1]+10);});
 }
 if(includeCars){for(const car of traffic)drawVehicle(c,car.x,car.y,car.angle,car.color,false);}
 if(includePlayer)drawVehicle(c,player.x,player.y,player.angle,"#bd4147",true,steeringInput,player.damage);
 c.restore();
}
function render(){
 ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(width/2,height/2);ctx.scale(cameraZoom,cameraZoom);ctx.translate(-camera.x,-camera.y);drawCity(ctx,0,0,1,true,true);ctx.restore();
 mctx.clearRect(0,0,300,240);drawCity(mctx,0,0,.0833,false,true);
 // Player marker points in the direction of travel; a frame shows the camera area.
 mctx.save();mctx.translate(player.x*.0833,player.y*.0833);mctx.rotate(player.angle);
 mctx.fillStyle="#ffe18a";mctx.strokeStyle="#101820";mctx.lineWidth=2;mctx.beginPath();mctx.moveTo(8,0);mctx.lineTo(-5,-5);mctx.lineTo(-5,5);mctx.closePath();mctx.fill();mctx.stroke();mctx.restore();
 const viewW=Math.min(300,width*.0833),viewH=Math.min(240,height*.0833);
 mctx.strokeStyle="#ffffffaa";mctx.lineWidth=1.5;mctx.strokeRect(clamp(camera.x*.0833-viewW/2,0,300-viewW),clamp(camera.y*.0833-viewH/2,0,240-viewH),viewW,viewH);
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
 const points=boss?[[1010,390],[1640,390],[2250,930],[2940,1510],[1640,2110],[1010,1510]]:[[1010,930],[1640,930],[2250,1510],[1640,2110],[1010,2110],[420,1510]];
 race={boss,points,index:0};
 barriers=boss?[{x:970,y:380,w:80,h:20},{x:2210,y:920,w:80,h:20},{x:1630,y:2050,w:20,h:80},{x:420,y:1450,w:20,h:80}]:[];
 $("raceHud").classList.add("visible");$("raceTitle").textContent=boss?"BOSS CIRCUIT":"CORRIDA NORMAL";
 $("raceButton").textContent="SAIR DA CORRIDA";$("checkpointText").textContent=`CHECKPOINT 1/${points.length}`;$("raceProgress").style.width="0%";
 $("modeLabel").textContent=boss?"EVENTO BOSS · CIRCUITO FECHADO":"RACE MODE · TRÂNSITO ATIVO";
 say(boss?"Evento de boss: ruas selecionadas encerradas.":"Corrida normal: trânsito da cidade ativo.");
}
function stopRace(){mode="free";race=null;barriers=[];$("raceHud").classList.remove("visible");$("raceButton").textContent="CORRIDA NORMAL";$("modeLabel").textContent="FREE ROAM · EXPLORAÇÃO LIVRE";say("Regressaste ao Free Roam.");}
function say(message){$("toast").textContent=message;toastTimer=2.8;}
function loop(now){const dt=Math.min((now-last)/1000,.04);last=now;update(dt);render();requestAnimationFrame(loop);}
bindControls();bindUI();resize();requestAnimationFrame(loop);
