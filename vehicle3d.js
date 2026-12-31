// Procedural low-poly vehicle meshes for Street Evolution.
// Coordinates: X = width, Y = length (front is negative), Z = height.
const box=(x0,x1,y0,y1,z0,z1,color,topColor=color,frontColor=color)=>{
 const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
 return [
  {v:[v[0],v[1],v[5],v[4]],c:color},{v:[v[1],v[2],v[6],v[5]],c:shade(color,.76)},
  {v:[v[2],v[3],v[7],v[6]],c:shade(color,.84)},{v:[v[3],v[0],v[4],v[7]],c:shade(color,.68)},
  {v:[v[4],v[5],v[6],v[7]],c:topColor},{v:[v[0],v[3],v[2],v[1]],c:frontColor}
 ];
};
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16);return "#"+[16,8,0].map(s=>Math.round(((n>>s)&255)*f).toString(16).padStart(2,"0")).join("");};
const wheel=(x,y)=>box(x-.19,x+.19,y-.15,y+.15,.08,.43,"#15191c","#33383b","#101416");
const profiles={
 corolla:{width:31,length:58,cabin:[-11,11,-39,-9,12,29],body:[-15.5,15.5,-29,29,5,17],roof:"#aeb9bb"},
 hatch:{width:29,length:48,cabin:[-11,11,-31,2,12,27],body:[-14.5,14.5,-24,24,5,16],roof:"#aeb9bb"},
 sedan:{width:32,length:59,cabin:[-11.5,11.5,-39,-8,12,29],body:[-16,16,-29.5,29.5,5,17],roof:"#b6c0c3"},
 wagon:{width:32,length:63,cabin:[-12,12,-40,4,12,28],body:[-16,16,-31.5,31.5,5,17],roof:"#aeb9bb"},
 van:{width:35,length:62,cabin:[-14,14,-39,12,12,32],body:[-17.5,17.5,-31,31,5,19],roof:"#b7bfc0"},
 compact:{width:28,length:45,cabin:[-10.5,10.5,-29,0,12,26],body:[-14,14,-22.5,22.5,5,16],roof:"#b5c1c4"}
};
export const VEHICLE_TYPES=Object.freeze(Object.keys(profiles));
export function buildVehicleMesh(type="sedan",color="#638a9a"){
 const resolvedType=profiles[type]?type:"sedan";
 const p=profiles[resolvedType],faces=[];
 faces.push(...box(...p.body,color,shade(color,1.18),shade(color,.82)));
 const [x0,x1,y0,y1,z0,z1]=p.cabin;
 faces.push(...box(x0,x1,y0,y1,z0,z1,shade(color,.86),p.roof,shade(color,.72)));
 // Separate front and rear glazing, side glass, bumpers and light clusters.
 faces.push(...box(x0+2,x1-2,y0+2,y0+5,z1-8,z1-2,"#263e49","#52717b","#1b303a"));
 faces.push(...box(x0+2,x1-2,y1-5,y1-2,z1-8,z1-2,"#263e49","#3d5961","#1b303a"));
 faces.push(...box(-p.width*.48,p.width*.48,-p.length*.5-1,-p.length*.5+2,5,9,"#33393b"));
 faces.push(...box(-p.width*.48,p.width*.48,p.length*.5-2,p.length*.5+1,5,9,"#252b2e"));
 for(const x of [-p.width*.48,p.width*.48]){
  faces.push(...box(x-2,x+2,-p.length*.5+4,-p.length*.5+9,9,13,"#eee2b8"));
  faces.push(...box(x-2,x+2,p.length*.5-9,p.length*.5-4,9,14,"#d94c43"));
 }
 for(const x of [-p.width*.5+.5,p.width*.5-.5])for(const y of [-p.length*.31,p.length*.31])faces.push(...wheel(x,y));
 return {type:resolvedType,color,width:p.width,length:p.length,faces};
}
export function drawVehicleMesh(ctx,car,screen,scale,relativeAngle,options={}){
 const mesh=buildVehicleMesh(car.modelType||options.type||"sedan",car.color||options.color||"#638a9a");
 const turn=relativeAngle+(options.steering||0)*.10,cs=Math.cos(turn),sn=Math.sin(turn);
 const perspective=options.perspective??.0022;
 const projected=mesh.faces.map(face=>{
  const points=face.v.map(([x,y,z])=>{
   const rx=x*cs-y*sn,ry=x*sn+y*cs;
   const k=1-ry*perspective;
   return {x:screen.x+rx*scale*k,y:screen.y+ry*scale*k-z*scale*.72*k};
  });
  return {points,color:face.c,depth:face.v.reduce((sum,v)=>sum+v[1],0)/face.v.length};
 }).sort((a,b)=>b.depth-a.depth);
 ctx.save();
 // Soft contact shadow gives the mesh a grounded silhouette.
 ctx.fillStyle="#10171988";ctx.beginPath();ctx.ellipse(screen.x+2,screen.y+scale*8,mesh.width*scale*.58,mesh.length*scale*.46,0,0,Math.PI*2);ctx.fill();
 for(const face of projected){
  ctx.beginPath();ctx.moveTo(face.points[0].x,face.points[0].y);
  for(let i=1;i<face.points.length;i++)ctx.lineTo(face.points[i].x,face.points[i].y);
  ctx.closePath();ctx.fillStyle=face.color;ctx.fill();
  ctx.strokeStyle="#10171955";ctx.lineWidth=Math.max(.35,scale*.45);ctx.stroke();
 }
 if(options.brake){
  const y=screen.y+mesh.length*scale*.47;
  ctx.fillStyle="#ff443d";ctx.fillRect(screen.x-mesh.width*scale*.43,y,mesh.width*scale*.2,Math.max(1,scale*2.8));
  ctx.fillRect(screen.x+mesh.width*scale*.23,y,mesh.width*scale*.2,Math.max(1,scale*2.8));
 }
 ctx.restore();
}
export function vehicleProfile(type){return profiles[type]||profiles.sedan;}
