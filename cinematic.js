import * as T from './vendor/three.module.min.js';

export function makeFinish(scene, building, home, footprintWorld, lampMats = {}, lampBlooms = {}) {
  // Hide the giant backdrop shadow plane so the cutaway apartment floats cleanly without sprawling backdrop shadows
  const floor = scene.children.find(o => o.isMesh && o.geometry.parameters?.width === 200);
  if (floor) {
    floor.visible = false;
    floor.castShadow = false;
  }

  const daytime = new T.Color('#dcd5c8');
  const afternoon = new T.Color('#cbc4b6');
  const twilight = new T.Color('#727a9b');
  const eveningBg = new T.Color('#404a68');
  const night = new T.Color('#0e1424');

  // Subtle gallery AO contact shadow plate directly under the apartment footprint (t = 7.5 .. 38s)
  const towerShape = new T.Shape();
  footprintWorld.forEach(([x, z], i) => (i ? towerShape.lineTo(x, -z) : towerShape.moveTo(x, -z)));
  towerShape.closePath();

  const aoGeo = new T.ShapeGeometry(towerShape);
  aoGeo.rotateX(Math.PI / 2);
  const aoMat = new T.MeshBasicMaterial({
    color: '#2b2722', transparent: true, opacity: 0.14, depthWrite: false,
  });
  const aoPlate = new T.Mesh(aoGeo, aoMat);
  aoPlate.position.set(0.06, -0.04, 0.08);
  aoPlate.scale.set(1.035, 1, 1.035);
  aoPlate.visible = false;
  home.add(aoPlate);

  // Deterministic PRNG for procedural architectural textures
  let tSeed = 409;
  const tRand = () => {
    tSeed = (tSeed * 1664525 + 1013904223) >>> 0;
    return tSeed / 4294967296;
  };

  function makeLitWindowTex(style) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const cfg = {
      warm: ['#fff2d4', '#ffca78', '#b86c2c', 'rgba(255,244,218,0.25)'],
      lit: ['#ffead0', '#f3b25a', '#9e5c24', 'rgba(255,236,204,0.22)'],
      soft: ['#ffe0b8', '#d98f42', '#7d461d', 'rgba(255,224,185,0.20)'],
      cool: ['#eef6ff', '#a8ccf5', '#4b6b96', 'rgba(235,245,255,0.24)'],
      glass: ['#26364e', '#1a2639', '#0f1726', 'rgba(130,170,220,0.12)'],
    }[style];

    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, cfg[0]);
    grad.addColorStop(0.55, cfg[1]);
    grad.addColorStop(1, cfg[2]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);

    // Subtle interior ceiling glow & vertical sheer curtain folds at edges
    g.fillStyle = cfg[3];
    for (let x = 0; x < 24; x += 6) g.fillRect(x, 0, 3, 128);
    for (let x = 104; x < 128; x += 6) g.fillRect(x, 0, 3, 128);

    // Crisp subtle window mullion bars
    g.fillStyle = 'rgba(20, 26, 38, 0.42)';
    g.fillRect(62, 0, 4, 128);
    g.fillRect(0, 82, 128, 3);

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.repeat.set(1 / 14.6, 1 / 7.0);
    tex.offset.set(0.5, 0.5);
    return tex;
  }

  function makePoolTex() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 16, 128, 128, 148);
    grad.addColorStop(0, '#4be4f7');
    grad.addColorStop(0.62, '#27b8d8');
    grad.addColorStop(1, '#12698a');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 42; i++) {
      const rx = tRand() * 256;
      const ry = tRand() * 256;
      const r = 10 + tRand() * 22;
      const cg = g.createRadialGradient(rx, ry, 1, rx, ry, r);
      cg.addColorStop(0, 'rgba(210, 252, 255, 0.24)');
      cg.addColorStop(1, 'rgba(100, 225, 248, 0)');
      g.fillStyle = cg;
      g.beginPath();
      g.arc(rx, ry, r, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.repeat.set(1 / 14.6, 1 / 7.0);
    tex.offset.set(0.5, 0.5);
    return tex;
  }

  function makeSkylineFacadeTex(seed) {
    let s = seed;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#0d1424';
    g.fillRect(0, 0, 256, 512);

    const cols = 12;
    const rows = 36;
    const cw = 256 / cols;
    const rh = 512 / rows;
    for (let r = 1; r < rows - 1; r++) {
      // Dark mechanical floor bands every ~11 floors
      if (r % 11 === 0) continue;
      for (let col = 0; col < cols; col++) {
        if (rnd() > 0.48) continue;
        const p = rnd();
        g.fillStyle = p < 0.45 ? '#ffd588' : p < 0.72 ? '#fff2d2' : p < 0.88 ? '#f2a84c' : '#95bef5';
        g.fillRect(col * cw + 4, r * rh + 3, cw - 8, rh - 6);
      }
    }
    // Crisp rooftop crown beacon strip
    g.fillStyle = seed % 2 ? '#ffd285' : '#9cc3f5';
    g.fillRect(14, 3, 228, 3);

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function makeSkyBackdropTex() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 512;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0a1020');
    grad.addColorStop(0.55, '#16223d');
    grad.addColorStop(0.84, '#223254');
    grad.addColorStop(1, '#121b2e');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 512);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.repeat.set(1 / 14.6, 1 / 7.0);
    tex.offset.set(0.5, 0.5);
    return tex;
  }

  // Light-colored architectural facade palette (浅色立面高层塔楼)
  const facadeMat = new T.MeshStandardMaterial({ color: '#d4dae3', roughness: 0.72 });
  const trimMat = new T.MeshStandardMaterial({ color: '#edf1f7', roughness: 0.62 });
  const roofDeckMat = new T.MeshStandardMaterial({ color: '#c4cbd6', roughness: 0.78 });
  const mullionMat = new T.MeshStandardMaterial({ color: '#394354', roughness: 0.48 });
  const balconyGlassMat = new T.MeshStandardMaterial({
    color: '#8fa8c2', transparent: true, opacity: 0.22, roughness: 0.16, depthWrite: false,
  });

  const glassTex = makeLitWindowTex('glass');
  const warmTex = makeLitWindowTex('warm');
  const litTex = makeLitWindowTex('lit');
  const softTex = makeLitWindowTex('soft');
  const coolTex = makeLitWindowTex('cool');

  const glassMat = new T.MeshStandardMaterial({ map: glassTex, color: '#ffffff', roughness: 0.35, metalness: 0.08 });
  const litMat = new T.MeshStandardMaterial({
    map: litTex, color: '#ffffff', emissive: '#ef9d43', emissiveMap: litTex, emissiveIntensity: 1.15, roughness: 0.35,
  });
  const warmLitMat = new T.MeshStandardMaterial({
    map: warmTex, color: '#ffffff', emissive: '#ffbf6e', emissiveMap: warmTex, emissiveIntensity: 1.35, roughness: 0.3,
  });
  const softLitMat = new T.MeshStandardMaterial({
    map: softTex, color: '#ffffff', emissive: '#d68238', emissiveMap: softTex, emissiveIntensity: 0.95, roughness: 0.4,
  });
  const coolLitMat = new T.MeshStandardMaterial({
    map: coolTex, color: '#ffffff', emissive: '#89b3eb', emissiveMap: coolTex, emissiveIntensity: 0.85, roughness: 0.38,
  });

  const FLOORS = 25;
  const FLOOR_H = 2.85;
  const GROUND_Y = -FLOORS * FLOOR_H; // -71.25m

  function addBox(parent, x, y, z, w, h, d, mat) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // Batched window & balcony instancer across 25-story towers
  const windowBatches = {
    glass: [],
    lit: [],
    warm: [],
    soft: [],
    cool: [],
    trim: [],
    pilaster: [],
    balcony: [],
  };
  const dummy = new T.Object3D();
  function pushBox(bucket, x, y, z, w, h, d, ry = 0) {
    windowBatches[bucket].push({ x, y, z, w, h, d, ry });
  }
  function flushWindowBatches(parent) {
    const unitBox = new T.BoxGeometry(1, 1, 1);
    const matMap = {
      glass: glassMat,
      lit: litMat,
      warm: warmLitMat,
      soft: softLitMat,
      cool: coolLitMat,
      trim: mullionMat,
      pilaster: facadeMat,
      balcony: balconyGlassMat,
    };
    for (const [key, items] of Object.entries(windowBatches)) {
      if (!items.length) continue;
      const im = new T.InstancedMesh(unitBox, matMap[key], items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.ry, 0);
        dummy.scale.set(it.w, it.h, it.d);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      parent.add(im);
    }
  }

  function populateTowerFacade(yBase, floorCount, seedOffset = 0, includeWing = true) {
    const southBays = [
      { x: -4.8, z: 5.42, w: 2.35, bal: false },
      { x: -1.4, z: 5.08, w: 2.10, bal: true },
      { x: 1.5, z: 5.08, w: 3.10, bal: true },
      { x: 4.9, z: 5.08, w: 2.30, bal: true },
    ];
    if (includeWing) {
      southBays.push({ x: 8.4, z: 4.32, w: 2.35, bal: true }, { x: 11.7, z: 4.32, w: 2.35, bal: false });
    }
    const westBays = [{ z: 3.3, w: 2.4 }, { z: 0.8, w: 1.5 }, { z: -2.9, w: 1.6 }];
    const eastX = includeWing ? 13.92 : 6.50;
    const eastBays = [{ x: eastX, z: 2.4, w: 2.1 }, { x: eastX, z: -1.2, w: 2.0 }, { x: eastX, z: -3.7, w: 1.4 }];

    for (let f = 0; f < floorCount; f++) {
      const y = yBase + f * FLOOR_H;
      southBays.forEach((b, idx) => {
        const roll = (f * 13 + idx * 7 + seedOffset) % 14;
        const bucket = roll < 2 ? 'warm' : roll < 5 ? 'lit' : roll === 6 ? 'soft' : roll === 7 ? 'cool' : 'glass';
        pushBox(bucket, b.x, y + 1.46, b.z, b.w, 1.82, 0.08);
        pushBox('pilaster', b.x - b.w * 0.5 - 0.10, y + 1.44, b.z + 0.08, 0.20, 2.65, 0.16);
        pushBox('trim', b.x, y + 0.56, b.z + 0.08, b.w + 0.06, 0.045, 0.04);
        if (b.bal) {
          pushBox('balcony', b.x, y + 0.56, b.z + 0.24, b.w + 0.12, 0.96, 0.04);
          pushBox('trim', b.x, y + 1.05, b.z + 0.24, b.w + 0.14, 0.04, 0.05);
        }
      });

      westBays.forEach((b, idx) => {
        const roll = (f * 7 + idx * 5 + seedOffset) % 11;
        const bucket = roll < 2 ? 'warm' : roll < 4 ? 'lit' : 'glass';
        pushBox(bucket, -6.16, y + 1.46, b.z, 0.08, 1.82, b.w);
        pushBox('trim', -6.20, y + 1.46, b.z, 0.05, 1.82, 0.05);
      });

      eastBays.forEach((b, idx) => {
        const roll = (f * 11 + idx * 3 + seedOffset) % 11;
        const bucket = roll < 2 ? 'warm' : roll < 4 ? 'lit' : 'glass';
        pushBox(bucket, b.x, y + 1.46, b.z, 0.08, 1.82, b.w);
      });
    }
  }

  function buildNeighborTower(parent, tx, tz, w, d, floors, seed) {
    const g = new T.Group();
    g.position.set(tx, GROUND_Y, tz);
    parent.add(g);

    const h = floors * FLOOR_H;
    addBox(g, 0, h / 2, 0, w, h, d, facadeMat);

    // Protruding bright off-white slab ledges
    const slabGeo = new T.BoxGeometry(w + 0.50, 0.24, d + 0.50);
    const slabs = new T.InstancedMesh(slabGeo, trimMat, floors + 1);
    for (let f = 0; f <= floors; f++) {
      dummy.position.set(0, f * FLOOR_H + 0.06, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slabs.setMatrixAt(f, dummy.matrix);
    }
    slabs.instanceMatrix.needsUpdate = true;
    g.add(slabs);

    // Open-frame architectural rooftop crown pergola (白色镂空顶框)
    addBox(g, 0, h + 0.42, 0, w * 0.56, 0.84, d * 0.54, roofDeckMat);
    const crownY = h + 1.55;
    addBox(g, 0, crownY, d * 0.46, w + 0.24, 0.24, 0.26, trimMat);
    addBox(g, 0, crownY, -d * 0.46, w + 0.24, 0.24, 0.26, trimMat);
    addBox(g, -w * 0.46, crownY, 0, 0.26, 0.24, d + 0.24, trimMat);
    addBox(g, w * 0.46, crownY, 0, 0.26, 0.24, d + 0.24, trimMat);
    for (const cx of [-w * 0.46, 0, w * 0.46]) {
      for (const cz of [-d * 0.46, d * 0.46]) {
        addBox(g, cx, h + 0.78, cz, 0.26, 1.55, 0.26, trimMat);
      }
    }

    for (let f = 0; f < floors; f++) {
      const y = GROUND_Y + f * FLOOR_H;
      const cols = Math.max(3, Math.floor(w / 2.6));
      for (let c = 0; c < cols; c++) {
        const wx = tx - w * 0.36 + (cols > 1 ? (c / (cols - 1)) * w * 0.72 : 0);
        const roll = (f * 17 + c * 9 + seed) % 13;
        const bFront = roll < 2 ? 'warm' : roll < 5 ? 'lit' : roll === 6 ? 'soft' : roll === 8 ? 'cool' : 'glass';
        const bBack = (roll + 4) % 13 < 4 ? 'lit' : 'glass';
        pushBox(bFront, wx, y + 1.44, tz + d / 2 + 0.04, 1.65, 1.72, 0.06);
        pushBox(bBack, wx, y + 1.44, tz - d / 2 - 0.04, 1.65, 1.72, 0.06);
        pushBox('balcony', wx, y + 0.56, tz + d / 2 + 0.20, 1.72, 0.92, 0.04);
      }
      const sideCols = Math.max(2, Math.floor(d / 2.9));
      for (let c = 0; c < sideCols; c++) {
        const wz = tz - d * 0.34 + (sideCols > 1 ? (c / (sideCols - 1)) * d * 0.68 : 0);
        const roll = (f * 13 + c * 5 + seed) % 11;
        const b = roll < 2 ? 'warm' : roll === 3 ? 'lit' : 'glass';
        pushBox(b, tx - w / 2 - 0.04, y + 1.44, wz, 0.06, 1.72, 1.65);
        pushBox(b, tx + w / 2 + 0.04, y + 1.44, wz, 0.06, 1.72, 1.65);
      }
    }
  }

  building.clear();
  const towerBody = new T.Group();
  const community = new T.Group();
  building.add(towerBody, community);

  // Night horizon sky gradient dome behind city skyline
  const skyDome = new T.Mesh(
    new T.CylinderGeometry(285, 285, 290, 48, 1, true),
    new T.MeshBasicMaterial({ map: makeSkyBackdropTex(), side: T.BackSide, depthWrite: false, fog: false }),
  );
  skyDome.position.set(0, 18, 0);
  community.add(skyDome);

  // Main Tower Shaft below top-floor cutaway (25 floors: y = -71.25 .. 0)
  const mainShaftGeo = new T.ExtrudeGeometry(towerShape, { depth: FLOORS * FLOOR_H, bevelEnabled: false });
  mainShaftGeo.rotateX(-Math.PI / 2);
  const mainShaft = new T.Mesh(mainShaftGeo, facadeMat);
  mainShaft.position.y = GROUND_Y;
  mainShaft.receiveShadow = true;
  towerBody.add(mainShaft);

  // Protruding bright horizontal floor slab edges on main unit footprint
  const slabGeo = new T.ExtrudeGeometry(towerShape, { depth: 0.24, bevelEnabled: false });
  slabGeo.rotateX(-Math.PI / 2);
  const mainSlabs = new T.InstancedMesh(slabGeo, trimMat, FLOORS + 1);
  for (let f = 0; f <= FLOORS; f++) {
    dummy.position.set(0, GROUND_Y + f * FLOOR_H, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1.028, 1, 1.028);
    dummy.updateMatrix();
    mainSlabs.setMatrixAt(f, dummy.matrix);
  }
  mainSlabs.instanceMatrix.needsUpdate = true;
  towerBody.add(mainSlabs);

  // Adjacent East residential core / mirror wing (schematic) + white open-frame sky-crown pergola
  const wingCenterX = 10.22;
  const wingW = 7.4;
  const wingD = 9.55;
  const wingZ = -0.5;
  addBox(towerBody, wingCenterX, GROUND_Y / 2, wingZ, wingW, -GROUND_Y, wingD, facadeMat);
  const wingSlabGeo = new T.BoxGeometry(wingW + 0.44, 0.24, wingD + 0.44);
  const wingSlabs = new T.InstancedMesh(wingSlabGeo, trimMat, FLOORS + 1);
  for (let f = 0; f <= FLOORS; f++) {
    dummy.position.set(wingCenterX, GROUND_Y + f * FLOOR_H + 0.08, wingZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wingSlabs.setMatrixAt(f, dummy.matrix);
  }
  wingSlabs.instanceMatrix.needsUpdate = true;
  towerBody.add(wingSlabs);

  // Top roof terrace & white open-frame sky-crown pergola on East core/wing beside open cutaway apartment
  addBox(towerBody, wingCenterX, 1.32, wingZ, wingW, 2.64, wingD, facadeMat);
  addBox(towerBody, wingCenterX, 2.66, wingZ, wingW + 0.16, 0.14, wingD + 0.16, roofDeckMat);
  addBox(towerBody, wingCenterX, 2.95, wingZ + wingD / 2, wingW + 0.14, 0.42, 0.16, trimMat);
  addBox(towerBody, wingCenterX, 2.95, wingZ - wingD / 2, wingW + 0.14, 0.42, 0.16, trimMat);
  addBox(towerBody, wingCenterX + wingW / 2, 2.95, wingZ, 0.16, 0.42, wingD + 0.14, trimMat);
  addBox(towerBody, 10.1, 3.25, -2.0, 3.2, 1.10, 3.0, roofDeckMat);
  for (let b = -1; b <= 1; b++) {
    addBox(towerBody, 10.22, 4.10, wingZ + b * 2.8, wingW + 0.1, 0.18, 0.20, trimMat);
  }
  addBox(towerBody, wingCenterX + wingW / 2 - 0.1, 4.10, wingZ, 0.20, 0.18, wingD + 0.1, trimMat);
  addBox(towerBody, wingCenterX - wingW / 2 + 0.1, 4.10, wingZ, 0.20, 0.18, wingD + 0.1, trimMat);
  for (const px of [wingCenterX - wingW / 2 + 0.1, wingCenterX + wingW / 2 - 0.1]) {
    for (const pz of [wingZ - 2.8, wingZ, wingZ + 2.8]) {
      addBox(towerBody, px, 3.40, pz, 0.20, 1.42, 0.20, trimMat);
    }
  }

  // Populate facade windows on main tower + 4 neighboring light-facade towers
  populateTowerFacade(GROUND_Y, FLOORS, 3, true);
  buildNeighborTower(community, -26, -15, 13.5, 10.5, 23, 5);
  buildNeighborTower(community, 32, -13, 14.0, 10.8, 25, 9);
  buildNeighborTower(community, -36, 12, 12.2, 10.0, 19, 13);
  buildNeighborTower(community, 40, 14, 12.6, 10.2, 21, 17);

  // Foreground low-rise 3-story modern lit clubhouse/podium framing foreground edge cleanly
  const podium = new T.Group();
  podium.position.set(3.5, GROUND_Y, 39.5);
  community.add(podium);
  addBox(podium, 0, 4.75, 0, 24, 9.5, 7.8, facadeMat);
  for (let pf = 0; pf <= 3; pf++) {
    addBox(podium, 0, pf * 3.1, 0, 24.5, 0.22, 8.2, trimMat);
  }
  addBox(podium, 0, 9.75, 0, 20, 0.5, 5.8, roofDeckMat);
  for (let pc = -3; pc <= 3; pc++) {
    const wx = 3.5 + pc * 3.0;
    for (let pf = 0; pf < 3; pf++) {
      const b = (pf + Math.abs(pc)) % 3 === 0 ? 'lit' : 'warm';
      pushBox(b, wx, GROUND_Y + pf * 3.1 + 1.55, 39.5 - 3.93, 2.1, 2.1, 0.08);
      pushBox(b, wx, GROUND_Y + pf * 3.1 + 1.55, 39.5 + 3.93, 2.1, 2.1, 0.08);
    }
  }
  flushWindowBatches(community);

  // Landscaped community courtyard at ground level (y = GROUND_Y)
  const groundMat = new T.MeshStandardMaterial({ color: '#1b3124', roughness: 0.94 });
  const plazaMat = new T.MeshStandardMaterial({ color: '#3b4658', roughness: 0.82 });
  const pathMat = new T.MeshStandardMaterial({ color: '#556377', roughness: 0.78 });
  const woodDeckMat = new T.MeshStandardMaterial({ color: '#7c5a3c', roughness: 0.78 });
  const copingMat = new T.MeshStandardMaterial({ color: '#cdd5e0', roughness: 0.65 });
  const poolMat = new T.MeshStandardMaterial({
    map: makePoolTex(), color: '#ffffff', emissive: '#1ba4cc', emissiveMap: makePoolTex(),
    emissiveIntensity: 1.15, roughness: 0.74, metalness: 0.0,
  });
  const bollardMat = new T.MeshBasicMaterial({ color: '#ffdf9e', toneMapped: false });

  addBox(community, 0, GROUND_Y - 0.35, 5, 340, 0.7, 340, groundMat);
  addBox(community, 3.8, GROUND_Y + 0.05, 0.5, 25, 0.12, 15, plazaMat);
  addBox(community, -1, GROUND_Y + 0.05, 21.5, 62, 0.08, 3.4, pathMat);
  addBox(community, 18.0, GROUND_Y + 0.05, 7.5, 3.4, 0.08, 48, pathMat);
  addBox(community, -15.5, GROUND_Y + 0.05, 9.0, 3.2, 0.08, 38, pathMat);

  // Rounded-corner glowing resort swimming pool + warm wood sun-deck
  const pw = 14.6, pd = 7.0, pr = 1.6;
  const poolShape = new T.Shape();
  poolShape.moveTo(-pw / 2 + pr, -pd / 2);
  poolShape.lineTo(pw / 2 - pr, -pd / 2);
  poolShape.quadraticCurveTo(pw / 2, -pd / 2, pw / 2, -pd / 2 + pr);
  poolShape.lineTo(pw / 2, pd / 2 - pr);
  poolShape.quadraticCurveTo(pw / 2, pd / 2, pw / 2 - pr, pd / 2);
  poolShape.lineTo(-pw / 2 + pr, pd / 2);
  poolShape.quadraticCurveTo(-pw / 2, pd / 2, -pw / 2, pd / 2 - pr);
  poolShape.lineTo(-pw / 2, -pd / 2 + pr);
  poolShape.quadraticCurveTo(-pw / 2, -pd / 2, -pw / 2 + pr, -pd / 2);

  const poolDeckGeo = new T.ExtrudeGeometry(poolShape, { depth: 0.14, bevelEnabled: false });
  poolDeckGeo.rotateX(-Math.PI / 2);
  const poolDeck = new T.Mesh(poolDeckGeo, copingMat);
  poolDeck.position.set(8.2, GROUND_Y + 0.02, 14.2);
  poolDeck.scale.set(1.10, 1, 1.15);
  community.add(poolDeck);

  const poolGeo = new T.ExtrudeGeometry(poolShape, { depth: 0.16, bevelEnabled: false });
  poolGeo.rotateX(-Math.PI / 2);
  const poolMesh = new T.Mesh(poolGeo, poolMat);
  poolMesh.position.set(8.2, GROUND_Y + 0.05, 14.2);
  community.add(poolMesh);

  // Warm timber sun-deck beside pool
  addBox(community, -2.2, GROUND_Y + 0.08, 14.2, 5.2, 0.10, 6.6, woodDeckMat);

  // Soft courtyard & warm park illumination
  const courtyardLight = new T.PointLight('#b4d6f2', 0, 130, 1.15);
  courtyardLight.position.set(2, GROUND_Y + 26, 16);
  community.add(courtyardLight);
  const parkWarmLight = new T.PointLight('#ffd08a', 0, 85, 1.25);
  parkWarmLight.position.set(-4, GROUND_Y + 14, 15);
  community.add(parkWarmLight);
  const poolGlow = new T.PointLight('#36cff0', 0, 26, 1.5);
  poolGlow.position.set(8.2, GROUND_Y + 2.2, 14.2);
  community.add(poolGlow);

  // Lush smooth multi-cluster rounded trees in 4 painterly tones
  const treeCoords = [
    [-11, 9], [-14, 15], [-10, 23], [-18, 22], [-21, 5], [-19, -5], [-11, -11],
    [18, 10], [20, 19], [23, 14], [25, 4], [22, -7], [14, -12], [2, -13],
    [-4, 12], [-7, 17], [-6, 25], [3, 26], [11, 26], [-23, 25], [24, 24],
    [-16, -18], [8, -19], [-28, -2], [28, -2], [-20, 14], [19, 27], [-12, 31],
    [18, 34], [-25, 32], [-34, 2], [40, 4], [16, -24], [-10, -24], [-16, 28],
    [25, 29], [-28, 19], [29, 22], [-8, -17], [21, -18],
  ];
  const trunkMat = new T.MeshStandardMaterial({ color: '#4d3b2c', roughness: 0.9 });
  const foliageMats = [
    new T.MeshStandardMaterial({ color: '#2c5b38', roughness: 0.85 }),
    new T.MeshStandardMaterial({ color: '#3d7045', roughness: 0.85 }),
    new T.MeshStandardMaterial({ color: '#517d47', roughness: 0.85 }),
    new T.MeshStandardMaterial({ color: '#8a6134', roughness: 0.85 }),
  ];
  const trunkGeo = new T.CylinderGeometry(0.22, 0.34, 2.2, 8);
  const sphereGeo = new T.SphereGeometry(1.75, 14, 10);
  const trunks = new T.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const clustersByTone = foliageMats.map(() => []);

  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.85 + ((i * 37) % 10) * 0.055;
    dummy.position.set(tx, GROUND_Y + 1.1 * s, tz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const toneMain = i % 7 === 0 ? 3 : i % 3;
    const toneSub = (toneMain + 1) % 3;
    clustersByTone[toneMain].push({ x: tx, y: GROUND_Y + 2.85 * s, z: tz, sx: s * 1.12, sy: s * 1.05, sz: s * 1.12 });
    clustersByTone[toneSub].push({ x: tx + 0.65 * s, y: GROUND_Y + 3.35 * s, z: tz - 0.38 * s, sx: s * 0.84, sy: s * 0.82, sz: s * 0.84 });
    clustersByTone[(toneMain + 2) % 3].push({ x: tx - 0.58 * s, y: GROUND_Y + 2.65 * s, z: tz + 0.45 * s, sx: s * 0.76, sy: s * 0.78, sz: s * 0.76 });
  });
  trunks.instanceMatrix.needsUpdate = true;
  community.add(trunks);

  clustersByTone.forEach((items, idx) => {
    if (!items.length) return;
    const im = new T.InstancedMesh(sphereGeo, foliageMats[idx], items.length);
    items.forEach((it, j) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      im.setMatrixAt(j, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    community.add(im);
  });

  // Warm garden path bollards (strictly outside pool & wood deck)
  const bollardCoords = [];
  const inPool = (x, z) => x > -5.5 && x < 17.2 && z > 9.5 && z < 19.2;
  for (let bx = -24; bx <= 24; bx += 6) {
    if (!inPool(bx, 20.1)) bollardCoords.push([bx, 20.1]);
    if (!inPool(bx, 23.0)) bollardCoords.push([bx, 23.0]);
  }
  for (let bz = -8; bz <= 26; bz += 6) {
    if (!inPool(18.0, bz)) bollardCoords.push([18.0, bz]);
    if (!inPool(-13.6, bz)) bollardCoords.push([-13.6, bz]);
  }
  const bollards = new T.InstancedMesh(new T.BoxGeometry(0.22, 0.65, 0.22), bollardMat, bollardCoords.length);
  bollardCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, GROUND_Y + 0.35, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bollards.setMatrixAt(i, dummy.matrix);
  });
  bollards.instanceMatrix.needsUpdate = true;
  community.add(bollards);

  // High-density panoramic city skyline with textured micro-windows (15,000+ crisp lights in 3 draw calls)
  const skylineBuckets = [[], [], []];
  let cSeed = 101;
  const cRand = () => {
    cSeed = (cSeed * 1664525 + 1013904223) >>> 0;
    return cSeed / 4294967296;
  };
  for (let i = 0; i < 96; i++) {
    const ring = i < 48 ? 0 : i < 76 ? 1 : 2;
    const count = ring === 0 ? 48 : ring === 1 ? 28 : 20;
    const idx = ring === 0 ? i : ring === 1 ? i - 48 : i - 76;
    const tFrac = idx / Math.max(1, count - 1);
    const theta = T.MathUtils.lerp(-2.3, 2.3, tFrac) + (cRand() - 0.5) * 0.08;
    const dist = (ring === 0 ? 104 : ring === 1 ? 150 : 196) + cRand() * 32;
    const sx = Math.sin(theta) * dist;
    const sz = -Math.cos(theta) * dist;
    const sw = 9.0 + cRand() * 10.5;
    const sd = 8.5 + cRand() * 8.5;
    const sh = (ring === 0 ? 54 : ring === 1 ? 78 : 98) + cRand() * 72;
    skylineBuckets[i % 3].push({ sx, sz, sw, sd, sh, ry: -theta });
  }
  const skyUnitBox = new T.BoxGeometry(1, 1, 1);
  const darkCapMat = new T.MeshBasicMaterial({ color: '#0d1424' });
  skylineBuckets.forEach((items, idx) => {
    if (!items.length) return;
    const tex = makeSkylineFacadeTex(301 + idx * 97);
    const sideMat = new T.MeshBasicMaterial({ map: tex, color: '#999eac', toneMapped: false });
    const im = new T.InstancedMesh(skyUnitBox, [sideMat, sideMat, darkCapMat, darkCapMat, sideMat, sideMat], items.length);
    items.forEach((b, j) => {
      dummy.position.set(b.sx, GROUND_Y + b.sh / 2, b.sz);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.set(b.sw, b.sh, b.sd);
      dummy.updateMatrix();
      im.setMatrixAt(j, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    community.add(im);
  });

  building.visible = false;

  const skyMoonColor = new T.Color('#c2d4ee');
  const daySunColor = new T.Color('#ffe8be');
  const noonSunColor = new T.Color('#fff5df');
  const lateSunColor = new T.Color('#ffc880');

  return (t, camera, sun, ambient, lights, angle, fit, desk, overheadCam = { x: 0.18, y: 42, z: 0.35, fov: 20, aspect: 1.6 }) => {
    const mix = (a, b) => T.MathUtils.smoothstep(t, a, b);

    const morningPhase = mix(7.5, 13.6);
    const twilightPhase = mix(13.2, 17.5);
    const evening = mix(17.5, 31.5);
    const dark = mix(31.5, 36.2);
    const pull = mix(38.0, 48.0);
    const pullFadeIn = mix(38.0, 39.6);

    scene.background
      .copy(daytime)
      .lerp(afternoon, morningPhase)
      .lerp(twilight, twilightPhase)
      .lerp(eveningBg, evening)
      .lerp(night, dark);

    aoPlate.visible = t >= 7.5 && t < 38.0;

    if (desk) {
      desk.visible = t < 7.5;
    }

    if (t < 7.5) {
      sun.castShadow = true;
      sun.position.set(16.8, 11.2, 11.8);
      sun.intensity = 2.65;
      sun.color.set('#fff6e6');
      ambient.color.set('#ffffff');
      ambient.groundColor.set('#c4beb4');
      ambient.intensity = 1.55;
    } else if (t < 38.0) {
      sun.castShadow = true;
      const az = T.MathUtils.lerp(1.18, -1.18, morningPhase);
      const radius = 22;
      const sunH = T.MathUtils.lerp(6.8, 10.9, Math.sin(morningPhase * Math.PI)) - twilightPhase * 2.2;
      sun.position.set(Math.sin(az) * radius, Math.max(4.5, sunH), Math.cos(az) * radius);

      const sunVis = (1 - 0.72 * twilightPhase) * (1 - 0.94 * dark);
      sun.intensity = (4.5 + 1.1 * Math.sin(morningPhase * Math.PI)) * sunVis;
      sun.color
        .copy(daySunColor)
        .lerp(noonSunColor, Math.sin(morningPhase * Math.PI))
        .lerp(lateSunColor, Math.max(0, (morningPhase - 0.55) / 0.45) * 0.75 + twilightPhase * 0.4);

      const nightAmb = mix(33.2, 36.8);
      ambient.color.set('#fffaf0').lerp(new T.Color('#6f84ab'), twilightPhase * 0.55 + dark * 0.45);
      ambient.groundColor.set('#b5a895').lerp(new T.Color('#070a14'), twilightPhase * 0.4 + nightAmb * 0.6);
      ambient.intensity = 1.22 - 0.54 * twilightPhase - 0.24 * evening - 0.365 * nightAmb;
    } else {
      sun.castShadow = false;
      sun.position.set(-48, 72, 88);
      sun.intensity = 1.25 * pullFadeIn;
      sun.color.copy(skyMoonColor);
      ambient.color.set('#9ab2d9');
      ambient.groundColor.set('#141c2c');
      ambient.intensity = 0.08 + 0.48 * pullFadeIn;
    }

    // Room-by-room practical lighting
    // lights: [0: living, 1: dining, 2: master, 3: bed1, 4: bed2, 5: kitchen, 6: study, 7: publicBath]
    const roomSchedule = [
      [16.8, 35.4],
      [15.8, 36.0],
      [30.2, 99.0],
      [29.8, 36.6],
      [24.5, 34.0],
      [15.0, 34.8],
      [13.5, 34.4],
      [21.8, 33.6],
    ];

    lights.forEach((light, i) => {
      const [onAt, offAt] = roomSchedule[i];
      const onMix = mix(onAt - 0.5, onAt + 0.7);
      const offMix = 1 - mix(offAt, offAt + 0.7);
      if (i === 2) {
        const bedsideDim = mix(36.3, 37.3);
        const level = T.MathUtils.lerp(16, 5.2, bedsideDim);
        light.intensity = level * onMix;
      } else {
        const peak = i <= 1 ? 20 : 14;
        light.intensity = peak * onMix * offMix;
      }
    });

    // Sync emissive practical lamps & optical blooms
    const power = i => (lights[i] ? Math.min(1.4, lights[i].intensity / 14) : 0);
    if (lampMats.living) lampMats.living.emissiveIntensity = power(0) * 1.6;
    if (lampMats.dining) lampMats.dining.emissiveIntensity = power(1) * 2.0;
    if (lampMats.master) lampMats.master.emissiveIntensity = Math.max(0, lights[2].intensity / 5.2) * 1.65;
    if (lampMats.kitchen) lampMats.kitchen.emissiveIntensity = power(5) * 1.9;
    if (lampMats.study) lampMats.study.emissiveIntensity = power(6) * 1.9;
    if (lampMats.bath) lampMats.bath.emissiveIntensity = power(7) * 1.8;

    const diningBoost = mix(32.2, 33.4) * (1 - mix(35.4, 36.2));
    if (lampBlooms.dining) {
      const dPow = Math.min(1, power(1) * 0.42 + diningBoost * 0.96);
      lampBlooms.dining.material.opacity = dPow;
      const dScale = 2.6 + diningBoost * 2.1;
      lampBlooms.dining.scale.set(dScale, dScale, 1);
    }
    if (lampBlooms.diningCore) {
      lampBlooms.diningCore.material.opacity = Math.min(1, power(1) * 0.35 + diningBoost * 0.98);
      const cScale = 1.15 + diningBoost * 0.95;
      lampBlooms.diningCore.scale.set(cScale, cScale, 1);
    }
    if (lampBlooms.kitchen) lampBlooms.kitchen.material.opacity = Math.min(0.75, power(5) * 0.65);
    if (lampBlooms.study) lampBlooms.study.material.opacity = Math.min(0.7, power(6) * 0.62);
    if (lampBlooms.livingRing1) lampBlooms.livingRing1.material.opacity = Math.min(0.55, power(0) * 0.45);
    if (lampBlooms.livingRing2) lampBlooms.livingRing2.material.opacity = Math.min(0.48, power(0) * 0.38);

    const masterOn = mix(30.0, 31.2);
    const rightOff = 1 - mix(36.3, 37.1);
    if (lampBlooms.masterL) {
      lampBlooms.masterL.material.opacity = masterOn * T.MathUtils.lerp(0.55, 0.82, mix(36.3, 37.3));
      const ms = 1.45 + 0.45 * mix(36.3, 37.3);
      lampBlooms.masterL.scale.set(ms, ms, 1);
    }
    if (lampBlooms.masterR) {
      lampBlooms.masterR.material.opacity = masterOn * 0.55 * rightOff;
    }

    // 3-Stage Rooftop Cutaway Tower & City Light Sea Pull-Back (t = 38.0 .. 50.0s)
    if (t >= 38.0) {
      building.visible = true;
      const portrait = (overheadCam.aspect || 1) < 1;

      const stage1 = mix(38.0, 41.5);
      const stage2 = mix(41.5, 45.8);
      const stage3 = mix(45.8, 50.0);

      const riseMix = mix(38.0, 40.6);
      building.position.y = -3.0 * (1 - riseMix);
      courtyardLight.intensity = 28 * mix(38.0, 40.8);
      parkWarmLight.intensity = 18 * mix(38.0, 40.8);
      poolGlow.intensity = 16 * mix(38.0, 40.8);

      home.position.y = 0;
      home.scale.setScalar(1);

      const p1X = overheadCam.x + 2.2 * stage1;
      const p1Y = T.MathUtils.lerp(overheadCam.y, portrait ? 130 : 110, stage1);
      const p1Z = overheadCam.z + 0.02 + 4.5 * stage1;
      const l1X = overheadCam.x + 2.2 * stage1;
      const l1Y = 0;
      const l1Z = overheadCam.z + 2.2 * stage1;
      const f1 = T.MathUtils.lerp(overheadCam.fov, portrait ? 25 : 23, stage1);

      const az2 = -0.36 + angle;
      const rad2 = portrait ? 102 : 94;
      const h2 = portrait ? 42 : 36;
      const p2 = new T.Vector3(2.2 + Math.sin(az2) * rad2, h2, Math.cos(az2) * rad2);
      const l2 = new T.Vector3(2.2, -20, 0);
      const f2 = portrait ? 54 : 32;

      const az3 = T.MathUtils.lerp(-0.36, -0.10, stage3) + angle;
      const rad3 = portrait ? 132 : 122;
      const h3 = T.MathUtils.lerp(h2, portrait ? 14 : 16, stage3);
      const p3 = new T.Vector3(2.4 + Math.sin(az3) * rad3, h3, Math.cos(az3) * rad3);
      const l3 = new T.Vector3(2.4, -25, 0);
      const f3 = portrait ? 55 : 35;

      const camPos = new T.Vector3(p1X, p1Y, p1Z);
      const camLook = new T.Vector3(l1X, l1Y, l1Z);
      let camFov = f1;

      if (stage2 > 0) {
        camPos.lerp(p2, stage2);
        camLook.lerp(l2, stage2);
        camFov = T.MathUtils.lerp(f1, f2, stage2);
      }
      if (stage3 > 0) {
        camPos.lerp(p3, stage3);
        camLook.lerp(l3, stage3);
        camFov = T.MathUtils.lerp(f2, f3, stage3);
      }

      camera.fov = camFov;
      camera.updateProjectionMatrix();
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      scene.fog = new T.FogExp2('#101727', 0.0022 * mix(39.0, 48.0));
    } else {
      scene.fog = null;
      building.visible = false;
      courtyardLight.intensity = 0;
      parkWarmLight.intensity = 0;
      poolGlow.intensity = 0;
      home.position.y = 0;
      home.scale.setScalar(1);
    }
  };
}
