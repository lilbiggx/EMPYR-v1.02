import * as THREE from "three";

export function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function getVehicleMass(spec, isPolice = false, policeTier = "patrol") {
  if (isPolice) {
    if (policeTier === "tank") return 22000;
    if (policeTier === "swat") return 6400;
    if (policeTier === "federal") return 3450;
    if (policeTier === "interceptor") return 1780;
    return 1880;
  }
  const style = String(spec?.style || "coupe").toLowerCase();
  const name = String(spec?.name || "").toLowerCase();
  const len = Number(spec?.length || 3.8);
  const wid = Number(spec?.width || 1.9);
  const armor = Number(spec?.armor || 100);
  if (name.includes("war rig") || style === "armored") return 5800;
  if (style === "limo") return 3250;
  if (name.includes("minibus")) return 2900;
  if (name.includes("trotro")) return 2650;
  if (name.includes("pickup")) return 2300;
  if (style === "suv") return 2350;
  if (style === "supercar") return 1340;
  if (style === "muscle") return 1640;
  if (name.includes("taxi")) return 1460;
  if (style === "sedan") return 1720;
  const volFactor = Math.max(0.8, Math.min(2.4, (len * wid) / 7.2));
  return Math.round(Math.max(1150, Math.min(6200, 1200 * volFactor + armor * 2.2)));
}

export function createDamageState() {
  return { front: 0, rear: 0, left: 0, right: 0, total: 0, detached: {} };
}

export function computeSurfaceType(x, z, chunkSize, halfRoad, isOpenFieldChunk) {
  const cx = Math.round(x / chunkSize);
  const cz = Math.round(z / chunkSize);
  const lx = Math.abs(x - cx * chunkSize);
  const lz = Math.abs(z - cz * chunkSize);
  if (lx <= halfRoad || lz <= halfRoad) return "road";
  return isOpenFieldChunk(cx, cz) ? "field" : "sidewalk";
}

function getVehicleCircles(v) {
  const fx = -Math.sin(v.yaw || 0);
  const fz = -Math.cos(v.yaw || 0);
  const w = Number(v.spec?.width || 1.9);
  const l = Number(v.spec?.length || 3.8);
  const r = Math.max(0.75, w * 0.54);
  const off = Math.max(0.25, l * 0.5 - r * 0.88);
  return {
    r,
    off,
    c: [
      { x: v.x + fx * off, z: v.z + fz * off, end: 1 },
      { x: v.x - fx * off, z: v.z - fz * off, end: -1 },
    ],
  };
}

function applyImpulseToBody(body, jx, jz, contactX, contactZ, invMass, invInertia) {
  body.vx = (body.vx || 0) + jx * invMass;
  body.vz = (body.vz || 0) + jz * invMass;
  const rx = contactX - body.x;
  const rz = contactZ - body.z;
  const torque = rz * jx - rx * jz;
  body.yawVel = THREE.MathUtils.clamp((body.yawVel || 0) + torque * invInertia, -7.5, 7.5);
}

export function computeLocalHitDir(yaw, pushNx, pushNz) {
  const fx = -Math.sin(yaw || 0);
  const fz = -Math.cos(yaw || 0);
  const rx = Math.cos(yaw || 0);
  const rz = -Math.sin(yaw || 0);
  const localX = -pushNx * rx - pushNz * rz;
  const localZ = pushNx * fx + pushNz * fz;
  return { x: localX, z: localZ };
}

export function resolveDualCircleVehicleCollision(a, b, restitution = 0.24) {
  const ca = getVehicleCircles(a);
  const cb = getVehicleCircles(b);
  const minDist = ca.r + cb.r;
  const minDist2 = minDist * minDist;

  let bestPen = 0;
  let bestNx = 0;
  let bestNz = 0;
  let bestCx = 0;
  let bestCz = 0;

  for (let i = 0; i < 2; i++) {
    const p = ca.c[i];
    for (let j = 0; j < 2; j++) {
      const q = cb.c[j];
      const dx = p.x - q.x;
      const dz = p.z - q.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minDist2) {
        const d = Math.sqrt(d2) || 0.001;
        const pen = minDist - d;
        if (pen > bestPen) {
          bestPen = pen;
          bestNx = dx / d;
          bestNz = dz / d;
          bestCx = (p.x + q.x) * 0.5;
          bestCz = (p.z + q.z) * 0.5;
        }
      }
    }
  }

  if (bestPen <= 0) return null;

  const ma = Math.max(400, Number(a.mass || 1600));
  const mb = Math.max(400, Number(b.mass || 1600));
  const invMa = 1 / ma;
  const invMb = 1 / mb;
  const invSum = invMa + invMb;

  const corr = bestPen * 0.85;
  a.x += bestNx * corr * (invMa / invSum);
  a.z += bestNz * corr * (invMa / invSum);
  b.x -= bestNx * corr * (invMb / invSum);
  b.z -= bestNz * corr * (invMb / invSum);

  const la = Math.max(2.6, Number(a.spec?.length || 3.8));
  const lb = Math.max(2.6, Number(b.spec?.length || 3.8));
  const wa = Math.max(1.5, Number(a.spec?.width || 1.9));
  const wb = Math.max(1.5, Number(b.spec?.width || 1.9));
  const invIa = 12 / (ma * (la * la + wa * wa) * 1.15);
  const invIb = 12 / (mb * (lb * lb + wb * wb) * 1.15);

  const rAx = bestCx - a.x;
  const rAz = bestCz - a.z;
  const rBx = bestCx - b.x;
  const rBz = bestCz - b.z;
  const wA = a.yawVel || 0;
  const wB = b.yawVel || 0;

  const vAx = (a.vx || 0) + rAz * wA;
  const vAz = (a.vz || 0) - rAx * wA;
  const vBx = (b.vx || 0) + rBz * wB;
  const vBz = (b.vz || 0) - rBx * wB;

  const rvx = vAx - vBx;
  const rvz = vAz - vBz;
  const velAlongNormal = rvx * bestNx + rvz * bestNz;

  let impact = 0;
  if (velAlongNormal < 0) {
    const rACrossN = rAz * bestNx - rAx * bestNz;
    const rBCrossN = rBz * bestNx - rBx * bestNz;
    const denom = invSum + rACrossN * rACrossN * invIa + rBCrossN * rBCrossN * invIb;
    const e = -velAlongNormal < 3 ? 0.08 : restitution;
    const jMag = (-(1 + e) * velAlongNormal) / Math.max(0.0001, denom);
    const jx = jMag * bestNx;
    const jz = jMag * bestNz;

    applyImpulseToBody(a, jx, jz, bestCx, bestCz, invMa, invIa);
    applyImpulseToBody(b, -jx, -jz, bestCx, bestCz, invMb, invIb);

    const tx = -bestNz;
    const tz = bestNx;
    const vt = rvx * tx + rvz * tz;
    const jt = THREE.MathUtils.clamp(-vt / Math.max(0.0001, denom), -jMag * 0.42, jMag * 0.42);
    applyImpulseToBody(a, tx * jt, tz * jt, bestCx, bestCz, invMa, invIa);
    applyImpulseToBody(b, -tx * jt, -tz * jt, bestCx, bestCz, invMb, invIb);

    impact = -velAlongNormal;
  }

  const localA = computeLocalHitDir(a.yaw, bestNx, bestNz);
  const localB = computeLocalHitDir(b.yaw, -bestNx, -bestNz);
  return {
    impact,
    relSpeed: Math.hypot(rvx, rvz),
    nx: bestNx,
    nz: bestNz,
    contactX: bestCx,
    contactZ: bestCz,
    localA,
    localB,
    massRatioA: Math.max(0.25, Math.min(2.6, (2 * mb) / (ma + mb))),
    massRatioB: Math.max(0.25, Math.min(2.6, (2 * ma) / (ma + mb))),
  };
}

export function resolveCircleStaticCollision(entity, ox, oz, radius, bodyRadius, restitution = 0.22) {
  const dx = entity.x - ox;
  const dz = entity.z - oz;
  const minD = radius + bodyRadius;
  const d2 = dx * dx + dz * dz;
  if (d2 >= minD * minD) return null;

  const d = Math.sqrt(d2) || 0.001;
  const nx = dx / d;
  const nz = dz / d;
  const pen = minD - d;
  entity.x += nx * pen;
  entity.z += nz * pen;

  const contactX = ox + nx * radius;
  const contactZ = oz + nz * radius;
  const rx = contactX - entity.x;
  const rz = contactZ - entity.z;
  const vn = (entity.vx || 0) * nx + (entity.vz || 0) * nz;
  let impact = 0;

  if (vn < 0) {
    impact = -vn;
    const bounce = impact > 14 ? 1 + restitution : 1.06;
    entity.vx -= nx * vn * bounce;
    entity.vz -= nz * vn * bounce;
    const tx = -nz;
    const tz = nx;
    const vt = entity.vx * tx + entity.vz * tz;
    entity.vx -= tx * vt * 0.22;
    entity.vz -= tz * vt * 0.22;
    const torque = (rz * nx - rx * nz) * impact * 0.085;
    entity.yawVel = THREE.MathUtils.clamp((entity.yawVel || 0) + torque, -6, 6);
  }

  return {
    impact,
    nx,
    nz,
    contactX,
    contactZ,
    localDir: computeLocalHitDir(entity.yaw, nx, nz),
  };
}

export function resolveOBBStaticCollision(entity, box, bodyRadius, restitution = 0.18) {
  const cx = Math.max(box.minX, Math.min(entity.x, box.maxX));
  const cz = Math.max(box.minZ, Math.min(entity.z, box.maxZ));
  const dx = entity.x - cx;
  const dz = entity.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= bodyRadius * bodyRadius) return null;

  const d = Math.sqrt(d2) || 0.001;
  const nx = dx / d;
  const nz = dz / d;
  const pen = bodyRadius - d;
  entity.x += nx * pen;
  entity.z += nz * pen;

  let impact = 0;
  if (entity.vx !== undefined) {
    const vn = entity.vx * nx + entity.vz * nz;
    if (vn < 0) {
      impact = -vn;
      const bounce = impact > 12 ? 1 + restitution : 1.04;
      entity.vx -= nx * vn * bounce;
      entity.vz -= nz * vn * bounce;
      const tx = -nz;
      const tz = nx;
      const vt = entity.vx * tx + entity.vz * tz;
      entity.vx -= tx * vt * 0.14;
      entity.vz -= tz * vt * 0.14;
      const rx = cx - entity.x;
      const rz = cz - entity.z;
      const torque = (rz * nx - rx * nz) * impact * 0.055;
      entity.yawVel = THREE.MathUtils.clamp((entity.yawVel || 0) + torque, -5.5, 5.5);
    }
  }

  return {
    impact,
    nx,
    nz,
    contactX: cx,
    contactZ: cz,
    localDir: computeLocalHitDir(entity.yaw, nx, nz),
  };
}

export function resolveSegmentBarricadeCollision(entity, bx, bz, segYaw, halfLen, bodyRadius) {
  const ax = Math.cos(segYaw);
  const az = -Math.sin(segYaw);
  const relX = entity.x - bx;
  const relZ = entity.z - bz;
  const proj = THREE.MathUtils.clamp(relX * ax + relZ * az, -halfLen, halfLen);
  const cx = bx + ax * proj;
  const cz = bz + az * proj;
  const dx = entity.x - cx;
  const dz = entity.z - cz;
  const dist = Math.hypot(dx, dz);
  if (dist >= bodyRadius + 0.35) return null;
  const nx = dist > 0.001 ? dx / dist : -Math.sin(segYaw);
  const nz = dist > 0.001 ? dz / dist : -Math.cos(segYaw);
  return {
    impact: Math.max(6, Math.hypot(entity.vx || 0, entity.vz || 0)),
    nx,
    nz,
    contactX: cx,
    contactZ: cz,
    localDir: computeLocalHitDir(entity.yaw, nx, nz),
  };
}

const _scuffColor = new THREE.Color("#1f242c");

export function applyVehicleCrush(meshObj, damage, localDirX, localDirZ, severity, onDetachPart) {
  if (!meshObj || !damage) return;
  const sev = THREE.MathUtils.clamp(Number(severity) || 0, 0, 1);
  if (sev <= 0.02) return;

  const frontW = Math.max(0, -localDirZ);
  const rearW = Math.max(0, localDirZ);
  const rightW = Math.max(0, localDirX);
  const leftW = Math.max(0, -localDirX);

  damage.front = Math.min(1, damage.front + frontW * sev);
  damage.rear = Math.min(1, damage.rear + rearW * sev);
  damage.left = Math.min(1, damage.left + leftW * sev);
  damage.right = Math.min(1, damage.right + rightW * sev);
  damage.total = Math.min(1, (damage.front + damage.rear + damage.left + damage.right) * 0.42);

  const chassis = meshObj.chassis;
  if (chassis?.geometry?.attributes?.position && chassis.userData?.origPositions) {
    const pos = chassis.geometry.attributes.position;
    const orig = chassis.userData.origPositions;
    const hw = Math.max(0.5, meshObj.dims?.w * 0.5 || 0.95);
    const hl = Math.max(1.0, meshObj.dims?.l * 0.47 || 1.75);
    const hh = Math.max(0.2, meshObj.dims?.chassisH * 0.5 || 0.28);

    const hitX = THREE.MathUtils.clamp(localDirX, -1, 1) * hw;
    const hitZ = THREE.MathUtils.clamp(localDirZ, -1, 1) * hl;
    const influenceR = Math.max(hw, hl) * 1.15;
    const influenceR2 = influenceR * influenceR;
    let movedVerts = 0;

    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const vx = orig[ix];
      const vy = orig[ix + 1];
      const vz = orig[ix + 2];
      const ddx = vx - hitX;
      const ddz = vz - hitZ;
      const dHit2 = ddx * ddx + ddz * ddz;
      if (dHit2 >= influenceR2) continue;

      const falloff = 1 - Math.sqrt(dHit2) / influenceR;
      if (falloff <= 0.01) continue;

      const cx = pos.array[ix];
      const cy = pos.array[ix + 1];
      const cz = pos.array[ix + 2];
      const push = falloff * falloff * sev * 0.46;
      const jitter = Math.sin(i * 19.37) * 0.03 * sev * falloff;
      const nextX = THREE.MathUtils.clamp(cx - localDirX * push * hw * 0.8 + jitter, -hw * 1.05, hw * 1.05);
      const nextZ = THREE.MathUtils.clamp(cz - localDirZ * push * hl * 0.72 + jitter, -hl * 1.05, hl * 1.05);
      const liftY = vy > 0 ? push * 0.22 : -push * 0.05;
      const nextY = THREE.MathUtils.clamp(cy + liftY, -hh * 1.1, hh * 1.38);

      const minDistX = Math.abs(vx) * 0.62;
      const minDistZ = Math.abs(vz) * 0.60;
      pos.array[ix] = Math.abs(nextX) < minDistX && Math.abs(vx) > 0.1 ? Math.sign(vx) * minDistX : nextX;
      pos.array[ix + 1] = nextY;
      pos.array[ix + 2] = Math.abs(nextZ) < minDistZ && Math.abs(vz) > 0.1 ? Math.sign(vz) * minDistZ : nextZ;
      movedVerts += 1;
    }
    if (movedVerts > 0) {
      pos.needsUpdate = true;
      if (sev >= 0.045 || movedVerts >= 6) {
        chassis.geometry.computeVertexNormals();
      }
    }
  }

  const p = meshObj.parts || {};
  if (p.fBump?.userData?.orig) {
    const o = p.fBump.userData.orig;
    p.fBump.position.z = o.pz + damage.front * 0.26;
    p.fBump.position.y = o.py - damage.front * 0.12;
    p.fBump.rotation.z = (damage.left - damage.right) * 0.22;
    p.fBump.rotation.x = damage.front * 0.24;
  }
  if (p.grille?.userData?.orig) {
    const o = p.grille.userData.orig;
    p.grille.position.z = o.pz + damage.front * 0.24;
    p.grille.scale.z = Math.max(0.4, 1 - damage.front * 0.45);
  }
  if (p.plow?.userData?.orig) {
    const o = p.plow.userData.orig;
    p.plow.position.z = o.pz + damage.front * 0.22;
    p.plow.rotation.z = (damage.left - damage.right) * 0.18;
  }
  if (p.rBump?.userData?.orig) {
    const o = p.rBump.userData.orig;
    p.rBump.position.z = o.pz - damage.rear * 0.24;
    p.rBump.position.y = o.py - damage.rear * 0.11;
    p.rBump.rotation.z = (damage.right - damage.left) * 0.2;
  }
  if (p.wing?.userData?.orig) {
    p.wing.rotation.z = (damage.right - damage.left) * 0.34;
    p.wing.rotation.x = -damage.rear * 0.28;
  }
  if (p.roofCap?.userData?.orig) {
    const o = p.roofCap.userData.orig;
    p.roofCap.position.y = o.py - damage.total * 0.08;
    p.roofCap.rotation.z = (damage.right - damage.left) * 0.09;
    p.roofCap.rotation.x = (damage.front - damage.rear) * 0.07;
  }
  if (meshObj.shell) {
    meshObj.shell.scale.z = Math.max(0.84, 1 - (damage.front + damage.rear) * 0.075);
    meshObj.shell.scale.x = Math.max(0.88, 1 - (damage.left + damage.right) * 0.055);
  }

  if (damage.front > 0.48 && p.hlL && p.hlL.visible) {
    p.hlL.visible = damage.left < 0.22;
  }
  if (damage.front > 0.48 && p.hlR && p.hlR.visible) {
    p.hlR.visible = damage.right < 0.22;
  }
  if (damage.front > 0.68 && meshObj.headlightBeam) {
    meshObj.headlightBeam.visible = false;
  }
  if (damage.rear > 0.56 && p.tlL) p.tlL.visible = damage.left < 0.25;
  if (damage.rear > 0.56 && p.tlR) p.tlR.visible = damage.right < 0.25;

  if (meshObj.frontWheelGroups?.length === 2) {
    const leftCamber = Math.min(0.32, damage.left * 0.28 + damage.front * 0.12);
    const rightCamber = Math.min(0.32, damage.right * 0.28 + damage.front * 0.12);
    meshObj.frontWheelGroups[0].rotation.z = leftCamber;
    meshObj.frontWheelGroups[1].rotation.z = -rightCamber;
  }

  if (meshObj.ownsPrimaryMat && meshObj.primaryMat && meshObj.basePrimaryColor) {
    meshObj.primaryMat.color.copy(meshObj.basePrimaryColor).lerp(_scuffColor, Math.min(0.68, damage.total * 0.62));
    meshObj.primaryMat.roughness = Math.min(0.95, 0.34 + damage.total * 0.58);
  }

  const tryDetach = (key, part, threshold, zoneValue) => {
    if (!part || !part.visible || damage.detached[key] || zoneValue < threshold) return;
    damage.detached[key] = true;
    part.visible = false;
    onDetachPart?.(part, key);
  };

  tryDetach("mL", p.mL, 0.24, damage.left);
  tryDetach("mR", p.mR, 0.24, damage.right);
  tryDetach("wing", p.wing, 0.46, Math.max(damage.rear, damage.left * 0.8, damage.right * 0.8));
  tryDetach("taxiSign", p.taxiSign, 0.4, damage.total);
  tryDetach("fBump", p.fBump, 0.62, damage.front);
  tryDetach("rBump", p.rBump, 0.62, damage.rear);
  tryDetach("plow", p.plow, 0.78, damage.front);
}

export function stepVehicleBodyDynamics(pl, dt, controls, mods, surface, hpRatio) {
  const { steerAxis, isReversing } = controls;
  const isField = surface === "field";
  const isSidewalk = surface === "sidewalk";
  const mass = Math.max(1000, Number(pl.mass || 1650));
  const heavyFactor = THREE.MathUtils.clamp((mass - 1200) / 4800, 0, 1);

  const damagePowerScale = hpRatio < 0.55 ? THREE.MathUtils.lerp(0.68, 1.0, hpRatio / 0.55) : 1.0;
  const surfaceTopMult = isField ? 0.84 : isSidewalk ? 0.94 : 1.0;
  const topSpeed = (pl.vehicleSpec?.speed || 26) * mods.speedScale * surfaceTopMult * damagePowerScale * (pl.boostTimer > 0 ? 1.24 : 1);
  const baseTurnRate = (pl.vehicleSpec?.handling || 3.1) * Math.pow(mods.gripScale, 0.62) * THREE.MathUtils.lerp(1.06, 0.76, heavyFactor);
  if (pl.boostTimer > 0) pl.boostTimer -= dt;

  const fx = -Math.sin(pl.yaw);
  const fz = -Math.cos(pl.yaw);
  const rx = Math.cos(pl.yaw);
  const rz = -Math.sin(pl.yaw);

  let vFwd = pl.vx * fx + pl.vz * fz;
  let vLat = pl.vx * rx + pl.vz * rz;
  const prevFwd = vFwd;
  let brakingHard = false;
  let accelLoad = 0;

  if (isReversing) {
    if (vFwd > 1.4) {
      const brakeDecel = THREE.MathUtils.lerp(40, 27, heavyFactor) * (isField ? 0.82 : 1.0);
      vFwd = Math.max(0, vFwd - brakeDecel * dt);
      brakingHard = true;
      accelLoad = -1;
    } else {
      const revAccel = THREE.MathUtils.lerp(18, 12.5, heavyFactor);
      vFwd = Math.max(-topSpeed * 0.46, vFwd - revAccel * dt);
      accelLoad = -0.35;
    }
  } else {
    const speedRatio = Math.max(0, vFwd) / Math.max(1, topSpeed);
    const weightAccelScale = THREE.MathUtils.lerp(1.1, 0.74, heavyFactor);
    const baseAccel = pl.boostTimer > 0 ? 37 : speedRatio < 0.35 ? 26.5 : speedRatio < 0.75 ? 17.5 : 10.8;
    const accel = baseAccel * weightAccelScale * damagePowerScale * (isField ? 0.85 : 1.0);
    vFwd = Math.min(topSpeed, vFwd + accel * dt);
    accelLoad = vFwd < topSpeed - 0.5 ? 0.85 : 0.15;
  }

  const rollDrag = isField ? 0.55 : isSidewalk ? 0.22 : 0.12;
  const aeroDrag = 0.0028 * Math.abs(vFwd);
  vFwd *= Math.max(0, 1 - (rollDrag * 0.14 + aeroDrag) * dt);

  const damagePull = pl.damage ? THREE.MathUtils.clamp((pl.damage.right - pl.damage.left) * 0.12, -0.14, 0.14) : 0;
  const rawSteer = THREE.MathUtils.clamp(steerAxis + damagePull * (Math.min(1, Math.abs(vFwd) / 10)), -1, 1);

  const isCounterSteer = rawSteer !== 0 && Math.sign(rawSteer) !== Math.sign(pl.steerSmooth);
  const steerResponse = THREE.MathUtils.lerp(isCounterSteer ? 14.5 : 12.2, isCounterSteer ? 9.4 : 7.8, heavyFactor);
  pl.steerSmooth = THREE.MathUtils.damp(pl.steerSmooth, rawSteer, steerResponse, dt);

  const absFwd = Math.abs(vFwd);
  const speedNorm = absFwd / Math.max(1, topSpeed);
  const speedSteerSens = absFwd < 1.1 ? absFwd / 1.1 : THREE.MathUtils.lerp(1.12, 0.82, Math.pow(speedNorm, 1.25));
  const weightShift = brakingHard ? 1.22 : 1.0;
  const surfaceTurnMult = isField ? 0.88 : 1.0;
  const dirSign = vFwd >= -0.35 ? 1 : -1;

  const targetYawVel = pl.steerSmooth * baseTurnRate * speedSteerSens * weightShift * surfaceTurnMult * dirSign;
  const angularInertiaDamp = THREE.MathUtils.lerp(10.2, 5.8, heavyFactor);
  pl.yawVel = THREE.MathUtils.damp(pl.yawVel, targetYawVel, Math.abs(steerAxis) > 0.05 ? angularInertiaDamp : angularInertiaDamp * 1.2, dt);
  pl.yaw = wrapAngle(pl.yaw + pl.yawVel * dt);

  const nFx = -Math.sin(pl.yaw);
  const nFz = -Math.cos(pl.yaw);
  const nRx = Math.cos(pl.yaw);
  const nRz = -Math.sin(pl.yaw);

  const worldVxPre = fx * vFwd + rx * vLat;
  const worldVzPre = fz * vFwd + rz * vLat;
  let newVFwd = worldVxPre * nFx + worldVzPre * nFz;
  let newVLat = worldVxPre * nRx + worldVzPre * nRz;

  const isDrifting = (Math.abs(steerAxis) > 0.1 && absFwd > 8.5) || (brakingHard && absFwd > 7.5);
  const surfaceGrip = isField ? 0.7 : isSidewalk ? 0.91 : 1.0;
  const weightGrip = THREE.MathUtils.lerp(1.08, 0.8, heavyFactor);
  const rearLoose = brakingHard ? 0.6 : 1.0;
  const baseLatGrip = isDrifting ? 3.3 : 7.8;
  const lateralGrip = THREE.MathUtils.clamp(baseLatGrip * mods.gripScale * surfaceGrip * weightGrip * rearLoose, 1.9, 10.8);

  newVLat *= Math.exp(-lateralGrip * dt);
  if (isDrifting && Math.abs(newVLat) > 3.2) {
    newVFwd *= 1 - Math.min(0.2, dt * 0.4);
  }
  const fwdBlend = THREE.MathUtils.lerp(7.1, 4.6, heavyFactor);
  newVFwd = THREE.MathUtils.lerp(newVFwd, vFwd, Math.min(1, dt * fwdBlend));

  pl.vx = nFx * newVFwd + nRx * newVLat;
  pl.vz = nFz * newVFwd + nRz * newVLat;
  pl.speed = newVFwd;

  const slipRatio = Math.min(1, Math.abs(newVLat) / (isField ? 7.0 : 8.8));
  const driftAmount = Math.max(brakingHard && absFwd > 4 ? 0.72 : 0, slipRatio);

  if (isDrifting && slipRatio > 0.25) {
    pl.driftCharge = Math.min(1, pl.driftCharge + dt * 1.15);
  } else if (pl.driftCharge >= 0.42 && Math.abs(steerAxis) < 0.15) {
    pl.boostTimer = mods.turnExitBoost > 1 ? 0.95 : 0.45;
    pl.driftCharge = 0;
  } else {
    pl.driftCharge = Math.max(0, pl.driftCharge - dt * 1.35);
  }

  pl.x += pl.vx * dt;
  pl.z += pl.vz * dt;

  const accelDelta = THREE.MathUtils.clamp((newVFwd - prevFwd) / Math.max(0.008, dt), -42, 34);
  const targetRoll = THREE.MathUtils.clamp(-newVLat * 0.028 - pl.steerSmooth * 0.075, -0.22, 0.22);
  const targetPitch = THREE.MathUtils.clamp(accelDelta * 0.0038 + accelLoad * 0.02, -0.1, 0.085);

  const suspK = THREE.MathUtils.lerp(56, 38, heavyFactor);
  const suspC = THREE.MathUtils.lerp(8.5, 6.8, heavyFactor);
  pl.rollVel = (pl.rollVel || 0) + ((targetRoll - pl.rollSmooth) * suspK - (pl.rollVel || 0) * suspC) * dt;
  pl.rollSmooth = THREE.MathUtils.clamp(pl.rollSmooth + pl.rollVel * dt, -0.26, 0.26);

  pl.pitchVel = (pl.pitchVel || 0) + ((targetPitch - pl.pitchSmooth) * suspK - (pl.pitchVel || 0) * suspC) * dt;
  pl.pitchSmooth = THREE.MathUtils.clamp(pl.pitchSmooth + pl.pitchVel * dt, -0.14, 0.12);

  pl.suspVelY = (pl.suspVelY || 0) + (-(pl.suspY || 0) * 68 - (pl.suspVelY || 0) * 9.5) * dt;
  pl.suspY = THREE.MathUtils.clamp((pl.suspY || 0) + pl.suspVelY * dt, -0.14, 0.22);

  return {
    nFx,
    nFz,
    nRx,
    nRz,
    newVFwd,
    newVLat,
    absFwd,
    slipRatio,
    driftAmount,
    brakingHard,
  };
}
