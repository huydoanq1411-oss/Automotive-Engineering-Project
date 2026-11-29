import * as THREE from 'three';
import { GLTFLoader } from '../../assets/vendor/three/GLTFLoader.js';
import { OrbitControls } from '../../assets/vendor/three/OrbitControls.js';

const host = document.getElementById('three-scene');
// One scene unit equals one simulation metre for roads, vehicle sizes and gaps.
const roadWidth = ROAD.w;
const worldX = x => x - roadWidth / 2;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x20282d);

const camera = new THREE.PerspectiveCamera(50, 1, .1, 180);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute('aria-label', 'Khung 3D: kéo để xoay, lăn chuột để phóng to hoặc thu nhỏ');
renderer.domElement.setAttribute('aria-describedby', 'camera-help');

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = .12;
controls.minDistance = 5;
controls.maxDistance = 65;
controls.minPolarAngle = .01;
controls.maxPolarAngle = Math.PI / 2 - .08;
controls.screenSpacePanning = false;
let egoX = worldX(ROAD.lanes[1]);
let followCar = true;
const presets = {
  angle: { offset: [13, 15, 19], targetZ: -5 },
  top: { offset: [0, 30, .01], targetZ: -5 },
  rear: { offset: [0, 5, 12], targetZ: -5 },
  side: { offset: [20, 8, 2], targetZ: -3 }
};
function selectView(name) {
  const preset = presets[name];
  if (!preset) return;
  // Clear residual damping before applying an exact preset.
  controls.reset();
  controls.target.set(followCar ? egoX : 0, .5, preset.targetZ);
  camera.position.copy(controls.target).add(new THREE.Vector3(...preset.offset));
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  controls.update();
  document.querySelectorAll('[data-view]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.view === name));
  });
}
controls.addEventListener('start', () => {
  document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', 'false'));
});
document.querySelectorAll('[data-view]').forEach(button => {
  button.addEventListener('click', () => selectView(button.dataset.view));
});
document.getElementById('follow-car').addEventListener('change', event => { followCar = event.target.checked; });
document.getElementById('reset-view').addEventListener('click', () => selectView('angle'));
function zoomCamera(factor) {
  const offset = camera.position.clone().sub(controls.target);
  offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
  camera.position.copy(controls.target).add(offset);
  controls.update();
}
document.getElementById('zoom-in').addEventListener('click', () => zoomCamera(.8));
document.getElementById('zoom-out').addEventListener('click', () => zoomCamera(1.25));
selectView('angle');
controls.saveState();

scene.add(new THREE.HemisphereLight(0xd8f4ff, 0x182226, 2.1));
const sun = new THREE.DirectionalLight(0xffffff, 3.2);
sun.position.set(-5, 16, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -8; sun.shadow.camera.right = 8;
sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
scene.add(sun);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(roadWidth, 240),
  new THREE.MeshStandardMaterial({ color: 0x555e66, roughness: .86 })
);
road.rotation.x = -Math.PI / 2;
road.receiveShadow = true;
scene.add(road);

const shoulderMaterial = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 1 });
for (const x of [-roadWidth / 2 - .35, roadWidth / 2 + .35]) {
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(.7, .04, 240), shoulderMaterial);
  shoulder.position.set(x, .02, 0);
  shoulder.receiveShadow = true;
  scene.add(shoulder);
}

const laneMarks = [];
const markMaterial = new THREE.MeshStandardMaterial({ color: 0xf1f2df, emissive: 0x282d22, emissiveIntensity: .2 });
for (let z = -120; z < 120; z += 2.25) {
  const mark = new THREE.Mesh(new THREE.BoxGeometry(.1, .045, 1.15), markMaterial);
  mark.position.set(0, .045, z);
  laneMarks.push(mark);
  scene.add(mark);
}

const vehicleGroups = new Map();
const templates = new Map();
const loader = new GLTFLoader();
// Keep the simulation usable with simple vehicles while the models load.
for (const [kind, path] of Object.entries({
  ego: 'assets/models/sedan-sports.glb',
  car: 'assets/models/sedan.glb',
  moto: 'assets/models/motorcycle.glb'
})) {
  loader.load(path, ({ scene: model }) => {
    model.rotation.y = Math.PI;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const wrapper = new THREE.Group();
    const width = kind === 'moto' ? .7 : 1.8;
    const length = kind === 'moto' ? 1.9 : 4.5;
    model.position.set(-center.x, -bounds.min.y, -center.z);
    wrapper.add(model);
    wrapper.scale.set(width / size.x, length / size.z, length / size.z);
    model.traverse((node) => {
      if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
    });
    templates.set(kind, wrapper);
    // Rebuild visible instances with the newly loaded asset on the next frame.
    for (const group of vehicleGroups.values()) group.removeFromParent();
    vehicleGroups.clear();
  }, undefined, (error) => console.error(`Không tải được ${path}`, error));
}
const colors = { ego: 0x20b878, car: 0x287bc2, moto: 0xe88b18 };
const box = (geometry, material, parent, position) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

function createCar(color, ego) {
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({ color, metalness: .18, roughness: .32 });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x8ed2dc, metalness: .25, roughness: .16, transparent: true, opacity: .9 });
  box(new THREE.BoxGeometry(1.8, .55, 3.5), bodyMaterial, group, new THREE.Vector3(0, .45, 0));
  box(new THREE.BoxGeometry(1.25, .35, 1.45), glassMaterial, group, new THREE.Vector3(0, .83, -.1));
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x11161a, roughness: .9 });
  for (const x of [-.96, .96]) for (const z of [-1.1, 1.1]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .16, 16), wheelMaterial);
    wheel.rotation.z = Math.PI / 2; wheel.position.set(x, .28, z); wheel.castShadow = true; group.add(wheel);
  }
  const lampMaterial = new THREE.MeshStandardMaterial({ color: ego ? 0xff5549 : 0xff3c36, emissive: 0xff220f, emissiveIntensity: .7 });
  box(new THREE.BoxGeometry(.28, .12, .08), lampMaterial, group, new THREE.Vector3(-.55, .62, 1.76));
  box(new THREE.BoxGeometry(.28, .12, .08), lampMaterial, group, new THREE.Vector3(.55, .62, 1.76));
  return group;
}

function createMoto(color) {
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({ color, metalness: .2, roughness: .3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x13191d, roughness: .8 });
  for (const z of [-.62, .62]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .11, 16), dark);
    wheel.rotation.z = Math.PI / 2; wheel.position.set(0, .25, z); wheel.castShadow = true; group.add(wheel);
  }
  box(new THREE.CylinderGeometry(.13, .18, 1.15, 12), bodyMaterial, group, new THREE.Vector3(0, .5, 0)).rotation.x = Math.PI / 2;
  box(new THREE.SphereGeometry(.23, 16, 10), dark, group, new THREE.Vector3(0, .88, -.18));
  const lamp = new THREE.MeshStandardMaterial({ color: 0xffd36c, emissive: 0xff9d27, emissiveIntensity: 1 });
  box(new THREE.SphereGeometry(.09, 12, 8), lamp, group, new THREE.Vector3(0, .55, -.68));
  return group;
}

function updateSize() {
  const width = host.clientWidth || 360, height = host.clientHeight || 720;
  camera.aspect = width / height;
  camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
}

function drawVehicle(o, index, S) {
  let group = vehicleGroups.get(index);
  if (!group || group.userData.type !== o.type) {
    group?.removeFromParent();
    const kind = index === 'ego' ? 'ego' : o.type === 'moto' ? 'moto' : 'car';
    group = new THREE.Group();
    const vehicle = templates.get(kind)?.clone(true) || (o.type === 'moto' ? createMoto(colors.moto) : createCar(index === 'ego' ? colors.ego : colors.car, index === 'ego'));
    // Match the visible footprint to the dimensions used by collision detection,
    // including the temporary geometry shown before a GLB finishes loading.
    const bounds = new THREE.Box3().setFromObject(vehicle);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const fitted = new THREE.Group();
    vehicle.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z));
    fitted.add(vehicle);
    fitted.scale.set(o.w / size.x, o.l / size.z, o.l / size.z);
    group.add(fitted);
    if (index === 'ego') {
      const marker = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.28, 48), new THREE.MeshBasicMaterial({ color: colors.ego, side: THREE.DoubleSide }));
      marker.rotation.x = -Math.PI / 2;
      marker.position.y = .06;
      group.add(marker);
      group.userData.marker = marker;
    }
    group.userData.type = o.type;
    vehicleGroups.set(index, group);
    scene.add(group);
  }
  group.visible = true;
  group.position.set(worldX(o.x), 0, -(o.y - S.ego.y));
  group.rotation.y = Math.atan2(-o.vx, o.v);
  group.userData.marker?.material.color.setHex(S.adas.aeb ? 0xd8443c : S.adas.fcw ? 0xffc857 : colors.ego);
  group.userData.baseColor = index === 'ego' && S.adas.aeb ? 0xd8443c : null;
}

window.drawThreeSimulation = (S) => {
  const nextX = worldX(S.ego.x);
  if (followCar) {
    camera.position.x += nextX - egoX;
    controls.target.x += nextX - egoX;
  }
  egoX = nextX;
  const active = new Set(['ego']);
  drawVehicle(S.ego, 'ego', S);
  S.others.forEach((o, index) => { const id = `vehicle-${index}`; active.add(id); drawVehicle(o, id, S); });
  for (const [id, group] of vehicleGroups) group.visible = active.has(id);
  const dashOffset = S.ego.y % 2.25;
  laneMarks.forEach((mark, index) => { mark.position.z = ((index * 2.25 + dashOffset) % 240) - 120; });
};

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener('resize', updateSize);
new ResizeObserver(updateSize).observe(host);
updateSize();
animate();

export { camera, controls, scene };
