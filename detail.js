import * as T from './vendor/three.module.min.js';

export function detail({ home, furniture, walls, windows, wood, stone, bathTile, cloth, white, p, people }) {
  let seed = 73;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function makeTexture(kind) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');

    if (kind === 'wood') {
      g.fillStyle = '#cfa673';
      g.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 8; row++) {
        g.fillStyle = `rgba(${155 + random() * 45},${115 + random() * 35},66,.16)`;
        g.fillRect(0, row * 64, 512, 63);
        for (let i = 0; i < 95; i++) {
          g.strokeStyle = `rgba(105,70,35,${random() * 0.08})`;
          g.beginPath();
          const y = row * 64 + random() * 62;
          g.moveTo(0, y);
          g.bezierCurveTo(150, y + random() * 5, 350, y - random() * 4, 512, y);
          g.stroke();
        }
        g.fillStyle = '#a48358';
        g.fillRect(0, row * 64, 512, 1);
        g.fillRect(((row * 190 + 80) % 512), row * 64, 1, 64);
      }
    } else if (kind === 'paper') {
      g.fillStyle = '#e2dcd1';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 6000; i++) {
        g.fillStyle = `rgba(95,85,72,${random() * 0.032})`;
        g.fillRect(random() * 512, random() * 512, 2, 2);
      }
      const vig = g.createRadialGradient(256, 256, 90, 256, 256, 360);
      vig.addColorStop(0, 'rgba(255,252,246,0.18)');
      vig.addColorStop(1, 'rgba(130,118,102,0.12)');
      g.fillStyle = vig;
      g.fillRect(0, 0, 512, 512);
    } else if (kind === 'bath') {
      g.fillStyle = '#dadad4';
      g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 8; col++) {
          const shade = 212 + Math.floor(random() * 14);
          g.fillStyle = `rgb(${shade},${shade + 2},${shade + 4})`;
          g.fillRect(col * 64 + 1, r * 64 + 1, 62, 62);
        }
      }
      g.strokeStyle = '#b5b8b6';
      g.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
      }
    } else {
      g.fillStyle = '#e4ddd0';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3600; i++) {
        g.fillStyle = `rgba(115,104,88,${random() * 0.045})`;
        g.fillRect(random() * 512, random() * 512, random() * 9 + 1, 1.5);
      }
      for (let i = 0; i < 18; i++) {
        g.strokeStyle = `rgba(255,252,245,${0.12 + random() * 0.10})`;
        g.lineWidth = 1.2;
        g.beginPath();
        const y = random() * 512;
        g.moveTo(0, y);
        g.bezierCurveTo(170, y + random() * 30 - 15, 340, y + random() * 30 - 15, 512, y + random() * 16 - 8);
        g.stroke();
      }
      g.strokeStyle = '#cbc3b4';
      g.lineWidth = 1.3;
      for (let i = 0; i <= 512; i += 128) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
      }
    }

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(kind === 'wood' ? 2.5 : 3.5, kind === 'wood' ? 2.5 : 3.5);
    tex.anisotropy = 8;
    return tex;
  }

  wood.map = makeTexture('wood');
  wood.color.set('#ffffff');
  wood.roughness = 0.62;
  wood.side = T.DoubleSide;
  wood.needsUpdate = true;

  stone.map = makeTexture('tile');
  stone.color.set('#ffffff');
  stone.roughness = 0.55;
  stone.side = T.DoubleSide;
  stone.needsUpdate = true;

  bathTile.map = makeTexture('bath');
  bathTile.color.set('#ffffff');
  bathTile.roughness = 0.42;
  bathTile.side = T.DoubleSide;
  bathTile.needsUpdate = true;

  const fabricTex = makeTexture('tile');
  fabricTex.repeat.set(12, 12);
  cloth.map = fabricTex;
  cloth.needsUpdate = true;

  const M = (color, roughness = 0.65, metalness = 0.0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });

  const linen = M('#e3dfd2', 0.85);
  const walnut = M('#6e5139', 0.52);
  const oak = M('#b5946d', 0.58);
  const black = M('#2d3336', 0.45, 0.15);
  const metal = M('#b6bcc0', 0.25, 0.72);
  const brass = M('#b99b6b', 0.28, 0.65);
  const cream = M('#f0eadc', 0.72);
  const sage = M('#7c8e7c', 0.82);
  const terracotta = M('#b46b50', 0.75);
  const ceramic = M('#f6f5f0', 0.25);
  const showerGlass = new T.MeshStandardMaterial({
    color: '#cce3e2', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false,
  });

  function cube(parent, x, y, z, w, h, d, mat, cast = true) {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    o.position.set(x, y, z);
    o.castShadow = cast;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  function round(parent, x, y, z, w, h, d, mat, r = 0.08) {
    r = Math.min(r, w / 3, d / 3);
    const s = new T.Shape();
    s.moveTo(-w / 2 + r, -d / 2);
    s.lineTo(w / 2 - r, -d / 2);
    s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    s.lineTo(w / 2, d / 2 - r);
    s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
    s.lineTo(-w / 2 + r, d / 2);
    s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
    s.lineTo(-w / 2, -d / 2 + r);
    s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    const g = new T.ExtrudeGeometry(s, {
      depth: h, bevelEnabled: true, bevelSegments: 2, steps: 1,
      bevelSize: 0.018, bevelThickness: 0.018, curveSegments: 8,
    });
    g.rotateX(-Math.PI / 2);
    const o = new T.Mesh(g, mat);
    o.position.set(x, y - h / 2, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  function cyl(parent, x, y, z, r, h, mat, cast = true) {
    const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 20), mat);
    o.position.set(x, y, z);
    o.castShadow = cast;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  function plant(x, z, scale = 0.75) {
    cyl(furniture, x, 0.14 * scale + 0.02, z, 0.16 * scale, 0.28 * scale, ceramic);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const leaf = new T.Mesh(
        new T.SphereGeometry(0.15 * scale, 8, 6),
        M(i % 2 ? '#4d6a47' : '#6b8759', 0.78),
      );
      leaf.position.set(
        x + Math.cos(a) * 0.14 * scale,
        (0.32 + 0.34 * random()) * scale,
        z + Math.sin(a) * 0.14 * scale,
      );
      leaf.scale.set(0.6, 1.55, 1.0);
      leaf.castShadow = true;
      furniture.add(leaf);
    }
  }

  function rug(x, z, w, d, color = '#c4bcb0') {
    cube(furniture, x, 0.022, z, w, 0.016, d, M(color, 0.92), false);
    const stripeMat = M('#d4cdbf', 0.95);
    for (let i = -Math.floor(w / 0.14); i <= Math.floor(w / 0.14); i++) {
      cube(furniture, x + i * 0.068, 0.031, z, 0.008, 0.003, d * 0.96, stripeMat, false);
    }
  }

  function bed(px, py, w, rotY = 0, blanketColor = '#939d8e') {
    const [x, z] = p(px, py);
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    furniture.add(g);

    // Rug under bed (placed in local group)
    cube(g, 0, 0.022, 0.12, w + 0.65, 0.016, 2.45, M('#c2baa8', 0.92), false);
    // Frame & mattress
    round(g, 0, 0.17, 0, w + 0.12, 0.26, 2.04, walnut);
    round(g, 0, 0.40, 0, w, 0.20, 1.94, linen);
    // Blanket
    round(g, 0, 0.54, 0.30, w + 0.02, 0.09, 1.24, M(blanketColor, 0.88));
    // Pillows
    round(g, -w * 0.23, 0.58, -0.66, w * 0.38, 0.13, 0.40, cream);
    round(g, w * 0.23, 0.58, -0.66, w * 0.38, 0.13, 0.40, cream);
    // Headboard
    cube(g, 0, 0.62, -0.98, w + 0.22, 1.12, 0.11, walnut);
    round(g, 0, 0.66, -0.91, w + 0.06, 0.66, 0.06, linen, 0.04);
    // Nightstands + lamps
    for (const dx of [-w / 2 - 0.27, w / 2 + 0.27]) {
      round(g, dx, 0.26, -0.72, 0.38, 0.46, 0.40, oak);
      cyl(g, dx, 0.52, -0.72, 0.09, 0.05, brass);
      cyl(g, dx, 0.68, -0.72, 0.085, 0.18, Math.abs(rotY) > 0.5 ? lampMats.master : cream);
    }
  }

  function bayCushion(x1, y1, x2, y2, h = 0.46) {
    const [ax, az] = p(x1, y1);
    const [bx, bz] = p(x2, y2);
    const w = Math.abs(bx - ax);
    const d = Math.abs(bz - az);
    const cx = (ax + bx) / 2;
    const cz = (az + bz) / 2;
    cube(furniture, cx, h / 2, cz, w, h, d, cream);
    cube(furniture, cx, h + 0.03, cz, w - 0.04, 0.05, d - 0.04, linen);
  }

  function doorLeaf(px, py, lenPx, angleRad, thickness = 0.045) {
    const [hx, hz] = p(px, py);
    const len = lenPx * 0.018;
    const pivot = new T.Group();
    pivot.position.set(hx, 0, hz);
    pivot.rotation.y = angleRad;
    const panel = new T.Mesh(new T.BoxGeometry(len, 2.15, thickness), oak);
    panel.position.set(len / 2, 1.075, 0);
    panel.castShadow = false;
    panel.receiveShadow = true;
    panel.userData.ignoreObstacle = true;
    pivot.add(panel);
    const handle = new T.Mesh(new T.BoxGeometry(0.11, 0.025, 0.09), black);
    handle.position.set(len * 0.85, 1.0, 0);
    handle.userData.ignoreObstacle = true;
    pivot.add(handle);
    furniture.add(pivot);
  }

  function bathroom(cfg) {
    const [sx, sz] = p(cfg.shower[0], cfg.shower[1]);
    const sw = cfg.shower[2] * 0.018;
    const sd = cfg.shower[3] * 0.018;
    cube(furniture, sx, 0.03, sz, sw, 0.04, sd, ceramic, false);
    cube(furniture, sx + sw / 2, 1.02, sz, 0.03, 2.0, sd, showerGlass, false);
    cube(furniture, sx - sw / 2 + 0.05, 1.55, sz, 0.03, 0.9, 0.03, metal, false);
    cyl(furniture, sx - sw / 2 + 0.18, 1.98, sz, 0.09, 0.02, metal, false);

    // Toilet
    const [tx, tz] = p(cfg.toilet[0], cfg.toilet[1]);
    const tg = new T.Group();
    tg.position.set(tx, 0, tz);
    tg.rotation.y = cfg.toiletRot || 0;
    furniture.add(tg);
    round(tg, 0, 0.22, 0.06, 0.38, 0.36, 0.54, ceramic);
    round(tg, 0, 0.52, -0.18, 0.40, 0.40, 0.16, ceramic);

    // Vanity + sink + mirror
    const [vx, vz] = p(cfg.vanity[0], cfg.vanity[1]);
    const vg = new T.Group();
    vg.position.set(vx, 0, vz);
    vg.rotation.y = cfg.vanityRot || 0;
    furniture.add(vg);
    cube(vg, 0, 0.40, 0, cfg.vanityW || 0.72, 0.76, 0.44, walnut);
    round(vg, 0, 0.81, 0, (cfg.vanityW || 0.72) + 0.03, 0.06, 0.47, ceramic);
    cyl(vg, 0, 0.89, -0.13, 0.018, 0.12, metal);
    cube(vg, 0, 1.45, -0.20, (cfg.vanityW || 0.72) * 0.82, 0.72, 0.025, M('#b8c7ce', 0.12, 0.8), false);
    if (cfg.lit) cube(vg, 0, 1.84, -0.18, (cfg.vanityW || 0.72) * 0.78, 0.04, 0.04, lampMats.bath, false);
  }

  furniture.clear();

  // Warm matte architectural paper desk + refined drafting props for the 2D->3D reveal
  const desk = new T.Group();
  home.add(desk);
  const deskTex = makeTexture('paper');
  const grain = makeTexture('wood');
  grain.repeat.set(4, 5);
  const desktop = new T.Mesh(new T.BoxGeometry(78, 0.16, 72),
    new T.MeshStandardMaterial({map:grain, color:'#935534', roughness:0.56}));
  desktop.position.y = -0.29;
  desktop.receiveShadow = true;
  desk.add(desktop);
  deskTex.repeat.set(1, 1);
  const deskMat = new T.MeshStandardMaterial({ map: deskTex, color: '#ffffff', roughness: 0.92 });
  const deskBoard = new T.Mesh(new T.BoxGeometry(21, 22, 0.2), deskMat);
  deskBoard.rotation.x = -Math.PI/2;
  deskBoard.position.set(0, -0.11, 0.3);
  deskBoard.receiveShadow = true;
  desk.add(deskBoard);

  // Brushed aluminum drafting ruler with crisp mm/cm ticks and numbers
  const [rx, rz] = p(285, 1270);
  const rulerCanvas = document.createElement('canvas');
  rulerCanvas.width = 768; rulerCanvas.height = 96;
  const rg = rulerCanvas.getContext('2d');
  const rGrad = rg.createLinearGradient(0, 0, 0, 96);
  rGrad.addColorStop(0, '#dde1e5');
  rGrad.addColorStop(0.5, '#cdd2d7');
  rGrad.addColorStop(1, '#bfc5cb');
  rg.fillStyle = rGrad; rg.fillRect(0, 0, 768, 96);
  rg.fillStyle = '#2d3238';
  rg.font = '600 18px sans-serif';
  rg.textAlign = 'center';
  for (let i = 0; i <= 140; i++) {
    const x = 24 + i * 5.1;
    const isCm = i % 10 === 0;
    const isHalf = i % 5 === 0;
    const tall = isCm ? 30 : isHalf ? 20 : 12;
    rg.fillRect(x, 0, isCm ? 2 : 1.2, tall);
    if (isCm) rg.fillText(String(i / 10), x, 56);
  }
  const rulerTex = new T.CanvasTexture(rulerCanvas);
  rulerTex.colorSpace = T.SRGBColorSpace;
  const ruler = new T.Mesh(
    new T.BoxGeometry(5.3, 0.04, 0.68),
    new T.MeshStandardMaterial({ map: rulerTex, metalness: 0.45, roughness: 0.34 }),
  );
  ruler.position.set(rx, 0.05, rz);
  ruler.rotation.y = 0.03;
  ruler.castShadow = true;
  desk.add(ruler);

  // Matte black drafting pen with silver pocket clip & tapered metal nib
  const [px0, pz0] = p(848, 1224);
  const pen = new T.Group();
  pen.position.set(px0, 0.08, pz0);
  pen.rotation.y = 0.89;
  pen.scale.setScalar(1.6);
  ruler.scale.setScalar(1.52);
  const penBody = new T.Mesh(new T.CylinderGeometry(0.068, 0.068, 2.35, 18), M('#1f2328', 0.42, 0.15));
  penBody.rotation.z = Math.PI / 2;
  penBody.castShadow = true;
  const penTip = new T.Mesh(new T.ConeGeometry(0.068, 0.30, 18), metal);
  penTip.rotation.z = Math.PI / 2;
  penTip.position.x = -1.32;
  const penRing = new T.Mesh(new T.CylinderGeometry(0.072, 0.072, 0.07, 16), metal);
  penRing.rotation.z = Math.PI / 2;
  penRing.position.x = 0.72;
  const penClip = new T.Mesh(new T.BoxGeometry(0.68, 0.03, 0.035), metal);
  penClip.position.set(0.72, 0.078, 0);
  pen.add(penBody, penTip, penRing, penClip);
  desk.add(pen);

  // Ceramic coffee mug at top-right with dark espresso + warm crema ring
  const [cx0, cz0] = p(843, 237);
  const mug = new T.Group();
  mug.position.set(cx0, 0, cz0);
  mug.scale.setScalar(1.85);
  const mugCeramic = M('#faf9f5', 0.22);
  const saucer = new T.Mesh(new T.CylinderGeometry(1.15, 0.95, 0.09, 32), mugCeramic);
  saucer.position.y = 0.045;
  saucer.castShadow = saucer.receiveShadow = true;
  const cup = new T.Mesh(new T.CylinderGeometry(0.82, 0.72, 1.05, 32), mugCeramic);
  cup.position.y = 0.56;
  cup.castShadow = true;
  const coffee = new T.Mesh(new T.CylinderGeometry(0.73, 0.73, 0.04, 28), M('#2a170c', 0.12));
  coffee.position.y = 1.09;
  const cremaRing = new T.Mesh(new T.RingGeometry(0.60, 0.73, 28), M('#7a4d2a', 0.28));
  cremaRing.rotation.x = -Math.PI / 2;
  cremaRing.position.y = 1.112;
  const handle = new T.Mesh(new T.TorusGeometry(0.32, 0.075, 10, 20, Math.PI), mugCeramic);
  handle.position.set(0.78, 0.58, 0);
  handle.rotation.z = -Math.PI / 2;
  mug.add(saucer, cup, coffee, cremaRing, handle);
  desk.add(mug);

  // Practical lamp emissive materials synced to room lighting
  const lampMats = {
    living: new T.MeshStandardMaterial({ color: '#f7efd9', emissive: '#ffbd68', emissiveIntensity: 0, roughness: 0.5 }),
    dining: new T.MeshStandardMaterial({ color: '#f7efd9', emissive: '#ffbd68', emissiveIntensity: 0, roughness: 0.5 }),
    master: new T.MeshStandardMaterial({ color: '#f7efd9', emissive: '#ffbd68', emissiveIntensity: 0, roughness: 0.5 }),
    kitchen: new T.MeshStandardMaterial({ color: '#f2f0ea', emissive: '#ffd28a', emissiveIntensity: 0, roughness: 0.4 }),
    study: new T.MeshStandardMaterial({ color: '#f7efd9', emissive: '#ffbe66', emissiveIntensity: 0, roughness: 0.4 }),
    bath: new T.MeshStandardMaterial({ color: '#eef5f7', emissive: '#ffe4b8', emissiveIntensity: 0, roughness: 0.3 }),
  };

  // High-resolution optical starburst bloom sprite (white-gold core + exponential halo + soft 4-point flare)
  const bloomCanvas = document.createElement('canvas');
  bloomCanvas.width = bloomCanvas.height = 256;
  const bg = bloomCanvas.getContext('2d');
  const bGrad = bg.createRadialGradient(128, 128, 2, 128, 128, 128);
  bGrad.addColorStop(0, 'rgba(255, 252, 235, 0.98)');
  bGrad.addColorStop(0.14, 'rgba(255, 224, 150, 0.72)');
  bGrad.addColorStop(0.34, 'rgba(255, 185, 85, 0.24)');
  bGrad.addColorStop(0.64, 'rgba(255, 150, 50, 0.05)');
  bGrad.addColorStop(1, 'rgba(255, 140, 40, 0)');
  bg.fillStyle = bGrad;
  bg.fillRect(0, 0, 256, 256);

  bg.save();
  bg.translate(128, 128);
  for (let a = 0; a < 2; a++) {
    bg.rotate(Math.PI / 2);
    const streak = bg.createLinearGradient(-120, 0, 120, 0);
    streak.addColorStop(0, 'rgba(255,220,140,0)');
    streak.addColorStop(0.45, 'rgba(255,235,185,0.22)');
    streak.addColorStop(0.5, 'rgba(255,252,235,0.45)');
    streak.addColorStop(0.55, 'rgba(255,235,185,0.22)');
    streak.addColorStop(1, 'rgba(255,220,140,0)');
    bg.fillStyle = streak;
    bg.fillRect(-120, -2.5, 240, 5);
  }
  bg.restore();
  const bloomTex = new T.CanvasTexture(bloomCanvas);

  // Subtle floor-ring texture for living-room accent lamp rings
  const ringCanvas = document.createElement('canvas');
  ringCanvas.width = ringCanvas.height = 128;
  const rctx = ringCanvas.getContext('2d');
  const rrg = rctx.createRadialGradient(64, 64, 24, 64, 64, 58);
  rrg.addColorStop(0, 'rgba(255,215,145,0)');
  rrg.addColorStop(0.45, 'rgba(255,215,145,0.16)');
  rrg.addColorStop(0.72, 'rgba(255,228,175,0.52)');
  rrg.addColorStop(0.88, 'rgba(255,205,120,0.12)');
  rrg.addColorStop(1, 'rgba(255,200,110,0)');
  rctx.fillStyle = rrg;
  rctx.fillRect(0, 0, 128, 128);
  const ringTex = new T.CanvasTexture(ringCanvas);

  function makeBloom(px, py, size = 2.6, y = 2.15, tex = bloomTex) {
    const [bx, bz] = p(px, py);
    const sp = new T.Sprite(new T.SpriteMaterial({
      map: tex, color: '#ffd894', transparent: true, opacity: 0,
      blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    sp.position.set(bx, y, bz);
    sp.scale.set(size, size, 1);
    home.add(sp);
    return sp;
  }
  const lampBlooms = {
    dining: makeBloom(654, 780, 3.6, 2.2),
    diningCore: makeBloom(654, 780, 1.4, 2.24),
    masterL: makeBloom(336, 877, 1.55, 0.92),
    masterR: makeBloom(336, 1003, 1.55, 0.92),
    study: makeBloom(468, 528, 1.6, 1.25),
    kitchen: makeBloom(615, 618, 2.0, 2.1),
    livingRing1: makeBloom(546, 864, 0.95, 0.08, ringTex),
    livingRing2: makeBloom(696, 912, 0.85, 0.08, ringTex),
  };

  // 1. Bay window cushions (matching plan-126.jpg blue bay windows)
  bayCushion(370, 478, 495, 512); // Study north bay
  bayCushion(370, 512, 405, 595); // Study west bay
  bayCushion(550, 517, 635, 544); // Kitchen north bay
  bayCushion(210, 764, 290, 796); // Master north bay
  bayCushion(187, 798, 215, 1068); // Master west 270° bay
  bayCushion(215, 1036, 345, 1068); // Master south 270° bay

  // 2. Bedrooms
  // Master bedroom: headboard against east wall (x=365) facing west toward 270° bay window (like sample-room-01.jpg)
  bed(296, 940, 1.72, -Math.PI / 2, '#9a9685');
  // South Bedroom 1: headboard against north-west wall (x=422, y=872) facing south, keeping right corridor clear
  bed(424, 932, 1.38, 0, '#8d9b8e');
  // South Bedroom 2: headboard against north wall (x=815, y=896) facing south
  bed(815, 950, 1.42, 0, '#969c92');

  // 3. North Study (书房): desk facing north bay, chair, bookshelf
  const [wx, wz] = p(445, 534);
  round(furniture, wx, 0.76, wz, 1.25, 0.06, 0.56, walnut);
  cube(furniture, wx - 0.52, 0.38, wz, 0.05, 0.72, 0.46, black);
  cube(furniture, wx + 0.52, 0.38, wz, 0.05, 0.72, 0.46, black);
  cube(furniture, wx, 0.99, wz - 0.12, 0.48, 0.30, 0.03, black); // monitor
  cyl(furniture, wx + 0.42, 0.88, wz - 0.10, 0.06, 0.16, brass); // desk lamp
  cyl(furniture, wx + 0.42, 1.00, wz - 0.10, 0.09, 0.10, lampMats.study);
  round(furniture, wx, 0.43, wz + 0.52, 0.46, 0.08, 0.44, linen);
  round(furniture, wx, 0.72, wz + 0.70, 0.46, 0.52, 0.07, walnut);
  const [bsx, bsz] = p(395, 602);
  cube(furniture, bsx, 0.82, bsz, 0.62, 1.60, 0.28, walnut);

  // 4. Both Bathrooms (公卫 & 主卫)
  bathroom({ shower: [338, 658, 52, 66], toilet: [394, 648], vanity: [436, 682], vanityRot: Math.PI, vanityW: 0.64, lit: true });
  bathroom({ shower: [338, 744, 52, 88], toilet: [394, 722], vanity: [447, 756], vanityRot: -Math.PI / 2, vanityW: 0.72 });

  // 5. Galley Kitchen (厨房)
  // Left counter: sink + fridge
  const [klx, klz] = p(552, 594);
  cube(furniture, klx, 0.44, klz, 0.58, 0.88, 1.80, cream);
  cube(furniture, klx, 0.90, klz, 0.62, 0.05, 1.84, ceramic);
  cube(furniture, klx + 0.02, 0.935, klz - 0.22, 0.36, 0.02, 0.58, metal); // sink
  cyl(furniture, klx - 0.16, 1.03, klz - 0.22, 0.018, 0.18, metal);
  const [fx, fz] = p(554, 672);
  round(furniture, fx, 0.94, fz, 0.64, 1.85, 0.64, M('#cfd5d8', 0.32, 0.45), 0.04); // fridge
  // Right counter: stove + range hood
  const [krx, krz] = p(649, 618);
  cube(furniture, krx, 0.44, krz, 0.58, 0.88, 2.55, cream);
  cube(furniture, krx, 0.90, krz, 0.62, 0.05, 2.58, ceramic);
  cube(furniture, krx, 0.935, krz + 0.12, 0.42, 0.02, 0.68, black);
  for (const dz of [-0.08, 0.30]) cyl(furniture, krx, 0.96, krz + dz, 0.10, 0.02, black);
  cube(furniture, krx, 1.76, krz + 0.12, 0.52, 0.16, 0.78, metal);
  cube(furniture, krx - 0.20, 1.67, krz + 0.12, 0.08, 0.025, 0.65, lampMats.kitchen, false);

  // 6. Entry Shoe/Storage Cabinet (玄关柜)
  const [scx, scz] = p(795, 766);
  cube(furniture, scx, 1.05, scz, 0.34, 2.10, 2.05, cream);
  cube(furniture, scx - 0.175, 1.05, scz, 0.015, 1.98, 1.95, oak);

  // 7. Dining Room (餐厅) — leaves clear 1m+ corridor along y=725
  const [tx, tz] = p(654, 782);
  round(furniture, tx, 0.77, tz, 1.36, 0.07, 0.78, walnut);
  for (const dx of [-0.52, 0.52]) {
    for (const dz of [-0.26, 0.26]) cube(furniture, tx + dx, 0.38, tz + dz, 0.05, 0.74, 0.05, black);
  }
  for (const dx of [-0.38, 0.38]) {
    for (const dz of [-0.44, 0.44]) {
      round(furniture, tx + dx, 0.44, tz + dz, 0.38, 0.08, 0.36, linen);
      round(furniture, tx + dx, 0.71, tz + dz + Math.sign(dz) * 0.15, 0.38, 0.48, 0.055, walnut);
    }
    cyl(furniture, tx + dx, 0.82, tz - 0.18, 0.10, 0.014, ceramic);
    cyl(furniture, tx + dx, 0.82, tz + 0.18, 0.10, 0.014, ceramic);
  }
  cyl(furniture, tx, 0.86, tz, 0.08, 0.10, terracotta);
  cyl(furniture, tx, 0.94, tz, 0.06, 0.08, lampMats.dining);

  // 8. Living Room (客厅)
  const [sx, sz] = p(628, 868);
  rug(sx, sz + 0.75, 2.65, 1.85, '#c7bfb1');
  round(furniture, sx, 0.22, sz, 2.08, 0.30, 0.86, walnut);
  round(furniture, sx, 0.68, sz - 0.36, 2.10, 0.80, 0.18, linen);
  for (let i = -1; i <= 1; i++) {
    round(furniture, sx + i * 0.66, 0.45, sz, 0.62, 0.22, 0.70, cream);
    const p1 = round(furniture, sx + i * 0.66, 0.72, sz - 0.20, 0.46, 0.28, 0.14, i === 0 ? sage : linen);
    p1.rotation.x = -0.22;
  }
  for (const d of [-1, 1]) round(furniture, sx + d * 1.02, 0.50, sz, 0.14, 0.60, 0.84, linen);

  // 9. Balconies & Exterior Planter
  // Wood deck inlays on South Balconies
  const [blx, blz] = p(628, 1006);
  cube(furniture, blx, 0.025, blz, 3.50, 0.02, 1.56, oak, false);
  round(furniture, blx - 1.15, 0.35, blz + 0.12, 0.55, 0.38, 0.55, linen);
  cyl(furniture, blx - 0.62, 0.26, blz + 0.15, 0.18, 0.46, walnut);
  plant(blx - 1.52, blz - 0.45, 0.85);
  plant(blx + 1.52, blz - 0.45, 0.85);
  plant(...p(706, 800), 0.78);
  plant(...p(220, 1020), 0.72);

  // Living room floor lamp & side credenza
  const [flx, flz] = p(546, 864);
  cyl(furniture, flx, 0.02, flz, 0.14, 0.03, black);
  cyl(furniture, flx, 0.80, flz, 0.018, 1.56, brass);
  cyl(furniture, flx, 1.58, flz, 0.16, 0.22, lampMats.living);
  // Master bedroom bench at foot of bed
  const [mbx, mbz] = p(228, 940);
  round(furniture, mbx, 0.24, mbz, 0.38, 0.26, 1.15, linen);

  // Exterior South Green Planter (花池)
  const [plx, plz] = p(620, 1066);
  cube(furniture, plx, 0.12, plz, 9.40, 0.22, 0.38, M('#68805a', 0.88));

  // 10. Open Doors at real doorways
  doorLeaf(525, 620, 52, Math.PI * 0.74);     // Study door opening up-left
  doorLeaf(465, 632, 46, -Math.PI * 0.72);    // Public bath door opening inward
  doorLeaf(465, 865, 50, Math.PI * 0.72);     // Master bed door opening inward
  doorLeaf(518, 868, 48, -Math.PI * 0.72);    // South bed 1 door opening inward
  doorLeaf(730, 880, 46, -Math.PI * 0.26);    // South bed 2 door opening inward
  doorLeaf(772, 700, 50, -Math.PI * 0.72);    // Main entry door opening inward

  // 11. Wall baseboards (踢脚线) & crisp architectural cutaway wall top caps
  const wallCapMat = M('#f4f1ea', 0.84);
  for (const w of walls.children) {
    const l = w.geometry.parameters.width;
    const d = w.geometry.parameters.depth;
    const trim = cube(w, 0, -1.23, 0.082, l, 0.10, 0.02, oak, false);
    trim.receiveShadow = false;
    const cap = cube(w, 0, 1.305, 0, l, 0.02, d + 0.015, wallCapMat, false);
    cap.receiveShadow = false;
  }

  // 12. Window frames, mullions & curtains (placed in `windows` group so they scale cleanly with walls)
  const winDefs = [
    [368, 475, 495, 475],
    [368, 475, 368, 595],
    [550, 515, 635, 515],
    [305, 640, 305, 692],
    [305, 705, 305, 750],
    [210, 762, 290, 762],
    [185, 805, 185, 875],
    [185, 905, 185, 1070],
    [185, 1070, 345, 1070],
    [392, 1005, 512, 1005],
    [526, 960, 730, 960],
    [745, 1005, 870, 1005],
  ];
  for (const [x1, y1, x2, y2] of winDefs) {
    const a = p(x1, y1);
    const b = p(x2, y2);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const frame = new T.Group();
    frame.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
    frame.rotation.y = angle;
    windows.add(frame);

    const isBay = (y1 === 475 || x1 === 368 || y1 === 515 || y1 === 762 || x1 === 185 || y1 === 1070);
    const baseY = isBay ? 0.50 : 0.10;
    const height = isBay ? 1.82 : 2.22;
    cube(frame, 0, baseY, 0, l, 0.05, 0.07, black, true);
    cube(frame, 0, baseY + height, 0, l, 0.05, 0.07, black, true);
    if (height > 1.7) {
      cube(frame, 0, baseY + height * 0.64, 0, l, 0.04, 0.055, black, true);
    }
    const panes = Math.max(2, Math.round(l / 0.72));
    for (let i = 0; i <= panes; i++) {
      cube(frame, -l / 2 + (l * i) / panes, baseY + height / 2, 0, 0.045, height, 0.06, black, true);
    }
    if (l > 1.4 && (y1 === 960 || y1 === 1005 || y1 === 1070)) {
      for (const side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          cyl(frame, side * (l / 2 - 0.10 - k * 0.04), baseY + height / 2, -0.07, 0.03, height - 0.08, linen, false);
        }
      }
    }
  }
  // South balcony glass railing along y=1052 (x=373..885)
  {
    const a = p(373, 1052);
    const b = p(885, 1052);
    const l = b[0] - a[0];
    const rail = new T.Group();
    rail.position.set((a[0] + b[0]) / 2, 0, a[1]);
    windows.add(rail);
    cube(rail, 0, 1.05, 0, l, 0.045, 0.055, black, true);
    cube(rail, 0, 0.55, 0, l, 1.0, 0.025, showerGlass, false);
    for (let i = 0; i <= 8; i++) {
      cube(rail, -l / 2 + (l * i) / 8, 0.55, 0, 0.04, 1.08, 0.05, black, true);
    }
  }

  // 13. Articulated Characters + Glowing Ribbon Trails
  // Soft radial floor-glow texture for trail underglow
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64;
  glowCanvas.height = 64;
  const gg = glowCanvas.getContext('2d');
  const grad = gg.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  gg.fillStyle = grad;
  gg.fillRect(0, 0, 64, 64);
  const shadowTex = new T.CanvasTexture(glowCanvas);

  for (const a of people) {
    a.group.clear();
    const isChild = a.name === '孩子';
    const isMom = a.name === '妈妈';
    const skin = M('#e6c6aa', 0.62);
    const outfitColor = isChild ? '#f295b4' : isMom ? '#f0cfa5' : '#a4d0f0';
    const outfit = M(outfitColor, 0.62);
    const pants = M(isChild ? '#3a4254' : isMom ? '#544a44' : '#323d4f', 0.72);
    const hairMat = M(isMom ? '#3d2a20' : '#231e1b', 0.58);

    // Crisp grounded contact shadow (no harsh circular additive beacon)
    const shadow = new T.Mesh(
      new T.PlaneGeometry(0.48, 0.48),
      new T.MeshBasicMaterial({ map: shadowTex, color: '#000000', transparent: true, opacity: 0.32, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    a.group.add(shadow);

    // Legs (hip pivots) with clear top-down stride shoes
    a.legs = [-0.075, 0.075].map(x => {
      const hip = new T.Group();
      hip.position.set(x, 0.36, 0);
      const leg = new T.Mesh(new T.CapsuleGeometry(0.048, 0.24, 4, 8), pants);
      leg.position.y = -0.15;
      leg.castShadow = true;
      hip.add(leg);
      const shoe = new T.Mesh(new T.BoxGeometry(0.09, 0.055, 0.16), M('#f5f2ec', 0.55));
      shoe.position.set(0, -0.31, 0.035);
      hip.add(shoe);
      a.group.add(hip);
      return hip;
    });

    // Broad top-down readable shoulders + torso
    const torso = new T.Mesh(new T.CapsuleGeometry(0.14, 0.27, 6, 12), outfit);
    torso.scale.set(1.22, 1.0, 0.88);
    torso.position.y = 0.55;
    torso.castShadow = true;
    a.group.add(torso);

    // Child's navy backpack
    if (isChild) {
      const pack = new T.Mesh(new T.BoxGeometry(0.20, 0.25, 0.12), M('#3e516e', 0.68));
      pack.position.set(0, 0.56, -0.14);
      pack.castShadow = true;
      a.group.add(pack);
    }

    // Arms (shoulder pivots) set slightly wider for top-down stride silhouette
    a.arms = [-0.19, 0.19].map(x => {
      const shoulder = new T.Group();
      shoulder.position.set(x, 0.67, 0);
      const arm = new T.Mesh(new T.CapsuleGeometry(0.042, 0.22, 4, 8), outfit);
      arm.position.y = -0.13;
      arm.castShadow = true;
      shoulder.add(arm);
      const hand = new T.Mesh(new T.SphereGeometry(0.036, 8, 6), skin);
      hand.position.y = -0.26;
      shoulder.add(hand);
      a.group.add(shoulder);
      return shoulder;
    });

    // Head + hair
    const head = new T.Mesh(new T.SphereGeometry(0.122, 16, 12), skin);
    head.position.y = 0.87;
    head.castShadow = true;
    a.group.add(head);

    const hair = new T.Mesh(new T.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hair.position.set(0, 0.89, -0.015);
    hair.rotation.x = -0.22;
    a.group.add(hair);
    if (isMom) {
      const bun = new T.Mesh(new T.SphereGeometry(0.062, 10, 8), hairMat);
      bun.position.set(0, 0.91, -0.125);
      a.group.add(bun);
    } else if (isChild) {
      const bob = new T.Mesh(new T.SphereGeometry(0.115, 12, 8), hairMat);
      bob.position.set(0, 0.82, -0.055);
      bob.scale.set(1.05, 0.85, 0.75);
      a.group.add(bob);
    }

    a.group.scale.setScalar(isChild ? 0.94 : 1.15);

    // A colored center and a dark edge keep nearby paths distinct on sunlit floors.
    home.remove(a.trail);
    const coreMat = new T.MeshBasicMaterial({
      color: a.color, transparent: true, opacity: 1, toneMapped: false,
    });
    a.trail = new T.Mesh(new T.BufferGeometry(), coreMat);
    a.trail.frustumCulled = false;
    const midMat = new T.MeshBasicMaterial({
      color: '#422a29', transparent: true, opacity: 0.65, depthWrite: false, toneMapped: false,
    });
    a.trailMid = new T.Mesh(new T.BufferGeometry(), midMat);
    a.trailMid.frustumCulled = false;
    const haloMat = new T.MeshBasicMaterial({
      color: a.color, transparent: true, opacity: 0.24, depthWrite: false,
      blending: T.AdditiveBlending, toneMapped: false,
    });
    a.trailHalo = new T.Mesh(new T.BufferGeometry(), haloMat);
    a.trailHalo.frustumCulled = false;
    const auraMat = new T.MeshBasicMaterial({
      color: a.color, transparent: true, opacity: 0.07, depthWrite: false,
      blending: T.AdditiveBlending, toneMapped: false,
    });
    a.trailAura = new T.Mesh(new T.BufferGeometry(), auraMat);
    a.trailAura.frustumCulled = false;
    a.trailAura.renderOrder = 1;
    a.trailHalo.renderOrder = 2;
    a.trailMid.renderOrder = 3;
    a.trail.renderOrder = 4;
    a.trail.add(a.trailMid, a.trailHalo, a.trailAura);
    home.add(a.trail);
  }

  function dedupePoints(points) {
    const clean = [];
    for (const pt of points) {
      if (!clean.length || pt.distanceToSquared(clean.at(-1)) > 0.0004) {
        clean.push(pt.clone().setY(0.06));
      }
    }
    return clean;
  }

  // White paper-model material helper for the 3-7s architectural maquette phase
  const whiteMaquetteMat = new T.MeshStandardMaterial({ color: '#f6f5f0', roughness: 0.85 });
  const savedMats = [];
  furniture.traverse(o => {
    if (o.isMesh && o.material) savedMats.push([o, o.material]);
  });
  let isWhiteMode = false;
  function setWhiteModel(flag) {
    if (flag === isWhiteMode) return;
    isWhiteMode = flag;
    for (const [mesh, origMat] of savedMats) {
      mesh.material = flag ? whiteMaquetteMat : origMat;
    }
  }

  return {
    bg: new T.Color('#dcd5c8'),
    desk,
    lampMats,
    lampBlooms,
    setWhiteModel,
    trace(actor, points) {
      const clean = dedupePoints(points);
      actor.trail.geometry.dispose();
      actor.trailMid.geometry.dispose();
      actor.trailHalo.geometry.dispose();
      actor.trailAura.geometry.dispose();
      if (clean.length > 1 && clean[0].distanceTo(clean.at(-1)) > 0.01) {
        const curve = new T.CatmullRomCurve3(clean, false, 'catmullrom', 0.15);
        const segs = Math.min(220, Math.max(18, clean.length * 4));
        actor.trail.geometry = new T.TubeGeometry(curve, segs, 0.045, 6, false);
        actor.trailMid.geometry = new T.TubeGeometry(curve, segs, 0.064, 6, false);
        actor.trailHalo.geometry = new T.TubeGeometry(curve, segs, 0.085, 6, false);
        actor.trailAura.geometry = new T.TubeGeometry(curve, segs, 0.12, 6, false);
      } else {
        actor.trail.geometry = new T.BufferGeometry();
        actor.trailMid.geometry = new T.BufferGeometry();
        actor.trailHalo.geometry = new T.BufferGeometry();
        actor.trailAura.geometry = new T.BufferGeometry();
      }
    },
  };
}
