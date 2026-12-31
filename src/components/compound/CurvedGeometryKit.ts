import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Shared procedural curved geometries used across compounds, streetscapes,
 * and city props. Cached at module scope so draw calls stay light and nothing
 * reallocates inside render loops.
 */

// ─── Beveled / Rounded Boxes (drop-in replacements for sharp unit cubes) ─────
export const ROUNDED_BOX_SM = new RoundedBoxGeometry(1, 1, 1, 2, 0.08);
export const ROUNDED_BOX_MD = new RoundedBoxGeometry(1, 1, 1, 2, 0.15);
export const ROUNDED_BOX_LG = new RoundedBoxGeometry(1, 1, 1, 3, 0.24);
export const ROUNDED_PILLOW_GEO = new RoundedBoxGeometry(1, 1, 1, 3, 0.36);

// ─── Smooth Organic Foliage ───────────────────────────────────────────────────
/** Slightly organic, softly bumpy foliage lobe (replaces sharp dodecahedrons). */
export function buildOrganicCanopyGeo(radius = 1, widthSeg = 14, heightSeg = 10): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(radius, widthSeg, heightSeg);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wave =
      1 +
      0.08 * Math.sin(x * 3.1 + y * 2.4) +
      0.06 * Math.cos(z * 2.9 - y * 1.8) +
      (y < 0 ? -0.06 * Math.abs(y / Math.max(0.01, radius)) : 0.04 * (y / Math.max(0.01, radius)));
    pos.setXYZ(i, x * wave, y * (wave * 0.92), z * wave);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

export const SMOOTH_CANOPY_GEO = buildOrganicCanopyGeo(1, 14, 10);

/** Gently curved tapering tree trunk centered at bottom (y=0). */
function buildCurvedTrunkGeo(height: number, rBottom: number, rTop: number, bendX: number, bendZ: number, rings = 0): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bendX * 0.35, height * 0.32, bendZ * 0.25),
    new THREE.Vector3(bendX * 0.78, height * 0.68, bendZ * 0.72),
    new THREE.Vector3(bendX, height, bendZ),
  ]);
  const radialSeg = 10;
  const tubularSeg = rings > 0 ? 18 : 12;
  const g = new THREE.TubeGeometry(curve, tubularSeg, 1, radialSeg, false);
  const pos = g.attributes.position;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let tIdx = 0; tIdx <= tubularSeg; tIdx++) {
    const t = tIdx / tubularSeg;
    curve.getPointAt(t, center);
    const baseR = THREE.MathUtils.lerp(rBottom, rTop, Math.pow(t, 0.85));
    const flare = t < 0.14 ? 1 + (0.14 - t) * 1.85 : 1;
    const barkRing = rings > 0 ? 1 + Math.sin(t * rings * Math.PI * 2) * 0.075 : 1;
    const targetR = baseR * flare * barkRing;
    for (let rIdx = 0; rIdx <= radialSeg; rIdx++) {
      const idx = tIdx * (radialSeg + 1) + rIdx;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(targetR).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

export const COURTYARD_PALM_TRUNK_GEO = buildCurvedTrunkGeo(3.62, 0.2, 0.1, -0.22, 0.16, 12);
export const STREET_PALM_TRUNK_GEO = buildCurvedTrunkGeo(4.85, 0.25, 0.11, 0.28, 0.34, 15);
export const SHADE_TREE_TRUNK_GEO = buildCurvedTrunkGeo(1.85, 0.19, 0.11, 0.12, -0.06, 0);

/** Graceful arched, tapering palm frond oriented along +Z starting at (0,0,0). */
function buildArchingPalmFrondGeo(length = 1.95, width = 0.56, archLift = 0.42, droop = 0.72): THREE.BufferGeometry {
  const segsL = 10;
  const segsW = 2; // center spine + 2 drooping wings (V-fold!)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segsL; i++) {
    const t = i / segsL;
    const z = t * length;
    const yCenter = Math.sin(t * Math.PI * 0.65) * archLift - t * t * droop;
    // Tapered leaf envelope: widest around t=0.35, pointed tip at t=1
    const halfW = width * 0.5 * Math.sin(Math.pow(t, 0.62) * Math.PI);
    for (let j = 0; j <= segsW; j++) {
      const side = j - 1; // -1, 0, +1
      const x = side * halfW;
      const wingDroop = Math.abs(side) * (-0.09 * Math.sin(t * Math.PI) - 0.04 * t);
      positions.push(x, yCenter + wingDroop, z);
      uvs.push(j / segsW, t);
    }
  }
  const stride = segsW + 1;
  for (let i = 0; i < segsL; i++) {
    for (let j = 0; j < segsW; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export const PALM_FROND_ARCH_GEO = buildArchingPalmFrondGeo(2.05, 0.62, 0.44, 0.78);
export const PALM_FROND_SHORT_GEO = buildArchingPalmFrondGeo(1.55, 0.52, 0.36, 0.58);

/** Round stone planter curb ring with beveled lip. */
export const PLANTER_RING_LATHE_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.58, 0.24),
    new THREE.Vector2(0.54, 0.34),
    new THREE.Vector2(0.42, 0.34),
    new THREE.Vector2(0.40, 0.26),
    new THREE.Vector2(0.0, 0.26),
  ],
  18
);

// ─── Sculpted Polytank (domed ribbed roof water tank) ────────────────────────
export const POLYTANK_LATHE_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.59, 0.08),
    new THREE.Vector2(0.57, 0.22),
    new THREE.Vector2(0.61, 0.28),
    new THREE.Vector2(0.57, 0.34),
    new THREE.Vector2(0.57, 0.56),
    new THREE.Vector2(0.61, 0.62),
    new THREE.Vector2(0.57, 0.68),
    new THREE.Vector2(0.57, 0.90),
    new THREE.Vector2(0.61, 0.96),
    new THREE.Vector2(0.56, 1.04),
    new THREE.Vector2(0.48, 1.18),
    new THREE.Vector2(0.32, 1.28),
    new THREE.Vector2(0.26, 1.32),
    new THREE.Vector2(0.27, 1.40),
    new THREE.Vector2(0.22, 1.44),
    new THREE.Vector2(0.0, 1.45),
  ],
  20
);

// ─── Curved Bistro Parasol Umbrella Dome ─────────────────────────────────────
export const UMBRELLA_DOME_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.48),
    new THREE.Vector2(0.12, 0.45),
    new THREE.Vector2(0.36, 0.39),
    new THREE.Vector2(0.68, 0.28),
    new THREE.Vector2(1.0, 0.12),
    new THREE.Vector2(1.24, -0.05),
    new THREE.Vector2(1.28, -0.14),
    new THREE.Vector2(1.24, -0.14),
    new THREE.Vector2(0.96, 0.06),
    new THREE.Vector2(0.48, 0.26),
    new THREE.Vector2(0.0, 0.38),
  ],
  20
);

// ─── Sculpted Courtyard Fountain (LatheGeometry + water arcs) ────────────────
export const FOUNTAIN_BASIN_LATHE_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.42, 0.0),
    new THREE.Vector2(1.48, 0.10),
    new THREE.Vector2(1.44, 0.36),
    new THREE.Vector2(1.54, 0.44),
    new THREE.Vector2(1.50, 0.52),
    new THREE.Vector2(1.28, 0.52),
    new THREE.Vector2(1.24, 0.42),
    new THREE.Vector2(1.20, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ],
  24
);

export const FOUNTAIN_TIER_LATHE_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.14),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.30, 0.28),
    new THREE.Vector2(0.20, 0.52),
    new THREE.Vector2(0.26, 0.88),
    new THREE.Vector2(0.62, 1.06),
    new THREE.Vector2(0.68, 1.18),
    new THREE.Vector2(0.56, 1.20),
    new THREE.Vector2(0.44, 1.12),
    new THREE.Vector2(0.18, 1.06),
    new THREE.Vector2(0.16, 1.30),
    new THREE.Vector2(0.0, 1.34),
  ],
  20
);

export const FOUNTAIN_WATER_ARC_GEO = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 1.36, 0),
    new THREE.Vector3(0.36, 1.56, 0),
    new THREE.Vector3(0.66, 1.30, 0),
    new THREE.Vector3(0.88, 0.48, 0),
  ]),
  14,
  0.032,
  6,
  false
);

// ─── Curved Barrel-Vault Fabric Awning (Extruded along X, normalized width=1) ──
function buildCurvedAwningGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Cross section in (z, y) extruded along X from -0.5 to +0.5
  shape.moveTo(0, 0.55);
  shape.quadraticCurveTo(0.82, 0.48, 1.08, -0.02);
  shape.lineTo(1.08, -0.22); // scalloped front valance drop
  shape.lineTo(1.01, -0.22);
  shape.lineTo(1.01, -0.02);
  shape.quadraticCurveTo(0.76, 0.41, 0, 0.47);
  shape.closePath();

  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 1,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Rotate so profile spans +Z (out from wall) and extrusion spans X (-0.5..0.5)
  g.translate(0, 0, -0.5);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

export const CURVED_AWNING_GEO = buildCurvedTrunkFallbackGuard(buildCurvedAwningGeo());
function buildCurvedTrunkFallbackGuard(g: THREE.BufferGeometry) {
  return g;
}

// ─── Curved Gooseneck Streetlamp & Traffic Arm ───────────────────────────────
export const STREETLAMP_ARM_GEO = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.85, 0),
    new THREE.Vector3(0, 4.48, 0.14),
    new THREE.Vector3(0, 4.78, 0.58),
    new THREE.Vector3(0, 4.68, 1.12),
  ]),
  14,
  0.055,
  8,
  false
);

export const STREETLAMP_HOOD_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.14),
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.32, -0.04),
    new THREE.Vector2(0.0, -0.04),
  ],
  16
);

export const TRAFFIC_ARM_GEO = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.65, 0),
    new THREE.Vector3(0, 4.22, 0.22),
    new THREE.Vector3(0, 4.42, 0.85),
    new THREE.Vector3(0, 4.38, 1.56),
  ]),
  12,
  0.06,
  8,
  false
);

export const GARDEN_LAMP_CAP_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.14),
    new THREE.Vector2(0.08, 0.11),
    new THREE.Vector2(0.22, 0.02),
    new THREE.Vector2(0.25, -0.02),
    new THREE.Vector2(0.0, -0.02),
  ],
  16
);

// ─── Parabolic Satellite Dish ────────────────────────────────────────────────
export const SATELLITE_DISH_LATHE_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.32, 0.09),
    new THREE.Vector2(0.44, 0.21),
    new THREE.Vector2(0.46, 0.23),
    new THREE.Vector2(0.42, 0.23),
    new THREE.Vector2(0.30, 0.11),
    new THREE.Vector2(0.16, 0.05),
    new THREE.Vector2(0.0, 0.04),
  ],
  20
);

// ─── Domed Bollard & Rounded Fire Hydrant ────────────────────────────────────
export const BOLLARD_LATHE_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.088, 0.72),
    new THREE.Vector2(0.072, 0.80),
    new THREE.Vector2(0.035, 0.84),
    new THREE.Vector2(0.0, 0.85),
  ],
  14
);

export const HYDRANT_LATHE_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.17, 0.10),
    new THREE.Vector2(0.135, 0.16),
    new THREE.Vector2(0.135, 0.50),
    new THREE.Vector2(0.165, 0.54),
    new THREE.Vector2(0.145, 0.60),
    new THREE.Vector2(0.11, 0.69),
    new THREE.Vector2(0.05, 0.74),
    new THREE.Vector2(0.0, 0.75),
  ],
  16
);

// ─── Catenary Sagging Overhead Power Wire (unit span=1 along X) ──────────────
export const SAGGING_WIRE_GEO = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.5, 0, 0),
    new THREE.Vector3(-0.25, -0.22, 0),
    new THREE.Vector3(0, -0.30, 0),
    new THREE.Vector3(0.25, -0.22, 0),
    new THREE.Vector3(0.5, 0, 0),
  ]),
  14,
  0.018,
  5,
  false
);

// ─── Smooth Curved Vehicle Side-Profiles (ExtrudeGeometry + Bevels) ─────────
function buildCurvedCarBodyGeo(
  length: number,
  bodyH: number,
  width: number,
  variant: "sedan" | "van" | "super" | "tuk"
): THREE.BufferGeometry {
  const half = length * 0.5;
  const s = new THREE.Shape();
  if (variant === "van") {
    s.moveTo(-half + 0.14, 0);
    s.lineTo(half - 0.12, 0);
    s.quadraticCurveTo(half + 0.04, 0.08, half, bodyH * 0.55);
    s.quadraticCurveTo(half - 0.04, bodyH * 0.96, half - 0.24, bodyH);
    s.lineTo(-half + 0.18, bodyH);
    s.quadraticCurveTo(-half - 0.02, bodyH * 0.94, -half, bodyH * 0.58);
    s.quadraticCurveTo(-half, 0.08, -half + 0.14, 0);
  } else if (variant === "super") {
    s.moveTo(-half + 0.12, 0);
    s.lineTo(half - 0.12, 0);
    s.quadraticCurveTo(half + 0.05, 0.06, half - 0.04, bodyH * 0.52);
    s.quadraticCurveTo(half - 0.34, bodyH * 0.92, half - 0.85, bodyH);
    s.lineTo(-half + 0.32, bodyH * 1.05);
    s.quadraticCurveTo(-half - 0.02, bodyH * 0.92, -half, bodyH * 0.42);
    s.quadraticCurveTo(-half, 0.06, -half + 0.12, 0);
  } else if (variant === "tuk") {
    s.moveTo(-half + 0.1, 0);
    s.lineTo(half - 0.12, 0);
    s.quadraticCurveTo(half + 0.04, 0.08, half - 0.04, bodyH * 0.72);
    s.quadraticCurveTo(half - 0.22, bodyH, half - 0.52, bodyH);
    s.lineTo(-half + 0.14, bodyH);
    s.quadraticCurveTo(-half, bodyH * 0.88, -half, bodyH * 0.42);
    s.quadraticCurveTo(-half, 0.06, -half + 0.1, 0);
  } else {
    // Sleek sedan curve
    s.moveTo(-half + 0.14, 0);
    s.lineTo(half - 0.14, 0);
    s.quadraticCurveTo(half + 0.05, 0.1, half - 0.02, bodyH * 0.62);
    s.quadraticCurveTo(half - 0.16, bodyH * 0.96, half - 0.45, bodyH);
    s.lineTo(-half + 0.38, bodyH * 1.02);
    s.quadraticCurveTo(-half + 0.05, bodyH * 0.98, -half, bodyH * 0.62);
    s.quadraticCurveTo(-half - 0.03, 0.12, -half + 0.14, 0);
  }
  s.closePath();

  const bevel = 0.07;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.2, width - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.translate(0, 0, -(width - bevel * 2) * 0.5);
  g.computeVertexNormals();
  return g;
}

function buildCurvedCabinGeo(
  length: number,
  height: number,
  width: number,
  slantFront: number,
  slantBack: number
): THREE.BufferGeometry {
  const half = length * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-half, 0);
  s.lineTo(half, 0);
  s.quadraticCurveTo(half - slantFront * 0.45, height * 0.55, half - slantFront, height);
  s.lineTo(-half + slantBack, height);
  s.quadraticCurveTo(-half + slantBack * 0.38, height * 0.55, -half, 0);
  s.closePath();

  const bevel = 0.06;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.2, width - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.translate(0, 0, -(width - bevel * 2) * 0.5);
  g.computeVertexNormals();
  return g;
}

export const SEDAN_BODY_CURVED_GEO = buildCurvedCarBodyGeo(4.35, 0.56, 1.82, "sedan");
export const SEDAN_CABIN_CURVED_GEO = buildCurvedCabinGeo(2.38, 0.58, 1.56, 0.62, 0.46);
export const VAN_BODY_CURVED_GEO = buildCurvedCarBodyGeo(4.95, 0.84, 1.98, "van");
export const VAN_CABIN_CURVED_GEO = buildCurvedCabinGeo(4.35, 0.84, 1.78, 0.44, 0.16);
export const SUPER_BODY_CURVED_GEO = buildCurvedCarBodyGeo(4.45, 0.44, 1.92, "super");
export const SUPER_CABIN_CURVED_GEO = buildCurvedCabinGeo(2.15, 0.46, 1.54, 0.72, 0.56);
export const TUK_BODY_CURVED_GEO = buildCurvedCarBodyGeo(2.55, 0.58, 1.32, "tuk");
export const TUK_CABIN_CURVED_GEO = buildCurvedCabinGeo(1.52, 0.82, 1.16, 0.32, 0.14);

// Curved street tire (Torus + cylinder inner hub for rounded sidewall!)
export const CURVED_TIRE_GEO = new THREE.TorusGeometry(0.23, 0.1, 10, 20);
export const CURVED_TUK_TIRE_GEO = new THREE.TorusGeometry(0.16, 0.075, 10, 18);
