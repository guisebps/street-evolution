import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const UNIT = 100;
const v = n => n / UNIT;
const color = value => new THREE.Color(value);

function makeCar(bodyColor, player = false) {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: .48, roughness: .34 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x18242b, metalness: .25, roughness: .32 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x294653, metalness: .35, roughness: .2 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x101416, roughness: .92 });
  const alloy = new THREE.MeshStandardMaterial({ color: 0x9ca8a9, metalness: .8, roughness: .25 });
  const add = (geometry, material, x, y, z, parent = car) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(1.82, .48, 4.25), paint, 0, .66, 0);
  add(new THREE.BoxGeometry(1.7, .12, 3.6), dark, 0, .39, 0);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, .68, 2.12), paint);
  cabin.position.set(0, 1.18, -.05); cabin.castShadow = true; car.add(cabin);
  add(new THREE.BoxGeometry(1.43, .48, 1.98), glass, 0, 1.2, -.05);
  add(new THREE.BoxGeometry(1.52, .08, 2.18), paint, 0, 1.55, -.05);
  add(new THREE.BoxGeometry(1.86, .16, .16), dark, 0, .55, 2.12);
  add(new THREE.BoxGeometry(1.86, .16, .16), dark, 0, .55, -2.12);
  const head = new THREE.MeshStandardMaterial({ color: 0xffe6ad, emissive: 0x5a3b16, emissiveIntensity: .65 });
  const tail = new THREE.MeshStandardMaterial({ color: 0xc8322d, emissive: 0x4a0808, emissiveIntensity: .4 });
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(.24, .12, .08), head, side * .68, .72, 2.14);
    add(new THREE.BoxGeometry(.25, .14, .08), tail, side * .68, .72, -2.14);
    const wheel = add(new THREE.CylinderGeometry(.37, .37, .22, 16), rubber, side * .91, .39, 1.32);
    wheel.rotation.z = Math.PI / 2;
    const hub = add(new THREE.CylinderGeometry(.19, .19, .235, 12), alloy, side * .91, .39, 1.32);
    hub.rotation.z = Math.PI / 2;
    const rear = add(new THREE.CylinderGeometry(.37, .37, .22, 16), rubber, side * .91, .39, -1.32);
    rear.rotation.z = Math.PI / 2;
    const rearHub = add(new THREE.CylinderGeometry(.19, .19, .235, 12), alloy, side * .91, .39, -1.32);
    rearHub.rotation.z = Math.PI / 2;
  }
  if (player) {
    add(new THREE.BoxGeometry(.045, .025, 3.2), new THREE.MeshStandardMaterial({ color: 0xe7c58c }), 0, 1.59, -.02);
  }
  return car;
}

export function createStreetScene({ canvas, world, roads, buildings, parks }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.background = color("#9aafbd");
  scene.fog = new THREE.Fog(0x9aafbd, 90, 260);
  const camera = new THREE.PerspectiveCamera( sixty(), 1, .1, 420);
  const hemi = new THREE.HemisphereLight(0xdceaff, 0x536047, 2.05); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe1b5, 3.2);
  sun.position.set(-65, 110, 45); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
  sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
  sun.shadow.bias = -.00025; scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(v(world.width), v(world.height)), new THREE.MeshStandardMaterial({ color: 0x536b4c, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(v(world.width) / 2, -.12, v(world.height) / 2); ground.receiveShadow = true; scene.add(ground);

  const asphalt = new THREE.MeshStandardMaterial({ color: 0x30383b, roughness: .92 });
  const curb = new THREE.MeshStandardMaterial({ color: 0xb7b09d, roughness: .9 });
  const lane = new THREE.MeshStandardMaterial({ color: 0xe5d9b8, roughness: .8 });
  const addRoad = (a, b, width, motorway = false) => {
    const ax = v(a.x), az = v(a.y), bx = v(b.x), bz = v(b.y);
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz), angle = Math.atan2(dx, dz);
    const group = new THREE.Group(); group.position.set((ax + bx) / 2, -.035, (az + bz) / 2); group.rotation.y = angle; scene.add(group);
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(v(width) + .42, .12, length + .2), curb); shoulder.position.y = .02; group.add(shoulder);
    const road = new THREE.Mesh(new THREE.BoxGeometry(v(width), .14, length), asphalt); road.position.y = .09; road.receiveShadow = true; group.add(road);
    const edgeX = v(width) / 2 - .09;
    for (const side of [-1, 1]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(.045, .018, length), lane);
      line.position.set(side * edgeX, .17, 0); group.add(line);
    }
    const dashCount = Math.floor(length / (motorway ? 5 : 7));
    for (let i = 0; i < dashCount; i++) {
      if (i % 2) continue;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(.055, .02, motorway ? 2.1 : 1.45), lane);
      dash.position.set(0, .175, -length / 2 + i * (motorway ? 5 : 7)); group.add(dash);
    }
  };
  for (const r of roads.vertical) addRoad({ x: r.x, y: 0 }, { x: r.x, y: world.height }, r.width, r.kind === "motorway");
  for (const r of roads.horizontal) addRoad({ x: 0, y: r.y }, { x: world.width, y: r.y }, r.width, r.kind === "motorway");
  for (const r of roads.connectors) addRoad(r.a, r.b, r.width, r.kind === "motorway");

  const windowMaterial = new THREE.MeshStandardMaterial({ color: 0x9bb7b8, emissive: 0x263e43, emissiveIntensity: .16, metalness: .25, roughness: .28 });
  const windowGeometry = new THREE.BoxGeometry(.12, .17, .025);
  const windows = [];
  const communityBuildings = [];
  const assetLoader = new GLTFLoader();
  const assetRoot = "https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/7936e2e069c0dee5804eff67b023a3f982af415d/models/";
  const assetPromises = new Map();
  const loadAsset = path => {
    if (!assetPromises.has(path)) assetPromises.set(path, new Promise((resolve, reject) => assetLoader.load(assetRoot + path, gltf => resolve(gltf.scene), undefined, reject)));
    return assetPromises.get(path);
  };
  for (const b of buildings) {
    const w = v(b.w), d = v(b.h), x = v(b.x), z = v(b.y);
    const tall = b.type === "tower" ? 9 + b.seed % 4 : b.type === "warehouse" ? 3 : b.type === "shop" ? 5 : 4;
    const h = b.type === "tower" ? 13 + (b.seed % 4) * 1.5 : b.type === "warehouse" ? 5.2 : b.type === "shop" ? 7.2 : 5.8;
    const palette = b.type === "warehouse" ? [0x77766d,0x686f6b] : b.type === "tower" ? [0x65777b,0x78878a] : b.type === "shop" ? [0x9a795d,0xb18b6c] : [0x778477,0x8c9782];
    const material = new THREE.MeshStandardMaterial({ color: palette[Math.abs(b.seed) % palette.length], roughness: .84 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    body.position.set(x + w / 2, h / 2, z + d / 2); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + .12, .22, d + .12), new THREE.MeshStandardMaterial({ color: 0x555e59, roughness: .9 }));
    roof.position.set(x + w / 2, h + .08, z + d / 2); roof.castShadow = true; scene.add(roof);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w * .92, .18, .08), new THREE.MeshStandardMaterial({ color: b.type === "shop" ? 0xd6a45e : 0x414e50 }));
    trim.position.set(x + w / 2, b.type === "shop" ? h * .72 : h * .83, z + d / 2 + d / 2 + .045); scene.add(trim);
    const useCommunityModel = Math.abs(b.seed) % 4 === 0;
    if (useCommunityModel) {
      const choices = b.type === "warehouse" ? ["industrial/galpao.glb","industrial/fabrica.glb","industrial/oficina.glb"] : b.type === "tower" ? ["residencial/predio_alto.glb","residencial/predio_apartamentos.glb","comercial/escritorio.glb"] : b.type === "shop" ? ["comercial/loja_esquina.glb","comercial/mercado.glb","comercial/restaurante.glb"] : ["residencial/casa_simples.glb","residencial/casa_media.glb","residencial/casa_sobrado.glb"];
      communityBuildings.push({ path: choices[Math.abs(b.seed) % choices.length], x, z, w, d, h, fallback: [body, roof, trim] });
    }
    if (b.type !== "warehouse" && !useCommunityModel) {
      const cols = Math.max(2, Math.min(7, Math.floor(w / 1.25)));
      for (let row = 1; row < tall; row++) for (let col = 0; col < cols; col++) {
        const wx = x + (col + 1) * w / (cols + 1);
        const wy = row * h / tall;
        windows.push([wx, wy, z + d / 2 + .018, 0]);
        windows.push([wx, wy, z - d / 2 - .018, 0]);
        const wz = z + (col + 1) * d / (cols + 1);
        windows.push([x + w / 2 + .018, wy, wz, Math.PI / 2]);
        windows.push([x - w / 2 - .018, wy, wz, Math.PI / 2]);
      }
    } else if (b.type === "warehouse" && !useCommunityModel) {
      for (let i = 0; i < 5; i++) {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(w * .12, 2.3, .035), new THREE.MeshStandardMaterial({ color: 0x39464a }));
        shutter.position.set(x + w * (.18 + i * .16), 1.45, z + d / 2 + .03); scene.add(shutter);
      }
    }
  }
  if (windows.length) {
    const instanced = new THREE.InstancedMesh(windowGeometry, windowMaterial, windows.length);
    const dummy = new THREE.Object3D();
    windows.forEach(([x,y,z,rotation=0],i)=>{ dummy.position.set(x,y,z); dummy.rotation.y=rotation; dummy.updateMatrix(); instanced.setMatrixAt(i,dummy.matrix); });
    instanced.instanceMatrix.needsUpdate = true; scene.add(instanced);
  }

  // Replace selected placeholder blocks with real community GLB architecture (CC0).
  // Procedural geometry remains as an offline fallback if the model host is unavailable.
  communityBuildings.forEach(item => {
    loadAsset(item.path).then(source => {
      const model = source.clone(true);
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const scale = Math.min(item.w / Math.max(size.x, .01), item.d / Math.max(size.z, .01), item.h / Math.max(size.y, .01));
      model.scale.setScalar(scale);
      model.position.set(item.x + item.w / 2 - center.x * scale, -bounds.min.y * scale, item.z + item.d / 2 - center.z * scale);
      model.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
      scene.add(model);
      item.fallback.forEach(mesh => { mesh.visible = false; });
    }).catch(() => {});
  });

  const parkMaterial = new THREE.MeshStandardMaterial({ color: 0x31583d, roughness: 1 });
  const pathMaterial = new THREE.MeshStandardMaterial({ color: 0xb9ad8e, roughness: 1 });
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x594634, roughness: 1 });
  const leafMaterials = [0x315a3b,0x3f6943,0x527448].map(c=>new THREE.MeshStandardMaterial({ color:c, roughness:1 }));
  const trees = [];
  for (const p of parks) {
    const x=v(p.x),z=v(p.y),w=v(p.w),d=v(p.h);
    const lawn=new THREE.Mesh(new THREE.BoxGeometry(w,.12,d),parkMaterial); lawn.position.set(x+w/2,.01,z+d/2);scene.add(lawn);
    const walk=new THREE.Mesh(new THREE.BoxGeometry(w*.84,.035,.42),pathMaterial);walk.position.set(x+w/2,.09,z+d/2);scene.add(walk);
    const count=Math.max(7,Math.round((p.w+p.h)/75));
    for(let i=0;i<count;i++) trees.push([x+.35+((i*1.73+z*.13)%(Math.max(.5,w-.7))),z+.35+((i*1.17+x*.09)%(Math.max(.5,d-.7))),.75+(i%4)*.12]);
  }
  for (let i=0;i<90;i++) {
    const x=12+((i*17.37)%270),z=12+((i*29.13)%270);
    trees.push([x,z,.72+(i%5)*.11]);
  }
  const trunkGeo=new THREE.CylinderGeometry(.055,.075,.65,6), crownGeo=new THREE.ConeGeometry(.58,1.35,7);
  const vegetationPaths=["vegetacao/araucaria.glb","vegetacao/ipe_amarelo.glb","vegetacao/buriti.glb"];
  for(let i=0;i<trees.length;i++){
    const [x,z,s]=trees[i];
    const trunk=new THREE.Mesh(trunkGeo,trunkMaterial);trunk.position.set(x,.34*s,z);trunk.scale.setScalar(s);scene.add(trunk);
    const crown=new THREE.Mesh(crownGeo,leafMaterials[Math.floor((x+z)*3)%3]);crown.position.set(x,1.12*s,z);crown.scale.setScalar(s);crown.castShadow=true;scene.add(crown);
    if(i%4===0){
      const path=vegetationPaths[Math.floor(i/4)%vegetationPaths.length];
      loadAsset(path).then(source=>{
        const model=source.clone(true);model.updateMatrixWorld(true);
        const bounds=new THREE.Box3().setFromObject(model);
        const size=bounds.getSize(new THREE.Vector3());
        const scale=3.1/Math.max(size.y,.01);
        model.scale.setScalar(scale);model.position.set(x,-bounds.min.y*scale,z);
        model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
        scene.add(model);trunk.visible=false;crown.visible=false;
      }).catch(()=>{});
    }
  }

  // Community street furniture: lamps on main corridors and benches inside parks.
  const lampPositions = [];
  for (const road of roads.vertical.filter(r => r.kind !== "street")) {
    for (const z of [28, 82, 136, 190, 244]) {
      const side = Math.floor(z / 54) % 2 ? 1 : -1;
      lampPositions.push([v(road.x + side * (road.width / 2 + 34)), v(z * UNIT)]);
    }
  }
  for (const road of roads.horizontal.filter(r => r.kind !== "street")) {
    for (const x of [28, 82, 136, 190, 244]) {
      const side = Math.floor(x / 54) % 2 ? 1 : -1;
      lampPositions.push([v(x * UNIT), v(road.y + side * (road.width / 2 + 34))]);
    }
  }
  loadAsset("mobiliario/poste_luz.glb").then(source => {
    for (const [x,z] of lampPositions) {
      const lamp = source.clone(true);
      lamp.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(lamp);
      const size = bounds.getSize(new THREE.Vector3());
      const scale = 5.2 / Math.max(size.y, .01);
      lamp.scale.setScalar(scale);
      lamp.position.set(x, -bounds.min.y * scale, z);
      lamp.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
      scene.add(lamp);
    }
  }).catch(() => {});
  loadAsset("mobiliario/banco_praca.glb").then(source => {
    for (const park of parks) {
      for (const side of [-1,1]) {
        const bench = source.clone(true);
        const x = v(park.x + park.w * .5 + side * park.w * .22);
        const z = v(park.y + park.h * .5);
        bench.position.set(x, 0, z);
        bench.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        bench.scale.setScalar(.85);
        scene.add(bench);
      }
    }
  }).catch(() => {});

  const playerCar = makeCar(0x9b303b, true); scene.add(playerCar);
  let playerCommunityModel = null;
  const playerModelUrls = [
    "https://grab3d.com/dl/1990s-sedan/1990s-sedan.glb",
    "https://mint.gg/free-3d-models/download/low-poly-sedan.glb",
    assetRoot + "veiculos/carro.glb"
  ];
  const loadPlayerModel = index => {
    if (index >= playerModelUrls.length) return;
    new GLTFLoader().load(playerModelUrls[index], gltf => {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const scale = 4.67 / Math.max(size.z, .01);
      model.scale.setScalar(scale);
      model.position.y = -bounds.min.y * scale;
      model.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
      playerCommunityModel = model;
      scene.add(model);
      playerCar.visible = false;
    }, undefined, () => loadPlayerModel(index + 1));
  };
  loadPlayerModel(0);
  const trafficCars = [];
  const trafficAssetPaths = ["veiculos/carro.glb","veiculos/carro_eletrico.glb","veiculos/taxi.glb","veiculos/onibus.glb","veiculos/caminhao.glb"];
  const trafficModels = new Map();
  trafficAssetPaths.forEach(path => loadAsset(path).then(source => trafficModels.set(path, source)).catch(() => {}));
  const resize = () => { const width = window.innerWidth, height = window.innerHeight; renderer.setSize(width,height,false); camera.aspect=width/height; camera.updateProjectionMatrix(); };
  window.addEventListener("resize",resize); resize();

  function update(player, traffic, steering = 0, braking = false) {
    const px=v(player.x), pz=v(player.y), heading=player.angle;
    const activePlayerCar = playerCommunityModel || playerCar;
    activePlayerCar.position.set(px,0,pz);
    activePlayerCar.rotation.y = playerCommunityModel ? -Math.PI/2 - heading : Math.PI/2 - heading;
    activePlayerCar.rotation.z = Math.max(-.035,Math.min(.035,steering*.025));
    traffic.forEach((car,index)=>{
      let model=trafficCars[index];
      const assetPath=trafficAssetPaths[index % trafficAssetPaths.length];
      const source=trafficModels.get(assetPath);
      if(!model){ model=makeCar(car.color || 0x667b83);scene.add(model);trafficCars[index]=model;model.userData.assetPath="fallback"; }
      if(source && model.userData.assetPath !== assetPath){
        scene.remove(model);
        model=source.clone(true);
        model.updateMatrixWorld(true);
        const bounds=new THREE.Box3().setFromObject(model);
        const size=bounds.getSize(new THREE.Vector3());
        const scale=4.2/Math.max(size.z,.01);
        model.scale.setScalar(scale);
        model.position.y=-bounds.min.y*scale;
        model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
        model.userData.assetPath=assetPath;
        scene.add(model);trafficCars[index]=model;
      }
      model.visible=true;model.position.x=v(car.x);model.position.z=v(car.y);model.rotation.y=-Math.PI/2-car.angle;
    });
    for(let i=traffic.length;i<trafficCars.length;i++)trafficCars[i].visible=false;
    const fx=Math.cos(heading),fz=Math.sin(heading);
    const desired = new THREE.Vector3(px-fx*8, 4.3, pz-fz*8);
    camera.position.lerp(desired,.18);
    camera.lookAt(px+fx*5,1.1,pz+fz*5);
    renderer.render(scene,camera);
  }
  return { update, dispose(){ window.removeEventListener("resize",resize);renderer.dispose(); } };
}
function sixty(){ return 64; }
