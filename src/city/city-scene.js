import * as THREE from 'three';
import { GLTFLoader } from '../../assets/vendor/three/GLTFLoader.js';
import { OrbitControls } from '../../assets/vendor/three/OrbitControls.js';

const C=window.CitySim, M=window.CityMotion, $=id=>document.getElementById(id);
const renderHistory=new Map();
let lastRandomRoute=sessionStorage.getItem('city-last-route')||'';
function createRandomWorld(){
  const map=C.createMap();
  for(let attempt=0;attempt<30;attempt++){
    const start=Math.floor(Math.random()*map.nodes.length),destination=Math.floor(Math.random()*map.nodes.length);
    const key=`${start}-${destination}`;
    if(start!==destination&&key!==lastRandomRoute&&C.route(map,start,destination).length>=3){
      lastRandomRoute=key;sessionStorage.setItem('city-last-route',key);
      return C.createWorld({start,destination});
    }
  }
  return C.createWorld();
}
let world=createRandomWorld(), view='follow', timeScale=1, stoppedByUser=false;
window.cityWorld=world;
C.enableRandom(world,true);
const collisionAudio=window.CityAudio.create();
let audioWorld=world,lastCollisionSound=0;
let adasSoundEnabled=false,lastFCWLevel='normal',lastAEBLevel='normal';
const unlockAudio=()=>{collisionAudio.unlock().catch(()=>{});};
document.addEventListener('pointerdown',unlockAudio);document.addEventListener('keydown',unlockAudio);
function updateCollisionAudio(){
  if(audioWorld!==world){audioWorld=world;lastCollisionSound=world.collisionSerial;return;}
  if(world.collisionSerial>lastCollisionSound){collisionAudio.playCollision();lastCollisionSound=world.collisionSerial;}
}
const scene=new THREE.Scene();scene.background=new THREE.Color('#202a2e');
scene.fog=new THREE.Fog('#202a2e',290,580);
const camera=new THREE.PerspectiveCamera(46,1,.3,800);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;
$('scene').appendChild(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Thành phố 3D. Kéo để xoay, cuộn để phóng to.');
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=12;controls.maxDistance=420;controls.maxPolarAngle=Math.PI/2-.06;controls.target.set(0,0,0);
camera.position.set(175,185,210);controls.update();
scene.add(new THREE.HemisphereLight(0xd7e9f1,0x59604e,2.6));
const sun=new THREE.DirectionalLight(0xffefda,3.4);sun.position.set(-90,180,70);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:1,far:400});sun.shadow.normalBias=.25;sun.shadow.bias=-.0004;scene.add(sun);
const materials=new Map();
function mat(color){if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.95}));return materials.get(color);}
function box(x,y,z,w,h,d,color,parent=scene){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
const catalog=window.CityAssets;
const templates=new Map(),assets=Object.keys(catalog.models);
let loaded=0;const failures=[];
async function loadAsset(name){
  try {
    const manager=new THREE.LoadingManager();
    const entry=catalog.models[name];
    manager.setURLModifier(url=>url.endsWith('Textures/colormap.png')?url.replace('colormap.png',entry.palette):url);
    const gltf=await new GLTFLoader(manager).loadAsync(`assets/models/${entry.file}`);const model=gltf.scene;
    model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
    model.traverse(n=>{if(n.isMesh){
      n.castShadow=!name.startsWith('road-')&&!name.startsWith('track');n.receiveShadow=true;
      if(name.startsWith('road-')&&!name.startsWith('road-sign')){
        n.material=n.material.clone();n.material.color.setScalar(.72);
      }
    }});
    templates.set(name,{model,size});
  } catch(error){failures.push(name);console.warn('Model không tải được:',name,error.message);}
  loaded++;$('asset-status').textContent=`Đang tải model ${loaded}/${assets.length}`;
}
for(let i=0;i<assets.length;i+=6)await Promise.all(assets.slice(i,i+6).map(loadAsset));
function asset(name,x,z,{width,length,height,scale=1,rotation=0,y=.25,parent=scene,fitFootprint=false}={}){
  const entry=templates.get(name),group=new THREE.Group();
  group.name=name;
  if(entry){const model=entry.model.clone(true);const s=entry.size;
    const uniform=fitFootprint?Math.min(width/s.x,length/s.z,height?height/s.y:Infinity):width?width/s.x:height?height/s.y:scale;
    if(fitFootprint){model.scale.setScalar(uniform);group.add(model);}
    else{
    model.scale.set(width?width/s.x:uniform,height?height/s.y:uniform,length?length/s.z:uniform);group.add(model);
    }
  }else box(0,1,0,width||2,height||2,length||4,'#a9aaa0',group);
  group.position.set(x,y,z);group.rotation.y=rotation;parent.add(group);return group;
}

// One scene unit is one metre. Street tiles are twelve metres across.
const buildings=[];
box(0,-.7,0,270,1,270,'#34463e');
for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const x=-72+col*48,z=-72+row*48;
  box(x,-.03,z,35.5,.5,35.5,'#92998e');box(x,.25,z,31.5,.12,31.5,'#647764');
  const park=(row===1&&col===0)||(row===2&&col===3);
  const plaza=row===1&&col===2;
  const district=row===3&&col>=2?'industrial':col<2?'residential':'business';
  if(park||plaza){box(x,.36,z,2,.08,32,'#c5baa0');box(x,.36,z,32,.08,2,'#c5baa0');}
  if(district==='industrial')box(x,.34,z,31,.08,31,'#8e958b');
  for(const dx of [-9,9])for(const dz of [-9,9]) {
    if(park||plaza) {tree(x+dx,z+dz,park?1.3:.85);continue;}
    const names=catalog.districts[district].buildings;
    const name=names[(row*9+col*3+(dx>0?1:0)+(dz>0?2:0))%names.length];
    const kind=row===3&&col===3&&dx>0&&dz>0?'water-tower':name;
    placeBuilding(kind,x+dx,z+dz,{height:district==='business'?24:district==='industrial'?10:12,industrial:district==='industrial',rotation:((row+col)%4)*Math.PI/2});
  }
  if(district==='industrial'&&col===3){
    for(const dz of [-3,3])asset('shipping-container-a',x,z+dz,{width:2.4,length:5.2,height:2.5,rotation:Math.PI/2});
    asset('dumpster',x+13,z,{height:1.2});
  }
  for(const t of [-15,0,15]) {if(Math.abs(z-16-C.RAIL_Z)>5)tree(x+t,z-16,.65);}
}
function placeBuilding(name,x,z,{height=18,industrial=false,rotation=0,width=8.5,length=8.5}={}){
  const group=asset(name,x,z,{width,length,height,fitFootprint:true,rotation});
  group.userData.building=true;
  group.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(group);
  if(industrial&&name!=='water-tower')asset('solar-panel-flat',0,0,{width:3,length:1.8,y:bounds.max.y-group.position.y+.08,parent:group});
  group.traverse(mesh=>{if(mesh.isMesh){mesh.material=mesh.material.clone();mesh.material.transparent=true;}});
  group.updateMatrixWorld(true);group.userData.bounds=new THREE.Box3().setFromObject(group);buildings.push(group);
  return group;
}
function tree(x,z,s=1){
  const group=new THREE.Group();group.position.set(x,.25,z);group.scale.setScalar(s);
  box(0,1,0,.45,2,.45,'#735b43',group);
  const leaves=new THREE.Mesh(new THREE.IcosahedronGeometry(1.8,0),mat('#47785a'));leaves.position.y=3;leaves.castShadow=true;group.add(leaves);scene.add(group);
}
const degree=id=>world.map.edges.filter(e=>e.a===id||e.b===id).length;
for(const edge of world.map.edges){
  const a=world.map.nodes[edge.a],b=world.map.nodes[edge.b],horizontal=a.z===b.z;
  for(let j=1;j<=3;j++)asset(j===1&&edge.kind==='open'?'road-crossing':'road-straight',a.x+(b.x-a.x)*j/4,a.z+(b.z-a.z)*j/4,{width:12,length:12,rotation:horizontal?Math.PI/2:0,y:0});
  for(let j=9;j<42;j+=5){
    const t=j/48;
    const stripe=box(a.x+(b.x-a.x)*t,.285,a.z+(b.z-a.z)*t,horizontal?2:.12,.025,horizontal?.12:2,'#f1f0dd');stripe.castShadow=false;
  }
  if(edge.kind!=='open') {
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
    for(const t of [-3.5,0,3.5])asset('construction-barrier',x+(horizontal?0:t),z+(horizontal?t:0),{width:.8,length:3.2,height:1.1,rotation:horizontal?0:Math.PI/2});
    if(edge.kind==='construction'){
      box(x,.35,z,13,.25,7,'#846d4b');
      for(let i=-2;i<=2;i++)asset('construction-cone',x+i*3,z-4.7,{height:.9});
      asset('construction-fence',x,z+4.5,{width:.35,length:12,height:2,rotation:Math.PI/2});
      asset('tractor-shovel',x-3,z,{width:2.1,length:4.2,rotation:Math.PI/2});
      asset('construction-light',x+5,z+4,{height:2});
    }else{
      const sign=asset('road-sign-stop',x-5,z-5,{height:3});sign.userData.restricted=true;
      box(x,.28,z,9,.08,9,'#774d46');
    }
  }
}
const lights=[];
function roadLine(points){
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,.31,p.z))),new THREE.LineBasicMaterial({color:'#eeeadd'}));scene.add(line);
}
function junctionSurface(node,neighbors){
  const directions=neighbors.map(n=>({x:Math.sign(n.x-node.x),z:Math.sign(n.z-node.z)}));
  const bend=directions.length===2&&directions[0].x!==-directions[1].x&&directions[0].z!==-directions[1].z;
  if(bend){
    // A quarter-disc joins both full-width street mouths. Its centre lies at
    // the inside corner, rather than the tile centre used by the old GLB.
    const sx=directions.reduce((v,d)=>v+d.x,0),sz=directions.reduce((v,d)=>v+d.z,0),cx=node.x+sx*6,cz=node.z+sz*6;
    const start=Math.atan2(-sz,0),finish=start-sx*sz*Math.PI/2;
    const arc=(radius)=>Array.from({length:33},(_,i)=>{const a=start+(finish-start)*i/32;return{x:cx+Math.cos(a)*radius,z:cz+Math.sin(a)*radius};});
    const outline=arc(12),shape=new THREE.Shape();shape.moveTo(cx,-cz);for(const p of outline)shape.lineTo(p.x,-p.z);shape.closePath();
    const surface=new THREE.Mesh(new THREE.ShapeGeometry(shape),mat('#606674'));surface.rotation.x=-Math.PI/2;surface.position.y=.28;surface.receiveShadow=true;surface.name='road-junction-bend';scene.add(surface);
    roadLine(arc(11.7));roadLine(arc(6));
  }else{
    const surface=box(node.x,.14,node.z,12,.28,12,'#606674');surface.name='road-junction-'+directions.length;surface.castShadow=false;
    for(const d of directions){
      const side={x:-d.z,z:d.x};
      for(const sign of [-1,1])roadLine([4,6].map(t=>({x:node.x+d.x*t+side.x*5.7*sign,z:node.z+d.z*t+side.z*5.7*sign})));
      if(directions.length===2)roadLine([0,6].map(t=>({x:node.x+d.x*t,z:node.z+d.z*t})));
    }
  }
}
for(const node of world.map.nodes){
  const neighbors=world.map.edges.filter(e=>e.a===node.id||e.b===node.id).map(e=>world.map.nodes[e.a===node.id?e.b:e.a]);
  junctionSurface(node,neighbors);
  if(degree(node.id)>=3)for(const [dx,dz,axis] of [[-7,-7,'ns'],[7,7,'ns'],[-7,7,'ew'],[7,-7,'ew']]){
    const group=asset('traffic-light',node.x+dx,node.z+dz,{height:4.2,rotation:axis==='ns'?0:Math.PI/2});
    const lens=new THREE.Mesh(new THREE.SphereGeometry(.26,8,6),new THREE.MeshBasicMaterial({color:'#ed6b5e'}));lens.position.set(.15,3.72,.15);group.add(lens);lights.push({lens,axis});
    // Stop bars make the stopping position readable from the overview camera.
    if(axis==='ns')box(node.x+(dz<0?2.8:-2.8),.27,node.z+(dz<0?-11:11),4.4,.035,.35,'#eee6c8');
    else box(node.x+(dx<0?-11:11),.27,node.z+(dx<0?-2.8:2.8),.35,.035,4.4,'#eee6c8');
  }
  if(node.id%2===0)asset('light-square',node.x+8.5,node.z-9,{height:6});
}
// Single railway corridor with gates at each road crossing.
for(let q=-132;q<=132;q+=12){
  box(q,.2,C.RAIL_Z,12,.08,4.5,'#77786c');asset('track-detailed',q,C.RAIL_Z,{width:3.2,length:12,rotation:Math.PI/2,y:.28});
}
const gates=[];
for(const kind of ['train'])for(const coordinate of [-96,-48,0,48,96])for(const side of [-1,1]){
  const nodeX=coordinate;
  const group=new THREE.Group();
  group.position.set(nodeX+side*6.7,.3,C.RAIL_Z+side*8);
  scene.add(group);
  box(0,1.1,0,.45,2.2,.45,'#ece4cf',group);
  const arm=new THREE.Group();arm.position.y=2;group.add(arm);box(side*-2.8,0,0,5.7,.16,.2,'#e9e2c9',arm);
  for(let t=1;t<6;t+=2)box(side*-t,0,0,.65,.18,.23,'#b8564c',arm);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),new THREE.MeshBasicMaterial({color:'#d75b4d'}));lamp.position.y=2.6;group.add(lamp);
  gates.push({arm,lamp,kind,x:coordinate,z:C.RAIL_Z,side});
  asset('road-sign-warning',nodeX-side*7.5,C.RAIL_Z+side*13,{height:3});
}
const trainGroup=new THREE.Group();scene.add(trainGroup);
for(let i=0;i<3;i++)asset(i===2?'train-locomotive-a':'train-carriage-box',(i-1)*11,0,{width:3.1,length:10.5,rotation:Math.PI/2,y:.5,parent:trainGroup});

const vehicles=new Map();
function syncVehicle(e,dt,alpha){
  let group=vehicles.get(e.id);
  if(group&&group.name!==e.kind){scene.remove(group);vehicles.delete(e.id);group=null;}
  if(!group){group=asset(e.kind,e.x,e.z,{width:e.width??catalog.vehicles[e.kind]?.width??1.9,length:e.length||4.2});vehicles.set(e.id,group);}
  const previous=renderHistory.get(e.id);
  const s=world.running&&previous?.agent===e&&previous.path===e.path&&e.s>=previous.s?M.interpolate(previous.s,e.s,alpha):e.s;
  const pose=e.path?M.pose(e.path,s):{x:e.x,z:e.z,heading:Math.atan2(e.dx||0,e.dz??1)};
  const reset=group.userData.agent!==e||!group.visible||Math.hypot(group.position.x-pose.x,group.position.z-pose.z)>8;
  group.position.set(pose.x,.3,pose.z);
  group.rotation.y=reset?pose.heading:M.dampAngle(group.rotation.y,pose.heading,dt*(world.running?timeScale:1));
  group.userData.agent=e;group.visible=true;
  return group;
}
const ring=new THREE.Mesh(new THREE.RingGeometry(2.7,2.95,64),new THREE.MeshBasicMaterial({color:'#86c8ad',side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;scene.add(ring);
const dangerDisc=new THREE.Mesh(new THREE.RingGeometry(3.5,3.65,64),new THREE.MeshBasicMaterial({color:'#ed776b',side:THREE.DoubleSide}));dangerDisc.rotation.x=-Math.PI/2;scene.add(dangerDisc);
// Sóng cảm biến chỉ đọc trạng thái ACC do lõi ADAS cung cấp.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const proximityWaves=Array.from({length:3},(_,index)=>{
  const wave=new THREE.Mesh(
    new THREE.RingGeometry(3.15,3.32,64),
    new THREE.MeshBasicMaterial({color:'#efbf69',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false})
  );
  wave.rotation.x=-Math.PI/2;wave.position.y=.37;wave.visible=false;wave.userData.phase=index/3;scene.add(wave);return wave;
});
const sightRay=new THREE.Ray(),sightHit=new THREE.Vector3();
function keepVehicleVisible(e){
  const obscuring=new Set();
  if(view==='follow'||view==='driver')for(const ahead of [0,10]){
    const target=new THREE.Vector3(e.x+e.dx*ahead,1.2,e.z+e.dz*ahead),direction=target.clone().sub(camera.position),limit=direction.length();
    sightRay.set(camera.position,direction.normalize());
    for(const building of buildings)if(sightRay.intersectBox(building.userData.bounds,sightHit)&&sightHit.distanceTo(camera.position)<limit-2)obscuring.add(building);
  }
  for(const building of buildings){
    const faded=obscuring.has(building);if(building.userData.faded===faded)continue;
    building.userData.faded=faded;
    building.traverse(mesh=>{if(!mesh.isMesh)return;
      mesh.material.opacity=faded?.15:1;mesh.material.depthWrite=!faded;mesh.castShadow=!faded;
    });
  }
}
let routeLine=null,destinationMarker=null;
function drawRoute(){
  if(routeLine){scene.remove(routeLine);routeLine.geometry.dispose();routeLine.material.dispose();}
  const points=world.ego.path.points.map(p=>new THREE.Vector3(p.x,.38,p.z));
  routeLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#9be5c4',transparent:true,opacity:.8}));scene.add(routeLine);
  if(destinationMarker)scene.remove(destinationMarker);
  destinationMarker=new THREE.Group();const n=world.map.nodes[world.ego.ids.at(-1)];destinationMarker.position.set(n.x,.4,n.z);
  const base=new THREE.Mesh(new THREE.RingGeometry(3.5,4,40),new THREE.MeshBasicMaterial({color:'#eac57e',side:THREE.DoubleSide}));base.rotation.x=-Math.PI/2;destinationMarker.add(base);
  box(0,3.5,0,.18,7,.18,'#e6d0a3',destinationMarker);box(1.4,6.5,0,2.8,1.6,.12,'#d0b577',destinationMarker);scene.add(destinationMarker);
  buildMap();
}
const svgNS='http://www.w3.org/2000/svg';
function svg(tag,attrs,parent=$('minimap')){const el=document.createElementNS(svgNS,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,v);parent.appendChild(el);return el;}
let mapEgo,mapTrain,mapPath,mapTraffic=[];
function syncDestinationSelect(id){
  $('destination').querySelector('[data-extra]')?.remove();
  if(![...$('destination').options].some(option=>Number(option.value)===id)){
    const option=document.createElement('option');option.value=id;option.textContent=`Giao lộ ${id+1}`;option.dataset.extra='true';$('destination').appendChild(option);
  }
  $('destination').value=String(id);
}
function buildMap(){
  $('minimap').replaceChildren();
  for(const edge of world.map.edges){const a=world.map.nodes[edge.a],b=world.map.nodes[edge.b];svg('line',{x1:a.x,y1:a.z,x2:b.x,y2:b.z,class:edge.kind==='open'?'road':edge.kind==='construction'?'closed':'closed restricted'});}
  svg('line',{x1:-112,y1:C.RAIL_Z,x2:112,y2:C.RAIL_Z,class:'rail'});
  mapPath=svg('polyline',{points:world.ego.path.points.map(p=>`${p.x},${p.z}`).join(' '),class:'route'});
  mapTraffic=world.traffic.map(vehicle=>svg('circle',{r:vehicle.scripted?2.5:1.7,fill:vehicle.scripted?'#ffc66d':'#b8c8cd',opacity:.8,'pointer-events':'none'}));
  for(const node of world.map.nodes){
    const hit=svg('g',{role:'button',tabindex:'0','aria-label':`Đi đến giao lộ ${node.id+1}`,'data-node':node.id});
    svg('circle',{cx:node.x,cy:node.z,r:8,fill:'transparent'},hit);
    svg('circle',{cx:node.x,cy:node.z,r:node.id===world.destination?4.5:2.7,class:'node'},hit);
    const title=svg('title',{},hit);title.textContent=`Giao lộ ${node.id+1}`;
    const choose=()=>chooseDestination(node.id);hit.addEventListener('click',choose);hit.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();choose();}});
  }
  mapEgo=svg('circle',{r:4,fill:'#e9f6ee',stroke:'#528a6a','stroke-width':2});
  mapTrain=svg('rect',{width:12,height:4,rx:1,fill:'#d6b07d'});
}
function chooseDestination(id){
  if(C.setDestination(world,id)){
    drawRoute();updateRun();$('route-info').textContent='Đã cập nhật lộ trình. Xe đổi hướng tại giao lộ tiếp theo và tránh đường bị đóng.';
    syncDestinationSelect(id);
  }else $('route-info').textContent='Không tìm được đường hợp lệ đến điểm này.';
}
const reasons={
  ready:['Sẵn sàng khởi hành','Bấm Bắt đầu hành trình để xe tự di chuyển.'],
  cruise:['Đang di chuyển an toàn','Theo lộ trình đã chọn, quan sát xe và giao cắt phía trước.'],
  turn:['Chú ý: chuẩn bị rẽ','Đang giảm tốc trước khi chuyển hướng qua giao lộ.'],
  'red-light':['Đèn đỏ · dừng trước vạch','Xe chờ đúng hướng đèn xanh rồi tự tiếp tục.'],
  yield:['Nhường xe tại giao lộ','Chờ vùng giao cắt trống trước khi đi qua.'],
  train:['Cảnh báo: tàu hỏa đi ngang','Phanh và chờ trước đường ray. Chỉ tiếp tục khi đoàn tàu đã qua.'],
  'rail-queue':['Chờ khoảng trống phía bên kia đường ray','Phía bên kia chưa đủ chỗ cho xe đi qua. Chờ đường thông thoáng để tránh dừng trên ray.'],
  vehicle:['Nguy cơ va chạm phía trước','Giảm tốc / phanh tự động. Giữ khoảng cách với phương tiện phía trước.'],
  emergency:['Dừng khẩn cấp','Nhấn Tiếp tục điều khiển để bỏ lệnh dừng.'],
  destination:['Đang đến điểm đích','Giảm tốc để dừng tại khu vực đã chọn.'],
  arrived:['Đã đến nơi','Hành trình hoàn tất. Chọn điểm đến mới hoặc đặt lại.'],
  reroute:['Đã cập nhật điểm đến','Tiếp tục trên làn hiện tại và đổi hướng ở giao lộ phù hợp.'],
  'collision-risk':['Chú ý khoảng cách xe phía trước','ADAS phát hiện nguy cơ va chạm theo chuyển động hiện tại.'],
  'cross-traffic':['Chú ý: xe cắt ngang','ADAS dự báo phương tiện cắt qua hướng di chuyển.'],
  'blind-blocked':['BSW chặn đổi làn: xe máy ở điểm mù','Giữ làn cho đến khi bên cạnh xe không còn phương tiện.']
};
Object.assign(reasons,{
  collision:['Va chạm giữa các phương tiện','Đạp thắng, dừng xe và kiểm tra xung quanh.'],
  braking:['Đạp thắng · đang giảm tốc','Xe giảm tốc theo lệnh dừng.'],
  stopped:['Dừng xe theo lệnh','Bấm Tiến lên hoặc Tự lái để tiếp tục.'],
  reverse:['Đang lùi xe','Lùi chậm trên phần đường đã đi, kiểm tra vật cản phía sau.'],
  'reverse-blocked':['Dừng lùi · phía sau không an toàn','Xe không lùi vào phương tiện hoặc đường ray đang có tàu.']
});
function setView(next){view=next;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  controls.enableDamping=false;
  if(view==='overview'){controls.target.set(0,0,0);camera.position.set(175,185,210);controls.update();}
  else if(view==='driver'){
    const e=world.ego,heading=M.pose(e.path,e.s).heading,dx=Math.sin(heading),dz=Math.cos(heading);
    controls.target.set(e.x+dx*8,1,e.z+dz*8);camera.position.set(e.x-dx*15+dz*2,8,e.z-dz*15-dx*2);controls.update();
  }
  else {const e=world.ego;controls.target.set(e.x,0,e.z);camera.position.set(e.x+24,24,e.z+30);controls.update();}
  controls.enableDamping=true;
}
controls.addEventListener('start',()=>{view='free';document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('destination').onchange=event=>chooseDestination(Number(event.target.value));
function updateRun(){ $('run').textContent=world.running?'Tạm dừng':world.ego.arrived?'Hành trình hoàn tất':world.t>0?'Tiếp tục hành trình':'Bắt đầu hành trình'; }
function setEmergency(active=true){
  world.emergency=active;
  if(active){world.running=true;stoppedByUser=false;}
  $('emergency').dataset.active=String(active);
  $('emergency').setAttribute('aria-pressed',String(active));
  updateRun();
}
function syncADAS(mode){
  C.setADASMode(world,mode);
  $('adas-mode').value=mode;
  document.querySelector('.adas-hud').dataset.disabled=String(mode==='off');
  $('adas-mode-detail').textContent=mode==='off'?'ADAS đã tắt: không cảnh báo hay phanh hỗ trợ tránh xe. Xe vẫn theo tuyến và tuân thủ đèn.':mode==='base'?'Baseline minh họa: ACC, FCW, AEB và BSW chỉ theo dõi ô tô.':'ACC giữ khoảng cách, FCW cảnh báo, AEB phanh và BSW theo dõi cả xe máy.';
}
$('adas-mode').onchange=event=>syncADAS(event.target.value);
document.querySelectorAll('[data-command]').forEach(button=>button.onclick=()=>{
  C.setCommand(world,button.dataset.command);stoppedByUser=false;setEmergency(false);
  syncDestinationSelect(world.destination);updateRun();
});
$('run').onclick=()=>{if(!world.ego.arrived){world.running=!world.running;stoppedByUser=!world.running;}updateRun();};
$('reset').onclick=()=>{
  const mode=world.adasMode;
  const randomEnabled=world.randomTraffic.enabled;
  world=createRandomWorld();window.cityWorld=world;stoppedByUser=false;vehicles.forEach(group=>group.visible=false);
  C.enableRandom(world,randomEnabled);
  syncADAS(mode);
  drawRoute();setView('follow');updateRun();syncSignalButtons('auto');syncDestinationSelect(world.destination);
  setEmergency(false);
  $('events').replaceChildren(Object.assign(document.createElement('li'),{textContent:'Chưa có sự kiện. Chọn đích đến để bắt đầu.'}));
  $('route-info').textContent='Đã đặt lại. Chọn điểm đến rồi bắt đầu hành trình.';
};
$('time-scale').onchange=event=>{timeScale=Number(event.target.value);};
$('adas-sound').onchange=event=>{adasSoundEnabled=event.target.checked;if(adasSoundEnabled)unlockAudio();};
$('emergency').onclick=()=>setEmergency(true);
const fullscreenButton=$('scene-fullscreen');
function setSceneFullscreen(active){
  document.body.classList.toggle('scene-fullscreen',active);
  fullscreenButton.setAttribute('aria-pressed',String(active));
  fullscreenButton.textContent=active?'Thoát toàn màn hình cảnh':'Toàn màn hình cảnh ';
  if(active){const key=document.createElement('kbd');key.textContent='F';fullscreenButton.append(key);}
  resize();
}
fullscreenButton.onclick=()=>setSceneFullscreen(!document.body.classList.contains('scene-fullscreen'));
document.addEventListener('keydown',event=>{
  if(event.key.toLowerCase()==='f'&&!event.repeat&&!event.target.matches('input,select,textarea')){
    event.preventDefault();setSceneFullscreen(!document.body.classList.contains('scene-fullscreen'));return;
  }
  if(event.key!=='Escape'||event.repeat)return;
  if(document.body.classList.contains('scene-fullscreen')){event.preventDefault();setSceneFullscreen(false);return;}
  event.preventDefault();setEmergency(true);
});
function syncSignalButtons(value){document.querySelectorAll('[data-signal]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.signal===value)));}
document.querySelectorAll('[data-signal]').forEach(b=>b.onclick=()=>{world.signal=b.dataset.signal;syncSignalButtons(world.signal);});
document.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{C.scenario(world,b.dataset.scenario);stoppedByUser=false;setEmergency(false);vehicles.forEach(group=>group.visible=false);drawRoute();syncDestinationSelect(world.destination);setView('follow');updateRun();syncSignalButtons(world.signal);$('route-info').textContent='Tình huống kiểm tra: xe sẽ cảnh báo, giảm tốc và dừng trước nguy cơ.';});
$('clear-obstacle').onclick=()=>{world.obstacle=null;world.running=true;stoppedByUser=false;setEmergency(false);};
const pad=v=>String(Math.floor(v)).padStart(2,'0');
function updateHUD(){
  const e=world.ego,reason=stoppedByUser?'ready':e.reason,[title,detail]=reasons[reason]||reasons.ready;
  const guidance=C.guidance(world),action=world.emergency?{...guidance,title:'Dừng khẩn cấp',level:'danger'}:guidance;
  const scenarioName=kind=>({lead_brake:'Xe phía trước phanh gấp',cutin:'Xe máy cắt ngang đầu xe',weave:'Xe máy luồn lách phía trước',blind:'Đổi làn khi xe máy ở điểm mù',squeeze:'Xe máy vượt khe hẹp giữa hai ô tô',oncoming_edge:'Xe máy chạy ngược chiều, lấn sang làn khác',overtake:'Xe máy vượt ô tô từ phía sau',left_edge:'Xe máy lấn làn, chạy sát lề trái',reckless:'Xe máy vượt ẩu, luồn lách nhanh',side_by_side:'Hai xe máy chạy hàng hai'}[kind]||kind);
  const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
  document.querySelectorAll('[data-command]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.command===world.command)));
  $('speed').textContent=Math.round(Math.abs(e.v)*3.6);$('remaining').textContent=`${Math.max(0,Math.ceil(e.path.length-e.s))} m`;
  $('clock').textContent=`${pad(world.t/60)}:${pad(world.t%60)}`;
  const assist=world.adas;
  if(assist){
    const slowing=Number.isFinite(assist.gap)&&assist.accTarget<world.limit-.15;
    $('acc-status').textContent=world.adasMode==='off'?'ADAS tắt':slowing
      ?`ACC giảm còn ${Math.round(assist.accTarget*3.6)} km/h · xe trước ${Math.max(0,Math.round(assist.gap))} m`
      :`ACC ${Math.round(assist.accTarget*3.6)} km/h`;
    const disabled=world.adasMode==='off';
    const setBadge=(id,stateId,level,label)=>{
      const badge=$(id);badge.dataset.level=level;text(stateId,label);
      badge.setAttribute('aria-label',`${badge.querySelector('small').textContent}: ${label}`);
    };
    const fcwLevel=!disabled&&assist.fcw?(assist.aeb>0?'intervention':'warning'):'normal';
    const aebLevel=!disabled&&assist.aeb===2?'intervention':!disabled&&assist.aeb===1?'warning':'normal';
    const blindLevel=active=>!disabled&&active?(world.laneChangeBlocked?'intervention':'warning'):'normal';
    const ttcLevel=!Number.isFinite(assist.ttc)||disabled?'normal':assist.aeb===2?'intervention':assist.fcw?'warning':'normal';
    setBadge('fcw-status','fcw-state',fcwLevel,disabled?'Tắt':fcwLevel==='intervention'?'Nguy hiểm':fcwLevel==='warning'?'Cảnh báo':'Bình thường');
    setBadge('aeb-status','aeb-state',aebLevel,disabled?'Tắt':aebLevel==='intervention'?'Đang phanh':aebLevel==='warning'?'Chuẩn bị':'Bình thường');
    setBadge('blind-left-status','blind-left-state',blindLevel(assist.blindLeft),disabled?'Tắt':assist.blindLeft?(world.laneChangeBlocked?'Chặn đổi làn':'Có xe'):'An toàn');
    setBadge('blind-right-status','blind-right-state',blindLevel(assist.blindRight),disabled?'Tắt':assist.blindRight?(world.laneChangeBlocked?'Chặn đổi làn':'Có xe'):'An toàn');
    setBadge('ttc-status','ttc-value',ttcLevel,disabled||!Number.isFinite(assist.ttc)?'—':`${assist.ttc.toFixed(1)} giây`);
    if(adasSoundEnabled){
      if(fcwLevel!=='normal'&&lastFCWLevel==='normal')collisionAudio.playADAS(fcwLevel);
      if(aebLevel!=='normal'&&lastAEBLevel==='normal')collisionAudio.playADAS(aebLevel);
    }
    lastFCWLevel=fcwLevel;lastAEBLevel=aebLevel;
  }
  $('emergency').dataset.active=String(world.emergency);$('emergency').setAttribute('aria-pressed',String(world.emergency));
  if(!failures.length)$('asset-status').textContent=`${loaded} model · ${world.traffic.filter(vehicle=>!vehicle.waitingSpawn).length} xe trong thành phố`;
  $('alert').dataset.level=stoppedByUser?'normal':action.level;text('alert-title',stoppedByUser?'Đã tạm dừng mô phỏng':e.reason==='ready'?title:action.title);text('alert-detail',detail);$('decision').textContent=action.title;
  const phase=C.phase(world);
  if(world.signal==='auto'){
    const cycle=((world.t%28)+28)%28;
    const signalInfo=cycle<10?['Bắc–Nam xanh',10-cycle]:cycle<11?['Bắc–Nam vàng',11-cycle]:cycle<14?['Tất cả đỏ',14-cycle]:cycle<24?['Đông–Tây xanh',24-cycle]:cycle<25?['Đông–Tây vàng',25-cycle]:['Tất cả đỏ',28-cycle];
    $('phase').textContent=`${signalInfo[0]} · ${Math.max(1,Math.ceil(signalInfo[1]))} giây`;
  }else $('phase').textContent='Điều khiển tay';
  const signalColor=axis=>phase===axis?'#86c8ad':phase===`${axis}-yellow`?'#efbf69':'#e16b61';
  $('ns-light').style.background=signalColor('ns');$('ew-light').style.background=signalColor('ew');
  if(!world.pendingDestination)$('route-info').textContent=`${e.ids.length} giao lộ · ${Math.ceil(e.path.length)} m · Tránh 2 đoạn đường bị đóng.`;
  if(world.events.length)$('events').replaceChildren(...world.events.slice(0,6).map(item=>{const li=document.createElement('li'),time=document.createElement('time');time.textContent=`${pad(item.t/60)}:${pad(item.t%60)}`;li.append(time,(item.text.startsWith('random-')?`${scenarioName(item.text.slice(7))}`:reasons[item.text]?.[0]||'Bắt đầu tình huống kiểm tra'));return li;}));
  if(e.arrived)updateRun();
}
function renderWorld(dt,alpha){
  if(mapTraffic.length!==world.traffic.length)buildMap();
  const visible=new Set();for(const e of [world.ego,...world.traffic,...(world.obstacle?[world.obstacle]:[])]){if(e.waitingSpawn)continue;syncVehicle(e,dt,alpha);visible.add(e.id);}vehicles.forEach((group,id)=>{if(!visible.has(id))group.visible=false;});
  const e=world.ego,body=vehicles.get('ego'),heading=body.rotation.y;
  const visual={x:body.position.x,z:body.position.z,dx:Math.sin(heading),dz:Math.cos(heading)};
  ring.position.set(visual.x,.36,visual.z);ring.visible=e.adasEquipped;ring.material.color.set(e.severity==='danger'?'#f06d60':e.severity==='warning'?'#efbf69':'#86c8ad');
  dangerDisc.position.set(visual.x,.36,visual.z);dangerDisc.visible=e.adasEquipped&&e.severity==='danger';
  const assist=world.adas,proximityActive=e.adasEquipped&&world.adasMode!=='off'&&assist&&Number.isFinite(assist.gap)&&assist.accTarget<world.limit-.15;
  const waveColor=assist?.aeb>0?'#f06d60':assist?.fcw?'#ef8d69':'#efbf69';
  for(const wave of proximityWaves){
    wave.position.x=visual.x;wave.position.z=visual.z;wave.material.color.set(waveColor);wave.visible=proximityActive;
    if(!proximityActive)continue;
    const phase=reducedMotion.matches ? 0.5 : (world.t*.75+wave.userData.phase)%1;
    const scale=1+phase*2.35;wave.scale.setScalar(scale);wave.material.opacity=reducedMotion.matches ? 0.42 : .62*(1-phase);
  }
  trainGroup.position.set(world.train.pos,0,C.RAIL_Z);
  for(const light of lights){const phase=C.phase(world);light.lens.material.color.set(phase===light.axis?'#75e4a5':phase===`${light.axis}-yellow`?'#efbf69':'#ed6b5e');}
  for(const gate of gates){const risk=C.railRisk(world,gate);gate.arm.rotation.z=risk?0:-gate.side*Math.PI/2;gate.lamp.material.color.set(risk?'#f06b58':'#766353');}
  mapEgo.setAttribute('cx',e.x);mapEgo.setAttribute('cy',e.z);mapTrain.setAttribute('x',world.train.pos-6);mapTrain.setAttribute('y',C.RAIL_Z-2);
  mapTraffic.forEach((dot,index)=>{const vehicle=world.traffic[index];dot.style.display=vehicle&&!vehicle.waitingSpawn?'':'none';if(vehicle){dot.setAttribute('cx',vehicle.x);dot.setAttribute('cy',vehicle.z);}});
  if(view==='follow'||view==='driver'){
    const target=new THREE.Vector3(visual.x,1,visual.z),delta=target.clone().sub(controls.target);
    if(view==='follow'){camera.position.add(delta);controls.target.copy(target);}
    else{
      const desired=new THREE.Vector3(visual.x-visual.dx*15+visual.dz*2,8,visual.z-visual.dz*15-visual.dx*2);
      camera.position.lerp(desired,1-Math.exp(-dt/.18));
      target.set(visual.x+visual.dx*8,1,visual.z+visual.dz*8);
      controls.target.lerp(target,1-Math.exp(-dt/.12));
    }
  }
  controls.update();keepVehicleVisible(visual);renderer.render(scene,camera);
}
function resize(){const host=$('scene');renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe($('scene'));resize();drawRoute();syncDestinationSelect(world.destination);setView(view);
$('loading').hidden=true;$('asset-status').textContent=failures.length?`${loaded-failures.length}/${assets.length} model · Có model dự phòng`:`${loaded} model cục bộ · Sẵn sàng`;
renderer.compile(scene,camera);
window.cityReady=true;window.cityDebug={renderer,scene,camera,assets:templates,vehicles,failures,setView,chooseDestination,drawRoute,updateHUD,collisionAudio};
let last=performance.now(),accumulator=0,lastHUD=0,lastPath=world.ego.path;
function animate(now){requestAnimationFrame(animate);const elapsed=Math.min((now-last)/1000,.1);last=now;
  if(world.running){accumulator+=elapsed*timeScale;while(accumulator>=1/60){
    renderHistory.clear();for(const e of [world.ego,...world.traffic])renderHistory.set(e.id,{agent:e,path:e.path,s:e.s});
    C.step(world,1/60);accumulator-=1/60;
    updateCollisionAudio();
  }}
  else accumulator=0;
  if(lastPath!==world.ego.path){lastPath=world.ego.path;drawRoute();}
  if(now-lastHUD>100){updateHUD();lastHUD=now;}
  renderWorld(elapsed,accumulator/(1/60));
}
requestAnimationFrame(animate);
