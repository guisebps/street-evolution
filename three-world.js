import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { WORLD, verticalRoads, horizontalRoads, connectorRoads, buildings, parks } from "./world.js";

const VEHICLE_ASSETS = ["race-car","sports-car","sedan","taxi","police-car","hatchback","rally-car","suv","pickup-truck","delivery-van","box-truck","city-bus"];
const MODEL_TYPES = {player:"hero-sedan",hatch:"hatchback",sedan:"sedan",wagon:"suv",compact:"sports-car",van:"delivery-van",taxi:"taxi",police:"police-car",pickup:"pickup-truck",bus:"city-bus",race:"race-car"};
const UNIT = 10;
const v = (n) => n / UNIT;
let renderer, scene, camera, playerRoot, trafficRoots = [], carTemplates = {}, latestTraffic = [], ready = false;
let wheelNodes = [], cityBuildingTargets = [];
let lastSize = { width: 0, height: 0 };
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));

function roadMesh(a,b,width,material) {
  const dx=b.x-a.x, dz=b.y-a.y, len=Math.hypot(dx,dz);
  if(len<1)return null;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(v(len),v(width)),material);
  mesh.rotation.x=-Math.PI/2;
  mesh.rotation.z=-Math.atan2(dz,dx);
  mesh.position.set(v((a.x+b.x)/2),.012,v((a.y+b.y)/2));
  mesh.receiveShadow=false;
  return mesh;
}
function buildRoads(){
  const asphalt=new THREE.MeshStandardMaterial({color:0x30383b,roughness:.94});
  const shoulder=new THREE.MeshStandardMaterial({color:0x928e80,roughness:1});
  const marking=new THREE.MeshStandardMaterial({color:0xd6cdb5,roughness:1});
  const group=new THREE.Group();
  const add=(a,b,w)=>{const s=roadMesh(a,b,w+18,shoulder),r=roadMesh(a,b,w,asphalt);if(s)group.add(s);if(r)group.add(r);};
  for(const r of verticalRoads)add({x:r.x,y:0},{x:r.x,y:WORLD.height},r.width);
  for(const r of horizontalRoads)add({x:0,y:r.y},{x:WORLD.width,y:r.y},r.width);
  for(const r of connectorRoads)add(r.a,r.b,r.width);
  scene.add(group);
  const lines=new THREE.Group();
  const dash=(a,b,w)=>{const m=roadMesh(a,b,2.4,marking);if(m)lines.add(m);};
  for(const r of verticalRoads)dash({x:r.x,y:0},{x:r.x,y:WORLD.height},r.width);
  for(const r of horizontalRoads)dash({x:0,y:r.y},{x:WORLD.width,y:r.y},r.width);
  for(const r of connectorRoads)if(r.kind!=="motorway")dash(r.a,r.b,r.width);
  scene.add(lines);
}
function buildCity(){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(v(WORLD.width),v(WORLD.height)),new THREE.MeshStandardMaterial({color:0x52654b,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.set(v(WORLD.width/2),-.08,v(WORLD.height/2));scene.add(ground);
  // One instanced draw call for the whole building population.
  const geometry=new THREE.BoxGeometry(1,1,1);
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88,vertexColors:true});
  cityBuildingTargets=window.__STREET_HAS_CITY_ASSETS__?buildings.filter((b,i)=>b.type==="shop"&&i%11===0).slice(0,12):[];
  const heroSet=new Set(cityBuildingTargets);
  const blocks=new THREE.InstancedMesh(geometry,material,buildings.length);
  const dummy=new THREE.Object3D();
  const colors=[0x8c9383,0x758087,0xa18b72,0x77786f,0x687d80];
  buildings.forEach((b,i)=>{
    const h=b.type==="tower"?20.5:b.type==="warehouse"?11.2:b.type==="shop"?14.8:12;
    const w=v(b.w),d=v(b.h);
    dummy.position.set(v(b.x+b.w/2),h/2,v(b.y+b.h/2));
    dummy.scale.set(w,h,d);
    if(heroSet.has(b))dummy.scale.set(0,0,0);
    dummy.updateMatrix();blocks.setMatrixAt(i,dummy.matrix);
    blocks.setColorAt(i,new THREE.Color(colors[(b.seed>>>0)%colors.length]));
  });
  blocks.instanceMatrix.needsUpdate=true;if(blocks.instanceColor)blocks.instanceColor.needsUpdate=true;
  scene.add(blocks);
  const parkMat=new THREE.MeshStandardMaterial({color:0x315d3d,roughness:1});
  const treeMat=new THREE.MeshStandardMaterial({color:0x31583b,roughness:1});
  for(const p of parks){
    const lawn=new THREE.Mesh(new THREE.BoxGeometry(v(p.w),.08,v(p.h)),parkMat);
    lawn.position.set(v(p.x+p.w/2),.02,v(p.y+p.h/2));scene.add(lawn);
    for(let i=0;i<Math.min(18,Math.floor((p.w*p.h)/150000));i++){
      const x=p.x+35+((i*73+p.y*.13)%(Math.max(1,p.w-70)));
      const z=p.y+35+((i*47+p.x*.09)%(Math.max(1,p.h-70)));
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,1.3,5),new THREE.MeshStandardMaterial({color:0x68513a}));
      trunk.position.set(v(x),.65,v(z));scene.add(trunk);
      const crown=new THREE.Mesh(new THREE.ConeGeometry(.9,2.4,6),treeMat);
      crown.position.set(v(x),2.25,v(z));scene.add(crown);
    }
  }
}
function makeFallbackCar(color=0xb83b43){
  const root=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.78,.48,4.35),new THREE.MeshStandardMaterial({color,metalness:.45,roughness:.34}));
  body.position.y=.64;root.add(body);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.48,.65,2.25),new THREE.MeshStandardMaterial({color:0x294653,metalness:.18,roughness:.22}));
  cabin.position.set(0,1.12,-.05);root.add(cabin);
  for(const x of [-.88,.88])for(const z of [-1.42,1.42]){
    const tire=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.2,12),new THREE.MeshStandardMaterial({color:0x15191b,roughness:.92}));
    tire.rotation.z=Math.PI/2;tire.position.set(x,.36,z);root.add(tire);
  }
  return root;
}
async function loadCityAssets(){
  if(!window.__STREET_HAS_CITY_ASSETS__)return;
  const loader=new GLTFLoader();
  const load=async name=>(await loader.loadAsync(`./assets/city/${name}.glb`)).scene;
  try{
    const [aptA,aptB,streetLight,signal,hydrant]=await Promise.all([
      load("apartment-block-01"),load("apartment-block-02"),load("street-light"),load("traffic-signal"),load("fire-hydrant")
    ]);
    // Replace a selection of procedural shop blocks with textured community architecture.
    cityBuildingTargets.forEach((b,i)=>{
      const root=(i%2?aptB:aptA).clone(true);
      root.position.set(v(b.x+b.w/2),0,v(b.y+b.h/2));
      root.scale.setScalar(1.35);
      root.rotation.y=({east:Math.PI/2,west:-Math.PI/2,south:0,north:Math.PI})[b.frontage]??0;
      root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
      scene.add(root);
    });
    // Real-scale street furniture: a restrained number of lamps and signals.
    let lampCount=0;
    for(const road of verticalRoads){
      for(let y=900;y<WORLD.height&&lampCount<16;y+=1800){
        const root=streetLight.clone(true);
        root.position.set(v(road.x+road.width/2+32),0,v(y));
        root.rotation.y=Math.PI/2;scene.add(root);lampCount++;
      }
    }
    for(const road of horizontalRoads){
      for(let x=900;x<WORLD.width&&lampCount<24;x+=1800){
        const root=streetLight.clone(true);
        root.position.set(v(x),0,v(road.y+road.width/2+32));
        scene.add(root);lampCount++;
      }
    }
    let signalCount=0;
    for(const vertical of verticalRoads)for(const horizontal of horizontalRoads){
      if(signalCount>=6)break;
      if((signalCount%2)===0){
        const root=signal.clone(true);
        root.position.set(v(vertical.x+vertical.width/2+35),0,v(horizontal.y+horizontal.width/2+35));
        root.rotation.y=Math.PI;scene.add(root);
      }
      signalCount++;
    }
    cityBuildingTargets.filter((b,i)=>i%3===0).forEach(b=>{
      const root=hydrant.clone(true);
      root.position.set(v(b.x+b.w/2),0,v(b.y+b.h/2+90));
      scene.add(root);
    });
  }catch(error){console.warn("Community city pack unavailable; keeping procedural city geometry.",error);}
}
async function loadCar(){
  if(!window.__STREET_HAS_BUNDLED_SEDAN__)return false;
  const loader=new GLTFLoader();
  try{const hero=await loader.loadAsync("./assets/vehicles/hero-1990s-sedan.glb");carTemplates["hero-sedan"]=hero.scene;}catch(error){console.warn("Optional 1990s hero sedan unavailable; using community sedan fallback.",error);}
  await Promise.all(VEHICLE_ASSETS.map(async type=>{
    try{
      const gltf=await loader.loadAsync(`./assets/vehicles/${type}-01.glb`);
      gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
      carTemplates[type]=gltf.scene;
    }catch(error){if(type==="sedan")console.warn("Bundled sedan model unavailable:",error);}
  }));
  return Boolean(carTemplates.sedan);
}
function makeCar(type="sedan",color=0x687b82){
  const key=MODEL_TYPES[type]||type;
  const template=carTemplates[key]||carTemplates.sedan;
  const root=template?template.clone(true):makeFallbackCar(color);
  if(key==="hero-sedan")root.scale.setScalar(1.24);
  if(template){
    root.traverse(o=>{
      if(o.isMesh&&o.material){
        o.castShadow=false;o.receiveShadow=false;
        if(/paint|body/i.test(o.material.name)){o.material=o.material.clone();o.material.color.setHex(color);}
      }
    });
  }
  return root;
}
function syncCar(root,car,angle,dt,steering=0){
  root.position.set(v(car.x),0,v(car.y));
  root.rotation.y=Math.PI/2-angle;
  const speed=car.currentSpeed!==undefined?Math.abs(car.currentSpeed)/UNIT:Math.hypot(car.vx||0,car.vy||0)/UNIT;
  root.traverse(o=>{
    if(o.name&&/wheel/i.test(o.name)){
      o.rotation.x-=speed*dt/.34;
      if(/fl|fr|front/i.test(o.name))o.rotation.y=clamp(steering*.38,-.38,.38);
    }
  });
}
export async function initThreeWorld(){
  const canvas=document.createElement("canvas");canvas.id="three-world";canvas.setAttribute("aria-label","Vista 3D do Street Evolution");
  document.body.appendChild(canvas);
  try{
    renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.setSize(innerWidth,innerHeight,false);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    scene=new THREE.Scene();scene.background=new THREE.Color(0x9eb5bf);scene.fog=new THREE.Fog(0x9eb5bf,95,330);
    camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,520);
    scene.add(new THREE.HemisphereLight(0xe4f0ff,0x536047,2.0));
    const sun=new THREE.DirectionalLight(0xffe6c6,2.2);sun.position.set(-80,120,-50);scene.add(sun);
    buildCity();buildRoads();
    playerRoot=makeFallbackCar(0x9b303b);scene.add(playerRoot);
    ready=true;
    await loadCityAssets();
    const loaded=await loadCar();
    if(loaded&&playerRoot){scene.remove(playerRoot);playerRoot=makeCar("player",0x9b303b);scene.add(playerRoot);trafficRoots=trafficRoots.map((old,i)=>{scene.remove(old);const car=latestTraffic[i];const next=makeCar(car?.modelType||"sedan",car?.color?new THREE.Color(car.color).getHex():0x687b82);scene.add(next);return next;});}
    window.dispatchEvent(new CustomEvent("street3d-ready",{detail:{communityModel:loaded}}));
    return true;
  }catch(error){
    console.warn("Street Evolution 3D renderer unavailable; retaining Canvas fallback.",error);canvas.remove();ready=false;return false;
  }
}
export function updateThreeWorld(player,traffic,cameraHeading,dt,steering=0){
  latestTraffic=traffic;
  if(!ready||!renderer)return;
  if(!playerRoot)return;
  syncCar(playerRoot,player,player.angle,dt,steering);
  while(trafficRoots.length<traffic.length){const car=traffic[trafficRoots.length];const root=makeCar(car.modelType,new THREE.Color(car.color).getHex());scene.add(root);trafficRoots.push(root);}
  traffic.forEach((car,i)=>{const root=trafficRoots[i];syncCar(root,car,car.angle,dt);});
  const fx=Math.cos(cameraHeading),fz=Math.sin(cameraHeading);
  const px=v(player.x),pz=v(player.y);
  const target=new THREE.Vector3(px+fx*5,1.0,pz+fz*5);
  camera.position.set(px-fx*8,4.1,pz-fz*8);camera.lookAt(target);
  const w=innerWidth,h=innerHeight;
  if(w!==lastSize.width||h!==lastSize.height){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lastSize={width:w,height:h};}
  renderer.render(scene,camera);
}
