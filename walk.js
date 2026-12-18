import * as T from './vendor/three.module.min.js';

function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [cx, cz] = poly[j];
    if ((az > z) !== (cz > z) && x < ((cx - ax) * (z - az)) / (cz - az) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

export function routeAround(points, obstacles, footprint, clearance = 0.24, walkingLimitZ = Infinity) {
  const step = 0.08;
  const bounds = [];
  for (const group of obstacles) {
    for (const mesh of group.children) {
      if (!mesh.isMesh || mesh.userData.ignoreObstacle) continue;
      mesh.updateWorldMatrix(true, false);
      const box = new T.Box3().setFromObject(mesh);
      if (box.max.y > 0.14 && box.min.y < 1.1) bounds.push(box);
    }
  }

  function clear(x, z, pad = clearance) {
    if (z > walkingLimitZ || !pointInPoly(x, z, footprint)) return false;
    for (let i = 0; i < bounds.length; i++) {
      const b = bounds[i];
      if (x > b.min.x - pad && x < b.max.x + pad && z > b.min.z - pad && z < b.max.z + pad) {
        return false;
      }
    }
    return true;
  }

  function lineClear(a, b) {
    const dist = a.distanceTo(b);
    const steps = Math.max(2, Math.ceil(dist / (step * 0.45)));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      if (!clear(x, z, clearance * 0.92)) return false;
    }
    return true;
  }

  const nodes = new Map();
  const key = (ix, iz) => `${ix},${iz}`;
  const xs = footprint.map(pt => pt[0]);
  const zs = footprint.map(pt => pt[1]);
  const minX = Math.ceil(Math.min(...xs) / step);
  const maxX = Math.floor(Math.max(...xs) / step);
  const minZ = Math.ceil(Math.min(...zs) / step);
  const maxZ = Math.floor(Math.max(...zs) / step);

  for (let ix = minX; ix <= maxX; ix++) {
    for (let iz = minZ; iz <= maxZ; iz++) {
      const wx = ix * step, wz = iz * step;
      if (clear(wx, wz)) {
        nodes.set(key(ix, iz), { ix, iz, point: new T.Vector3(wx, 0.03, wz) });
      }
    }
  }

  function nearest(target, candidates) {
    let best = null, bestD = Infinity;
    for (const node of candidates) {
      const d = node.point.distanceToSquared(target);
      if (d < bestD) { best = node; bestD = d; }
    }
    return best;
  }

  const startNode = nearest(points[0], nodes.values());
  if (!startNode) return [];

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];

  let current = startNode;
  const raw = [points[0].clone().setY(0.03)];

  for (const target of points.slice(1)) {
    const destNode = nearest(target, nodes.values());
    if (!destNode) continue;

    // Dijkstra on 8-connected grid for true Euclidean shortest paths
    const distMap = new Map([[current, 0]]);
    const prevMap = new Map();
    const queue = [current];

    while (queue.length) {
      let bestIdx = 0;
      let bestDist = distMap.get(queue[0]);
      for (let i = 1; i < queue.length; i++) {
        const d = distMap.get(queue[i]);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
      const node = queue.splice(bestIdx, 1)[0];
      if (node === destNode) break;

      for (const [dx, dz, cost] of dirs) {
        const next = nodes.get(key(node.ix + dx, node.iz + dz));
        if (!next) continue;
        if (dx !== 0 && dz !== 0) {
          if (!nodes.has(key(node.ix + dx, node.iz)) || !nodes.has(key(node.ix, node.iz + dz))) continue;
        }
        const mx = (node.point.x + next.point.x) * 0.5;
        const mz = (node.point.z + next.point.z) * 0.5;
        if (!clear(mx, mz)) continue;
        const nd = bestDist + cost;
        if (nd < (distMap.get(next) ?? Infinity)) {
          distMap.set(next, nd);
          prevMap.set(next, node);
          queue.push(next);
        }
      }
    }

    if (!prevMap.has(destNode) && destNode !== current) continue;

    const leg = [];
    for (let n = destNode; n && n !== current; n = prevMap.get(n)) leg.push(n.point);
    leg.reverse();
    if (leg.length) raw.push(...leg);
    if (lineClear(destNode.point, target)) raw.push(target.clone().setY(0.03));
    current = destNode;
  }

  // String-pull / line-of-sight smoothing to eliminate grid staircases
  if (raw.length <= 2) return raw;
  const simplified = [raw[0]];
  let anchor = 0;
  while (anchor < raw.length - 1) {
    let furthest = anchor + 1;
    for (let probe = raw.length - 1; probe > anchor + 1; probe--) {
      if (lineClear(raw[anchor], raw[probe])) {
        furthest = probe;
        break;
      }
    }
    simplified.push(raw[furthest]);
    anchor = furthest;
  }

  // Round corners with smooth quadratic Bezier fillets
  if (simplified.length <= 2) return simplified;
  const filleted = [simplified[0]];
  for (let i = 1; i < simplified.length - 1; i++) {
    const prev = simplified[i - 1];
    const curr = simplified[i];
    const next = simplified[i + 1];
    const d1 = prev.distanceTo(curr);
    const d2 = curr.distanceTo(next);
    const r = Math.min(0.28, d1 * 0.35, d2 * 0.35);
    if (r < 0.03) {
      filleted.push(curr);
      continue;
    }
    const pIn = curr.clone().lerp(prev, r / d1);
    const pOut = curr.clone().lerp(next, r / d2);
    const segs = 5;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const omt = 1 - t;
      const pt = new T.Vector3(
        omt * omt * pIn.x + 2 * omt * t * curr.x + t * t * pOut.x,
        0.03,
        omt * omt * pIn.z + 2 * omt * t * curr.z + t * t * pOut.z,
      );
      filleted.push(pt);
    }
  }
  filleted.push(simplified.at(-1));
  return filleted;
}
