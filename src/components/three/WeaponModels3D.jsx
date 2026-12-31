import * as THREE from "three";
import { PAL } from "./pixel";
import {
  bladeMat,
  emissivePropMat,
  gripMat,
  leatherMat,
  metalMat,
  woodMat,
} from "./characterMesh";

const WG = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl12: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  cyl16: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cone12: new THREE.ConeGeometry(0.5, 1, 12),
  ring12: new THREE.TorusGeometry(0.5, 0.16, 8, 16),
  capsule8: new THREE.CapsuleGeometry(0.45, 0.6, 4, 10),
};

const M_STEEL = metalMat("#a1a8b3", 0.24, 0.90);
const M_GUNMETAL = metalMat("#1b1f27", 0.34, 0.86);
const M_MATTE_STEEL = metalMat("#2a2f3a", 0.42, 0.78);
const M_CHROME = metalMat("#d6dbe2", 0.18, 0.95);
const M_BRASS = metalMat("#d4a438", 0.26, 0.92);
const M_WALNUT = woodMat("#6d4323");
const M_DARK_WOOD = woodMat("#4c2d17");
const M_GRIP = gripMat("#191b20");
const M_SLING = leatherMat("#3d291a");
const M_BLADE = bladeMat("#cfd6df");
const M_EDGE = bladeMat("#f1f5f9");
const M_RED_OPTIC = emissivePropMat("#ef4444", "#ef4444", 1.8);
const M_CYAN_OPTIC = emissivePropMat("#38bdf8", "#38bdf8", 2.2);
const M_STUN_CORE = emissivePropMat("#bae6fd", "#38bdf8", 3.0);

function Part({ g = WG.box, m, p, r, s }) {
  return <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow />;
}

export function HeldCombatWeapon({ slot, kind, color }) {
  if (!slot || kind === "fists") return null;
  const bodyMat = color ? metalMat(color, 0.34, 0.82) : M_MATTE_STEEL;

  if (slot === "primary") {
    if (kind === "shotgun") {
      return (
        <group position={[0, -0.31, 0.022]}>
          <Part m={M_WALNUT} p={[0, 0.155, -0.024]} r={[0.16, 0, 0]} s={[0.040, 0.21, 0.068]} />
          <Part m={M_GRIP} p={[0, 0.258, -0.040]} r={[0.16, 0, 0]} s={[0.042, 0.018, 0.072]} />
          <Part m={M_WALNUT} p={[0, 0.048, -0.008]} r={[0.38, 0, 0]} s={[0.036, 0.072, 0.044]} />
          <Part m={bodyMat} p={[0, -0.055, 0.014]} s={[0.046, 0.20, 0.062]} />
          <Part m={M_STEEL} p={[0.024, -0.065, 0.020]} s={[0.004, 0.068, 0.022]} />
          <Part g={WG.ring12} m={M_GUNMETAL} p={[0, 0.004, -0.024]} r={[0, Math.PI / 2, 0]} s={[0.036, 0.036, 0.016]} />
          <Part g={WG.cyl16} m={M_GUNMETAL} p={[0, -0.325, 0.030]} s={[0.028, 0.40, 0.028]} />
          <Part g={WG.cyl12} m={M_MATTE_STEEL} p={[0, -0.275, -0.004]} s={[0.024, 0.30, 0.024]} />
          <Part g={WG.cyl12} m={M_WALNUT} p={[0, -0.225, -0.004]} s={[0.042, 0.15, 0.042]} />
          <Part g={WG.cyl12} m={M_DARK_WOOD} p={[0, -0.185, -0.004]} s={[0.044, 0.018, 0.044]} />
          <Part g={WG.cyl12} m={M_DARK_WOOD} p={[0, -0.265, -0.004]} s={[0.044, 0.018, 0.044]} />
          <Part m={M_GUNMETAL} p={[0, -0.405, 0.013]} s={[0.024, 0.016, 0.040]} />
          <Part g={WG.cyl12} m={M_BRASS} p={[0, -0.515, 0.046]} r={[Math.PI / 2, 0, 0]} s={[0.008, 0.012, 0.008]} />
        </group>
      );
    }

    if (kind === "smg") {
      return (
        <group position={[0, -0.30, 0.02]}>
          <Part m={M_GUNMETAL} p={[0, 0.105, -0.008]} s={[0.032, 0.11, 0.036]} />
          <Part m={M_GRIP} p={[0, 0.160, -0.012]} s={[0.036, 0.020, 0.062]} />
          <Part m={bodyMat} p={[0, -0.068, 0.020]} s={[0.044, 0.24, 0.066]} />
          <Part m={M_GUNMETAL} p={[0, -0.068, 0.056]} s={[0.022, 0.20, 0.012]} />
          <Part g={WG.cyl12} m={M_GUNMETAL} p={[0, -0.245, 0.024]} s={[0.022, 0.16, 0.022]} />
          <Part g={WG.cyl12} m={M_MATTE_STEEL} p={[0, -0.328, 0.024]} s={[0.028, 0.052, 0.028]} />
          <Part m={M_MATTE_STEEL} p={[0, -0.105, -0.092]} r={[-0.10, 0, 0]} s={[0.024, 0.038, 0.155]} />
          <Part m={M_GRIP} p={[0, 0.012, -0.055]} r={[0.24, 0, 0]} s={[0.032, 0.038, 0.092]} />
          <Part g={WG.ring12} m={M_GUNMETAL} p={[0, -0.030, -0.024]} r={[0, Math.PI / 2, 0]} s={[0.032, 0.032, 0.014]} />
          <Part g={WG.cyl12} m={M_GRIP} p={[0, -0.175, -0.040]} r={[Math.PI / 2, 0, 0]} s={[0.024, 0.072, 0.024]} />
          <Part m={M_CYAN_OPTIC} p={[0, -0.055, 0.068]} s={[0.016, 0.040, 0.018]} />
        </group>
      );
    }

    return (
      <group position={[0, -0.31, 0.022]}>
        <Part m={M_WALNUT} p={[0, 0.165, -0.014]} r={[0.09, 0, 0]} s={[0.038, 0.20, 0.072]} />
        <Part m={M_GUNMETAL} p={[0, 0.264, -0.024]} r={[0.09, 0, 0]} s={[0.040, 0.014, 0.074]} />
        <Part m={bodyMat} p={[0, -0.055, 0.018]} s={[0.046, 0.25, 0.068]} />
        <Part m={M_STEEL} p={[0.024, -0.060, 0.028]} s={[0.005, 0.075, 0.018]} />
        <Part g={WG.cyl12} m={M_CHROME} p={[0.032, -0.040, 0.028]} r={[0, 0, Math.PI / 2]} s={[0.012, 0.022, 0.012]} />
        <Part m={M_GUNMETAL} p={[0, -0.055, 0.056]} s={[0.022, 0.21, 0.012]} />
        <Part g={WG.cyl12} m={M_GUNMETAL} p={[0, -0.045, 0.072]} s={[0.026, 0.078, 0.026]} />
        <Part g={WG.cyl12} m={M_RED_OPTIC} p={[0, -0.086, 0.072]} s={[0.018, 0.006, 0.018]} />
        <Part m={M_WALNUT} p={[0, -0.235, 0.014]} s={[0.042, 0.155, 0.052]} />
        <Part g={WG.cyl12} m={M_MATTE_STEEL} p={[0, -0.235, 0.042]} s={[0.018, 0.145, 0.018]} />
        <Part g={WG.cyl16} m={M_GUNMETAL} p={[0, -0.395, 0.024]} s={[0.020, 0.25, 0.020]} />
        <Part g={WG.cyl12} m={M_STEEL} p={[0, -0.525, 0.024]} s={[0.026, 0.042, 0.026]} />
        <Part m={M_GUNMETAL} p={[0, -0.475, 0.046]} s={[0.012, 0.022, 0.036]} />
        <Part m={M_MATTE_STEEL} p={[0, -0.115, -0.074]} r={[-0.22, 0, 0]} s={[0.028, 0.048, 0.115]} />
        <Part m={M_GUNMETAL} p={[0, -0.132, -0.145]} r={[-0.42, 0, 0]} s={[0.026, 0.044, 0.072]} />
        <Part m={M_GRIP} p={[0, 0.020, -0.058]} r={[0.26, 0, 0]} s={[0.032, 0.038, 0.095]} />
        <Part g={WG.ring12} m={M_GUNMETAL} p={[0, -0.028, -0.025]} r={[0, Math.PI / 2, 0]} s={[0.034, 0.034, 0.014]} />
      </group>
    );
  }

  if (slot === "secondary") {
    if (kind === "revolver") {
      return (
        <group position={[0, -0.30, 0.018]}>
          <Part m={M_WALNUT} p={[0, 0.012, -0.054]} r={[0.30, 0, 0]} s={[0.032, 0.040, 0.094]} />
          <Part m={M_CHROME} p={[0, -0.058, 0.012]} s={[0.036, 0.105, 0.052]} />
          <Part g={WG.cyl16} m={M_STEEL} p={[0, -0.072, 0.014]} s={[0.052, 0.068, 0.052]} />
          <Part g={WG.cyl12} m={M_CHROME} p={[0, -0.205, 0.026]} s={[0.022, 0.21, 0.022]} />
          <Part m={M_CHROME} p={[0, -0.205, 0.038]} s={[0.014, 0.195, 0.012]} />
          <Part g={WG.cyl12} m={M_STEEL} p={[0, -0.175, 0.008]} s={[0.012, 0.13, 0.012]} />
          <Part g={WG.ring12} m={M_STEEL} p={[0, -0.048, -0.024]} r={[0, Math.PI / 2, 0]} s={[0.034, 0.034, 0.012]} />
          <Part m={M_GUNMETAL} p={[0, -0.008, 0.038]} r={[0.55, 0, 0]} s={[0.012, 0.024, 0.016]} />
        </group>
      );
    }

    if (kind === "silenced") {
      return (
        <group position={[0, -0.30, 0.018]}>
          <Part m={M_GRIP} p={[0, 0.012, -0.048]} r={[0.22, 0, 0]} s={[0.030, 0.038, 0.088]} />
          <Part m={M_GUNMETAL} p={[0, -0.065, 0.004]} s={[0.032, 0.16, 0.024]} />
          <Part m={bodyMat} p={[0, -0.072, 0.024]} s={[0.036, 0.17, 0.030]} />
          <Part g={WG.cyl16} m={M_GUNMETAL} p={[0, -0.255, 0.024]} s={[0.028, 0.21, 0.028]} />
          <Part g={WG.cyl12} m={M_STEEL} p={[0, -0.158, 0.024]} s={[0.030, 0.016, 0.030]} />
          <Part g={WG.ring12} m={M_GUNMETAL} p={[0, -0.042, -0.020]} r={[0, Math.PI / 2, 0]} s={[0.030, 0.030, 0.012]} />
          <Part m={M_CYAN_OPTIC} p={[0, -0.026, 0.044]} s={[0.014, 0.024, 0.012]} />
        </group>
      );
    }

    return (
      <group position={[0, -0.30, 0.018]}>
        <Part m={M_GRIP} p={[0, 0.012, -0.050]} r={[0.24, 0, 0]} s={[0.032, 0.040, 0.090]} />
        <Part m={M_GUNMETAL} p={[0, -0.072, 0.004]} s={[0.034, 0.165, 0.024]} />
        <Part m={bodyMat} p={[0, -0.080, 0.026]} s={[0.038, 0.18, 0.032]} />
        <Part m={M_STEEL} p={[0.019, -0.075, 0.032]} s={[0.004, 0.044, 0.016]} />
        <Part g={WG.cyl12} m={M_CHROME} p={[0, -0.175, 0.026]} s={[0.018, 0.030, 0.018]} />
        <Part g={WG.ring12} m={M_GUNMETAL} p={[0, -0.044, -0.020]} r={[0, Math.PI / 2, 0]} s={[0.032, 0.032, 0.012]} />
        <Part m={M_CHROME} p={[0, -0.158, 0.044]} s={[0.010, 0.010, 0.010]} />
      </group>
    );
  }

  if (kind === "knuckles") {
    const knuckMat = metalMat(color || PAL.gold, 0.22, 0.94);
    return (
      <group position={[0, -0.32, 0.034]}>
        {[-0.026, -0.009, 0.009, 0.026].map((x, idx) => (
          <Part key={idx} g={WG.ring12} m={knuckMat} p={[x, 0, 0.008]} s={[0.018, 0.020, 0.016]} />
        ))}
        <Part g={WG.capsule8} m={knuckMat} p={[0, 0.004, -0.012]} r={[0, 0, Math.PI / 2]} s={[0.014, 0.058, 0.014]} />
      </group>
    );
  }

  if (kind === "baton") {
    return (
      <group position={[0, -0.31, 0.16]}>
        <Part g={WG.cyl12} m={M_GRIP} p={[0, 0, -0.095]} r={[Math.PI / 2, 0, 0]} s={[0.034, 0.145, 0.034]} />
        <Part g={WG.cyl12} m={M_STEEL} p={[0, 0, -0.018]} r={[Math.PI / 2, 0, 0]} s={[0.040, 0.020, 0.040]} />
        <Part g={WG.cyl12} m={M_MATTE_STEEL} p={[0, 0, 0.095]} r={[Math.PI / 2, 0, 0]} s={[0.028, 0.215, 0.028]} />
        <Part g={WG.cyl12} m={M_CYAN_OPTIC} p={[0, 0, 0.215]} r={[Math.PI / 2, 0, 0]} s={[0.038, 0.056, 0.038]} />
        <Part g={WG.cyl12} m={M_STUN_CORE} p={[-0.012, 0, 0.258]} r={[Math.PI / 2, 0, 0]} s={[0.010, 0.038, 0.010]} />
        <Part g={WG.cyl12} m={M_STUN_CORE} p={[0.012, 0, 0.258]} r={[Math.PI / 2, 0, 0]} s={[0.010, 0.038, 0.010]} />
      </group>
    );
  }

  if (kind === "knife") {
    return (
      <group position={[0, -0.31, 0.12]}>
        <Part g={WG.capsule8} m={M_GRIP} p={[0, 0, -0.062]} r={[Math.PI / 2, 0, 0]} s={[0.026, 0.072, 0.032]} />
        <Part g={WG.cyl12} m={M_BRASS} p={[0, 0, -0.112]} r={[Math.PI / 2, 0, 0]} s={[0.028, 0.016, 0.032]} />
        <Part m={M_BRASS} p={[0, 0, -0.004]} s={[0.044, 0.056, 0.016]} />
        <Part m={M_BLADE} p={[0, 0.002, 0.105]} s={[0.009, 0.032, 0.205]} />
        <Part m={M_EDGE} p={[0, 0.018, 0.108]} s={[0.004, 0.007, 0.195]} />
        <Part g={WG.cone12} m={M_EDGE} p={[0, 0.004, 0.232]} r={[Math.PI / 2, 0, 0]} s={[0.009, 0.056, 0.030]} />
      </group>
    );
  }

  return (
    <group position={[0, -0.31, 0.17]}>
      <Part g={WG.capsule8} m={M_WALNUT} p={[0, 0, -0.110]} r={[Math.PI / 2, 0, 0]} s={[0.028, 0.095, 0.038]} />
      <Part g={WG.cyl12} m={M_BRASS} p={[0, 0, -0.085]} r={[0, 0, Math.PI / 2]} s={[0.008, 0.032, 0.008]} />
      <Part g={WG.cyl12} m={M_BRASS} p={[0, 0, -0.130]} r={[0, 0, Math.PI / 2]} s={[0.008, 0.032, 0.008]} />
      <Part m={M_GUNMETAL} p={[0, 0, -0.042]} s={[0.042, 0.068, 0.020]} />
      <Part m={M_BLADE} p={[0, 0.008, 0.145]} s={[0.010, 0.056, 0.365]} />
      <Part m={M_GUNMETAL} p={[0, -0.008, 0.140]} s={[0.012, 0.012, 0.310]} />
      <Part m={M_EDGE} p={[0, 0.038, 0.165]} s={[0.004, 0.010, 0.345]} />
      <Part g={WG.cone12} m={M_EDGE} p={[0, 0.018, 0.355]} r={[Math.PI / 2, 0, 0]} s={[0.010, 0.072, 0.052]} />
    </group>
  );
}

export function SlungBackWeapon({ primary, tZ = 1 }) {
  if (!primary) return null;
  const bodyMat = primary.color ? metalMat(primary.color, 0.34, 0.82) : M_MATTE_STEEL;
  const isShotgun = primary.model === "shotgun";
  return (
    <group>
      <group position={[0.025, 0.29, -0.138 * tZ]} rotation={[0.08, 0, 0.42]}>
        <Part m={M_WALNUT} p={[0, -0.21, -0.006]} s={[0.036, 0.17, 0.056]} />
        <Part m={bodyMat} p={[0, -0.02, 0]} s={[0.044, 0.24, 0.060]} />
        <Part m={M_WALNUT} p={[0, 0.13, 0]} s={[0.038, 0.13, 0.046]} />
        <Part g={WG.cyl12} m={M_GUNMETAL} p={[0, 0.27, 0.008]} s={[0.022, isShotgun ? 0.24 : 0.28, 0.022]} />
        {!isShotgun && <Part m={M_MATTE_STEEL} p={[0, 0.01, -0.062]} r={[-0.24, 0, 0]} s={[0.024, 0.044, 0.105]} />}
      </group>
      <Part m={M_SLING} p={[0, 0.27, 0]} r={[0, 0, -0.60]} s={[0.026, 0.46, 0.238 * tZ]} />
    </group>
  );
}

export function HolsteredSidearm({ secondary, hipW = 1 }) {
  if (!secondary) return null;
  const slideMat = secondary.color ? metalMat(secondary.color, 0.34, 0.84) : M_MATTE_STEEL;
  return (
    <group position={[0.158 * hipW, 0.90, 0.022]}>
      <Part m={M_SLING} p={[0, 0, 0]} s={[0.046, 0.125, 0.072]} />
      <Part m={slideMat} p={[0.008, 0.042, 0.014]} r={[0.18, 0, 0]} s={[0.032, 0.062, 0.042]} />
      <Part m={M_GRIP} p={[0.010, 0.064, -0.016]} r={[-0.28, 0, 0]} s={[0.028, 0.078, 0.032]} />
    </group>
  );
}
