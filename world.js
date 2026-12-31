// Street Evolution — definição de mundo e geometria da cidade.
export const WORLD = { width: 50000, height: 50000 };

export const districts = [
  { id:"oldtown", name:"CENTRO ANTIGO", x:0, y:0, w:1180, h:980, color:"#34484b" },
  { id:"retail", name:"ZONA COMERCIAL", x:1900, y:0, w:1700, h:1000, color:"#3d4942" },
  { id:"residential", name:"BAIRRO RESIDENCIAL", x:0, y:1600, w:1550, h:1200, color:"#2e493b" },
  { id:"industrial", name:"ZONA INDUSTRIAL", x:2150, y:1450, w:1450, h:1350, color:"#49443b" },
  { id:"boulevard", name:"AVENIDAS CENTRAIS", x:1150, y:1000, w:1050, h:650, color:"#34494b" },
  { id:"harbor", name:"PERIFERIA LESTE", x:2800, y:1000, w:800, h:450, color:"#35433d" },
  { id:"outskirts", name:"ESTRADA NACIONAL", x:3600, y:0, w:1200, h:1550, color:"#4a5148" },
  { id:"hills", name:"SERRA DA EVOLUÇÃO", x:3600, y:1550, w:1200, h:2450, color:"#344b3b" },
  { id:"south", name:"SUBÚRBIOS DO SUL", x:1550, y:2800, w:2050, h:1200, color:"#39483d" },
  { id:"industrialEast", name:"PORTO INDUSTRIAL", x:0, y:2800, w:1550, h:1200, color:"#4b463d" }
];

export const verticalRoads = [
  {x:420,width:118,kind:"street"},{x:1010,width:118,kind:"street"},
  {x:1640,width:166,kind:"avenue"},{x:2250,width:118,kind:"street"},
  {x:2940,width:142,kind:"arterial"},{x:3600,width:190,kind:"arterial"},{x:4200,width:150,kind:"street"}
];
export const horizontalRoads = [
  {y:390,width:118,kind:"street"},{y:930,width:166,kind:"avenue"},
  {y:1510,width:118,kind:"street"},{y:2110,width:118,kind:"street"},
  {y:2530,width:142,kind:"arterial"},{y:3100,width:190,kind:"arterial"},{y:3650,width:150,kind:"street"}
];


// Diagonal connectors break the strict grid and create faster, more natural routes.
export const connectorRoads = [
  {a:{x:1010,y:390},b:{x:1640,y:930},width:132,kind:"connector"},
  {a:{x:1010,y:1510},b:{x:1640,y:930},width:118,kind:"street"},
  {a:{x:1640,y:1510},b:{x:2250,y:930},width:132,kind:"connector"},
  {a:{x:2250,y:1510},b:{x:2940,y:2110},width:142,kind:"arterial"},
  {a:{x:2940,y:2530},b:{x:3600,y:3100},width:160,kind:"connector"},
  {a:{x:3600,y:3100},b:{x:4200,y:3650},width:150,kind:"connector"},
  {a:{x:3600,y:930},b:{x:4200,y:1510},width:130,kind:"connector"},
  // Curving motorway spine: long high-speed route with several broad bends.
  {a:{x:3600,y:390},b:{x:3800,y:560},width:220,kind:"motorway"},
  {a:{x:3800,y:560},b:{x:4000,y:900},width:220,kind:"motorway"},
  {a:{x:4000,y:900},b:{x:4140,y:1320},width:220,kind:"motorway"},
  {a:{x:4140,y:1320},b:{x:4080,y:1740},width:220,kind:"motorway"},
  {a:{x:4080,y:1740},b:{x:4200,y:2110},width:220,kind:"motorway"},
  {a:{x:4200,y:2110},b:{x:4320,y:2580},width:220,kind:"motorway"},
  {a:{x:4320,y:2580},b:{x:4200,y:3100},width:220,kind:"motorway"},
  {a:{x:4200,y:3100},b:{x:4200,y:3650},width:220,kind:"motorway"},
  // Rural scenic route with a sequence of bends through the hills.
  {a:{x:4200,y:1510},b:{x:4550,y:1660},width:112,kind:"scenic"},
  {a:{x:4550,y:1660},b:{x:4680,y:2050},width:112,kind:"scenic"},
  {a:{x:4680,y:2050},b:{x:4550,y:2440},width:112,kind:"scenic"},
  {a:{x:4550,y:2440},b:{x:4200,y:2530},width:112,kind:"scenic"},
  // Roundabout loop and two approach legs in the southern urban area.
  {a:{x:2250,y:2110},b:{x:2390,y:2110},width:104,kind:"roundabout"},
  {a:{x:2390,y:2110},b:{x:2350,y:2250},width:104,kind:"roundabout"},
  {a:{x:2350,y:2250},b:{x:2250,y:2310},width:104,kind:"roundabout"},
  {a:{x:2250,y:2310},b:{x:2110,y:2250},width:104,kind:"roundabout"},
  {a:{x:2110,y:2250},b:{x:2070,y:2110},width:104,kind:"roundabout"},
  {a:{x:2070,y:2110},b:{x:2110,y:1970},width:104,kind:"roundabout"},
  {a:{x:2110,y:1970},b:{x:2250,y:1910},width:104,kind:"roundabout"},
  {a:{x:2250,y:1910},b:{x:2390,y:1970},width:104,kind:"roundabout"},
  {a:{x:2390,y:1970},b:{x:2390,y:2110},width:104,kind:"roundabout"},
  {a:{x:2390,y:2110},b:{x:2250,y:2110},width:104,kind:"roundabout"},
  {a:{x:2250,y:2110},b:{x:2250,y:1910},width:104,kind:"roundabout"},
  // Motorway access ramps connect the high-speed spine to the urban arterial grid.
  {a:{x:4000,y:900},b:{x:4200,y:930},width:104,kind:"ramp"},
  {a:{x:4140,y:1320},b:{x:4200,y:1510},width:104,kind:"ramp"},
  {a:{x:4320,y:2580},b:{x:4200,y:2530},width:104,kind:"ramp"}

];
// Sample smooth Catmull-Rom centre-lines into connected navigation segments.
function appendSplineRoad(points,width,kind,steps=7){
  const point=(i)=>points[Math.max(0,Math.min(points.length-1,i))];
  const sample=[];
  sample.push({...points[0]});
  for(let i=0;i<points.length-1;i++){
    const p0=point(i-1),p1=point(i),p2=point(i+1),p3=point(i+2);
    for(let j=1;j<=steps;j++){
      const t=j/steps,t2=t*t,t3=t2*t;
      const x=.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3);
      const y=.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3);
      sample.push({x,y});
    }
  }
  for(let i=1;i<sample.length;i++){
    const a=sample[i-1],b=sample[i];
    connectorRoads.push({a,b,width,kind});
  }
}
appendSplineRoad([
  {x:4200,y:1510},{x:4450,y:1640},{x:4050,y:1790},{x:4520,y:1950},
  {x:4100,y:2130},{x:4580,y:2320},{x:4140,y:2500},{x:4630,y:2690},
  {x:4200,y:2870},{x:4680,y:3060},{x:4260,y:3260},{x:4600,y:3480},{x:4380,y:3780}
],92,"mountain",7);
appendSplineRoad([
  {x:420,y:2530},{x:700,y:2780},{x:930,y:3180},{x:1370,y:3440},
  {x:1810,y:3290},{x:2250,y:3100}
],104,"scenic",6);
appendSplineRoad([
  {x:420,y:390},{x:620,y:180},{x:980,y:210},{x:1320,y:420},{x:1640,y:930}
],96,"urban",6);
appendSplineRoad([
  {x:2250,y:1510},{x:2480,y:1660},{x:2680,y:1950},{x:2940,y:2110},
  {x:3150,y:2350},{x:3600,y:2530}
],108,"urban",6);
const WORLD_SCALE_X = WORLD.width/4800;
const WORLD_SCALE_Y = WORLD.height/4000;
for (const d of districts) { d.x*=WORLD_SCALE_X; d.y*=WORLD_SCALE_Y; d.w*=WORLD_SCALE_X; d.h*=WORLD_SCALE_Y; }
for (const r of verticalRoads) r.x*=WORLD_SCALE_X;
for (const r of horizontalRoads) r.y*=WORLD_SCALE_Y;
for (const r of connectorRoads) {
  r.a.x*=WORLD_SCALE_X; r.a.y*=WORLD_SCALE_Y;
  r.b.x*=WORLD_SCALE_X; r.b.y*=WORLD_SCALE_Y;
}
function segmentTouchesRect(a,b,r,pad=0){
  const left=r.x-pad,right=r.x+r.w+pad,top=r.y-pad,bottom=r.y+r.h+pad;
  let t0=0,t1=1,dx=b.x-a.x,dy=b.y-a.y;
  const clip=(p,q)=>{
    if(Math.abs(p)<1e-9)return q>=0;
    const t=q/p;
    if(p<0){if(t>t1)return false;if(t>t0)t0=t;}
    else{if(t<t0)return false;if(t<t1)t1=t;}
    return true;
  };
  return clip(-dx,a.x-left)&&clip(dx,right-a.x)&&clip(-dy,a.y-top)&&clip(dy,bottom-a.y)&&t0<=t1;
}

export const parks = [
  {x:85,y:1080,w:250,h:310,name:"Jardim Central"},
  {x:1220,y:120,w:300,h:190,name:"Praça da Estação"},
  {x:2500,y:1080,w:290,h:230,name:"Parque Comercial"},
  {x:1770,y:2240,w:260,h:270,name:"Parque Industrial"},
  {x:600,y:2240,w:310,h:190,name:"Jardim Residencial"},
  {x:3850,y:1750,w:260,h:320,name:"Parque das Colinas"},
  {x:1850,y:3300,w:330,h:220,name:"Jardim do Sul"}
];
for (const p of parks) { p.x*=WORLD_SCALE_X; p.y*=WORLD_SCALE_Y; p.w*=WORLD_SCALE_X; p.h*=WORLD_SCALE_Y; }

export function districtAt(x,y){
  return districts.find(d=>x>=d.x&&x<=d.x+d.w&&y>=d.y&&y<=d.y+d.h)?.name || "PERIFERIA";
}

function makeBlocks(){
  const out=[];
  const occupied=[];
  const overlaps=(x,y,w,h,r)=>x<r.x+r.w&&x+w>r.x&&y<r.y+r.h&&y+h>r.y;
  // Build independent urban parcels inside every district instead of relying on
  // the old rectangular road-grid cells. This keeps the city populated after
  // the world was expanded and lets irregular streets carve through blocks.
  for(const d of districts){
    if(d.id==="hills")continue;
    const stepX=d.id==="industrial"||d.id==="industrialEast"?980:720;
    const stepY=d.id==="industrial"||d.id==="industrialEast"?820:640;
    const cols=Math.max(1,Math.floor((d.w-360)/stepX));
    const rows=Math.max(1,Math.floor((d.h-340)/stepY));
    for(let ix=0;ix<cols;ix++)for(let iy=0;iy<rows;iy++){
      const seed=out.length+ix*31+iy*17+d.id.length*13;
      const jitterX=((seed*37)%181)-90,jitterY=((seed*53)%151)-75;
      const x=d.x+180+ix*stepX+jitterX;
      const y=d.y+170+iy*stepY+jitterY;
      const w=Math.min(stepX-150,330+((seed*19)%180));
      const h=Math.min(stepY-140,260+((seed*29)%170));
      if(x+w>d.x+d.w-80||y+h>d.y+d.h-80)continue;
      if(verticalRoads.some(r=>x<r.x+r.width/2+55&&x+w>r.x-r.width/2-55))continue;
      if(horizontalRoads.some(r=>y<r.y+r.width/2+55&&y+h>r.y-r.width/2-55))continue;
      if(connectorRoads.some(r=>segmentTouchesRect(r.a,r.b,{x,y,w,h},r.width/2+42)))continue;
      if(parks.some(p=>overlaps(x,y,w,h,p)))continue;
      if(occupied.some(p=>overlaps(x,y,w,h,p)))continue;
      let type="house";
      if(d.id==="industrial"||d.id==="industrialEast")type="warehouse";
      else if(d.id==="oldtown")type=seed%4===0?"tower":"shop";
      else if(d.id==="retail"||d.id==="boulevard")type=seed%3===0?"tower":"shop";
      else if(d.id==="harbor")type="warehouse";
      out.push({id:`b${out.length}`,x,y,w,h,type,district:d.name,seed});
      occupied.push({x,y,w,h});
    }
  }
  return out;
}
export const buildings=makeBlocks();

// Navigation graph. Nodes are junctions; edges are drivable road links.
export const roadEdges=[];
for(const r of connectorRoads)roadEdges.push({a:r.a,b:r.b,length:Math.hypot(r.b.x-r.a.x,r.b.y-r.a.y)});
export const junctions=[];
const junctionKeys=new Set();
function addJunction(p){
  const key=`${p.x}:${p.y}`;
  if(!junctionKeys.has(key)){junctionKeys.add(key);junctions.push({x:p.x,y:p.y,id:key});}
}
verticalRoads.forEach(v=>horizontalRoads.forEach(h=>addJunction({x:v.x,y:h.y})));
for(const edge of roadEdges){addJunction(edge.a);addJunction(edge.b);}
for(const v of verticalRoads){
  const ys=horizontalRoads.map(h=>h.y);
  for(let i=0;i<ys.length-1;i++)roadEdges.push({a:{x:v.x,y:ys[i]},b:{x:v.x,y:ys[i+1]},length:ys[i+1]-ys[i]});
}
for(const h of horizontalRoads){
  const xs=verticalRoads.map(v=>v.x);
  for(let i=0;i<xs.length-1;i++)roadEdges.push({a:{x:xs[i],y:h.y},b:{x:xs[i+1],y:h.y},length:xs[i+1]-xs[i]});
}
export function neighbors(node){
  const out=[];
  for(const e of roadEdges){
    if(e.a.x===node.x&&e.a.y===node.y)out.push(e.b);
    else if(e.b.x===node.x&&e.b.y===node.y)out.push(e.a);
  }
  return out;
}
export function onRoad(x,y){
  if(verticalRoads.some(r=>Math.abs(x-r.x)<=r.width/2))return true;
  if(horizontalRoads.some(r=>Math.abs(y-r.y)<=r.width/2))return true;
  return connectorRoads.some(r=>{
    const dx=r.b.x-r.a.x,dy=r.b.y-r.a.y,len2=dx*dx+dy*dy;
    const t=Math.max(0,Math.min(1,((x-r.a.x)*dx+(y-r.a.y)*dy)/len2));
    return Math.hypot(x-(r.a.x+t*dx),y-(r.a.y+t*dy))<=r.width/2;
  });
}
export function buildingAt(x,y,radius=0){
  return buildings.find(b=>x+radius>b.x&&x-radius<b.x+b.w&&y+radius>b.y&&y-radius<b.y+b.h);
}


/** True when a circular vehicle footprint overlaps an axis-aligned obstacle. */
export function circleIntersectsRect(x,y,radius,rect){
  const nearestX=Math.max(rect.x,Math.min(x,rect.x+rect.w));
  const nearestY=Math.max(rect.y,Math.min(y,rect.y+rect.h));
  const dx=x-nearestX,dy=y-nearestY;
  return dx*dx+dy*dy<radius*radius;
}

/** Keep the complete vehicle footprint inside the playable world. */
export function isWithinWorld(x,y,radius=0){
  return x>=radius&&y>=radius&&x<=WORLD.width-radius&&y<=WORLD.height-radius;
}
