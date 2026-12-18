import * as T from './vendor/three.module.min.js';
import { detail } from './detail.js?v=20261218';
import { makeFinish } from './cinematic.js?v=20261214-3';
import { routeAround } from './walk.js?v=20261214-3';

const DURATION = 64;
const cues = [[0,0],[8,7.5],[17,13.5],[26,20.7],[34,27.5],[41,30.3],[44,33.2],[52,38],[64,50]];
function storyTime(s) {
  for(let i=1;i<cues.length;i++){
    const [a,x]=cues[i-1], [b,y]=cues[i];
    if(s<=b) return T.MathUtils.lerp(x,y,(s-a)/(b-a));
  }
  return 50;
}
if (new URLSearchParams(location.search).get('clean') === '1') {
  document.body.classList.add('clean-record');
}

const canvas = document.querySelector('canvas');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;

const scene = new T.Scene();
scene.background = new T.Color('#dcd8cf');

const camera = new T.PerspectiveCamera(34, 1, 0.1, 320);
const home = new T.Group();
const floorSlabs = new T.Group();
const walls = new T.Group();
const windows = new T.Group();
const furniture = new T.Group();
scene.add(home);
home.add(floorSlabs, walls, windows, furniture);

const ambient = new T.HemisphereLight('#fffaf0', '#6d7a94', 1.55);
scene.add(ambient);

const sun = new T.DirectionalLight('#fff3d9', 3.2);
sun.position.set(16, 12, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 0.85;
Object.assign(sun.shadow.camera, { left: -10.5, right: 10.5, top: 10.5, bottom: -10.5, near: 1, far: 55 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);

const mat = (color, roughness = 0.7) => new T.MeshStandardMaterial({ color, roughness });
const white = mat('#ede9df', 0.78);
const wood = mat('#b4946c', 0.62);
const stone = mat('#cfcac0', 0.55);
const bathTile = mat('#dadad4', 0.42);
const cloth = mat('#e3dfd2', 0.85);

function box(parent, x, y, z, w, h, d, m, cast = true) {
  const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}

const scale = 0.018;
const p = (x, y) => [(x - 525) * scale, (y - 770) * scale];

function slab(points, y, m) {
  const s = new T.Shape();
  points.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z)));
  s.closePath();
  const g = new T.ShapeGeometry(s);
  g.rotateX(Math.PI / 2);
  const o = new T.Mesh(g, m);
  o.position.y = y;
  o.receiveShadow = true;
  floorSlabs.add(o);
  return o;
}

// Private unit footprint aligned to assets/raw/plan-126.jpg (excludes shared lift lobby & stairs)
const footprint = [
  [305, 618], [368, 618], [368, 475], [530, 475], [530, 515], [668, 515],
  [668, 700], [807, 700], [807, 892], [885, 892], [885, 1052], [355, 1052],
  [355, 1070], [185, 1070], [185, 762], [305, 762],
];
const footprintWorld = footprint.map(pt => p(...pt));
slab(footprintWorld, 0, stone);

// Bathroom tiled floors (公卫 & 主卫)
for (const [x1, y1, x2, y2] of [[307, 620, 463, 695], [307, 697, 463, 795]]) {
  slab([[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(a => p(...a)), 0.008, bathTile);
}

// Oak wood flooring strictly in Study and Bedrooms
const woodRooms = [
  [188, 796, 372, 1066], // Master bedroom
  [370, 796, 463, 868],  // Master bedroom entry alcove
  [375, 870, 524, 1004], // South bedroom 1
  [732, 894, 883, 1004], // South bedroom 2
  [370, 478, 528, 618],  // North study
];
for (const [x1, y1, x2, y2] of woodRooms) {
  slab([[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(a => p(...a)), 0.012, wood);
}

// Exact interior & exterior wall segments verified against plan-126.jpg
const segments = [
  // North Study
  [495, 475, 530, 475], [530, 475, 530, 700], [368, 595, 368, 618],
  [305, 618, 395, 618], [395, 622, 470, 622], // Study doorway open at x=470..525
  // Public Bathroom & Master Bathroom
  [305, 618, 305, 640], [305, 692, 305, 705], [305, 750, 305, 762],
  [305, 696, 465, 696],
  [465, 622, 465, 632], // Public Bath doorway open at y=632..680
  [465, 680, 465, 796], // Master Bath east wall is SOLID
  [305, 796, 342, 796], [402, 796, 465, 796], // Master Bath doorway to Master Bed at x=342..402
  // Master Bedroom
  [185, 762, 210, 762], [290, 762, 305, 762],
  [185, 762, 185, 805], [185, 875, 185, 905],
  [345, 1070, 355, 1070], [355, 1052, 355, 1070],
  [465, 796, 465, 812], // Master Bed doorway open at y=812..865
  [373, 868, 373, 1052],
  // South Bedroom 1
  [373, 868, 468, 868], [518, 868, 526, 868], // South Bed 1 doorway at x=468..518
  [526, 868, 526, 1052],
  [373, 1005, 392, 1005], [512, 1005, 526, 1005],
  // Kitchen & Entry / Living
  [530, 515, 550, 515], [635, 515, 668, 515], [668, 515, 668, 700], [645, 700, 668, 700],
  [668, 700, 722, 700], [772, 700, 807, 700], // Entry doorway at x=722..772
  [807, 700, 807, 892], [730, 832, 807, 832],
  // South Bedroom 2
  [730, 892, 730, 1052], // South Bed 2 doorway at x=730, y=835..892
  [795, 892, 885, 892], [885, 892, 885, 1052],
  [730, 1005, 745, 1005], [870, 1005, 885, 1005],
];

for (const [x1, y1, x2, y2] of segments) {
  const a = p(x1, y1), b = p(x2, y2);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const o = box(walls, (a[0] + b[0]) / 2, 1.3, (a[1] + b[1]) / 2, l, 2.6, 0.14, white);
  o.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
}

// Glass panes inside `windows` group so they rise alongside walls
const glassMat = new T.MeshStandardMaterial({
  color: '#a8d0d0', transparent: true, opacity: 0.24, roughness: 0.12, depthWrite: false,
});
const glassSegments = [
  [368, 475, 495, 475], [368, 475, 368, 595], [550, 515, 635, 515],
  [305, 640, 305, 692], [305, 705, 305, 750], [210, 762, 290, 762],
  [185, 805, 185, 875], [185, 905, 185, 1070], [185, 1070, 345, 1070],
  [392, 1005, 512, 1005], [526, 960, 730, 960], [745, 1005, 870, 1005],
];
for (const [x1, y1, x2, y2] of glassSegments) {
  const a = p(x1, y1), b = p(x2, y2);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = box(windows, (a[0] + b[0]) / 2, 1.35, (a[1] + b[1]) / 2, l, 1.85, 0.03, glassMat, false);
  g.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
}

// Room practical lights: [living, dining, master, bed1, bed2, kitchen, study, publicBath]
const lightAnchors = [
  p(628, 880),
  p(654, 780),
  p(295, 935),
  p(445, 935),
  p(810, 945),
  p(600, 612),
  p(445, 548),
  p(405, 658),
];
const lights = lightAnchors.map(([x, z]) => {
  const light = new T.PointLight('#ffc072', 0, 7.2, 1.9);
  light.position.set(x, 2.05, z);
  home.add(light);
  return light;
});

const ground = box(scene, 0, -0.26, 0, 200, 0.2, 200, mat('#d7dfd9'), false);
ground.receiveShadow = true;

const building = new T.Group();
scene.add(building);

// Simulation seconds, mapped from the 64-second player via storyTime.
// 13.5s: Mom comes home -> Kitchen -> Dining
// 15.1s: Child comes home -> Study
// 20.7s: Dad comes home -> Entry cabinet -> Public Bath (wash hands) -> Dining
// 27.5-30.3s: Family dinner together
// 30.3-33.2s: Bedtime -> Master Bedroom & South Bedroom 1
const people = [
  {
    name: '孩子', color: '#ff6ba6',
    stops: [
      [15.1, 748, 712], [16.3, 595, 725], [17.3, 496, 622], [18.3, 452, 578],
      [24.1, 452, 578], [25.3, 496, 622], [26.3, 540, 725], [27.5, 636, 738],
      [30.2, 636, 738], [32.9, 502, 919],
    ],
  },
  {
    name: '妈妈', color: '#ffaa42',
    stops: [
      [13.5, 748, 714], [14.7, 610, 725], [17.9, 598, 588], [19.7, 610, 620],
      [21.5, 610, 618], [26.3, 610, 618],
      [27.7, 676, 738], [30.3, 676, 738], [33.2, 339, 848],
    ],
  },
  {
    name: '爸爸', color: '#4ec4ff',
    stops: [
      [20.7, 748, 710], [21.5, 756, 742], [22.9, 496, 656], [23.5, 465, 656],
      [24.1, 435, 658], [25.3, 435, 658], [26.1, 465, 656], [27.5, 654, 824],
      [30.3, 654, 824], [33.2, 357, 841],
    ],
  },
];

for (const a of people) {
  a.group = new T.Group();
  home.add(a.group);
  a.legs = [];
  a.arms = [];
  a.trail = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: a.color }));
  home.add(a.trail);
}

const quality = detail({ home, furniture, walls, windows, wood, stone, bathTile, cloth, white, p, people });

// Solid window lintels & bay sill walls (added after detail() so wall baseboard/cap logic isn't disrupted,
// and flagged ignoreObstacle so walk.js routes cleanly while casting crisp window-grid sunbeams)
for (const [x1, y1, x2, y2] of glassSegments) {
  const a = p(x1, y1), b = p(x2, y2);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const rot = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const cx = (a[0] + b[0]) / 2;
  const cz = (a[1] + b[1]) / 2;
  const isBay = (y1 === 475 || x1 === 368 || y1 === 515 || y1 === 762 || x1 === 185 || y1 === 1070);
  const lintel = box(walls, cx, 2.46, cz, l, 0.28, 0.14, white);
  lintel.rotation.y = rot;
  lintel.userData.ignoreObstacle = true;
  if (isBay) {
    const sill = box(walls, cx, 0.25, cz, l, 0.50, 0.14, white);
    sill.rotation.y = rot;
    sill.userData.ignoreObstacle = true;
  }
}

// White-model material toggle covering architectural walls, lintels, sills & window frames
const whiteWallMat = new T.MeshStandardMaterial({ color: '#f8f7f3', roughness: 0.85 });
const whiteTrimMat = new T.MeshStandardMaterial({ color: '#efede7', roughness: 0.84 });
const whiteGlassMat = new T.MeshStandardMaterial({
  color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.12, depthWrite: false,
});
const savedArchMats = [];
for (const root of [walls, windows]) {
  root.traverse(o => {
    if (o.isMesh && o.material) savedArchMats.push([o, o.material]);
  });
}
let archWhiteMode = false;
function setArchWhiteModel(flag) {
  if (flag === archWhiteMode) return;
  archWhiteMode = flag;
  quality.setWhiteModel(flag);
  for (const [mesh, origMat] of savedArchMats) {
    if (!flag) {
      mesh.material = origMat;
    } else if (origMat.transparent) {
      mesh.material = whiteGlassMat;
    } else {
      mesh.material = origMat === white ? whiteWallMat : whiteTrimMat;
    }
  }
}

// 2-3s crisp neon blue (#48a6ff) architectural wall tracing outline
const wallOutlines = new T.Group();
const blueBaseGroup = new T.Group();
const blueRiseGroup = new T.Group();
wallOutlines.add(blueBaseGroup, blueRiseGroup);
home.add(wallOutlines);
const blueLineMat = new T.LineBasicMaterial({
  color: '#1b86ff', transparent: true, opacity: 0,
  depthWrite: false, toneMapped: false,
});
const blueFloorCoreMat = new T.MeshBasicMaterial({
  color: '#1e8eff', transparent: true, opacity: 0,
  depthWrite: false, toneMapped: false, side: T.DoubleSide,
});
const blueFloorHaloMat = new T.MeshBasicMaterial({
  color: '#48a6ff', transparent: true, opacity: 0,
  depthWrite: false, toneMapped: false, side: T.DoubleSide,
});
for (const [x1, y1, x2, y2] of segments) {
  const a = p(x1, y1), b = p(x2, y2);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const cx = (a[0] + b[0]) / 2;
  const cz = (a[1] + b[1]) / 2;
  const rot = -Math.atan2(b[1] - a[1], b[0] - a[0]);

  const baseCore = new T.Mesh(new T.PlaneGeometry(l + 0.08, 0.065), blueFloorCoreMat);
  baseCore.rotation.set(-Math.PI / 2, 0, rot);
  baseCore.position.set(cx, 0.030, cz);
  blueBaseGroup.add(baseCore);

  const baseHalo = new T.Mesh(new T.PlaneGeometry(l + 0.18, 0.18), blueFloorHaloMat);
  baseHalo.rotation.set(-Math.PI / 2, 0, rot);
  baseHalo.position.set(cx, 0.027, cz);
  blueBaseGroup.add(baseHalo);

  const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(l, 2.6, 0.14)), blueLineMat);
  edges.position.set(cx, 1.3, cz);
  edges.rotation.y = rot;
  blueRiseGroup.add(edges);

  const topGlow = new T.Mesh(new T.BoxGeometry(l + 0.02, 0.035, 0.09), blueFloorCoreMat);
  topGlow.position.set(cx, 2.61, cz);
  topGlow.rotation.y = rot;
  blueRiseGroup.add(topGlow);
}
wallOutlines.visible = false;

// 7.5s circular material-reveal scan ring (echoing reference 00:08)
const revealRing = new T.Group();
const ringInnerMat = new T.MeshBasicMaterial({
  color: '#d6eeff', transparent: true, opacity: 0,
  blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide,
});
const ringOuterMat = new T.MeshBasicMaterial({
  color: '#7ac4ff', transparent: true, opacity: 0,
  blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide,
});
const ringInner = new T.Mesh(new T.RingGeometry(0.955, 1.0, 64), ringInnerMat);
ringInner.rotation.x = -Math.PI / 2;
const ringOuter = new T.Mesh(new T.RingGeometry(0.82, 1.0, 64), ringOuterMat);
ringOuter.rotation.x = -Math.PI / 2;
revealRing.add(ringOuter, ringInner);
revealRing.position.set(0.18, 2.66, 0.2);
revealRing.visible = false;
home.add(revealRing);

// Precompute collision-free smoothed routes around walls, glass, and furniture
for (const actor of people) {
  const obstacles = [walls, windows, furniture];
  const stops = actor.stops.map(([tStop, x, y]) => {
    const [px, pz] = p(x, y);
    return { time: tStop, position: new T.Vector3(px, 0.03, pz) };
  });
  let origin = stops[0].position;
  actor.legsByTime = stops.slice(1).map((stop, i) => {
    const path = routeAround([origin, stop.position], obstacles, footprintWorld, 0.18);
    origin = path.at(-1) ?? origin;
    const distances = [0];
    for (let j = 1; j < path.length; j++) {
      distances.push(distances[j - 1] + path[j].distanceTo(path[j - 1]));
    }
    return { from: stops[i].time, to: stop.time, path, distances, length: distances.at(-1) };
  });
}

const finish = makeFinish(scene, building, home, footprintWorld, quality.lampMats, quality.lampBlooms);

// The opening and the plan dialog share the same coordinates as the model.
function drawPlan() {
  const sheet = document.createElement('canvas');
  sheet.width = 1600;
  sheet.height = 1340;
  const ctx = sheet.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = '#faf8f0';
  ctx.fillRect(0, 0, 800, 670);
  ctx.translate(-135, -445);
  ctx.beginPath();
  for (const [x, y] of footprint) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = '#e9e7df';
  ctx.fill();
  ctx.strokeStyle = '#78776e';
  ctx.stroke();
  ctx.fillStyle = '#efe2ce';
  for (const [x,y,x2,y2] of woodRooms) ctx.fillRect(x,y,x2-x,y2-y);
  function lines(edges, color, width) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (const [x,y,x2,y2] of edges) {
      ctx.moveTo(x,y);
      ctx.lineTo(x2,y2);
    }
    ctx.stroke();
  }
  ctx.lineCap = 'square';
  lines(glassSegments, '#547485', 6);
  lines(glassSegments, '#fbfcff', 3);
  lines(segments, '#393933', 8);
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#36362e';
  for (const [label,x,y] of [
    ['书房',448,555],['厨房',598,608],['公卫',385,663],['主卫',385,749],
    ['主卧',280,923],['次卧',450,943],['客厅',625,899],['餐厅',661,788],
    ['玄关',764,764],['次卧',810,957],['阳台',625,1012],
  ]) ctx.fillText(label,x,y);
  return sheet;
}
const drawnPlan = drawPlan();
const preview = document.querySelector('#plan img');
preview.src = drawnPlan.toDataURL();
const planMap = new T.CanvasTexture(drawnPlan);
planMap.colorSpace = T.SRGBColorSpace;
const paperMaterial = new T.MeshStandardMaterial({
  transparent: true, depthWrite: false, toneMapped: false, map: planMap,
});
if (new URLSearchParams(location.search).has('original')) {
  new T.TextureLoader().load('assets/raw/plan-126.jpg', tex => {
    tex.colorSpace = T.SRGBColorSpace;
    tex.repeat.set(800 / 2000, 670 / 1297);
    tex.offset.set(135 / 2000, 1 - 1115 / 1297);
    paperMaterial.map = tex;
    paperMaterial.needsUpdate = true;
    planMap.dispose();
    preview.src = tex.image.src;
    preview.alt = '原始126平方米户型图';
    document.querySelector('#source').textContent = '原始户型';
  });
}
const paper = new T.Mesh(new T.PlaneGeometry(800 * scale, 670 * scale), paperMaterial);
const [paperX, paperZ] = p((135 + 935) / 2, (445 + 1115) / 2);
paper.receiveShadow = true;
paper.rotation.x = -Math.PI / 2;
paper.position.set(paperX, 0.02, paperZ);
scene.add(paper);

const paperBackdrop = new T.Color('#ede9e0');

let time = 0;
let playing = true;
let last = performance.now();
let yaw = 0;
let drag = null;

const timeline = document.querySelector('#timeline');
timeline.max = String(DURATION);
const playBtn = document.querySelector('#play');
function setPlaying(value) {
  playing = value;
  playBtn.title = playing ? '暂停' : time >= DURATION ? '重新播放' : '播放';
  playBtn.setAttribute('aria-label', playBtn.title);
}
playBtn.onclick = () => {
  if (time >= DURATION) time = 0;
  setPlaying(!playing);
};
document.querySelector('#restart').onclick = () => {
  time = 0;
  yaw = 0;
  setPlaying(true);
};
timeline.oninput = () => {
  time = Number(timeline.value);
  setPlaying(playing);
  draw();
};
document.querySelector('#source').onclick = () => document.querySelector('dialog').showModal();
document.querySelector('#close').onclick = () => document.querySelector('dialog').close();

canvas.onpointerdown = e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => {
  if (drag === null) return;
  yaw += (e.clientX - drag) * 0.005;
  drag = e.clientX;
  if (!playing) draw();
};
canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };

const smooth = x => {
  x = T.MathUtils.clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};

const storyBeats = [
  [0, null, '', '平面 → 空间', '这张户型图里，过一天会是什么样？'],
  [3.0, null, '', '白模建构', '这张户型图里，过一天会是什么样？'],
  [7.5, 480, '白天，家里没人。', '白天 · 家里没人', ''],
  [10.5, 750, '阳光自己在屋里走了一圈。', '午后', ''],
  [13.5, 1010, '妈妈先回家，进厨房准备晚饭。', '放学归家', ''],
  [15.1, 1040, '孩子随后进门，去书房写作业。', '备餐时刻', ''],
  [20.7, 1100, '爸爸下班进门，先去公共卫生间洗手，再上桌。', '归家时刻', ''],
  [25.3, 1132, '洗完手，爸爸和孩子先后走向餐桌。', '开饭前奏', ''],
  [27.5, 1152, '开饭了，一家三口围坐在一起。', '团聚晚餐', ''],
  [30.3, 1185, '一天的动线，都画在这张户型图里。', '归寝时刻', '一天的动线，都画在这张户型图里。'],
  [33.2, 1320, '晚上十点，灯一盏一盏关掉。', '夜晚 · 22:00', '一天的动线，都画在这张户型图里。'],
  [38.0, 1350, '这一家，睡了。', '示意楼栋 · 顶层剖切', ''],
  [44.5, 1368, '镜头拉远，夜色里的万家灯火。', '示意社区夜景', '每一扇亮着的窗，都在过这样的一天。'],
];

const storyClock = document.querySelector('#clock');
const storyPeriod = document.querySelector('#period');
const storyCaption = document.querySelector('#caption');
const heroQuote = document.querySelector('#hero-quote');
const inlineLegend = document.querySelector('#inline-legend');

function updateNarration(t) {
  let index = 0;
  while (index + 1 < storyBeats.length && storyBeats[index + 1][0] <= t) index++;
  const [start, minutes, caption, , quote] = storyBeats[index];
  const next = storyBeats[index + 1];
  const end = next?.[1] ?? minutes;
  const frac = next ? T.MathUtils.clamp((t - start) / (next[0] - start), 0, 1) : 0;
  const current = minutes === null ? null : Math.floor(T.MathUtils.lerp(minutes, end, frac));

  storyClock.textContent = current === null ? '' : `${String(Math.floor(current / 60)).padStart(2, '0')}:${String(current % 60).padStart(2, '0')}`;
  storyPeriod.textContent = current === null ? '' : current < 720 ? '上午' : current < 1080 ? '下午' : current < 1260 ? '傍晚' : '晚上';
  storyCaption.textContent = caption;
  const showQuote = Boolean(quote) && t > 1.6 && (t < 7.25 || t >= 30.3);
  heroQuote.textContent = showQuote ? quote.replace('里，过','里，\n过') : '';
  document.body.classList.toggle('intro', t < 7.5);
  document.body.classList.toggle('outro', t >= 38);
  heroQuote.classList.toggle('visible', showQuote);
  if (inlineLegend) inlineLegend.classList.toggle('visible', t >= 13.5 && t < 38.0);
  document.body.classList.toggle('on-light', t < 13.8);
}

function updateActors(t) {
  const trailFade = 1 - smooth((t - 35.8) / 1.6);
  for (const actor of people) {
    const start = actor.stops[0][0];
    const paths = actor.legsByTime;
    const index = paths.findIndex(leg => t < leg.to);
    const active = index < 0 ? paths.length - 1 : index;
    const leg = paths[active];
    const frac = T.MathUtils.clamp((t - leg.from) / (leg.to - leg.from), 0, 1);
    const distance = frac * leg.length;
    const next = leg.distances.findIndex(v => v > distance);
    const pos = leg.path.at(-1)?.clone();

    if (!pos) {
      actor.group.visible = actor.trail.visible = false;
      continue;
    }

    let walking = false;
    if (next > 0 && leg.length > 0.02) {
      const before = leg.path[next - 1];
      const after = leg.path[next];
      const segLen = leg.distances[next] - leg.distances[next - 1];
      const segFrac = segLen > 1e-6 ? (distance - leg.distances[next - 1]) / segLen : 0;
      pos.copy(before).lerp(after, segFrac);
      const dx = after.x - before.x;
      const dz = after.z - before.z;
      if (dx * dx + dz * dz > 1e-6) {
        actor.group.rotation.y = Math.atan2(dx, dz);
        walking = true;
      }
    }

    actor.group.position.copy(pos);
    actor.group.position.y = walking ? Math.abs(Math.sin(t * 11)) * 0.025 : 0;
    actor.group.visible = t >= start && t < actor.stops.at(-1)[0] + 0.4;

    const swing = walking && t >= start ? Math.sin(t * 11) * 0.58 : 0;
    actor.legs.forEach((hip, i) => { hip.rotation.x = i === 0 ? swing : -swing; });
    actor.arms.forEach((sh, i) => { sh.rotation.x = i === 0 ? -swing * 0.72 : swing * 0.72; });

    const trailPoints = paths.slice(0, active).flatMap(item => item.path);
    trailPoints.push(...leg.path.slice(0, next < 0 ? leg.path.length : next), pos);
    quality.trace(actor, trailPoints);
    actor.trail.visible = t >= start && trailFade > 0.01;
    if (actor.trailMid?.material) actor.trailMid.material.opacity = 0.65 * trailFade;
    if (actor.trailHalo?.material) actor.trailHalo.material.opacity = 0.24 * trailFade;
    if (actor.trailAura?.material) actor.trailAura.material.opacity = 0.07 * trailFade;
    if (actor.trail.material) actor.trail.material.opacity = trailFade;
  }
}

function draw() {
  renderStory(storyTime(time));

  timeline.value = String(time);
  document.querySelector('#time').textContent = new Date(time*1000).toISOString().slice(14,19)+' / 01:04';
}
function renderStory(time) {
  const portrait = camera.aspect < 1;
  const fit = portrait ? 1.38 : 1.0;
  const angle = yaw;

  // Pure vertical overhead telephoto camera (fov = 20°, near-orthographic)
  const overheadFov = 20;
  const tanHalf = Math.tan(T.MathUtils.degToRad(overheadFov * 0.5));
  const unitCenterX = 0.18;
  const targetZ = portrait ? 0.48 : 0.35;
  const minVisW = portrait ? 13.8 : 14.0;
  const minVisH = 14.8;
  const visH = Math.max(minVisH, minVisW / Math.max(0.35, camera.aspect));
  const overheadY = visH / (2 * tanHalf);

  const yawMag = Math.min(18, Math.abs(angle) * 16);
  camera.fov = overheadFov;
  camera.updateProjectionMatrix();
  camera.position.set(
    unitCenterX + Math.sin(angle) * yawMag,
    overheadY,
    targetZ + (Math.abs(angle) > 0.001 ? Math.cos(angle) * yawMag : 0.02),
  );
  camera.lookAt(unitCenterX, 0, targetZ);

  updateActors(time);
  finish(time, camera, sun, ambient, lights, angle, fit, quality.desk, {
    x: unitCenterX, y: overheadY, z: targetZ, fov: overheadFov, aspect: camera.aspect,
  });

  // Opening choreography:
  // 0-2s: flat 2D blueprint on oak desk + architect props
  // 2-3s: electric blue (#48a6ff) wall outline glow + wall extrusion begins
  // 3-7s: 3/4 tilted architectural pure white maquette
  // 7.5s: cut to pure overhead telephoto (fov 20°) and restore real wood/stone/tile materials
  const bluePower = smooth((time - 1.85) / 0.45) * (1 - smooth((time - 2.95) / 0.55));
  const rise = smooth((time - 2.0) / 1.5);
  const winRise = smooth((time - 2.2) / 1.4);
  const furnRise = smooth((time - 2.75) / 1.3);

  setArchWhiteModel(time >= 2.0 && time < 7.5);
  wallOutlines.visible = bluePower > 0.01 && time < 7.5;
  if (wallOutlines.visible) {
    blueRiseGroup.scale.y = Math.max(0.01, rise);
    blueLineMat.opacity = 0.95 * bluePower;
    blueFloorCoreMat.opacity = 0.95 * bluePower;
    blueFloorHaloMat.opacity = 0.28 * bluePower;
  }

  // 7.5s circular material-reveal scan ring
  if (time >= 7.5 && time < 8.45) {
    const pRing = smooth((time - 7.5) / 0.85);
    const s = T.MathUtils.lerp(0.4, 10.5, pRing);
    revealRing.visible = true;
    revealRing.scale.setScalar(s);
    const alpha = Math.sin(pRing * Math.PI);
    ringInnerMat.opacity = 0.48 * alpha;
    ringOuterMat.opacity = 0.16 * alpha;
  } else {
    revealRing.visible = false;
  }

  if (time < 7.5) {
    paper.visible = true;
    paperMaterial.opacity = 1;

    walls.visible = rise > 0.005;
    walls.scale.y = Math.max(0.001, rise);
    windows.visible = winRise > 0.005;
    windows.scale.y = Math.max(0.001, winRise);

    floorSlabs.visible = false;
    furniture.visible = furnRise > 0.005;
    furniture.scale.y = Math.max(0.001, furnRise);

    scene.background.copy(paperBackdrop);

    // Desk framing (0-2s wide enough for coffee cup/ruler/pen) -> 3/4 white model (3-7s) -> overhead (7.5s)
    const deskVisH = Math.max(15.6, (portrait ? 15.8 : 16.0) / Math.max(0.35, camera.aspect));
    const deskY = deskVisH / (2 * tanHalf);
    const deskCam = new T.Vector3(unitCenterX, deskY, targetZ + 0.02);

    const tiltIn = smooth((time - 2.0) / 1.15);
    const maquetteBlend = tiltIn;

    const fov34 = portrait ? 36 : 28;
    const tan34 = Math.tan(T.MathUtils.degToRad(fov34 * 0.5));
    const minW34 = portrait ? 19.4 : 18.0;
    const minH34 = 12.2;
    const dist34 = Math.max(
      minH34 / (2 * tan34),
      minW34 / (2 * tan34 * Math.max(0.35, camera.aspect)),
    );
    const az = T.MathUtils.lerp(0, -0.36, smooth((time - 2.7) / 1.4))
      + T.MathUtils.lerp(0, 0.48, smooth((time - 4.1) / 2.8)) + angle;
    const elev = 0.9;
    const cam34 = new T.Vector3(
      unitCenterX + Math.sin(az) * Math.cos(elev) * dist34,
      Math.sin(elev) * dist34,
      targetZ + Math.cos(az) * Math.cos(elev) * dist34,
    );

    camera.position.copy(deskCam).lerp(cam34, tiltIn);
    const activeFov = T.MathUtils.lerp(overheadFov, fov34, maquetteBlend);
    camera.fov = activeFov;
    camera.updateProjectionMatrix();
    camera.lookAt(unitCenterX, 0, targetZ);
  } else {
    paper.visible = false;
    walls.visible = true;
    walls.scale.y = 1;
    windows.visible = true;
    windows.scale.y = 1;
    floorSlabs.visible = true;
    furniture.visible = true;
    furniture.scale.y = 1;
  }

  updateNarration(time);




  renderer.render(scene, camera);
  document.querySelector('#startup').hidden = true;
}

function frame(now) {
  const advancing = playing;
  if (playing) time = Math.min(DURATION, time + Math.min((now - last) / 1000, 0.1));
  if (time >= DURATION && playing) {
    setPlaying(false);
  }
  last = now;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const resized = camera.aspect !== w / h || Math.floor(w * renderer.getPixelRatio()) !== canvas.width;
  if (resized) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  if (advancing || resized) draw();
  requestAnimationFrame(frame);
}

window.demo = {
  seek(t) {
    time = t;
    setPlaying(false);
    draw();
  },
  renderer,
  scene,
  people,
  duration: DURATION,
};

requestAnimationFrame(frame);
