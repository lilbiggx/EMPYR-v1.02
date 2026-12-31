import * as THREE from "three";
import { resolveCircleStaticCollision, resolveOBBStaticCollision, wrapAngle } from "./vehiclePhysics";

export function resolveWorldStaticCollisionsFast(entity, radius, buildingColliders, solidCircles, out) {
  let hasHit = false;
  let bestImpact = -1;
  const ex = entity.x;
  const ez = entity.z;

  for (let i = 0; i < buildingColliders.length; i++) {
    const b = buildingColliders[i];
    if (
      ex + radius < b.minX ||
      ex - radius > b.maxX ||
      ez + radius < b.minZ ||
      ez - radius > b.maxZ
    ) {
      continue;
    }
    const hit = resolveOBBStaticCollision(entity, b, radius, 0.2);
    if (hit && hit.impact > bestImpact) {
      hasHit = true;
      bestImpact = hit.impact;
      out.impact = hit.impact;
      out.nx = hit.nx;
      out.nz = hit.nz;
      out.contactX = hit.contactX;
      out.contactZ = hit.contactZ;
      out.localDir.x = hit.localDir.x;
      out.localDir.z = hit.localDir.z;
      out.kind = "building";
    }
  }

  for (let i = 0; i < solidCircles.length; i++) {
    const s = solidCircles[i];
    const minD = s.radius + radius;
    const dx = entity.x - s.x;
    const dz = entity.z - s.z;
    if (dx * dx + dz * dz >= minD * minD) continue;
    const hit = resolveCircleStaticCollision(
      entity,
      s.x,
      s.z,
      s.radius,
      radius,
      s.kind === "boulder" ? 0.26 : 0.18
    );
    if (hit && hit.impact > bestImpact) {
      hasHit = true;
      bestImpact = hit.impact;
      out.impact = hit.impact;
      out.nx = hit.nx;
      out.nz = hit.nz;
      out.contactX = hit.contactX;
      out.contactZ = hit.contactZ;
      out.localDir.x = hit.localDir.x;
      out.localDir.z = hit.localDir.z;
      out.kind = s.kind;
    }
  }

  return hasHit ? out : null;
}

export function spawnTrafficPose(pl, chunkSize, minDist = 34, maxDist = 54) {
  const cx = Math.round(pl.x / chunkSize);
  const cz = Math.round(pl.z / chunkSize);
  const spd = Math.hypot(pl.vx || 0, pl.vz || 0);
  const pfx = spd > 3 ? pl.vx / spd : -Math.sin(pl.yaw || 0);
  const pfz = spd > 3 ? pl.vz / spd : -Math.cos(pl.yaw || 0);
  const preferAlongX = Math.abs(pfx) > Math.abs(pfz) ? Math.random() < 0.72 : Math.random() < 0.28;
  const dist = minDist + Math.random() * (maxDist - minDist);

  if (preferAlongX) {
    const aheadSign = Math.random() < 0.72 && Math.abs(pfx) > 0.2 ? Math.sign(pfx) : Math.random() > 0.5 ? 1 : -1;
    const travelDir = Math.random() > 0.5 ? 1 : -1;
    const lane = travelDir * 3.4;
    return {
      x: pl.x + aheadSign * dist,
      z: cz * chunkSize + lane,
      yaw: travelDir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
      axis: "x",
      dir: travelDir,
    };
  }

  const aheadSign = Math.random() < 0.72 && Math.abs(pfz) > 0.2 ? Math.sign(pfz) : Math.random() > 0.5 ? 1 : -1;
  const travelDir = Math.random() > 0.5 ? 1 : -1;
  const lane = -travelDir * 3.4;
  return {
    x: cx * chunkSize + lane,
    z: pl.z + aheadSign * dist,
    yaw: travelDir > 0 ? Math.PI : 0,
    axis: "z",
    dir: travelDir,
  };
}

export function stepCivilianTraffic(c, dt, pl, chunkSize) {
  if (c.stunTimer > 0) {
    c.stunTimer -= dt;
    c.vx *= Math.exp(-2.8 * dt);
    c.vz *= Math.exp(-2.8 * dt);
    c.yawVel *= Math.exp(-3.4 * dt);
    return;
  }

  if (c.turnCooldown > 0) c.turnCooldown -= dt;

  const fx = -Math.sin(c.yaw);
  const fz = -Math.cos(c.yaw);
  const nearIx = Math.round(c.x / chunkSize) * chunkSize;
  const nearIz = Math.round(c.z / chunkSize) * chunkSize;
  const distToIxX = Math.abs(c.x - nearIx);
  const distToIxZ = Math.abs(c.z - nearIz);

  if (c.turnCooldown <= 0 && distToIxX < 4.2 && distToIxZ < 4.2) {
    if (Math.random() < 0.34) {
      const turnDir = Math.random() > 0.5 ? 1 : -1;
      c.targetYaw = Math.round((c.yaw + turnDir * Math.PI * 0.5) / (Math.PI * 0.5)) * (Math.PI * 0.5);
      c.turnCooldown = 2.6;
    } else {
      c.turnCooldown = 1.6;
    }
  }

  let steerBias = 0;
  let speedScale = 1;
  const pdx = pl.x - c.x;
  const pdz = pl.z - c.z;
  const pDist2 = pdx * pdx + pdz * pdz;
  if (pDist2 < 256 && pDist2 > 1) {
    const pDist = Math.sqrt(pDist2);
    const fwdDot = (pdx * fx + pdz * fz) / pDist;
    if (fwdDot > 0.55) {
      const rx = Math.cos(c.yaw);
      const rz = -Math.sin(c.yaw);
      const side = (pdx * rx + pdz * rz) / pDist;
      if (Math.abs(side) < 0.65) {
        steerBias = side >= 0 ? 1.45 : -1.45;
        speedScale = pDist < 9 ? 0.55 : 0.78;
      }
    }
  }

  if (c.targetYaw !== undefined && c.targetYaw !== null) {
    const diff = wrapAngle(c.targetYaw - c.yaw);
    if (Math.abs(diff) < 0.08) {
      c.targetYaw = null;
    } else {
      c.yawVel = THREE.MathUtils.damp(c.yawVel, THREE.MathUtils.clamp(diff * 3.8, -2.5, 2.5), 6.5, dt);
    }
  } else if (steerBias !== 0) {
    c.yawVel = THREE.MathUtils.damp(c.yawVel, steerBias, 5.2, dt);
  } else {
    let laneRecover = 0;
    if (Math.abs(fx) > 0.85 && distToIxX > 5.0) {
      const targetZ = nearIz + Math.sign(fx) * 3.4;
      const rz = -Math.sin(c.yaw);
      const rightErr = (targetZ - c.z) * rz;
      laneRecover = THREE.MathUtils.clamp(-rightErr * 0.28, -0.45, 0.45);
    } else if (Math.abs(fz) > 0.85 && distToIxZ > 5.0) {
      const targetX = nearIx - Math.sign(fz) * 3.4;
      const rx = Math.cos(c.yaw);
      const rightErr = (targetX - c.x) * rx;
      laneRecover = THREE.MathUtils.clamp(-rightErr * 0.28, -0.45, 0.45);
    }
    if (laneRecover !== 0) {
      c.yawVel = THREE.MathUtils.damp(c.yawVel, laneRecover, 4.2, dt);
    } else {
      c.yawVel *= Math.exp(-5.0 * dt);
    }
  }

  const desiredSpeed = c.cruiseSpeed * speedScale;
  c.vx = THREE.MathUtils.lerp(c.vx, fx * desiredSpeed, Math.min(1, dt * 2.6));
  c.vz = THREE.MathUtils.lerp(c.vz, fz * desiredSpeed, Math.min(1, dt * 2.6));
}

export function stepPoliceChaseAI(u, dt, pl, copSurface, dist, unitIndex) {
  if (u.stunTimer > 0) {
    u.stunTimer -= dt;
    u.vx *= Math.exp(-2.6 * dt);
    u.vz *= Math.exp(-2.6 * dt);
    u.yawVel *= Math.exp(-3.0 * dt);
    return;
  }

  const pSpd = Math.hypot(pl.vx || 0, pl.vz || 0);
  const pfx = pSpd > 2 ? pl.vx / pSpd : -Math.sin(pl.yaw || 0);
  const pfz = pSpd > 2 ? pl.vz / pSpd : -Math.cos(pl.yaw || 0);
  const prx = -pfz;
  const prz = pfx;
  const flankSign = unitIndex % 2 === 0 ? 1 : -1;

  let tx = pl.x;
  let tz = pl.z;
  let speedMult = dist > 16 ? 1.07 : 0.94;

  if (u.tier === "interceptor") {
    const lead = dist > 10 ? 0.55 : 0.25;
    const flank = dist > 8 && dist < 24 ? flankSign * 3.2 : 0;
    tx = pl.x + pl.vx * lead + prx * flank;
    tz = pl.z + pl.vz * lead + prz * flank;
    speedMult = dist > 14 ? 1.1 : 0.98;
  } else if (u.tier === "federal") {
    const pitLead = dist < 13 ? -0.08 : 0.42;
    const pitSide = dist < 15 ? flankSign * 2.1 : 0;
    tx = pl.x + pl.vx * pitLead + prx * pitSide;
    tz = pl.z + pl.vz * pitLead + prz * pitSide;
    speedMult = dist > 14 ? 1.09 : 1.02;
  } else if (u.tier === "swat") {
    tx = pl.x + pl.vx * 0.22 + prx * flankSign * (dist > 10 ? 1.6 : 0.4);
    tz = pl.z + pl.vz * 0.22 + prz * flankSign * (dist > 10 ? 1.6 : 0.4);
    speedMult = dist > 18 ? 1.05 : 0.96;
  } else if (u.tier === "tank") {
    tx = pl.x + pl.vx * 0.1;
    tz = pl.z + pl.vz * 0.1;
    speedMult = dist > 22 ? 1.08 : 0.95;
  } else {
    tx = pl.x + pl.vx * 0.18;
    tz = pl.z + pl.vz * 0.18;
    speedMult = dist > 20 ? 1.08 : 0.92;
  }

  const desiredYaw = Math.atan2(-(tx - u.x), -(tz - u.z));
  const yawDiff = wrapAngle(desiredYaw - u.yaw);
  const turnMax = u.spec.handling * (copSurface === "field" ? 0.85 : 1.0);
  u.yawVel = THREE.MathUtils.damp(
    u.yawVel || 0,
    THREE.MathUtils.clamp(yawDiff * 3.6, -turnMax, turnMax),
    u.tier === "tank" ? 4.4 : 6.6,
    dt
  );

  const catchup = dist > 30 ? 1.12 : 1.0;
  const targetSpd = u.spec.speed * speedMult * catchup * (copSurface === "field" ? 0.84 : 1.0);
  const fx = -Math.sin(u.yaw);
  const fz = -Math.cos(u.yaw);
  const accelLerp = u.tier === "tank" ? 1.9 : u.tier === "interceptor" ? 3.2 : 2.8;
  u.vx = THREE.MathUtils.lerp(u.vx, fx * targetSpd, Math.min(1, dt * accelLerp));
  u.vz = THREE.MathUtils.lerp(u.vz, fz * targetSpd, Math.min(1, dt * accelLerp));
}
