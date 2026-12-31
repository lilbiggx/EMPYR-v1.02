import * as THREE from "three";

function buildSmoothLoftGeo(rings, capBottom = true, capTop = true) {
  const ringCount = rings.length;
  const segs = rings[0].pts.length;
  const stride = segs + 1;

  let minY = Infinity;
  let maxY = -Infinity;
  for (let r = 0; r < ringCount; r++) {
    const pts = rings[r].pts;
    for (let i = 0; i < segs; i++) {
      const y = pts[i][1];
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const spanY = Math.max(0.001, maxY - minY);

  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < ringCount; r++) {
    const { pts, shades, s = 1 } = rings[r];
    for (let i = 0; i <= segs; i++) {
      const idx = i % segs;
      const p = pts[idx];
      positions.push(p[0], p[1], p[2]);
      const sh = shades ? (shades[idx] ?? s) : s;
      colors.push(sh, sh, sh);
      uvs.push(i / segs, (p[1] - minY) / spanY);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    const rowA = r * stride;
    const rowB = (r + 1) * stride;
    for (let i = 0; i < segs; i++) {
      const a0 = rowA + i;
      const a1 = rowA + i + 1;
      const b0 = rowB + i;
      const b1 = rowB + i + 1;
      indices.push(a0, a1, b1);
      indices.push(a0, b1, b0);
    }
  }

  const addCap = (ringIdx, isTop) => {
    const { pts, s = 1 } = rings[ringIdx];
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < segs; i++) {
      cx += pts[i][0];
      cy += pts[i][1];
      cz += pts[i][2];
    }
    cx /= segs;
    cy /= segs;
    cz /= segs;
    const cIdx = positions.length / 3;
    positions.push(cx, cy, cz);
    const cs = isTop ? Math.min(1.06, s * 1.01) : s * 0.86;
    colors.push(cs, cs, cs);
    uvs.push(0.5, (cy - minY) / spanY);
    const base = ringIdx * stride;
    for (let i = 0; i < segs; i++) {
      if (isTop) {
        indices.push(base + i, base + i + 1, cIdx);
      } else {
        indices.push(base + i + 1, base + i, cIdx);
      }
    }
  };

  if (capBottom) addCap(0, false);
  if (capTop) addCap(ringCount - 1, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeContourRing(
  segs,
  y,
  rx,
  rzF,
  rzB = rzF,
  zOff = 0,
  opts = null
) {
  const {
    yFrontTilt = 0,
    frontBulge = 1.0,
    backBulge = 1.0,
    chestIndent = 0,
    spineIndent = 0,
    cheekBulge = 0,
    eyeRecess = 0,
    browRidge = 0,
    jawSharp = 0,
  } = opts || {};

  const pts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const sa = Math.sin(a);
    const ca = Math.cos(a);
    const isFront = ca >= 0;
    let rz = isFront
      ? rzF * (1 + (frontBulge - 1) * ca * ca)
      : rzB * (1 + (backBulge - 1) * ca * ca);
    let localRx = rx;

    if (chestIndent && isFront) {
      const centerDip = Math.exp(-sa * sa * 18) * chestIndent;
      const pec = Math.exp(-Math.pow(Math.abs(sa) - 0.42, 2) * 14) * chestIndent * 1.15;
      rz += pec - centerDip;
    }
    if (spineIndent && !isFront) {
      const furrow = Math.exp(-sa * sa * 20) * spineIndent;
      rz -= furrow;
    }
    if (cheekBulge && isFront) {
      const cheek = Math.exp(-Math.pow(Math.abs(sa) - 0.56, 2) * 14) * cheekBulge * ca;
      localRx += cheek * 0.5;
      rz += cheek;
    }
    if (eyeRecess && isFront) {
      const socket = Math.exp(-Math.pow(Math.abs(sa) - 0.36, 2) * 20) * eyeRecess * ca;
      rz -= socket;
    }
    if (browRidge && isFront) {
      const brow = Math.exp(-Math.pow(Math.abs(sa) - 0.34, 2) * 10) * browRidge * ca;
      rz += brow;
    }
    if (jawSharp) {
      const jawCorner = Math.exp(-Math.pow(Math.abs(sa) - 0.72, 2) * 14) * jawSharp;
      localRx += jawCorner;
    }

    const px = sa * localRx;
    const pz = zOff + ca * rz;
    const py = y + yFrontTilt * ca;
    pts.push([px, py, pz]);
  }
  return pts;
}

function buildPolyGeo(verts, faces, shades = null) {
  const pos = [];
  const col = [];
  const uvs = [];
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < verts.length; i++) {
    const y = verts[i][1];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanY = Math.max(0.001, maxY - minY);
  const pushTri = (ia, ib, ic) => {
    const a = verts[ia];
    const b = verts[ib];
    const c = verts[ic];
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const sa = shades ? (shades[ia] ?? 1) : 1;
    const sb = shades ? (shades[ib] ?? 1) : 1;
    const sc = shades ? (shades[ic] ?? 1) : 1;
    col.push(sa, sa, sa, sb, sb, sb, sc, sc, sc);
    for (const v of [a, b, c]) {
      const u = 0.5 + Math.atan2(v[0], v[2]) / (Math.PI * 2);
      const vv = (v[1] - minY) / spanY;
      uvs.push(u, vv);
    }
  };
  for (const f of faces) {
    if (f.length === 3) {
      pushTri(f[0], f[1], f[2]);
    } else if (f.length === 4) {
      pushTri(f[0], f[1], f[2]);
      pushTri(f[0], f[2], f[3]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildTorsoGeo(female = false) {
  const segs = 20;
  const spec = female
    ? [
        { y: -0.02, rx: 0.126, rzF: 0.085, rzB: 0.082, zOff: 0.000, fb: 1.02, bb: 1.01, ci: 0.002, si: 0.004, s: 0.86 },
        { y: 0.06, rx: 0.114, rzF: 0.082, rzB: 0.078, zOff: 0.002, fb: 1.03, bb: 1.00, ci: 0.002, si: 0.006, s: 0.91 },
        { y: 0.13, rx: 0.116, rzF: 0.086, rzB: 0.080, zOff: 0.003, fb: 1.04, bb: 1.01, ci: 0.004, si: 0.006, s: 0.95 },
        { y: 0.20, rx: 0.134, rzF: 0.104, rzB: 0.088, zOff: 0.006, fb: 1.08, bb: 1.02, ci: 0.011, si: 0.007, s: 0.99 },
        { y: 0.27, rx: 0.148, rzF: 0.124, rzB: 0.092, zOff: 0.010, fb: 1.14, bb: 1.02, ci: 0.015, si: 0.007, s: 1.04 },
        { y: 0.34, rx: 0.152, rzF: 0.108, rzB: 0.092, zOff: 0.006, fb: 1.06, bb: 1.02, ci: 0.006, si: 0.006, s: 1.05 },
        { y: 0.41, rx: 0.158, rzF: 0.088, rzB: 0.086, zOff: 0.002, fb: 1.02, bb: 1.01, ci: 0.002, si: 0.005, s: 1.06 },
        { y: 0.455, rx: 0.124, rzF: 0.074, rzB: 0.074, zOff: 0.003, fb: 1.01, bb: 1.00, ci: 0, si: 0.003, s: 1.01 },
        { y: 0.49, rx: 0.072, rzF: 0.062, rzB: 0.060, zOff: 0.004, fb: 1.00, bb: 1.00, ci: 0, si: 0, s: 0.96 },
      ]
    : [
        { y: -0.02, rx: 0.144, rzF: 0.092, rzB: 0.088, zOff: 0.000, fb: 1.02, bb: 1.00, ci: 0.003, si: 0.005, s: 0.85 },
        { y: 0.07, rx: 0.149, rzF: 0.098, rzB: 0.092, zOff: 0.002, fb: 1.03, bb: 1.01, ci: 0.004, si: 0.007, s: 0.92 },
        { y: 0.15, rx: 0.164, rzF: 0.105, rzB: 0.098, zOff: 0.003, fb: 1.04, bb: 1.02, ci: 0.006, si: 0.008, s: 0.96 },
        { y: 0.23, rx: 0.184, rzF: 0.115, rzB: 0.105, zOff: 0.006, fb: 1.06, bb: 1.03, ci: 0.009, si: 0.009, s: 1.00 },
        { y: 0.30, rx: 0.204, rzF: 0.122, rzB: 0.110, zOff: 0.008, fb: 1.09, bb: 1.04, ci: 0.012, si: 0.009, s: 1.04 },
        { y: 0.37, rx: 0.216, rzF: 0.116, rzB: 0.108, zOff: 0.006, fb: 1.06, bb: 1.04, ci: 0.008, si: 0.007, s: 1.06 },
        { y: 0.43, rx: 0.216, rzF: 0.094, rzB: 0.094, zOff: 0.002, fb: 1.02, bb: 1.02, ci: 0.002, si: 0.005, s: 1.07 },
        { y: 0.465, rx: 0.148, rzF: 0.080, rzB: 0.080, zOff: 0.003, fb: 1.01, bb: 1.01, ci: 0, si: 0.003, s: 1.01 },
        { y: 0.49, rx: 0.084, rzF: 0.068, rzB: 0.068, zOff: 0.004, fb: 1.00, bb: 1.00, ci: 0, si: 0, s: 0.96 },
      ];

  const rings = spec.map((r) => {
    const pts = makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, {
      frontBulge: r.fb,
      backBulge: r.bb,
      chestIndent: r.ci,
      spineIndent: r.si,
    });
    const shades = pts.map((_, i) => {
      const ca = Math.cos((i / segs) * Math.PI * 2);
      const bias = 0.96 + ca * 0.06;
      return Math.min(1.08, r.s * bias);
    });
    return { pts, shades, s: r.s };
  });

  return buildSmoothLoftGeo(rings, true, true);
}

export function buildPelvisGeo(female = false) {
  const segs = 18;
  const spec = female
    ? [
        { y: 0.84, rx: 0.132, rzF: 0.082, rzB: 0.094, zOff: -0.003, fb: 1.00, bb: 1.10, s: 0.84 },
        { y: 0.88, rx: 0.162, rzF: 0.092, rzB: 0.114, zOff: -0.005, fb: 1.02, bb: 1.14, s: 0.93 },
        { y: 0.93, rx: 0.168, rzF: 0.096, rzB: 0.112, zOff: -0.004, fb: 1.02, bb: 1.12, s: 0.97 },
        { y: 0.98, rx: 0.154, rzF: 0.090, rzB: 0.100, zOff: -0.002, fb: 1.02, bb: 1.06, s: 1.00 },
        { y: 1.03, rx: 0.128, rzF: 0.086, rzB: 0.084, zOff: 0.000, fb: 1.02, bb: 1.02, s: 1.02 },
      ]
    : [
        { y: 0.84, rx: 0.136, rzF: 0.084, rzB: 0.092, zOff: -0.002, fb: 1.00, bb: 1.06, s: 0.84 },
        { y: 0.89, rx: 0.148, rzF: 0.094, rzB: 0.104, zOff: -0.003, fb: 1.02, bb: 1.09, s: 0.93 },
        { y: 0.94, rx: 0.150, rzF: 0.096, rzB: 0.102, zOff: -0.002, fb: 1.02, bb: 1.07, s: 0.97 },
        { y: 0.99, rx: 0.146, rzF: 0.094, rzB: 0.096, zOff: -0.001, fb: 1.02, bb: 1.04, s: 1.00 },
        { y: 1.03, rx: 0.144, rzF: 0.094, rzB: 0.090, zOff: 0.000, fb: 1.02, bb: 1.02, s: 1.01 },
      ];

  const rings = spec.map((r) => ({
    pts: makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, { frontBulge: r.fb, backBulge: r.bb }),
    s: r.s,
  }));
  return buildSmoothLoftGeo(rings, true, true);
}

export function buildNeckGeo(female = false) {
  const segs = 16;
  const r0 = female ? 0.056 : 0.068;
  const r1 = female ? 0.048 : 0.060;
  const r2 = female ? 0.046 : 0.058;
  const spec = [
    { y: 0.465, rx: r0, rzF: r0 * 0.94, rzB: r0 * 0.96, zOff: 0.004, s: 0.90 },
    { y: 0.502, rx: r1 * 1.04, rzF: r1 * 0.96, rzB: r1 * 0.95, zOff: 0.010, s: 0.95 },
    { y: 0.540, rx: r1, rzF: r1 * 0.94, rzB: r1 * 0.93, zOff: 0.016, s: 0.97 },
    { y: 0.572, rx: r2, rzF: r2 * 0.94, rzB: r2 * 0.92, zOff: 0.021, s: 0.95 },
    { y: 0.598, rx: r2 * 1.03, rzF: r2 * 0.96, rzB: r2 * 0.94, zOff: 0.024, s: 0.88 },
  ];
  const rings = spec.map((r) => ({
    pts: makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff),
    s: r.s,
  }));
  return buildSmoothLoftGeo(rings, false, false);
}

export function buildUpperArmGeo(female = false, mode = "full") {
  const segs = 16;
  const rSh = female ? 0.052 : 0.066;
  const rDel = female ? 0.056 : 0.073;
  const rBic = female ? 0.048 : 0.065;
  const rEl = female ? 0.041 : 0.053;
  let spec;
  if (mode === "sleeve") {
    spec = [
      { y: 0.016, rx: rSh * 0.96, rzF: rSh * 0.96, rzB: rSh * 0.96, zOff: 0, s: 1.04 },
      { y: -0.036, rx: rDel * 1.09, rzF: rDel * 1.07, rzB: rDel * 1.07, zOff: 0.002, s: 1.02 },
      { y: -0.095, rx: rBic * 1.12, rzF: rBic * 1.10, rzB: rBic * 1.10, zOff: 0.003, s: 0.99 },
      { y: -0.128, rx: rBic * 1.16, rzF: rBic * 1.14, rzB: rBic * 1.14, zOff: 0.003, s: 0.93 },
      { y: -0.142, rx: rBic * 1.06, rzF: rBic * 1.05, rzB: rBic * 1.05, zOff: 0.003, s: 0.85 },
    ];
  } else if (mode === "lowerBare") {
    spec = [
      { y: -0.130, rx: rBic * 0.98, rzF: rBic * 1.04, rzB: rBic * 1.00, zOff: 0.002, s: 0.92 },
      { y: -0.175, rx: rBic * 1.03, rzF: rBic * 1.10, rzB: rBic * 1.04, zOff: 0.004, s: 1.01 },
      { y: -0.220, rx: rEl * 1.08, rzF: rEl * 1.08, rzB: rEl * 1.06, zOff: 0.003, s: 0.98 },
      { y: -0.252, rx: rEl * 1.04, rzF: rEl * 1.02, rzB: rEl * 1.04, zOff: 0.001, s: 0.95 },
      { y: -0.276, rx: rEl, rzF: rEl * 0.96, rzB: rEl * 1.02, zOff: 0, s: 0.92 },
    ];
  } else {
    spec = [
      { y: 0.016, rx: rSh * 0.98, rzF: rSh * 0.98, rzB: rSh * 0.98, zOff: 0, s: 1.04 },
      { y: -0.042, rx: rDel * 1.07, rzF: rDel * 1.07, rzB: rDel * 1.06, zOff: 0.002, s: 1.03 },
      { y: -0.112, rx: rBic * 1.08, rzF: rBic * 1.10, rzB: rBic * 1.06, zOff: 0.004, s: 1.00 },
      { y: -0.184, rx: rBic * 1.02, rzF: rBic * 1.04, rzB: rBic * 1.02, zOff: 0.003, s: 0.97 },
      { y: -0.240, rx: rEl * 1.06, rzF: rEl * 1.04, rzB: rEl * 1.06, zOff: 0.001, s: 0.94 },
      { y: -0.276, rx: rEl * 1.02, rzF: rEl * 1.00, rzB: rEl * 1.02, zOff: 0, s: 0.90 },
    ];
  }
  const rings = spec.map((r) => ({
    pts: makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, { frontBulge: 1.05, backBulge: 1.03 }),
    s: r.s,
  }));
  return buildSmoothLoftGeo(rings, true, true);
}

export function buildForearmGeo(female = false) {
  const segs = 16;
  const rEl = female ? 0.040 : 0.052;
  const rSw = female ? 0.044 : 0.058;
  const rMid = female ? 0.036 : 0.046;
  const rWr = female ? 0.029 : 0.036;
  const spec = [
    { y: 0.012, rx: rEl, rzF: rEl * 0.96, rzB: rEl * 1.04, zOff: -0.002, s: 0.96 },
    { y: -0.046, rx: rSw, rzF: rSw * 1.07, rzB: rSw * 1.02, zOff: 0.004, s: 1.02 },
    { y: -0.106, rx: rMid * 1.06, rzF: rMid * 1.05, rzB: rMid * 1.01, zOff: 0.006, s: 1.00 },
    { y: -0.168, rx: rMid * 0.94, rzF: rMid * 0.92, rzB: rMid * 0.90, zOff: 0.007, s: 0.97 },
    { y: -0.214, rx: rWr * 1.06, rzF: rWr * 0.98, rzB: rWr * 0.94, zOff: 0.008, s: 0.94 },
    { y: -0.246, rx: rWr, rzF: rWr * 0.90, rzB: rWr * 0.88, zOff: 0.009, s: 0.91 },
  ];
  const rings = spec.map((r) => ({
    pts: makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, { frontBulge: 1.06, backBulge: 1.02 }),
    s: r.s,
  }));
  return buildSmoothLoftGeo(rings, true, true);
}

export function buildHandGeo(side = 1, female = false) {
  const segs = 14;
  const s = female ? 0.88 : 1.0;
  const sx = side;
  const spec = [
    { y: -0.242, rx: 0.025 * s, rzF: 0.018 * s, rzB: 0.017 * s, zOff: 0.009, s: 0.94 },
    { y: -0.262, rx: 0.032 * s, rzF: 0.022 * s, rzB: 0.018 * s, zOff: 0.011, s: 0.99 },
    { y: -0.286, rx: 0.036 * s, rzF: 0.022 * s, rzB: 0.017 * s, zOff: 0.012, s: 1.02 },
    { y: -0.304, rx: 0.035 * s, rzF: 0.018 * s, rzB: 0.015 * s, zOff: 0.011, s: 0.98 },
    { y: -0.312, rx: 0.028 * s, rzF: 0.013 * s, rzB: 0.012 * s, zOff: 0.010, s: 0.92 },
  ];
  const rings = spec.map((r, ri) => {
    const pts = makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff);
    if (ri === 1 || ri === 2) {
      for (let i = 0; i < pts.length; i++) {
        const px = pts[i][0];
        if (Math.sign(px) === -sx && pts[i][2] > 0.008) {
          pts[i][0] -= sx * 0.005 * s;
          pts[i][2] += 0.005 * s;
        }
      }
    }
    return { pts, s: r.s };
  });
  return buildSmoothLoftGeo(rings, true, true);
}

export function buildThighGeo(female = false, mode = "full") {
  const segs = 16;
  const rHipX = 0.078;
  const rHipZ = female ? 0.082 : 0.080;
  const rQuadX = female ? 0.074 : 0.076;
  const rQuadZ = 0.080;
  const rMidX = female ? 0.064 : 0.068;
  const rMidZ = female ? 0.068 : 0.070;
  const rKnX = female ? 0.052 : 0.058;
  const rKnZ = female ? 0.054 : 0.060;
  let spec;
  if (mode === "shortsTop") {
    spec = [
      { y: 0.02, rx: rHipX * 1.03, rzF: rHipZ * 1.03, rzB: rHipZ * 1.06, zOff: -0.002, s: 0.96 },
      { y: -0.09, rx: rQuadX * 1.05, rzF: rQuadZ * 1.06, rzB: rQuadZ * 1.05, zOff: 0.003, s: 1.00 },
      { y: -0.18, rx: rMidX * 1.07, rzF: rMidZ * 1.07, rzB: rMidZ * 1.06, zOff: 0.004, s: 0.98 },
      { y: -0.22, rx: rMidX * 1.10, rzF: rMidZ * 1.10, rzB: rMidZ * 1.08, zOff: 0.004, s: 0.94 },
      { y: -0.242, rx: rMidX * 1.12, rzF: rMidZ * 1.11, rzB: rMidZ * 1.09, zOff: 0.004, s: 0.88 },
    ];
  } else if (mode === "shortsKnee") {
    spec = [
      { y: -0.23, rx: rMidX * 0.97, rzF: rMidZ * 0.98, rzB: rMidZ * 0.97, zOff: 0.004, s: 0.91 },
      { y: -0.30, rx: rKnX * 1.09, rzF: rKnZ * 1.10, rzB: rKnZ * 1.05, zOff: 0.004, s: 0.99 },
      { y: -0.37, rx: rKnX * 1.04, rzF: rKnZ * 1.06, rzB: rKnZ * 1.01, zOff: 0.002, s: 0.97 },
      { y: -0.44, rx: rKnX, rzF: rKnZ, rzB: rKnZ * 0.96, zOff: 0, s: 0.93 },
    ];
  } else {
    spec = [
      { y: 0.02, rx: rHipX, rzF: rHipZ, rzB: rHipZ * 1.05, zOff: -0.002, s: 0.95 },
      { y: -0.08, rx: rQuadX, rzF: rQuadZ * 1.05, rzB: rQuadZ * 1.04, zOff: 0.004, s: 1.01 },
      { y: -0.18, rx: rMidX * 1.05, rzF: rMidZ * 1.06, rzB: rMidZ * 1.03, zOff: 0.005, s: 1.00 },
      { y: -0.28, rx: rKnX * 1.10, rzF: rKnZ * 1.10, rzB: rKnZ * 1.05, zOff: 0.004, s: 0.97 },
      { y: -0.36, rx: rKnX * 1.06, rzF: rKnZ * 1.07, rzB: rKnZ * 1.01, zOff: 0.002, s: 0.94 },
      { y: -0.44, rx: rKnX, rzF: rKnZ, rzB: rKnZ * 0.96, zOff: 0, s: 0.90 },
    ];
  }
  const rings = spec.map((r) => ({
    pts: makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, { frontBulge: 1.06, backBulge: 1.04 }),
    s: r.s,
  }));
  return buildSmoothLoftGeo(rings, true, true);
}

export function buildShinGeo(female = false) {
  const segs = 16;
  const rKn = female ? 0.051 : 0.057;
  const rCaX = female ? 0.055 : 0.063;
  const rCaZF = female ? 0.050 : 0.056;
  const rCaZB = female ? 0.069 : 0.078;
  const rMidX = female ? 0.044 : 0.051;
  const rAnk = female ? 0.035 : 0.043;
  const spec = [
    { y: 0.01, rx: rKn, rzF: rKn * 1.02, rzB: rKn * 0.96, zOff: 0.002, s: 0.95 },
    { y: -0.07, rx: rCaX * 0.98, rzF: rCaZF, rzB: rCaZB * 0.95, zOff: -0.006, s: 1.01 },
    { y: -0.145, rx: rCaX, rzF: rCaZF, rzB: rCaZB, zOff: -0.010, s: 1.03 },
    { y: -0.225, rx: rMidX * 1.04, rzF: rMidX * 0.98, rzB: rMidX * 1.14, zOff: -0.007, s: 0.98 },
    { y: -0.315, rx: rAnk * 1.10, rzF: rAnk * 1.06, rzB: rAnk * 1.10, zOff: -0.003, s: 0.92 },
    { y: -0.40, rx: rAnk, rzF: rAnk * 0.98, rzB: rAnk * 1.02, zOff: 0, s: 0.86 },
  ];
  const rings = spec.map((r) => ({
    pts: makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, { frontBulge: 1.03, backBulge: 1.14 }),
    s: r.s,
  }));
  return buildSmoothLoftGeo(rings, true, true);
}

export function buildShoeGeo(female = false, part = "upper") {
  const segs = 16;
  const s = female ? 0.92 : 1.0;

  const makeFootRing = (y, wScale, zF, zB, toeLift = 0) => {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const sa = Math.sin(a);
      const ca = Math.cos(a);
      const isFront = ca >= 0;
      const w = (isFront ? 0.047 - ca * ca * 0.012 : 0.044 - ca * ca * 0.004) * s * wScale;
      const pz = isFront ? ca * zF * s : ca * zB * s;
      const py = y + (isFront ? Math.pow(ca, 2.2) * toeLift : 0);
      pts.push([sa * w, py, pz]);
    }
    return pts;
  };

  if (part === "sole") {
    const rings = [
      { pts: makeFootRing(-0.470, 1.04, 0.148, 0.064, 0.005), s: 0.74 },
      { pts: makeFootRing(-0.456, 1.07, 0.151, 0.066, 0.004), s: 0.86 },
      { pts: makeFootRing(-0.442, 1.04, 0.147, 0.064, 0.002), s: 0.94 },
    ];
    return buildSmoothLoftGeo(rings, true, true);
  }

  const rings = [
    { pts: makeFootRing(-0.442, 1.00, 0.144, 0.060, 0.002), s: 0.89 },
    { pts: makeFootRing(-0.422, 0.96, 0.136, 0.058, 0.000), s: 0.98 },
    { pts: makeFootRing(-0.402, 0.88, 0.104, 0.055, -0.004), s: 1.03 },
    { pts: makeFootRing(-0.386, 0.80, 0.062, 0.050, -0.003), s: 1.02 },
    { pts: makeFootRing(-0.372, 0.74, 0.044, 0.046, 0.000), s: 0.98 },
  ];
  return buildSmoothLoftGeo(rings, true, true);
}

export function buildHeadGeo({
  sx = 1,
  sy = 1,
  sz = 1,
  jawW = 1,
  chinH = 1,
  noseW = 1,
  noseL = 1,
  female = false,
} = {}) {
  const segs = 20;
  const fW = female ? 0.94 : 1.0;
  const jW = jawW * (female ? 0.89 : 1.0);
  const spec = [
    { y: 0.004 * sy, rx: 0.036 * sx * jW, rzF: 0.054 * sz, rzB: 0.042 * sz, zOff: 0.011 * sz, yTilt: -0.009 * sy * chinH, s: 0.84 },
    { y: 0.034 * sy, rx: 0.062 * sx * jW, rzF: 0.084 * sz, rzB: 0.070 * sz, zOff: 0.006 * sz, yTilt: -0.006 * sy, jaw: 0.004, s: 0.95 },
    { y: 0.064 * sy, rx: 0.074 * sx * fW, rzF: 0.095 * sz, rzB: 0.082 * sz, zOff: 0.003 * sz, yTilt: -0.002 * sy, jaw: 0.003, s: 0.99 },
    { y: 0.094 * sy, rx: 0.082 * sx * fW, rzF: 0.096 * sz, rzB: 0.090 * sz, zOff: 0.001 * sz, cheek: 0.007, s: 1.02 },
    { y: 0.118 * sy, rx: 0.084 * sx * fW, rzF: 0.094 * sz, rzB: 0.094 * sz, zOff: -0.001 * sz, cheek: 0.009, s: 1.04 },
    { y: 0.142 * sy, rx: 0.081 * sx * fW, rzF: 0.089 * sz, rzB: 0.096 * sz, zOff: -0.002 * sz, eye: 0.011, s: 0.95 },
    { y: 0.168 * sy, rx: 0.084 * sx * fW, rzF: 0.098 * sz, rzB: 0.098 * sz, zOff: -0.002 * sz, brow: female ? 0.004 : 0.009, s: 1.05 },
    { y: 0.204 * sy, rx: 0.082 * sx * fW, rzF: 0.094 * sz, rzB: 0.096 * sz, zOff: -0.004 * sz, s: 1.05 },
    { y: 0.242 * sy, rx: 0.069 * sx * fW, rzF: 0.078 * sz, rzB: 0.084 * sz, zOff: -0.006 * sz, s: 1.06 },
    { y: 0.270 * sy, rx: 0.042 * sx * fW, rzF: 0.048 * sz, rzB: 0.052 * sz, zOff: -0.008 * sz, s: 1.07 },
  ];

  const rings = spec.map((r, ri) => {
    const pts = makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, {
      yFrontTilt: r.yTilt || 0,
      cheekBulge: r.cheek || 0,
      eyeRecess: r.eye || 0,
      browRidge: r.brow || 0,
      jawSharp: r.jaw || 0,
    });
    const shades = pts.map((p, i) => {
      const a = (i / segs) * Math.PI * 2;
      const sa = Math.sin(a);
      const ca = Math.cos(a);
      if (ca > 0.3) {
        if (ri === 5 && Math.abs(sa) < 0.18) {
          p[2] += (0.014 + 0.008 * noseL) * sz * (1 - Math.abs(sa) * 4.5);
        }
        if (ri === 4 && Math.abs(sa) < 0.24) {
          const centerW = Math.exp(-Math.pow(sa / (0.14 * noseW), 2));
          p[2] += (0.022 + 0.014 * noseL) * sz * centerW;
          p[1] -= 0.006 * sy * centerW;
        }
        if (ri === 3 && Math.abs(sa) < 0.28) {
          const wingW = Math.exp(-Math.pow((Math.abs(sa) - 0.15 * noseW) / 0.11, 2));
          const tipW = Math.exp(-Math.pow(sa / 0.13, 2));
          p[2] += (0.016 + 0.010 * noseL) * sz * tipW + 0.009 * sz * wingW;
          p[1] += 0.004 * sy * tipW;
        }
        if (ri === 2 && Math.abs(sa) < 0.28) {
          const mouthW = Math.exp(-Math.pow(sa / 0.22, 2));
          p[2] += 0.007 * sz * mouthW;
        }
        if (ri === 1 && Math.abs(sa) < 0.24) {
          const chinW = Math.exp(-Math.pow(sa / 0.18, 2));
          p[2] += 0.006 * sz * chinW;
        }
      }
      const orbitShade = ri === 5 && ca > 0.45 && Math.abs(sa) > 0.16 && Math.abs(sa) < 0.56 ? 0.90 : 1.0;
      const backShade = ca < 0 ? 0.93 : 1.0;
      return Math.min(1.08, r.s * orbitShade * backShade);
    });
    return { pts, shades, s: r.s };
  });

  return buildSmoothLoftGeo(rings, true, true);
}

export function buildHairCropGeo(highFade = false) {
  const segs = 20;
  const s = 1.046;
  const spec = [
    { y: highFade ? 0.186 : 0.128, rx: 0.083 * s, rzF: 0.086 * s, rzB: 0.098 * s, zOff: -0.003, s: 0.87 },
    { y: highFade ? 0.204 : 0.172, rx: 0.086 * s, rzF: 0.098 * s, rzB: 0.101 * s, zOff: -0.003, s: 0.95 },
    { y: 0.232, rx: 0.082 * s, rzF: 0.092 * s, rzB: 0.097 * s, zOff: -0.005, s: 1.02 },
    { y: 0.264, rx: 0.062 * s, rzF: 0.070 * s, rzB: 0.074 * s, zOff: -0.007, s: 1.05 },
    { y: 0.280, rx: 0.036 * s, rzF: 0.042 * s, rzB: 0.044 * s, zOff: -0.008, s: 1.07 },
  ];
  const rings = spec.map((r, ri) => {
    const pts = makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, { yFrontTilt: ri === 0 ? (highFade ? 0.012 : 0.042) : 0.006 });
    return { pts, s: r.s };
  });
  return buildSmoothLoftGeo(rings, false, true);
}

export function buildCapDomeGeo() {
  const segs = 20;
  const s = 1.078;
  const spec = [
    { y: 0.178, rx: 0.086 * s, rzF: 0.098 * s, rzB: 0.101 * s, zOff: -0.003, s: 0.94 },
    { y: 0.214, rx: 0.084 * s, rzF: 0.095 * s, rzB: 0.098 * s, zOff: -0.004, s: 0.99 },
    { y: 0.248, rx: 0.074 * s, rzF: 0.084 * s, rzB: 0.088 * s, zOff: -0.006, s: 1.03 },
    { y: 0.278, rx: 0.046 * s, rzF: 0.052 * s, rzB: 0.055 * s, zOff: -0.008, s: 1.06 },
  ];
  const rings = spec.map((r) => ({
    pts: makeContourRing(segs, r.y, r.rx, r.rzF, r.rzB, r.zOff, { yFrontTilt: -0.003 }),
    s: r.s,
  }));
  return buildSmoothLoftGeo(rings, false, true);
}

export function buildEarGeo(side = 1) {
  const sx = side;
  const verts = [
    [0, 0.023, 0.008],
    [0, 0.002, 0.009],
    [0, -0.024, 0.004],
    [0, -0.024, -0.012],
    [0, 0.002, -0.012],
    [0, 0.023, -0.010],
    [sx * 0.018, 0.028, 0.001],
    [sx * 0.024, 0.012, -0.002],
    [sx * 0.023, -0.006, -0.004],
    [sx * 0.017, -0.023, -0.003],
    [sx * 0.011, 0.017, -0.014],
    [sx * 0.013, -0.002, -0.015],
    [sx * 0.010, -0.018, -0.013],
  ];
  const shades = [0.94, 0.88, 0.90, 0.86, 0.89, 0.92, 1.05, 1.04, 1.01, 0.95, 0.93, 0.91, 0.88];
  const rawFaces = [
    [0, 1, 7, 6],
    [1, 2, 9, 8],
    [1, 8, 7],
    [6, 7, 11, 10],
    [7, 8, 11],
    [8, 9, 12, 11],
    [5, 10, 11, 4],
    [4, 11, 12, 3],
    [0, 6, 10, 5],
    [2, 3, 12, 9],
  ];
  const faces = sx > 0 ? rawFaces : rawFaces.map((f) => [...f].reverse());
  return buildPolyGeo(verts, faces, shades);
}

export function buildBeardGeo(style = "full", jawW = 1) {
  const segs = 16;
  const s = style === "full" ? 1.066 : 1.028;
  const drop = style === "full" ? -0.020 : -0.003;
  const spec = [
    { y: 0.006 + drop, rx: 0.043 * s * jawW, rzF: 0.065 * s, rzB: 0.048 * s, zOff: 0.012, yTilt: -0.010, s: 0.85 },
    { y: 0.040, rx: 0.070 * s * jawW, rzF: 0.092 * s, rzB: 0.078 * s, zOff: 0.005, yTilt: -0.004, s: 0.94 },
    { y: 0.074, rx: 0.080 * s, rzF: 0.098 * s, rzB: 0.088 * s, zOff: 0.002, yTilt: 0, s: 0.98 },
    { y: 0.102, rx: 0.085 * s, rzF: 0.100 * s, rzB: 0.092 * s, zOff: 0.000, yTilt: 0, s: 1.00 },
  ];
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const arcIndices = [13, 14, 15, 0, 1, 2, 3];
  const cols = arcIndices.length;

  for (let r = 0; r < spec.length; r++) {
    const sp = spec[r];
    const ring = makeContourRing(segs, sp.y, sp.rx, sp.rzF, sp.rzB, sp.zOff, { yFrontTilt: sp.yTilt });
    for (let c = 0; c < cols; c++) {
      const pt = ring[arcIndices[c]];
      positions.push(pt[0], pt[1], pt[2]);
      colors.push(sp.s, sp.s, sp.s);
      uvs.push(c / (cols - 1), r / (spec.length - 1));
    }
  }
  for (let r = 0; r < spec.length - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a0 = r * cols + c;
      const a1 = a0 + 1;
      const b0 = (r + 1) * cols + c;
      const b1 = b0 + 1;
      indices.push(a0, a1, b1);
      indices.push(a0, b1, b0);
    }
  }
  const cIdx = positions.length / 3;
  positions.push(0, 0.006 + drop, 0.024);
  colors.push(0.80, 0.80, 0.80);
  uvs.push(0.5, 0);
  for (let c = 0; c < cols - 1; c++) {
    indices.push(c + 1, c, cIdx);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
