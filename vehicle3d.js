// Low-poly vehicle geometry for the chase camera. X = width, Y = length (front is negative), Z = height.
const shade=(hex,f)=>{
 const n=parseInt(hex.slice(1),16);
 return "#"+[16,8,0].map(s=>Math.round(((n>>s)&255)*f).toString(16).padStart(2,"0")).join("");
};
const face=(v,c,layer="body")=>({v,c,layer});
function prism(x0,x1,y0,y1,z0,z1,color){
 const width=x1-x0,length=y1-y0,cx=(x0+x1)/2;
 // Twelve-point planform: tapered bumpers, rounded shoulders and fuller doors.
 const stations=[
  [y0,.76],[y0+length*.09,.91],[y0+length*.22,.98],
  [y0+length*.42,1],[y0+length*.68,1],
  [y0+length*.86,.94],[y1-length*.07,.84],[y1,.72]
 ];
 const bottom=[],top=[];
 for(const [y,factor] of stations){
  const half=width*.5*factor;
  bottom.push([cx-half,y,z0],[cx+half,y,z0]);
  const topHalf=half*.965;
  top.push([cx-topHalf,y,z1],[cx+topHalf,y,z1]);
 }
 const out=[];
 for(let i=0;i<stations.length;i++){
  const j=(i+1)%stations.length;
  out.push(face([bottom[i*2],bottom[i*2+1],top[i*2+1],top[i*2]],shade(color,.76)));
  out.push(face([bottom[i*2+1],bottom[j*2+1],top[j*2+1],top[i*2+1]],shade(color,i%2?.83:.94)));
  out.push(face([bottom[j*2+1],bottom[j*2],top[j*2],top[j*2+1]],shade(color,.7)));
 }
 out.push(face(top,shade(color,1.16)),face([...bottom].reverse(),shade(color,.56)));
 // A narrow shoulder highlight follows the full body length.
 for(const side of [-1,1]){
  const points=stations.map(([y,factor])=>[cx+side*width*.5*factor*.98,y,z1-.8]);
  for(let i=1;i<points.length;i++)out.push(face([points[i-1],[points[i-1][0],points[i-1][1],points[i-1][2]+.65],[points[i][0],points[i][1],points[i][2]+.65],points[i]],shade(color,1.28),"details"));
 }
 return out;
}
function wheel(x,y){
 const out=[],outer=7.6,inner=4.5,x0=x-3.1,x1=x+3.1,z=9;
 const point=(xx,r,t)=>[xx,y+Math.cos(t)*r,z+Math.sin(t)*r];
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
  out.push(face([point(x0,outer,a),point(x0,outer,b),point(x1,outer,b),point(x1,outer,a)],i%2?"#101619":"#20282c","wheel"));
  out.push(face([point(x1,inner,a),point(x1,inner,b),point(x1,outer,b),point(x1,outer,a)],"#68747a","wheel"));
  if(i%2===0)out.push(face([point(x1,inner*.65,a),point(x1,inner*.65,b),point(x1,inner,a),point(x1,inner,b)],"#aab4b6","wheel"));
  if(i%2===0)out.push(face([point(x1,inner*.42,a),point(x1,inner*.42,b),point(x1,inner*.9,b),point(x1,inner*.9,a)],"#d2d9d8","wheel"));
 }
 out.push(face(Array.from({length:12},(_,i)=>point(x0,inner,i*Math.PI/6)),"#68747a","wheel"));
 out.push(face(Array.from({length:12},(_,i)=>point(x1,inner*.38,i*Math.PI/6)),"#b8c2c4","wheel"));
 out.push(face(Array.from({length:12},(_,i)=>point(x1,inner*.18,i*Math.PI/6)),"#4b565a","wheel"));
 return out;
}
function cabin(p,color){
 const {x,yf,yr,rf,rr,z,roof}=p,topX=x*.78,glass="#244653",out=[];
 const lf=[-topX,rf,roof],rfp=[topX,rf,roof],lr=[-topX,rr,roof],rrp=[topX,rr,roof];
 const bl=[-x,yf,z],br=[x,yf,z],rl=[-x,yr,z],rrb=[x,yr,z];
 out.push(face([lf,rfp,rrp,lr],shade(color,1.34),"cabin"));
 // Upper glazing is visible from the elevated chase camera (front and rear glass).
 const glassInset=topX*.78;
 const split=rf+(rr-rf)*.53;
 out.push(face([[-glassInset,rf+2,roof+.28],[glassInset,rf+2,roof+.28],[glassInset*.94,split-1,roof+.28],[-glassInset*.94,split-1,roof+.28]],"#244653","glass"));
 out.push(face([[-glassInset*.94,split+1,roof+.28],[glassInset*.94,split+1,roof+.28],[glassInset,rr-2,roof+.28],[-glassInset,rr-2,roof+.28]],"#1b303a","glass"));
 // Narrow painted roof spine separates the two windscreen panes.
 out.push(face([[-topX*.12,rf+2,roof+.42],[topX*.12,rf+2,roof+.42],[topX*.12,rr-2,roof+.42],[-topX*.12,rr-2,roof+.42]],shade(color,1.18),"details"));
 out.push(face([bl,lf,lr,rl],shade(color,.72),"cabin"));
 out.push(face([br,rrb,rrp,rfp],shade(color,.82),"cabin"));
 // Front and rear windscreens are separate dark glass planes.
 out.push(face([[ -x*.88,yf+1,z+1],[x*.88,yf+1,z+1],rfp,lf],"#294d5a","glass"));
 out.push(face([[ -x*.88,yr-1,z+1],[x*.88,yr-1,z+1],rrp,lr],"#1b303a","glass"));
 const mid=yf+(yr-yf)*.52,midRoof=rf+(rr-rf)*.52;
 for(const side of [-1,1]){
  const bx=side*x,tx=side*topX;
  out.push(face([[bx,yf+4,z+2],[tx,rf+3,roof-2],[tx,midRoof-1,roof-2],[bx,mid,z+2]],side<0?"#416879":"#294b59","glass"));
  out.push(face([[bx,mid+2,z+2],[tx,midRoof+1,roof-2],[tx,rr-3,roof-2],[bx,yr-4,z+2]],"#203c48","glass"));
  out.push(face([[side*x*.99,mid-2,z+2],[side*topX*.99,midRoof-1,roof-2],[side*topX*.99,midRoof+2,roof-2],[side*x*.99,mid+1,z+2]],"#17252c","details"));
  // Door handles and mirror housings.
  out.push(face([[side*x*1.01,mid+7,z+5],[side*x*1.01,mid+13,z+5],[side*x*1.01,mid+13,z+6.5],[side*x*1.01,mid+7,z+6.5]],"#d4d7d1","details"));
  out.push(face([[side*x*.98,yf+1,z+6],[side*(x+4),yf+1,z+6],[side*(x+4),yf+4,z+9],[side*x*.98,yf+4,z+9]],"#25353b","details"));
 }
 return out;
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
 faces.push(...prism(...p.body,color),...cabin(p.cabin,color));
 // Front bumper, grille, headlights and rear bumper/tail lamps.
 faces.push(face([[-p.width*.48,-p.length*.51,6],[p.width*.48,-p.length*.51,6],[p.width*.48,-p.length*.51,10],[-p.width*.48,-p.length*.51,10]],"#242b2e","details"));
 faces.push(face([[-p.width*.48,p.length*.51,6],[p.width*.48,p.length*.51,6],[p.width*.48,p.length*.51,10],[-p.width*.48,p.length*.51,10]],"#20272a","details"));
 faces.push(face([[-5,-p.length*.515,10],[5,-p.length*.515,10],[4,-p.length*.52,12],[-4,-p.length*.52,12]],"#111719","details"));
 for(const s of [-1,1]){
  const side=s*p.width*.47;
  faces.push(face([[side,-p.length*.47,12],[side+s*2,-p.length*.43,12],[side+s*2,-p.length*.43,15],[side,-p.length*.47,15]],"#f2e7c7","details"));
  faces.push(face([[side,p.length*.43,11],[side+s*2,p.length*.43,11],[side+s*2,p.length*.47,15],[side,p.length*.47,15]],"#e34b43","details"));
  faces.push(face([[side,p.length*.49,12],[side+s*1.4,p.length*.49,12],[side+s*1.4,p.length*.49,14],[side,p.length*.49,14]],"#b8b8b0","details"));
  // Lower side skirt creates a visible sill between the wheels.
  faces.push(face([[s*p.width*.49,-p.length*.2,5],[s*p.width*.49,p.length*.2,5],[s*p.width*.49,p.length*.2,8],[s*p.width*.49,-p.length*.2,8]],shade(color,.58),"details"));
 }
 for(const x of [-p.width*.5-1,p.width*.5+1])for(const y of [-p.length*.31,p.length*.31])faces.push(...wheel(x,y));
 // Sculpted bonnet and boot highlights, body shut-lines and proper front fascia.
 const half=p.width*.34,front=-p.length*.34,rear=p.length*.34;
 faces.push(face([[-half,front,16],[half,front,16],[half*.82,-p.length*.49,15],[-half*.82,-p.length*.49,15]],shade(color,1.12),"details"));
 faces.push(face([[-half*.9,rear,16],[half*.9,rear,16],[half,p.length*.48,15],[-half,p.length*.48,15]],shade(color,.82),"details"));
 for(const side of [-1,1]){
  const x=side*(p.width*.501);
  // Fine door gaps and sill trim, deliberately separated from the window polygons.
  faces.push(face([[x,-p.length*.18,7],[x,p.length*.17,7],[x,p.length*.17,7.8],[x,-p.length*.18,7.8]],"#263238","details"));
  faces.push(face([[x,-p.length*.19,15],[x,-p.length*.17,15],[x,p.length*.17,15],[x,p.length*.19,15]],"#263238","details"));
  faces.push(face([[x,-p.length*.48,8],[x,-p.length*.43,8],[x,-p.length*.43,10],[x,-p.length*.48,10]],"#d8e1df","details"));
 }
 // Layered grille, lower air intake and a readable rear registration plate.
 faces.push(face([[-p.width*.22,-p.length*.522,7],[p.width*.22,-p.length*.522,7],[p.width*.22,-p.length*.522,10],[-p.width*.22,-p.length*.522,10]],"#11191d","details"));
 for(let i=0;i<4;i++){
  const z=7.6+i*.62;
  faces.push(face([[-p.width*.19,-p.length*.526,z],[p.width*.19,-p.length*.526,z],[p.width*.19,-p.length*.526,z+.16],[-p.width*.19,-p.length*.526,z+.16]],"#657176","details"));
 }
 faces.push(face([[-p.width*.14,p.length*.519,7],[p.width*.14,p.length*.519,7],[p.width*.14,p.length*.519,10],[-p.width*.14,p.length*.519,10]],"#d7d9d2","details"));
 // Aerial and subtle roof rails add silhouette detail to estate/van variants.
 if(resolvedType==="wagon"||resolvedType==="van"){
  faces.push(face([[-1,p.cabin.rr-5,p.cabin.roof+.5],[1,p.cabin.rr-5,p.cabin.roof+.5],[1,p.cabin.rr+3,p.cabin.roof+.5],[-1,p.cabin.rr+3,p.cabin.roof+.5]],"#202a2d","details"));
 }
 return {type:resolvedType,color,width:p.width,length:p.length,faces};
}
export function drawVehicleMesh(ctx,car,screen,scale,relativeAngle,options={}){
 const mesh=buildVehicleMesh(car.modelType||options.type||"sedan",car.color||options.color||"#638a9a");
 const turn=relativeAngle+(options.steering||0)*.10,cs=Math.cos(turn),sn=Math.sin(turn),perspective=options.perspective??.0017;
 const projected=mesh.faces.map(f=>{
  let depth=0;
  const points=f.v.map(([x,y,z])=>{
   const rx=x*cs-y*sn,ry=x*sn+y*cs,k=1-ry*perspective;
   depth+=ry;
   return {x:screen.x+rx*scale*k,y:screen.y+ry*scale*k-z*scale*.72*k};
  });
  return {points,color:f.c,layer:f.layer,depth:depth/f.v.length};
 }).sort((a,b)=>(layerOrder[a.layer]-layerOrder[b.layer])||(b.depth-a.depth));
 ctx.save();
 ctx.fillStyle="#10171999";ctx.beginPath();ctx.ellipse(screen.x+2,screen.y+scale*8,mesh.width*scale*.62,mesh.length*scale*.48,0,0,Math.PI*2);ctx.fill();
 for(const f of projected){
  ctx.beginPath();ctx.moveTo(f.points[0].x,f.points[0].y);
  for(let i=1;i<f.points.length;i++)ctx.lineTo(f.points[i].x,f.points[i].y);
  ctx.closePath();ctx.fillStyle=f.color;ctx.fill();
  ctx.strokeStyle="#10171970";ctx.lineWidth=Math.max(.45,scale*.48);ctx.stroke();
 }
 if(options.brake){
  const y=screen.y+mesh.length*scale*.47;ctx.fillStyle="#ff443d";
  ctx.fillRect(screen.x-mesh.width*scale*.43,y,mesh.width*scale*.2,Math.max(1,scale*2.8));
  ctx.fillRect(screen.x+mesh.width*scale*.23,y,mesh.width*scale*.2,Math.max(1,scale*2.8));
 }
 ctx.restore();
}
const layerOrder={body:0,cabin:1,glass:2,details:3,wheel:4};
export function vehicleProfile(type){return profiles[type]||profiles.sedan;}
