import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const host = document.getElementById("canvasHost");
const bloomPhaseEl = document.getElementById("bloomPhase");
const bloomTitleEl = document.getElementById("bloomTitle");
const hintPillEl = document.getElementById("hintPill");

const CYCLE_DURATION = 10.0; // 10s nở lại 1 lần
const BASE_TARGET = new THREE.Vector3(0, 0.08, 0);
const BASE_CAM_OFFSET = new THREE.Vector3(0.35, 1.55, 6.85);

function getResponsiveFraming() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(h, 1);
  const isPortrait = aspect < 1.0;

  const fov = isPortrait
    ? lerp(46, 38, smoothstep(0.42, 1.0, aspect))
    : 38;

  const distScale = isPortrait
    ? clamp(1.02 / Math.pow(Math.max(aspect, 0.42), 0.58), 1.0, 1.55)
    : 1.0;

  const target = BASE_TARGET.clone();
  if (isPortrait) {
    target.y = -0.02;
  }

  const camOffset = BASE_CAM_OFFSET.clone().multiplyScalar(distScale);
  const singleDist = isPortrait ? 2.15 : 1.75;

  return { aspect, fov, distScale, target, camOffset, singleDist };
}

// ---------------------------------------------------------------------------
// 1. Renderer, Scene, Camera, Environment
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070408, 0.048);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.42;

const initialView = getResponsiveFraming();
const camera = new THREE.PerspectiveCamera(
  initialView.fov,
  initialView.aspect,
  0.1,
  60
);
camera.position.copy(initialView.target).add(initialView.camOffset);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.target.copy(initialView.target);
controls.minDistance = 1.2;
controls.maxDistance = 12.5;
controls.maxPolarAngle = Math.PI * 0.74;
controls.minPolarAngle = 0.16;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.72;

// ---------------------------------------------------------------------------
// 2. Cinematic Studio Lighting
// ---------------------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0xffe4ec, 0x160a10, 0.72);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff1e6, 2.5);
keyLight.position.set(-3.2, 5.2, 3.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
const shadowBound = 3.4;
keyLight.shadow.camera.left = -shadowBound;
keyLight.shadow.camera.right = shadowBound;
keyLight.shadow.camera.top = shadowBound;
keyLight.shadow.camera.bottom = -shadowBound;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

// Rose-tinted rim backlight to illuminate velvet petal edges & red silk bow
const rimLight = new THREE.SpotLight(0xff6b8b, 44, 18, Math.PI * 0.38, 0.75, 1.5);
rimLight.position.set(2.4, 4.4, -4.0);
rimLight.target.position.set(0, 0.4, 0);
scene.add(rimLight);
scene.add(rimLight.target);

const fillLight = new THREE.DirectionalLight(0x9ab8ff, 0.68);
fillLight.position.set(4.0, 1.4, 2.5);
scene.add(fillLight);

const crownGlow = new THREE.PointLight(0xff476f, 1.35, 6.5, 1.8);
crownGlow.position.set(0, 1.3, 0.6);
scene.add(crownGlow);

// ---------------------------------------------------------------------------
// 3. Procedural Botanical Textures
// ---------------------------------------------------------------------------
function makePetalTextures(baseHex, tipHex, darkHex) {
  const size = 512;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext("2d");

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d");

  const grad = cCtx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0.0, darkHex);
  grad.addColorStop(0.24, baseHex);
  grad.addColorStop(0.78, baseHex);
  grad.addColorStop(1.0, tipHex);
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  const veinCount = 26;
  for (let i = 0; i < veinCount; i++) {
    const t = (i / (veinCount - 1)) * 2 - 1;
    const startX = size * 0.5 + t * size * 0.08;
    const endX = size * 0.5 + t * size * 0.52;
    const ctrlX = size * 0.5 + t * size * 0.24;

    cCtx.strokeStyle =
      i % 2 === 0 ? "rgba(35, 2, 12, 0.14)" : "rgba(255, 200, 212, 0.09)";
    cCtx.lineWidth = 1.2 + Math.random() * 1.1;
    cCtx.beginPath();
    cCtx.moveTo(startX, size);
    cCtx.quadraticCurveTo(ctrlX, size * 0.48, endX, 0);
    cCtx.stroke();

    bCtx.strokeStyle = i % 2 === 0 ? "rgba(180,180,180,0.32)" : "rgba(95,95,95,0.22)";
    bCtx.lineWidth = 1.4;
    bCtx.beginPath();
    bCtx.moveTo(startX, size);
    bCtx.quadraticCurveTo(ctrlX, size * 0.48, endX, 0);
    bCtx.stroke();
  }

  const imgData = cCtx.getImageData(0, 0, size, size);
  const dArr = imgData.data;
  for (let i = 0; i < dArr.length; i += 4) {
    const n = (Math.random() - 0.5) * 9;
    dArr[i] = Math.min(255, Math.max(0, dArr[i] + n));
    dArr[i + 1] = Math.min(255, Math.max(0, dArr[i + 1] + n * 0.5));
    dArr[i + 2] = Math.min(255, Math.max(0, dArr[i + 2] + n * 0.6));
  }
  cCtx.putImageData(imgData, 0, 0);

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

function makeLeafTextures() {
  const size = 512;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext("2d");

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d");

  const grad = cCtx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, "#153d21");
  grad.addColorStop(0.5, "#1f5a2f");
  grad.addColorStop(1, "#2f773f");
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#7a7a7a";
  bCtx.fillRect(0, 0, size, size);

  cCtx.strokeStyle = "#4fa35f";
  cCtx.lineWidth = 4;
  cCtx.beginPath();
  cCtx.moveTo(size * 0.5, size);
  cCtx.lineTo(size * 0.5, size * 0.04);
  cCtx.stroke();

  bCtx.strokeStyle = "#e0e0e0";
  bCtx.lineWidth = 5;
  bCtx.beginPath();
  bCtx.moveTo(size * 0.5, size);
  bCtx.lineTo(size * 0.5, size * 0.04);
  bCtx.stroke();

  for (let i = 1; i <= 11; i++) {
    const y = size * (1 - i / 12.5);
    const span = size * 0.44 * Math.sin((i / 12) * Math.PI);
    for (const dir of [-1, 1]) {
      cCtx.strokeStyle = "rgba(110, 190, 120, 0.25)";
      cCtx.lineWidth = 1.6;
      cCtx.beginPath();
      cCtx.moveTo(size * 0.5, y);
      cCtx.quadraticCurveTo(
        size * 0.5 + dir * span * 0.55,
        y - size * 0.025,
        size * 0.5 + dir * span,
        y - size * 0.09
      );
      cCtx.stroke();

      bCtx.strokeStyle = "rgba(210, 210, 210, 0.35)";
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(size * 0.5, y);
      bCtx.quadraticCurveTo(
        size * 0.5 + dir * span * 0.55,
        y - size * 0.025,
        size * 0.5 + dir * span,
        y - size * 0.09
      );
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

function makeBokehTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255, 240, 244, 1)");
  g.addColorStop(0.28, "rgba(255, 190, 206, 0.65)");
  g.addColorStop(0.65, "rgba(255, 130, 160, 0.14)");
  g.addColorStop(1, "rgba(255, 100, 140, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const LEAF_TEX = makeLeafTextures();
const BOKEH_TEX = makeBokehTexture();

const PALETTES = {
  crimson: {
    tex: makePetalTextures("#9e0b28", "#e83f5b", "#38020d"),
    sheen: new THREE.Color(0xff748c),
  },
  velvet: {
    tex: makePetalTextures("#78071f", "#c92848", "#260109"),
    sheen: new THREE.Color(0xf25272),
  },
  rosePink: {
    tex: makePetalTextures("#c42d5a", "#ff88aa", "#4d0b22"),
    sheen: new THREE.Color(0xffb3c8),
  },
  coral: {
    tex: makePetalTextures("#c72638", "#ff7c7c", "#4f0711"),
    sheen: new THREE.Color(0xff9e96),
  },
  blush: {
    tex: makePetalTextures("#d1587d", "#ffd0de", "#5c172e"),
    sheen: new THREE.Color(0xffe0ea),
  },
};

const leafMaterial = new THREE.MeshPhysicalMaterial({
  map: LEAF_TEX.map,
  bumpMap: LEAF_TEX.bumpMap,
  bumpScale: 0.015,
  roughness: 0.36,
  metalness: 0.02,
  clearcoat: 0.32,
  clearcoatRoughness: 0.28,
  side: THREE.DoubleSide,
});

const stemMaterial = new THREE.MeshStandardMaterial({
  color: 0x1e562b,
  roughness: 0.58,
  metalness: 0.02,
});

const dewMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  roughness: 0.04,
  metalness: 0.0,
  transmission: 0.92,
  thickness: 0.08,
  ior: 1.33,
  clearcoat: 1.0,
  transparent: true,
});

// Rich crimson-red satin ribbon material with subtle silk sheen
function makeSilkBumpTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 3) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

const ribbonMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xc80e2b,
  bumpMap: makeSilkBumpTexture(),
  bumpScale: 0.006,
  roughness: 0.28,
  metalness: 0.04,
  sheen: 1.0,
  sheenRoughness: 0.26,
  sheenColor: new THREE.Color(0xff758c),
  clearcoat: 0.28,
  clearcoatRoughness: 0.22,
  side: THREE.DoubleSide,
});

function createPetalMaterial(paletteKey) {
  const pal = PALETTES[paletteKey];
  return new THREE.MeshPhysicalMaterial({
    map: pal.tex.map,
    bumpMap: pal.tex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.62,
    metalness: 0.0,
    sheen: 1.0,
    sheenRoughness: 0.42,
    sheenColor: pal.sheen,
    side: THREE.DoubleSide,
  });
}

const petalMaterials = {
  crimson: createPetalMaterial("crimson"),
  velvet: createPetalMaterial("velvet"),
  rosePink: createPetalMaterial("rosePink"),
  coral: createPetalMaterial("coral"),
  blush: createPetalMaterial("blush"),
};

// ---------------------------------------------------------------------------
// 4. Parametric 3D Rose Petal, Sepal, Leaf Geometries
// ---------------------------------------------------------------------------
function createPetalGeometry({
  width = 0.56,
  height = 0.68,
  cupDepth = 0.16,
  curlOut = 0.15,
  ruffle = 0.022,
  segsU = 18,
  segsV = 22,
} = {}) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const wProfile =
      Math.pow(Math.sin(Math.PI * Math.pow(v, 0.62)), 0.72) * (0.22 + 0.88 * Math.pow(v, 0.45));

    for (let iu = 0; iu <= segsU; iu++) {
      const u = (iu / segsU) * 2 - 1;
      const absU = Math.abs(u);

      const xRaw = u * width * 0.5 * wProfile;
      const cupAngle = u * 0.95 * (0.35 + 0.65 * Math.sin(Math.PI * v * 0.85));
      const cupRadius = width * 0.52;
      const x = Math.sin(cupAngle) * cupRadius * wProfile + xRaw * 0.18;
      const cupZ = (1 - Math.cos(cupAngle)) * cupDepth * (0.4 + 0.6 * v);

      const bellyZ = Math.sin(v * Math.PI * 0.85) * 0.065;
      const topCurl = Math.pow(Math.max(0, v - 0.58) / 0.42, 2.0) * curlOut * (1 - 0.35 * absU);
      const wave =
        Math.sin(u * Math.PI * 1.5 + v * 1.2) * ruffle * Math.pow(v, 1.5);

      const heartDip = -Math.pow(Math.max(0, v - 0.85) / 0.15, 2) * (1 - absU) * 0.024;
      const y = (v + heartDip) * height - topCurl * 0.38;
      const z = cupZ - bellyZ + topCurl + wave;

      positions.push(x, y, z);
      uvs.push(iu / segsU, v);
    }
  }

  const rowStride = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * rowStride + iu;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSepalGeometry() {
  const geo = new THREE.BufferGeometry();
  const segsU = 8;
  const segsV = 14;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const width = 0.13 * Math.sin(Math.PI * Math.pow(v, 0.55)) * (1 - v * 0.65);
    for (let iu = 0; iu <= segsU; iu++) {
      const u = (iu / segsU) * 2 - 1;
      const x = u * width;
      const y = v * 0.44;
      const z = -Math.sin(v * Math.PI * 0.9) * 0.08 + Math.pow(v, 2) * 0.12 - (1 - u * u) * 0.02;
      positions.push(x, y, z);
      uvs.push(iu / segsU, v);
    }
  }

  const row = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * row + iu;
      indices.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLeafGeometry(length = 0.86, maxWidth = 0.44) {
  const geo = new THREE.BufferGeometry();
  const segsU = 14;
  const segsV = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const serrate = 1 + 0.055 * Math.sin(v * Math.PI * 12) * Math.sin(v * Math.PI);
    const w = maxWidth * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.7)), 0.78) * serrate;

    for (let iu = 0; iu <= segsU; iu++) {
      const u = (iu / segsU) * 2 - 1;
      const x = u * w;
      const archY = Math.sin(v * Math.PI) * 0.08 - Math.pow(v, 2.2) * 0.16;
      const vFold = Math.abs(u) * 0.045 * Math.sin(v * Math.PI);
      const y = archY + vFold;
      const z = v * length;
      positions.push(x, y, z);
      uvs.push(iu / segsU, v);
    }
  }

  const row = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * row + iu;
      indices.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const PETAL_GEOS = {
  inner: createPetalGeometry({
    width: 0.40,
    height: 0.52,
    cupDepth: 0.16,
    curlOut: 0.04,
    ruffle: 0.012,
  }),
  mid: createPetalGeometry({
    width: 0.56,
    height: 0.64,
    cupDepth: 0.17,
    curlOut: 0.13,
    ruffle: 0.02,
  }),
  outer: createPetalGeometry({
    width: 0.68,
    height: 0.72,
    cupDepth: 0.14,
    curlOut: 0.24,
    ruffle: 0.028,
  }),
};

const SEPAL_GEO = createSepalGeometry();
const LEAF_GEO = createLeafGeometry();
const DEW_GEO = new THREE.SphereGeometry(0.017, 14, 14);
const THORN_GEO = new THREE.ConeGeometry(0.018, 0.068, 6);
const FALLING_PETAL_GEO = createPetalGeometry({
  width: 0.16,
  height: 0.20,
  cupDepth: 0.05,
  curlOut: 0.05,
  ruffle: 0.01,
  segsU: 10,
  segsV: 12,
});

// ---------------------------------------------------------------------------
// 5. Rose Flower Constructor (10s Looping Bloom + Clickable Meshes)
// ---------------------------------------------------------------------------
const GOLDEN_ANGLE = 2.399963229728653;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

const clickableRoseMeshes = [];

function buildRoseFlower({
  roseIndex,
  palette = "crimson",
  petalCount = 30,
  scale = 1.0,
  start = 0.3,
  duration = 3.5,
  addDew = true,
} = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const receptacle = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 12),
    stemMaterial
  );
  receptacle.scale.set(1, 1.25, 1);
  receptacle.position.y = -0.05;
  receptacle.userData.roseIndex = roseIndex;
  root.add(receptacle);
  clickableRoseMeshes.push(receptacle);

  const coreMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.26, 12),
    petalMaterials[palette]
  );
  coreMesh.position.y = 0.13;
  coreMesh.userData.roseIndex = roseIndex;
  root.add(coreMesh);
  clickableRoseMeshes.push(coreMesh);

  const sepals = [];
  for (let s = 0; s < 5; s++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = (s / 5) * Math.PI * 2 + 0.3;
    const mesh = new THREE.Mesh(SEPAL_GEO, leafMaterial);
    mesh.position.z = 0.08;
    mesh.castShadow = true;
    mesh.userData.roseIndex = roseIndex;
    pivot.add(mesh);
    root.add(pivot);
    clickableRoseMeshes.push(mesh);
    sepals.push({ pivot, closedTilt: -0.22, openTilt: 1.48 });
  }

  const petals = [];
  const mat = petalMaterials[palette];

  for (let i = 0; i < petalCount; i++) {
    const t = i / (petalCount - 1);

    const holder = new THREE.Group();
    holder.rotation.y = i * GOLDEN_ANGLE;

    const tiltGroup = new THREE.Group();
    const radialOffset = lerp(0.016, 0.165, Math.pow(t, 1.15));
    const yOffset = lerp(0.055, -0.025, t);
    tiltGroup.position.set(0, yOffset, radialOffset);

    const geo = t < 0.3 ? PETAL_GEOS.inner : t < 0.72 ? PETAL_GEOS.mid : PETAL_GEOS.outer;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.roseIndex = roseIndex;
    clickableRoseMeshes.push(mesh);

    const petalScale = lerp(0.54, 1.08, Math.pow(t, 0.75)) * (0.94 + Math.random() * 0.12);
    mesh.scale.set(petalScale, petalScale * lerp(0.95, 1.04, t), petalScale);
    mesh.rotation.z = (Math.random() - 0.5) * 0.12;
    mesh.rotation.y = (Math.random() - 0.5) * 0.14;

    if (addDew && t > 0.55 && i % 7 === 0) {
      const dew = new THREE.Mesh(DEW_GEO, dewMaterial);
      dew.position.set((Math.random() - 0.5) * 0.14, 0.46, 0.045);
      dew.scale.set(1, 0.85, 0.75);
      mesh.add(dew);
    }

    tiltGroup.add(mesh);
    holder.add(tiltGroup);
    root.add(holder);

    const closedTilt = lerp(-0.18, 0.09, t);
    const openTilt = lerp(0.16, 1.24, Math.pow(t, 0.88));
    const petalDelay = lerp(0.28, 0.0, t);

    petals.push({
      tiltGroup,
      closedTilt,
      openTilt,
      petalDelay,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function update(cycleT, globalTime, swayAngle) {
    // Bloom opens cleanly within 0..8.8s, then gently closes back to bud over 8.9..10.0s
    const openFactor = clamp((cycleT - start) / duration, 0, 1);
    const closeEnvelope = 1.0 - smoothstep(8.9, 9.95, cycleT);
    const raw = openFactor * closeEnvelope;
    const globalBloom = easeOutCubic(raw);

    for (let i = 0; i < sepals.length; i++) {
      const sp = sepals[i];
      const sb = smoothstep(0.0, 0.65, raw);
      sp.pivot.rotation.x = lerp(sp.closedTilt, sp.openTilt, easeOutCubic(sb));
    }

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const localProgress = clamp((raw - p.petalDelay) / (1 - p.petalDelay), 0, 1);
      const b = easeOutCubic(localProgress);
      const breath = Math.sin(globalTime * 1.4 + p.phase) * 0.015 * b;
      p.tiltGroup.rotation.x = lerp(p.closedTilt, p.openTilt, b) + breath;
    }

    root.rotation.z = swayAngle * 0.42;
    return globalBloom;
  }

  return { root, update };
}

// ---------------------------------------------------------------------------
// 6. Stem, Leaf & Red Bow with Long Fluttering Ribbon Tails
// ---------------------------------------------------------------------------
function buildCurvedStem(points, radiusBottom = 0.036, radiusTop = 0.024, addThorns = true) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, 1, 10, false);

  const pos = tubeGeo.attributes.position;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = lerp(radiusBottom, radiusTop, t);
    const center = curve.getPointAt(t);
    for (let j = 0; j <= 10; j++) {
      const idx = i * 11 + j;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * r, center.y + vy * r, center.z + vz * r);
    }
  }
  tubeGeo.computeVertexNormals();

  const mesh = new THREE.Mesh(tubeGeo, stemMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  if (addThorns) {
    for (const t of [0.38, 0.56, 0.74]) {
      const pt = curve.getPointAt(t);
      const thorn = new THREE.Mesh(THORN_GEO, stemMaterial);
      const angle = t * 14.0;
      thorn.position.copy(pt);
      thorn.rotation.set(0.4, angle, Math.PI * 0.42);
      thorn.translateY(0.035);
      group.add(thorn);
    }
  }

  return { group, curve };
}

function buildLeafCompound(pos, rotEuler, scale = 1.0) {
  const holder = new THREE.Group();
  holder.position.copy(pos);
  holder.rotation.copy(rotEuler);
  holder.scale.setScalar(scale);

  const mainLeaf = new THREE.Mesh(LEAF_GEO, leafMaterial);
  mainLeaf.castShadow = true;
  mainLeaf.receiveShadow = true;
  holder.add(mainLeaf);

  for (const side of [-1, 1]) {
    const sub = new THREE.Mesh(LEAF_GEO, leafMaterial);
    sub.scale.setScalar(0.56);
    sub.position.set(side * 0.06, -0.02, 0.14);
    sub.rotation.set(0.12, side * 0.95, side * -0.18);
    sub.castShadow = true;
    holder.add(sub);
  }

  return holder;
}

/**
 * Creates a closed, plump, pleated 3D satin bow loop matching a tied double-loop bow.
 */
function createPleatedBowLoopGeometry(side, {
  spanX = 0.42,
  maxHalfH = 0.175,
  pinchHalfH = 0.052,
  depthZ = 0.11,
  liftY = 0.032,
  segsPath = 34,
  segsCross = 20,
} = {}) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.025, 0.01, 0.145),
    new THREE.Vector3(side * (spanX * 0.65), liftY * 1.1, 0.145 + depthZ),
    new THREE.Vector3(side * spanX, liftY * 0.4, 0.145 + depthZ * 0.32),
    new THREE.Vector3(side * (spanX * 0.62), -liftY * 0.5, 0.09),
    new THREE.Vector3(side * 0.025, -0.015, 0.11),
  ]);

  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segsPath; i++) {
    const t = i / segsPath;
    const pt = curve.getPointAt(t);
    const tang = curve.getTangentAt(t);

    // Outward thickness normal perpendicular to tangent in XZ plane
    const nx = tang.z * side;
    const nz = -tang.x * side;
    const nLen = Math.hypot(nx, nz) || 1;
    const outX = nx / nLen;
    const outZ = nz / nLen;

    // Ribbon height pinches tightly at knot (t near 0 or 1) and flares to wide bow ear
    const flare = Math.pow(Math.sin(t * Math.PI), 0.58);
    const halfH = lerp(pinchHalfH, maxHalfH, flare);
    const thick = lerp(0.015, 0.024, flare);
    const pinchStrength = 1.0 - 0.55 * flare;

    for (let j = 0; j <= segsCross; j++) {
      const v = j / segsCross;
      const theta = v * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Gently squared-rounded bow ear top/bottom profile + 3 radiating pleats near knot
      const squareBias = sinT * (1 + 0.14 * (1 - sinT * sinT));
      const pleat = Math.sin(sinT * Math.PI * 2.5) * 0.016 * pinchStrength;
      const puff = cosT * 0.014 * flare;

      const y = pt.y + squareBias * halfH;
      const offsetOut = cosT * thick + pleat + puff;
      const x = pt.x + outX * offsetOut;
      const z = pt.z + outZ * offsetOut;

      positions.push(x, y, z);
      uvs.push(t, v);
    }
  }

  const row = segsCross + 1;
  for (let i = 0; i < segsPath; i++) {
    for (let j = 0; j < segsCross; j++) {
      const a = i * row + j;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a plump softly creased center silk knot wrap.
 */
function createSilkKnotGeometry() {
  const segsU = 22;
  const segsV = 16;
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const yn = v * 2 - 1; // -1..1
    const pinchX = 1.0 - 0.14 * (1 - yn * yn);
    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const theta = u * Math.PI * 2;
      const crease = Math.sin(yn * Math.PI * 2.2 + Math.cos(theta) * 0.8) * 0.006;

      const x = Math.sin(theta) * 0.088 * pinchX;
      const y = yn * 0.095;
      const z = Math.cos(theta) * (0.064 + crease);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * row + iu;
      indices.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a long, wide, richly pleated cascading silk tail ending in a sharp
 * diagonal pointed tip (matching the reference bow) that flutters in the breeze.
 */
function createFlutteringTail(side) {
  const segsU = 18;
  const segsV = 42;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array((segsU + 1) * (segsV + 1) * 3);
  const uvs = new Float32Array((segsU + 1) * (segsV + 1) * 2);
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    for (let iu = 0; iu <= segsU; iu++) {
      const idx = iv * (segsU + 1) + iu;
      uvs[idx * 2] = iu / segsU;
      uvs[idx * 2 + 1] = v;
    }
  }

  const row = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * row + iu;
      indices.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }

  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mesh = new THREE.Mesh(geo, ribbonMaterial);
  mesh.castShadow = true;

  function update(t) {
    const posAttr = geo.attributes.position;
    const length = 1.38;
    const phaseShift = side < 0 ? 0.0 : 1.65;

    for (let iv = 0; iv <= segsV; iv++) {
      const v = iv / segsV; // 0 = knot, 1 = sharp pointed bottom tip
      const amp = Math.pow(v, 1.35);

      const wave1 = Math.sin(t * 3.1 - v * 4.8 + phaseShift);
      const wave2 = Math.cos(t * 4.8 - v * 7.8 + phaseShift * 1.3);

      // Inner edge runs steeply down to the sharp diagonal tip;
      // Outer edge flares into cascading wavy folds then sweeps cleanly into the tip
      const xInner = side * (0.025 + 0.14 * Math.pow(v, 0.85));
      const cascadeWave =
        Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.78) *
        (1.0 + 0.14 * Math.sin(v * 11.5 - 0.6));
      const xOuter = xInner + side * (0.045 * (1 - v) + 0.30 * cascadeWave);

      const windX = amp * (wave1 * 0.14 + wave2 * 0.045 + 0.04 * Math.sin(t * 1.1));
      const windZ = amp * (Math.cos(t * 2.7 - v * 4.2 + phaseShift) * 0.15 + wave2 * 0.04);

      for (let iu = 0; iu <= segsU; iu++) {
        const u = iu / segsU; // 0 = inner edge, 1 = outer cascading edge

        // Diagonal hem slope toward the sharp outer/inner tip near bottom
        const tipDrop = (1 - u) * 0.11 * Math.sin(Math.PI * Math.pow(v, 1.1));
        const yBase = -v * length - tipDrop + amp * Math.abs(wave1) * 0.035;

        // 3 deep vertical/diagonal fluted drapery pleats across the tail width
        const pleatStrength = Math.sin(Math.PI * Math.pow(v, 0.65));
        const pleatWave = Math.sin(u * Math.PI * 3.0 + v * 1.4);
        const zPleat =
          0.172 +
          0.042 * pleatWave * pleatStrength +
          (1 - u) * 0.024 * (1 - v * 0.5) +
          v * 0.15;

        const x = lerp(xInner, xOuter, u) + windX * (0.65 + 0.35 * u);
        const y = yBase;
        const z = zPleat + windZ * (0.65 + 0.35 * u);

        const idx = iv * (segsU + 1) + iu;
        posAttr.setXYZ(idx, x, y, z);
      }
    }

    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  }

  update(0);
  return { mesh, update };
}

function buildRedSilkBow(yPos = -0.68) {
  const bow = new THREE.Group();
  bow.position.set(0, yPos, 0);
  bow.scale.setScalar(1.08);

  // Satin red wrap collar around stem bundle
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.155, 0.24, 28, 1, false),
    ribbonMaterial
  );
  band.castShadow = true;
  bow.add(band);

  // Puffy creased center knot
  const knot = new THREE.Mesh(createSilkKnotGeometry(), ribbonMaterial);
  knot.position.set(0, 0.015, 0.152);
  knot.castShadow = true;
  bow.add(knot);

  // Double-layered loops (front upper loops + back lower flared loops)
  const frontLoops = [];
  const backLoops = [];
  for (const side of [-1, 1]) {
    // Upper front main loop
    const frontMesh = new THREE.Mesh(
      createPleatedBowLoopGeometry(side, {
        spanX: 0.42,
        maxHalfH: 0.175,
        pinchHalfH: 0.052,
        depthZ: 0.11,
        liftY: 0.036,
      }),
      ribbonMaterial
    );
    frontMesh.rotation.z = side * 0.08;
    frontMesh.castShadow = true;
    bow.add(frontMesh);
    frontLoops.push({ mesh: frontMesh, side, baseRotZ: frontMesh.rotation.z });

    // Lower back secondary loop peeking out below
    const backMesh = new THREE.Mesh(
      createPleatedBowLoopGeometry(side, {
        spanX: 0.43,
        maxHalfH: 0.155,
        pinchHalfH: 0.048,
        depthZ: 0.095,
        liftY: 0.01,
      }),
      ribbonMaterial
    );
    backMesh.position.set(0, -0.045, -0.045);
    backMesh.rotation.z = -side * 0.52;
    backMesh.castShadow = true;
    bow.add(backMesh);
    backLoops.push({ mesh: backMesh, side, baseRotZ: backMesh.rotation.z });
  }

  // Two long pleated cascading red ribbon tails
  const leftTail = createFlutteringTail(-1);
  const rightTail = createFlutteringTail(1);
  bow.add(leftTail.mesh, rightTail.mesh);

  function update(t) {
    leftTail.update(t);
    rightTail.update(t);
    for (const lp of frontLoops) {
      lp.mesh.rotation.z = lp.baseRotZ + Math.sin(t * 2.2 + lp.side) * 0.025;
    }
    for (const lp of backLoops) {
      lp.mesh.rotation.z = lp.baseRotZ + Math.sin(t * 2.0 + lp.side + 0.6) * 0.03;
    }
  }

  return { group: bow, update };
}

// ---------------------------------------------------------------------------
// 7. Build 7-Rose 3D Bouquet Scene
// ---------------------------------------------------------------------------
const bouquetRoot = new THREE.Group();
scene.add(bouquetRoot);

const bouquetRoses = [];
const bouquetLeaves = [];

const BOUQUET_SPECS = [
  { pos: [0.0, 1.38, 0.02], rot: [0.12, 0.0, 0.0], scale: 1.06, pal: "crimson", petals: 32, start: 0.2, dur: 3.6 },
  { pos: [-0.72, 1.10, 0.34], rot: [0.34, 0.2, 0.42], scale: 0.90, pal: "rosePink", petals: 28, start: 0.85, dur: 3.5 },
  { pos: [0.72, 1.12, 0.28], rot: [0.32, -0.2, -0.44], scale: 0.90, pal: "velvet", petals: 28, start: 1.4, dur: 3.5 },
  { pos: [-0.36, 0.96, 0.72], rot: [0.54, 0.1, 0.22], scale: 0.86, pal: "coral", petals: 26, start: 1.95, dur: 3.4 },
  { pos: [0.40, 0.94, 0.68], rot: [0.52, -0.1, -0.24], scale: 0.88, pal: "blush", petals: 26, start: 2.5, dur: 3.5 },
  { pos: [-0.52, 1.16, -0.52], rot: [-0.32, 0.3, 0.32], scale: 0.84, pal: "velvet", petals: 26, start: 3.0, dur: 3.4 },
  { pos: [0.50, 1.15, -0.54], rot: [-0.30, -0.3, -0.32], scale: 0.85, pal: "rosePink", petals: 26, start: 3.5, dur: 3.5 },
];

for (let i = 0; i < BOUQUET_SPECS.length; i++) {
  const s = BOUQUET_SPECS[i];
  const flower = buildRoseFlower({
    roseIndex: i,
    palette: s.pal,
    petalCount: s.petals,
    scale: s.scale,
    start: s.start,
    duration: s.dur,
    addDew: true,
  });
  flower.root.position.set(s.pos[0], s.pos[1], s.pos[2]);
  flower.root.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
  bouquetRoot.add(flower.root);
  bouquetRoses.push({ flower, spec: s });

  const stemPts = [
    new THREE.Vector3(s.pos[0] * 0.12, -1.62, s.pos[2] * 0.12),
    new THREE.Vector3(s.pos[0] * 0.08, -0.78, s.pos[2] * 0.08),
    new THREE.Vector3(s.pos[0] * 0.48, 0.18, s.pos[2] * 0.48),
    new THREE.Vector3(s.pos[0], s.pos[1] - 0.04, s.pos[2]),
  ];
  const { group: stemGroup } = buildCurvedStem(stemPts, 0.032, 0.022, i < 4);
  bouquetRoot.add(stemGroup);
}

for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2 + 0.25;
  const r = 0.62 + (i % 2) * 0.14;
  const y = 0.62 - (i % 2) * 0.12;
  const leaf = buildLeafCompound(
    new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r),
    new THREE.Euler(0.32 + (i % 2) * 0.15, a, 0),
    0.85 + (i % 3) * 0.08
  );
  bouquetRoot.add(leaf);
  bouquetLeaves.push({ leaf, baseRotX: leaf.rotation.x, phase: i * 0.8 });
}

const redBow = buildRedSilkBow(-0.68);
bouquetRoot.add(redBow.group);

// ---------------------------------------------------------------------------
// 7b. Layered 3D Bouquet Wrapping Paper (Outer Charcoal + Inner Blush Tissue)
// ---------------------------------------------------------------------------
function makePaperBumpTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const grain = 128 + (Math.random() - 0.5) * 34;
    d[i] = grain;
    d[i + 1] = grain;
    d[i + 2] = grain;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

const paperBumpTex = makePaperBumpTexture();

const outerWrapMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xf3e7e0,
  bumpMap: paperBumpTex,
  bumpScale: 0.008,
  roughness: 0.72,
  metalness: 0.02,
  sheen: 0.65,
  sheenRoughness: 0.48,
  sheenColor: new THREE.Color(0xfffaf6),
  side: THREE.DoubleSide,
});

const innerTissueMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xffedf1,
  bumpMap: paperBumpTex,
  bumpScale: 0.006,
  roughness: 0.78,
  metalness: 0.0,
  sheen: 0.75,
  sheenRoughness: 0.4,
  sheenColor: new THREE.Color(0xffffff),
  side: THREE.DoubleSide,
});

function createWrapSheetGeometry({
  angleStart,
  angleEnd,
  topHeight = 1.65,
  topRadius = 1.24,
  waistRadius = 0.142,
  skirtRadius = 0.36,
  skirtDrop = -1.28,
  waistY = -0.68,
  pleatFreq = 3.0,
  pleatAmp = 0.048,
  peakBias = 0.5,
  seed = 0,
  segsU = 22,
  segsV = 26,
} = {}) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];
  const waistV = 0.24;

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const angle = lerp(angleStart, angleEnd, u);

      // Boutiques fold paper sheets into peaked corners near top edge
      const peakShape = 1.0 - 0.22 * Math.pow(Math.abs(u - peakBias) * 2.0, 1.35);
      const localTopY = lerp(waistY + 0.5, topHeight, peakShape);

      let y;
      let baseR;
      if (v <= waistV) {
        const kv = v / waistV; // 0 = bottom skirt hem -> 1 = waist
        y = lerp(skirtDrop, waistY, kv);
        baseR = lerp(skirtRadius, waistRadius, Math.pow(kv, 0.72));
      } else {
        const kv = (v - waistV) / (1.0 - waistV); // 0 = waist -> 1 = top rim
        y = lerp(waistY, localTopY, Math.pow(kv, 0.92));
        // Tulip/cone flare outward above the bow waist
        baseR = lerp(waistRadius, topRadius, Math.pow(kv, 0.85));
      }

      // Crinkled vertical paper pleats pinched tightly at waist
      const distFromWaist = Math.abs(v - waistV) / (1.0 - waistV);
      const pleat =
        Math.sin(u * Math.PI * pleatFreq + seed) * pleatAmp * Math.pow(distFromWaist, 0.85);
      const crinkle =
        Math.cos(u * Math.PI * 5.0 + v * 4.0 + seed) * 0.015 * distFromWaist;

      // Subtle outward curl at top corners
      const topCurl = Math.pow(Math.max(0, v - 0.82) / 0.18, 1.8) * 0.06;
      const r = baseR + pleat + crinkle + topCurl;

      // Angle measured from -Z (back of bouquet) so front +Z stays open for bow & roses
      const x = Math.sin(angle) * r;
      const z = -Math.cos(angle) * r;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * row + iu;
      indices.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildBouquetWrap() {
  const wrapGroup = new THREE.Group();

  // Outer matte charcoal layered wrapping sheets (back crown + left/right wings + lower front collar)
  const outerSheets = [
    // Center-back tall crown sheet
    {
      angleStart: -0.95,
      angleEnd: 0.95,
      topHeight: 1.92,
      topRadius: 1.24,
      waistRadius: 0.146,
      skirtRadius: 0.37,
      pleatFreq: 4.0,
      pleatAmp: 0.055,
      peakBias: 0.5,
      seed: 0.4,
    },
    // Left-back side sheet
    {
      angleStart: -2.25,
      angleEnd: -0.25,
      topHeight: 1.62,
      topRadius: 1.22,
      waistRadius: 0.142,
      skirtRadius: 0.36,
      pleatFreq: 3.5,
      pleatAmp: 0.048,
      peakBias: 0.42,
      seed: 1.8,
    },
    // Right-back side sheet
    {
      angleStart: 0.25,
      angleEnd: 2.25,
      topHeight: 1.62,
      topRadius: 1.22,
      waistRadius: 0.142,
      skirtRadius: 0.36,
      pleatFreq: 3.5,
      pleatAmp: 0.048,
      peakBias: 0.58,
      seed: 3.1,
    },
    // Front-left low collar wrap (dips cleanly in front so roses & bow stay unobstructed)
    {
      angleStart: -2.85,
      angleEnd: -1.65,
      topHeight: 0.88,
      topRadius: 1.05,
      waistRadius: 0.136,
      skirtRadius: 0.33,
      pleatFreq: 3.0,
      pleatAmp: 0.036,
      peakBias: 0.35,
      seed: 4.2,
    },
    // Front-right low collar wrap
    {
      angleStart: 1.65,
      angleEnd: 2.85,
      topHeight: 0.88,
      topRadius: 1.05,
      waistRadius: 0.136,
      skirtRadius: 0.33,
      pleatFreq: 3.0,
      pleatAmp: 0.036,
      peakBias: 0.65,
      seed: 5.5,
    },
    // Lower front skirt sheet tucked cleanly behind the red bow tails
    {
      angleStart: 2.35,
      angleEnd: 3.93,
      topHeight: 0.10,
      topRadius: 0.48,
      waistRadius: 0.130,
      skirtRadius: 0.20,
      skirtDrop: -1.20,
      pleatFreq: 4.0,
      pleatAmp: 0.018,
      peakBias: 0.5,
      seed: 2.2,
    },
  ];

  for (const cfg of outerSheets) {
    const mesh = new THREE.Mesh(createWrapSheetGeometry(cfg), outerWrapMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wrapGroup.add(mesh);
  }

  // Inner soft blush-ivory tissue paper sheets peeking inside the top edge
  const innerSheets = [
    {
      angleStart: -1.15,
      angleEnd: 1.15,
      topHeight: 1.76,
      topRadius: 1.10,
      waistRadius: 0.125,
      skirtRadius: 0.25,
      skirtDrop: -0.95,
      pleatFreq: 5.0,
      pleatAmp: 0.038,
      peakBias: 0.5,
      seed: 1.1,
    },
    {
      angleStart: -2.35,
      angleEnd: -0.55,
      topHeight: 1.42,
      topRadius: 1.08,
      waistRadius: 0.124,
      skirtRadius: 0.25,
      skirtDrop: -0.95,
      pleatFreq: 4.0,
      pleatAmp: 0.034,
      peakBias: 0.45,
      seed: 2.9,
    },
    {
      angleStart: 0.55,
      angleEnd: 2.35,
      topHeight: 1.42,
      topRadius: 1.08,
      waistRadius: 0.124,
      skirtRadius: 0.25,
      skirtDrop: -0.95,
      pleatFreq: 4.0,
      pleatAmp: 0.034,
      peakBias: 0.55,
      seed: 4.4,
    },
  ];

  for (const cfg of innerSheets) {
    const mesh = new THREE.Mesh(createWrapSheetGeometry(cfg), innerTissueMaterial);
    mesh.receiveShadow = true;
    wrapGroup.add(mesh);
  }

  return wrapGroup;
}

bouquetRoot.add(buildBouquetWrap());

// ---------------------------------------------------------------------------
// 8. Atmospheric 3D Floating Petals & Soft Bokeh Dust
// ---------------------------------------------------------------------------
const bokehCount = 90;
const bokehPositions = new Float32Array(bokehCount * 3);
const bokehSeeds = [];
for (let i = 0; i < bokehCount; i++) {
  bokehPositions[i * 3] = (Math.random() - 0.5) * 9.0;
  bokehPositions[i * 3 + 1] = Math.random() * 5.2 - 1.8;
  bokehPositions[i * 3 + 2] = (Math.random() - 0.5) * 7.5;
  bokehSeeds.push({
    x0: bokehPositions[i * 3],
    y0: bokehPositions[i * 3 + 1],
    z0: bokehPositions[i * 3 + 2],
    speed: 0.35 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
  });
}
const bokehGeo = new THREE.BufferGeometry();
bokehGeo.setAttribute("position", new THREE.BufferAttribute(bokehPositions, 3));
const bokehMat = new THREE.PointsMaterial({
  size: 0.14,
  map: BOKEH_TEX,
  transparent: true,
  opacity: 0.52,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const bokehPoints = new THREE.Points(bokehGeo, bokehMat);
scene.add(bokehPoints);

const fallingPetals = [];
function spawn3DPetal() {
  if (fallingPetals.length > 44) return;
  const palKeys = Object.keys(petalMaterials);
  const key =
    focusedRoseIndex !== null
      ? BOUQUET_SPECS[focusedRoseIndex].pal
      : palKeys[Math.floor(Math.random() * palKeys.length)];

  const mesh = new THREE.Mesh(FALLING_PETAL_GEO, petalMaterials[key]);

  if (focusedRoseIndex !== null) {
    const worldPos = new THREE.Vector3();
    bouquetRoses[focusedRoseIndex].flower.root.getWorldPosition(worldPos);
    mesh.position.set(
      worldPos.x + (Math.random() - 0.5) * 0.65,
      worldPos.y + 0.18 + Math.random() * 0.25,
      worldPos.z + (Math.random() - 0.5) * 0.65
    );
  } else {
    mesh.position.set(
      (Math.random() - 0.5) * 1.25,
      1.25 + Math.random() * 0.45,
      (Math.random() - 0.5) * 1.25
    );
  }

  mesh.rotation.set(
    Math.random() * Math.PI,
    Math.random() * Math.PI,
    Math.random() * Math.PI
  );
  mesh.scale.setScalar(0.8 + Math.random() * 0.55);
  scene.add(mesh);

  fallingPetals.push({
    mesh,
    vx: (Math.random() - 0.5) * 0.36,
    vy: -(0.24 + Math.random() * 0.25),
    vz: (Math.random() - 0.5) * 0.36,
    rx: (Math.random() - 0.5) * 1.8,
    ry: (Math.random() - 0.5) * 2.1,
    rz: (Math.random() - 0.5) * 1.4,
    phase: Math.random() * Math.PI * 2,
    age: 0,
    maxAge: 6.5 + Math.random() * 2.5,
  });
}

// ---------------------------------------------------------------------------
// 9. Click Any Rose -> Focus Single Rose & Vice Versa
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

let focusedRoseIndex = null;
let camTransitionActive = false;
const desiredTarget = new THREE.Vector3().copy(initialView.target);
const desiredCamPos = new THREE.Vector3().copy(initialView.target).add(initialView.camOffset);

let downX = 0;
let downY = 0;
const activePointers = new Set();
let multiTouchGesture = false;

function focusOnRose(index) {
  focusedRoseIndex = index;
  const roseRoot = bouquetRoses[index].flower.root;
  const worldPos = new THREE.Vector3();
  roseRoot.getWorldPosition(worldPos);

  const faceDir = new THREE.Vector3(0, 0.45, 1)
    .applyQuaternion(roseRoot.getWorldQuaternion(new THREE.Quaternion()))
    .normalize();

  const view = getResponsiveFraming();
  desiredTarget.copy(worldPos).add(new THREE.Vector3(0, 0.14, 0));
  desiredCamPos.copy(desiredTarget).addScaledVector(faceDir, view.singleDist);
  camTransitionActive = true;
}

function focusOnBouquet() {
  focusedRoseIndex = null;
  const view = getResponsiveFraming();
  desiredTarget.copy(view.target);
  desiredCamPos.copy(view.target).add(view.camOffset);
  camTransitionActive = true;
}

renderer.domElement.addEventListener("pointerdown", (e) => {
  activePointers.add(e.pointerId);
  if (activePointers.size > 1) {
    multiTouchGesture = true;
  } else {
    multiTouchGesture = false;
    downX = e.clientX;
    downY = e.clientY;
  }
});

renderer.domElement.addEventListener("pointercancel", (e) => {
  activePointers.delete(e.pointerId);
  if (activePointers.size === 0) multiTouchGesture = false;
});

// Cancel auto camera glide if user grabs to manually orbit
controls.addEventListener("start", () => {
  camTransitionActive = false;
  hintPillEl.classList.add("is-faded");
});

renderer.domElement.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(clickableRoseMeshes, false);
  host.classList.toggle("is-hovering-rose", hits.length > 0 || focusedRoseIndex !== null);
});

renderer.domElement.addEventListener("pointerup", (e) => {
  activePointers.delete(e.pointerId);
  const wasMultiTouch = multiTouchGesture;
  if (activePointers.size === 0) {
    multiTouchGesture = false;
  }
  if (wasMultiTouch) return;

  const tapThreshold = e.pointerType === "touch" ? 12 : 6;
  const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
  if (moveDist > tapThreshold) return; // Ignore orbit drags

  hintPillEl.classList.add("is-faded");

  if (focusedRoseIndex !== null) {
    focusOnBouquet();
    return;
  }

  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(clickableRoseMeshes, false);
  if (hits.length > 0) {
    const idx = hits[0].object.userData.roseIndex;
    if (typeof idx === "number") {
      focusOnRose(idx);
    }
  }
});

// ---------------------------------------------------------------------------
// 10. Main Animation Loop (10s Cycle + Always Rotate + Petals + Fluttering Bow)
// ---------------------------------------------------------------------------
let elapsed = 0;
let spawnAccum = 0;
let lastTime = performance.now();

function updateCaption(avgBloom, cycleT) {
  if (focusedRoseIndex !== null) {
    bloomPhaseEl.textContent = `Đang ngắm 1 bông hoa · Click để quay lại bó hoa`;
    return;
  }
  const remain = Math.max(0, CYCLE_DURATION - cycleT).toFixed(1);
  if (avgBloom < 0.14) {
    bloomPhaseEl.textContent = `Nụ hoa đang hé mở · Chu kỳ ${remain}s`;
  } else if (avgBloom < 0.88) {
    bloomPhaseEl.textContent = `Đang dần nở rộ · ${Math.round(avgBloom * 100)}%`;
  } else {
    bloomPhaseEl.textContent = `Hoa đang nở rộ · Nở lại sau ${remain}s`;
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  elapsed += dt;
  const cycleT = elapsed % CYCLE_DURATION;
  const sway = Math.sin(elapsed * 1.15) * 0.042;

  let sumBloom = 0;
  for (let i = 0; i < bouquetRoses.length; i++) {
    sumBloom += bouquetRoses[i].flower.update(cycleT, elapsed, sway);
  }
  const avgBloom = sumBloom / bouquetRoses.length;
  updateCaption(avgBloom, cycleT);

  for (let i = 0; i < bouquetLeaves.length; i++) {
    const l = bouquetLeaves[i];
    l.leaf.rotation.x = l.baseRotX + Math.sin(elapsed * 1.3 + l.phase) * 0.028;
  }

  bouquetRoot.rotation.z = sway * 0.24;
  redBow.update(elapsed);

  // Continuous falling petals
  spawnAccum += dt * (avgBloom > 0.25 ? 1.55 : 0.75);
  while (spawnAccum >= 1) {
    spawnAccum -= 1;
    spawn3DPetal();
  }

  // Bokeh motes drift
  const posAttr = bokehGeo.attributes.position;
  for (let i = 0; i < bokehCount; i++) {
    const s = bokehSeeds[i];
    posAttr.setXYZ(
      i,
      s.x0 + Math.sin(elapsed * s.speed + s.phase) * 0.22,
      s.y0 + Math.cos(elapsed * s.speed * 0.8 + s.phase) * 0.16,
      s.z0 + Math.sin(elapsed * s.speed * 0.6 + s.phase) * 0.18
    );
  }
  posAttr.needsUpdate = true;

  // Update falling 3D petals
  for (let i = fallingPetals.length - 1; i >= 0; i--) {
    const p = fallingPetals[i];
    p.age += dt;
    p.phase += dt * 2.2;
    p.mesh.position.x += (p.vx + Math.sin(p.phase) * 0.25) * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += (p.vz + Math.cos(p.phase * 0.8) * 0.2) * dt;
    p.mesh.rotation.x += p.rx * dt;
    p.mesh.rotation.y += p.ry * dt;
    p.mesh.rotation.z += p.rz * dt;

    if (p.age > p.maxAge || p.mesh.position.y < -2.4) {
      scene.remove(p.mesh);
      fallingPetals.splice(i, 1);
    }
  }

  // Keep target tracking the focused rose while transitioning smoothly
  if (focusedRoseIndex !== null) {
    const worldPos = new THREE.Vector3();
    bouquetRoses[focusedRoseIndex].flower.root.getWorldPosition(worldPos);
    desiredTarget.copy(worldPos).add(new THREE.Vector3(0, 0.14, 0));
  }

  if (camTransitionActive) {
    const k = 1 - Math.exp(-5.5 * dt);
    controls.target.lerp(desiredTarget, k);
    camera.position.lerp(desiredCamPos, k);
    if (
      controls.target.distanceTo(desiredTarget) < 0.015 &&
      camera.position.distanceTo(desiredCamPos) < 0.025
    ) {
      camTransitionActive = false;
    }
  } else if (focusedRoseIndex !== null) {
    // Follow gentle sway smoothly without overriding orbit rotation
    controls.target.lerp(desiredTarget, 0.18);
  }

  controls.autoRotate = true;
  controls.update();
  renderer.render(scene, camera);
}

function handleResize() {
  const view = getResponsiveFraming();
  camera.fov = view.fov;
  camera.aspect = view.aspect;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  if (focusedRoseIndex === null && !camTransitionActive) {
    controls.target.copy(view.target);
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, view.camOffset.length());
  }
}

window.addEventListener("resize", handleResize);
window.addEventListener("orientationchange", () => {
  setTimeout(handleResize, 120);
});

requestAnimationFrame(animate);
