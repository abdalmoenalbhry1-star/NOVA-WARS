import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x75b9d1);
scene.fog = new THREE.Fog(0x75b9d1, 35, 85);

const camera = new THREE.PerspectiveCamera(
  38, window.innerWidth / window.innerHeight, 0.1, 150
);

camera.position.set(17, 22, 25);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "low-power"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.body.appendChild(renderer.domElement);

// LIGHTING — REALISTIC MOBILE
const hemi = new THREE.HemisphereLight(
  0xdcecff,
  0x34452c,
  1.65
);
scene.add(hemi);

const sun = new THREE.DirectionalLight(
  0xffe6bd,
  3.0
);

sun.position.set(-18, 30, 14);
sun.castShadow = true;

sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -28;
sun.shadow.camera.right = 28;
sun.shadow.camera.top = 28;
sun.shadow.camera.bottom = -28;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 80;

sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;

scene.add(sun);

// Soft fill light يمنع المناطق الداكنة جدًا
const fill = new THREE.DirectionalLight(
  0x9fc8ff,
  0.45
);
fill.position.set(12, 12, -18);
scene.add(fill);

// ألوان وإضاءة أقرب لعرض ألعاب 3D
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

// MATERIALS
const mat = (color, roughness = 1) =>
  new THREE.MeshStandardMaterial({ color, roughness });

const grass = mat(0x668d43);
const darkGrass = mat(0x456d37);
const sand = mat(0xd7bd83);
const stone = mat(0x92958d);
const wallMat = mat(0xc5b99c);
const roofMat = mat(0x874c38);
const wood = mat(0x775033);
const blue = mat(0x287bd0);
const red = mat(0xb83c36);
const metal = mat(0x596c73);
const tankGreen = mat(0x536d43);

// SEA
const sea = new THREE.Mesh(
  new THREE.PlaneGeometry(120, 120),
  new THREE.MeshStandardMaterial({
    color: 0x287eaa,
    roughness: 0.35,
    metalness: 0.12
  })
);
sea.rotation.x = -Math.PI / 2;
sea.position.y = -0.5;
scene.add(sea);

// ISLAND SHAPE
const points = [
  [-12,-5],[-10,-10],[-5,-12],[0,-11],
  [5,-12],[10,-8],[12,-3],[11,3],
  [12,7],[7,11],[2,12],[-4,11],
  [-9,9],[-12,4],[-13,0]
];

const shape = new THREE.Shape();
shape.moveTo(points[0][0], points[0][1]);

for (let i = 1; i < points.length; i++) {
  shape.lineTo(points[i][0], points[i][1]);
}
shape.closePath();

function islandLayer(depth, material, y) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.35,
    bevelThickness: 0.3
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

islandLayer(0.7, sand, -0.15);
islandLayer(0.25, grass, 0.25);

// HILLS
function hill(x, z, sx, sy, sz) {
  const m = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1, 1),
    darkGrass
  );
  m.position.set(x, 0.35, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
}

hill(-7, -6, 3.5, 1.2, 2.5);
hill(7, -7, 2.8, 1.0, 2.1);
hill(-8, 6, 2.5, 0.9, 2);

// PATH
const path = new THREE.Mesh(
  new THREE.BoxGeometry(2.0, 0.035, 13),
  mat(0xbba477)
);
path.position.set(0, 0.43, 1);
scene.add(path);

// BUILDING HELPERS
function box(w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function roof(x, y, z, size = 1.5) {
  const r = new THREE.Mesh(
    new THREE.ConeGeometry(size, 1.1, 4),
    roofMat
  );
  r.position.set(x, y, z);
  r.rotation.y = Math.PI / 4;
  r.castShadow = true;
  scene.add(r);
}

function tower(x, z) {
  box(1.3, 2.7, 1.3, wallMat, x, 1.35, z);
  roof(x, 3.1, z, 1.05);
  box(1.45, 0.25, 1.45, stone, x, 2.6, z);
}

// CASTLE
box(5.5, 2.3, 4.5, wallMat, -5, 1.25, -2);
box(1.2, 2.0, 1.2, wallMat, -5, 3.2, -2);
roof(-5, 4.4, -2, 1.1);

tower(-7.3, -3.5);
tower(-2.7, -3.5);
tower(-7.3, -0.5);
tower(-2.7, -0.5);

box(1.5, 1.8, 0.2, wood, -5, 1.1, 0.35);

// BARRACKS
box(3.2, 1.8, 2.8, wallMat, 4, 1.2, -5);
roof(4, 2.6, -5, 2.1);
box(1.0, 0.9, 0.12, wood, 4, 0.9, -3.56);

// FACTORY
box(3.5, 2.0, 3, stone, 5, 1.3, 4);
box(3.8, 0.35, 3.3, metal, 5, 2.45, 4);
box(0.7, 2.5, 0.7, metal, 6, 3.5, 4);
box(0.5, 0.4, 0.5, mat(0x555d61), 6, 4.9, 4);

// WATCHTOWER
box(1.0, 3.3, 1.0, wood, 9, 2.0, -1);
box(1.8, 0.3, 1.8, wallMat, 9, 3.7, -1);
roof(9, 4.5, -1, 1.3);

// TREES
function tree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.2, 1.0, 5),
    wood
  );
  trunk.position.set(x, 0.9 * scale, z);
  trunk.scale.setScalar(scale);
  trunk.castShadow = true;
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(0.9, 2.2, 6),
    darkGrass
  );
  leaves.position.set(x, 2.0 * scale, z);
  leaves.scale.setScalar(scale);
  leaves.castShadow = true;
  scene.add(leaves);
}

[
  [-10,-3],[-10,1],[-9,5],[-6,8],
  [-3,9],[1,9],[8,7],[10,4],
  [10,1],[8,-9],[5,-10],[-8,-9]
].forEach((p, i) => tree(p[0], p[1], 0.75 + (i % 3) * 0.12));

// ROCKS
for (let i = 0; i < 13; i++) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.45, 0),
    stone
  );
  const a = i * 2.4;
  rock.position.set(Math.sin(a) * 10, 0.65, Math.cos(a) * 9);
  rock.scale.set(1.4, 0.8, 1);
  rock.castShadow = true;
  scene.add(rock);
}

// SOLDIERS
function soldier(x, z, color) {
  const uniform = mat(color);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.3, 0.8, 6),
    uniform
  );
  body.position.set(x, 0.9, z);
  body.castShadow = true;
  scene.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 6),
    mat(0xd2a77e)
  );
  head.position.set(x, 1.45, z);
  scene.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    uniform
  );
  helmet.position.set(x, 1.58, z);
  scene.add(helmet);
}

soldier(-1, 3, blue);
soldier(0, 4, blue);
soldier(1, 3.5, blue);
soldier(2, 5, blue);
soldier(7, 0, red);
soldier(8, 1, red);
soldier(7, 2, red);

// TANK
function tank(x, z, color) {
  const body = box(2.0, 0.65, 1.35, color, x, 0.8, z);
  const turret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.65, 0.45, 8),
    color
  );
  turret.position.set(x, 1.3, z);
  scene.add(turret);

  box(1.4, 0.16, 0.16, metal, x, 1.35, z - 0.9);

  for (const side of [-1, 1]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.25, 8),
      metal
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x + side * 0.95, 0.7, z);
    scene.add(wheel);
  }
  body.rotation.y = -0.15;
}

tank(-1, 7, tankGreen);
tank(5, 7, red);

// CAMERA CONTROLS
let targetX = 0;
let targetZ = 0;
let zoom = 1;
let start = null;
let pinchDistance = 0;

function updateCamera() {
  const distance = 31 / zoom;
  camera.position.set(
    targetX + distance * 0.65,
    distance * 0.75,
    targetZ + distance * 0.8
  );
  camera.lookAt(targetX, 0, targetZ);
}

function pointerDistance(a, b) {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

const pointers = new Map();

renderer.domElement.addEventListener("pointerdown", e => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  start = { x: e.clientX, y: e.clientY };
  renderer.domElement.setPointerCapture(e.pointerId);

  if (pointers.size === 2) {
    const values = [...pointers.values()];
    pinchDistance = Math.hypot(
      values[0].x - values[1].x,
      values[0].y - values[1].y
    );
  }
});

renderer.domElement.addEventListener("pointermove", e => {
  if (!pointers.has(e.pointerId)) return;

  const old = pointers.get(e.pointerId);
  const dx = e.clientX - old.x;
  const dy = e.clientY - old.y;

  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 2) {
    const values = [...pointers.values()];
    const d = Math.hypot(
      values[0].x - values[1].x,
      values[0].y - values[1].y
    );
    if (pinchDistance) zoom = THREE.MathUtils.clamp(
      zoom * d / pinchDistance, 0.65, 1.8
    );
    pinchDistance = d;
  } else {
    targetX -= dx * 0.035 / zoom;
    targetZ -= dy * 0.035 / zoom;
    targetX = THREE.MathUtils.clamp(targetX, -9, 9);
    targetZ = THREE.MathUtils.clamp(targetZ, -8, 8);
  }

  updateCamera();
});

function pointerUp(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchDistance = 0;
  if (!pointers.size) start = null;
}

renderer.domElement.addEventListener("pointerup", pointerUp);
renderer.domElement.addEventListener("pointercancel", pointerUp);

renderer.domElement.addEventListener("wheel", e => {
  zoom = THREE.MathUtils.clamp(
    zoom * (e.deltaY > 0 ? 0.9 : 1.1), 0.65, 1.8
  );
  updateCamera();
});

document.getElementById("reset-camera").onclick = () => {
  targetX = 0;
  targetZ = 0;
  zoom = 1;
  updateCamera();
};

updateCamera();

// ANIMATION
function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
});

document.getElementById("loading").classList.add("hidden");
animate();
