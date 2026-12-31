// Street Evolution — definição de mundo e geometria da cidade.
export const WORLD = { width: 3600, height: 2800 };

export const districts = [
  { id:"oldtown", name:"CENTRO ANTIGO", x:0, y:0, w:1180, h:980, color:"#34484b" },
  { id:"retail", name:"ZONA COMERCIAL", x:1900, y:0, w:1700, h:1000, color:"#3d4942" },
  { id:"residential", name:"BAIRRO RESIDENCIAL", x:0, y:1600, w:1550, h:1200, color:"#2e493b" },
  { id:"industrial", name:"ZONA INDUSTRIAL", x:2150, y:1450, w:1450, h:1350, color:"#49443b" },
  { id:"boulevard", name:"AVENIDAS CENTRAIS", x:1150, y:1000, w:1050, h:650, color:"#34494b" },
  { id:"harbor", name:"PERIFERIA LESTE", x:2800, y:1000, w:800, h:450, color:"#35433d" }
];

export const verticalRoads = [
  {x:420,width:118,kind:"street"},{x:1010,width:118,kind:"street"},
  {x:1640,width:166,kind:"avenue"},{x:2250,width:118,kind:"street"},
  {x:2940,width:142,kind:"arterial"}
];
export const horizontalRoads = [
  {y:390,width:118,kind:"street"},{y:930,width:166,kind:"avenue"},
  {y:1510,width:118,kind:"street"},{y:2110,width:118,kind:"street"},
  {y:2530,width:142,kind:"arterial"}
];

export const parks = [
  {x:85,y:1080,w:250,h:310,name:"Jardim Central"},
  {x:1220,y:120,w:300,h:190,name:"Praça da Estação"},
  {x:2500,y:1080,w:290,h:230,name:"Parque Comercial"},
  {x:1770,y:2240,w:260,h:270,name:"Parque Industrial"},
  {x:600,y:2240,w:310,h:190,name:"Jardim Residencial"}
];

export function districtAt(x,y){
  return districts.find(d=>x>=d.x&&x<=d.x+d.w&&y>=d.y&&y<=d.y+d.h)?.name || "PERIFERIA";
}

function makeBlocks(){
  const xs=[0,...verticalRoads.map(r=>r.x),WORLD.width];
  const ys=[0,...horizontalRoads.map(r=>r.y),WORLD.height];
  const out=[];
  for(let ix=0;ix<xs.length-1;ix++) for(let iy=0;iy<ys.length-1;iy++){
    const left=xs[ix]+(ix?verticalRoads[ix-1].width*.72:30);
    const right=xs[ix+1]-(ix<verticalRoads.length?verticalRoads[ix].width*.72:30);
    const top=ys[iy]+(iy?horizontalRoads[iy-1].width*.72:30);
    const bottom=ys[iy+1]-(iy<horizontalRoads.length?horizontalRoads[iy].width*.72:30);
    if(right-left<120||bottom-top<120)continue;
    const cols=(right-left>440)?2:1, rows=(bottom-top>380)?2:1;
    for(let cx=0;cx<cols;cx++)for(let cy=0;cy<rows;cy++){
      const cellW=(right-left)/cols,cellH=(bottom-top)/rows;
      const x=left+cx*cellW+17,y=top+cy*cellH+17,w=cellW-34,h=cellH-34;
      const district=districtAt(x,y);
      let type="house";
      if(district.includes("INDUSTRIAL"))type="warehouse";
      else if(district.includes("CENTRO"))type=(out.length%3===0?"tower":"shop");
      else if(district.includes("COMERCIAL"))type="shop";
      if(parks.some(p=>x<p.x+p.w&&x+w>p.x&&y<p.y+p.h&&y+h>p.y))continue;
      out.push({id:`b${out.length}`,x,y,w,h,type,district,seed:out.length});
    }
  }
  return out;
}
export const buildings=makeBlocks();

// Navigation graph. Nodes are junctions; edges are drivable road links.
export const junctions=[];
verticalRoads.forEach(v=>horizontalRoads.forEach(h=>junctions.push({x:v.x,y:h.y,id:`${v.x}:${h.y}`})));
export const roadEdges=[];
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
  return verticalRoads.some(r=>Math.abs(x-r.x)<=r.width/2) ||
         horizontalRoads.some(r=>Math.abs(y-r.y)<=r.width/2);
}
export function buildingAt(x,y,radius=0){
  return buildings.find(b=>x+radius>b.x&&x-radius<b.x+b.w&&y+radius>b.y&&y-radius<b.y+b.h);
}
