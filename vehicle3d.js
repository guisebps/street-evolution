// Procedural low-poly vehicle meshes. X = width, Y = length (front is negative), Z = height.
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16);return "#"+[16,8,0].map(s=>Math.round(((n>>s)&255)*f).toString(16).padStart(2,"0")).join("");};
const face=(v,c)=>({v,c});
function prism(x0,x1,y0,y1,z0,z1,color,top=shade(color,1.14),front=shade(color,.82)){
 const cut=Math.min((x1-x0)*.18,(y1-y0)*.12),outline=[[x0+cut,y0],[x1-cut,y0],[x1,y0+cut],[x1,y1-cut],[x1-cut,y1],[x0+cut,y1],[x0,y1-cut],[x0,y0+cut]];
 const bottom=outline.map(([x,y])=>[x,y,z0]),upper=outline.map(([x,y])=>[x,y,z1]),faces=[];
 for(let i=0;i<8;i++){const j=(i+1)%8;faces.push(face([bottom[i],bottom[j],upper[j],upper[i]],shade(color,i%2?.72:.88)));}
 faces.push(face(upper,top),face([...bottom].reverse(),front));return faces;
}
function wheel(x,y){
 const faces=[],radius=7,inner=4.2,x0=x-2.8,x1=x+2.8,centerZ=9;
 const point=(xx,r,t)=>[xx,y+Math.cos(t)*r,centerZ+Math.sin(t)*r];
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
  faces.push(face([point(x0,radius,a),point(x0,radius,b),point(x1,radius,b),point(x1,radius,a)],i%2?"#111619":"#20272b"));
  faces.push(face([point(x1,inner,a),point(x1,inner,b),point(x1,radius,b),point(x1,radius,a)],"#68747a"));
 }
 faces.push(face(Array.from({length:8},(_,i)=>point(x0,inner,i*Math.PI/4)),"#68747a"));
 return faces;
}
function cabin(x,frontY,rearY,roofFront,roofRear,baseZ,roofZ,bodyColor){
 const faces=[],left=[-x,frontY,baseZ],right=[x,frontY,baseZ],leftRear=[-x,rearY,baseZ],rightRear=[x,rearY,baseZ];
 const lf=[-x*.78,roofFront,roofZ],rf=[x*.78,roofFront,roofZ],lr=[-x*.78,roofRear,roofZ],rr=[x*.78,roofRear,roofZ],glass="#294653";
 faces.push(face([lf,rf,rr,lr],shade(bodyColor,1.22)),face([left,lf,lr,leftRear],shade(bodyColor,.7)),face([right,rf,rr,rightRear],shade(bodyColor,.82)));
 faces.push(face([left,right,rf,lf],"#41616b"),face([leftRear,rightRear,rr,lr],"#263e49"));
 for(const side of [-1,1]){
  const bx=side*x,rx=side*x*.78,window=side<0?"#426675":"#203b46",mid=(frontY+rearY)*.48,midRoof=(roofFront+roofRear)*.48;
  faces.push(face([[bx,frontY+3,baseZ+2],[rx,roofFront+2,roofZ-2],[rx,midRoof-1,roofZ-2],[bx,mid,baseZ+2]],window));
  faces.push(face([[bx,mid+2,baseZ+2],[rx,midRoof+1,roofZ-2],[rx,roofRear-2,roofZ-2],[bx,rearY-3,baseZ+2]],shade(window,.88)));
  faces.push(face([[side*x,mid-1,baseZ+1],[side*x*.8,midRoof,roofZ-1],[side*x*.8,midRoof+1,roofZ-1],[side*x,mid+1,baseZ+1]],"#17252b"));
 }
 return faces;
}
const profiles={
 corolla:{width:31,length:58,body:[-15.5,15.5,-29,29,5,16],cabin:{x:11,yf:-22,yr:23,rf:-15,rr:14,z:16,roof:29}},
 hatch:{width:29,length:48,body:[-14.5,14.5,-24,24,5,16],cabin:{x:10.8,yf:-19,yr:19,rf:-13,rr:12,z:16,roof:27}},
 sedan:{width:32,length:59,body:[-16,16,-29.5,29.5,5,17],cabin:{x:11.5,yf:-23,yr:23,rf:-16,rr:15,z:17,roof:29}},
 wagon:{width:32,length:63,body:[-16,16,-31.5,31.5,5,17],cabin:{x:12,yf:-23,yr:27,rf:-16,rr:20,z:17,roof:28}},
 van:{width:35,length:62,body:[-17.5,17.5,-31,31,5,19],cabin:{x:14,yf:-26,yr:27,rf:-23,rr:24,z:19,roof:32}},
 compact:{width:28,length:45,body:[-14,14,-22.5,22.5,5,16],cabin:{x:10.5,yf:-19,yr:18,rf:-13,rr:11,z:16,roof:26}}
};
export const VEHICLE_TYPES=Object.freeze(Object.keys(profiles));
export function buildVehicleMesh(type="sedan",color="#638a9a"){
 const resolvedType=profiles[type]?type:"sedan",p=profiles[resolvedType],faces=[];
 faces.push(...prism(...p.body,color,shade(color,1.2),shade(color,.76)));
 const c=p.cabin;faces.push(...cabin(c.x,c.yf,c.yr,c.rf,c.rr,c.z,c.roof,color));
 // Distinct bumpers, grille, lamp clusters and mirrors.
 faces.push(face([[-p.width*.48,-p.length*.51,6],[p.width*.48,-p.length*.51,6],[p.width*.48,-p.length*.51,10],[-p.width*.48,-p.length*.51,10]],"#292f32"));
 faces.push(face([[-p.width*.48,p.length*.51,6],[p.width*.48,p.length*.51,6],[p.width*.48,p.length*.51,10],[-p.width*.48,p.length*.51,10]],"#252b2e"));
 faces.push(face([[-5,-p.length*.515,10],[5,-p.length*.515,10],[4,-p.length*.52,12],[-4,-p.length*.52,12]],"#171d20"));
 for(const s of [-1,1]){
  const side=s*p.width*.48;
  faces.push(face([[side,-p.length*.47,12],[side+s*2,-p.length*.43,12],[side+s*2,-p.length*.43,15],[side,-p.length*.47,15]],"#eee4c6"));
  faces.push(face([[side,p.length*.43,11],[side+s*2,p.length*.43,11],[side+s*2,p.length*.47,15],[side,p.length*.47,15]],"#df4b43"));
  faces.push(face([[s*p.width*.51,-12,16],[s*p.width*.65,-10,16],[s*p.width*.65,-10,19],[s*p.width*.51,-12,19]],"#29383c"));
 }
 for(const x of [-p.width*.5+1,p.width*.5-1])for(const y of [-p.length*.31,p.length*.31])faces.push(...wheel(x,y));
 return {type:resolvedType,color,width:p.width,length:p.length,faces};
}
export function drawVehicleMesh(ctx,car,screen,scale,relativeAngle,options={}){
 const mesh=buildVehicleMesh(car.modelType||options.type||"sedan",car.color||options.color||"#638a9a");
 const turn=relativeAngle+(options.steering||0)*.10,cs=Math.cos(turn),sn=Math.sin(turn),perspective=options.perspective??.0017;
 const projected=mesh.faces.map(f=>({points:f.v.map(([x,y,z])=>{const rx=x*cs-y*sn,ry=x*sn+y*cs,k=1-ry*perspective;return {x:screen.x+rx*scale*k,y:screen.y+ry*scale*k-z*scale*.72*k};}),color:f.c,depth:f.v.reduce((sum,v)=>sum+v[1],0)/f.v.length})).sort((a,b)=>b.depth-a.depth);
 ctx.save();ctx.fillStyle="#10171988";ctx.beginPath();ctx.ellipse(screen.x+2,screen.y+scale*8,mesh.width*scale*.58,mesh.length*scale*.46,0,0,Math.PI*2);ctx.fill();
 for(const f of projected){ctx.beginPath();ctx.moveTo(f.points[0].x,f.points[0].y);for(let i=1;i<f.points.length;i++)ctx.lineTo(f.points[i].x,f.points[i].y);ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle="#10171966";ctx.lineWidth=Math.max(.45,scale*.5);ctx.stroke();}
 if(options.brake){const y=screen.y+mesh.length*scale*.47;ctx.fillStyle="#ff443d";ctx.fillRect(screen.x-mesh.width*scale*.43,y,mesh.width*scale*.2,Math.max(1,scale*2.8));ctx.fillRect(screen.x+mesh.width*scale*.23,y,mesh.width*scale*.2,Math.max(1,scale*2.8));}
 ctx.restore();
}
export function vehicleProfile(type){return profiles[type]||profiles.sedan;}
