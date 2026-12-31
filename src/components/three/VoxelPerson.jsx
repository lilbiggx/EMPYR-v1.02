import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { PAL } from "./pixel";
import {
  BUILD_SPEC,
  FACE_SPEC,
  G,
  HEIGHT_SCALE,
  blendHex,
  clothMat,
  darken,
  getBeardGeo,
  getHeadGeo,
  glassMat,
  hairMat,
  leatherMat,
  mat,
  metalMat,
  skinMat,
  voxelLook,
} from "./characterMesh";
import {
  HeldCombatWeapon,
  HolsteredSidearm,
  SlungBackWeapon,
} from "./WeaponModels3D";

export { voxelLook };

const M = ({ g, c, m, srf = "cotton", p, r, s }) => (
  <mesh geometry={g} material={m || mat(c, false, srf)} position={p} rotation={r} scale={s} />
);
const MV = ({ g, c, m, srf = "cotton", p, r, s }) => (
  <mesh geometry={g} material={m || mat(c, true, srf)} position={p} rotation={r} scale={s} />
);
const MG = ({ g, c, o = 0.50, p, r, s }) => (
  <mesh geometry={g} material={glassMat(c, o)} position={p} rotation={r} scale={s} renderOrder={2} />
);

const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const strike = (q) =>
  q < 0.3
    ? -0.35 * ease(q / 0.3)
    : q < 0.55
      ? -0.35 + 1.35 * ease((q - 0.3) / 0.25)
      : 1 - ease((q - 0.55) / 0.45);

const JOINTS = [
  "bodyY", "bodyX", "lean", "roll", "twist",
  "aL", "aR", "aLy", "aRy", "aLz", "aRz",
  "eL", "eR", "lL", "lR", "kL", "kR",
  "dx", "dz", "rot", "headX", "headY",
];

const FINGER_X = [-0.017, -0.006, 0.0055, 0.0165];
const FINGER_LEN = [0.94, 1.08, 1.00, 0.80];

function ArticulatedHandFingers({ sx, skin, handPose = "relaxed", armScale = 1 }) {
  const skinM = skinMat(skin, false);
  const knuckleM = skinMat(darken(skin, 0.92), false);

  const isOpen = handPose === "open" || handPose === "wave";
  const isPeace = handPose === "peace";
  const isGrip = handPose === "grip" || handPose === "fist";

  return (
    <group position={[0, -0.304, 0.011]} scale={armScale}>
      {FINGER_X.map((fx, i) => {
        const len = FINGER_LEN[i];
        const extendedPeace = isPeace && (i === 1 || i === 2);
        const curl1 = isOpen
          ? 0.08 + i * 0.02
          : extendedPeace
            ? 0.06
            : isPeace
              ? 1.38
              : isGrip
                ? 1.25
                : 0.34 + i * 0.05;
        const curl2 = isOpen
          ? 0.10
          : extendedPeace
            ? 0.08
            : isPeace
              ? 1.45
              : isGrip
                ? 1.32
                : 0.44 + i * 0.06;
        const splayZ = isOpen
          ? fx * 11.5
          : extendedPeace
            ? i === 1
              ? -0.22
              : 0.22
            : fx * 2.2;
        return (
          <group key={i} position={[fx, -0.002, 0.004]}>
            <M g={G.knuckle} m={knuckleM} p={[0, 0.001, -0.003]} s={[1, 0.9, 1]} />
            <group rotation={[-curl1, 0, splayZ]}>
              <M g={G.fingerProx} m={skinM} s={[0.96, len, 0.96]} />
              <group position={[0, -0.020 * len, 0]} rotation={[-curl2, 0, 0]}>
                <M g={G.fingerDist} m={knuckleM} s={[0.92, len * 0.96, 0.92]} />
              </group>
            </group>
          </group>
        );
      })}
      <group
        position={[-sx * 0.024, 0.018, 0.009]}
        rotation={[
          isGrip ? -0.58 : isPeace ? -0.72 : -0.22,
          sx * (isGrip ? 0.52 : 0.34),
          -sx * (isOpen ? 0.62 : isGrip ? 0.28 : 0.42),
        ]}
      >
        <M g={G.thumbProx} m={skinM} />
        <group position={[0, -0.018, 0]} rotation={[isGrip ? -0.78 : isOpen ? -0.10 : -0.34, 0, 0]}>
          <M g={G.thumbDist} m={knuckleM} />
        </group>
      </group>
    </group>
  );
}

function PersonLeg({
  r,
  kr,
  sx,
  hipW,
  female,
  legScale,
  bottom,
  bottomStyle = "pants",
  skin,
  shoes,
  shorts,
  casualShorts = false,
  cargoShorts = false,
  shoeStyle = "sneakers",
}) {
  const pantM = clothMat(bottom, shorts && casualShorts ? "cotton" : bottomStyle || "denim", true);
  const pantDetailM = clothMat(darken(bottom, 0.84), bottomStyle || "denim", false);
  const pocketFlapM = clothMat(darken(bottom, 0.74), bottomStyle || "denim", false);
  const skinV = skinMat(skin, true);
  const skinS = skinMat(darken(skin, 0.95), false);
  const shinM = shorts ? skinV : clothMat(darken(bottom, 0.94), bottomStyle || "denim", true);
  const kneeCapM = shorts ? skinS : clothMat(darken(bottom, 0.88), bottomStyle || "denim", false);
  const isBoots = shoeStyle === "boots";
  const isSlipons = shoeStyle === "slipons";
  const shoeUpperM = isBoots ? leatherMat(shoes, true) : clothMat(shoes, "sneaker_mesh", true);
  const shoeDetailM = isBoots ? leatherMat(darken(shoes, 0.70), false) : clothMat(darken(shoes, 0.68), "sneaker_mesh", false);
  const soleM = mat(isBoots ? "#2b1d12" : "#e4e4e7", true, "polymer_grip");
  const laceM = mat(isBoots ? "#27170c" : "#f4f4f5", false, "cotton");
  const ls = legScale;

  return (
    <group ref={r} position={[sx * (female ? 0.094 : 0.088) * hipW, 0.91, 0]}>
      {shorts ? (
        <>
          <MV g={female ? G.thighShortsTopFemale : G.thighShortsTopMale} m={pantM} s={[ls, 1, ls]} />
          <MV g={female ? G.thighShortsKneeFemale : G.thighShortsKneeMale} m={skinV} s={[ls, 1, ls]} />
          {casualShorts ? (
            <>
              <M g={G.box} c="#f4f4f5" srf="cotton" p={[sx * 0.071 * ls, -0.175, 0.004]} s={[0.011, 0.255, 0.020 * ls]} />
              <M g={G.box} c="#f4f4f5" srf="cotton" p={[0, -0.242, 0.004]} s={[0.132 * ls, 0.014, 0.132 * ls]} />
            </>
          ) : (
            (cargoShorts || shorts) && (
              <>
                <M g={G.box} m={pantDetailM} p={[sx * 0.068 * ls, -0.195, 0.008]} s={[0.020, 0.105, 0.084 * ls]} />
                <M g={G.box} m={pocketFlapM} p={[sx * 0.072 * ls, -0.145, 0.008]} s={[0.024, 0.022, 0.088 * ls]} />
              </>
            )
          )}
        </>
      ) : (
        <>
          <MV g={female ? G.thighFullFemale : G.thighFullMale} m={pantM} s={[ls, 1, ls]} />
          <M g={G.box} m={pantDetailM} p={[sx * 0.068 * ls, -0.225, 0.008]} s={[0.020, 0.125, 0.088 * ls]} />
          <M g={G.box} m={pocketFlapM} p={[sx * 0.072 * ls, -0.168, 0.008]} s={[0.024, 0.026, 0.092 * ls]} />
        </>
      )}
      <M g={G.pad} m={kneeCapM} p={[0, -0.432, 0.032]} s={[0.62 * ls, 0.56, 0.42 * ls]} />
      {!shorts && <M g={G.box} m={pocketFlapM} p={[0, -0.405, 0.052]} s={[0.062 * ls, 0.010, 0.012]} />}
      <group ref={kr} position={[0, -0.440, 0]}>
        <MV g={female ? G.shinFemale : G.shinMale} m={shinM} s={[ls, 1, ls]} />
        {!shorts && <M g={G.box} m={pocketFlapM} p={[0, -0.352, -0.004]} s={[0.094 * ls, 0.032, 0.098 * ls]} />}
        {isBoots && <M g={G.box} m={leatherMat(shoes, false)} p={[0, -0.342, 0.004]} s={[0.088 * ls, 0.078, 0.096 * ls]} />}
        <MV g={female ? G.shoeUpperFemale : G.shoeUpperMale} m={shoeUpperM} s={[Math.max(0.92, ls * 0.96), 1, 1]} />
        <MV g={female ? G.shoeSoleFemale : G.shoeSoleMale} m={soleM} s={[Math.max(0.92, ls * 0.96), 1, 1]} />
        {!isSlipons && (
          <>
            <M g={G.box} m={laceM} p={[0, -0.376, 0.048]} r={[0.24, 0, 0]} s={[0.048 * ls, 0.032, 0.014]} />
            <M g={G.box} m={laceM} p={[0, -0.394, 0.068]} r={[0.42, 0, 0]} s={[0.046 * ls, 0.008, 0.018]} />
            <M g={G.box} m={laceM} p={[0, -0.406, 0.086]} r={[0.45, 0, 0]} s={[0.044 * ls, 0.008, 0.018]} />
          </>
        )}
        {!isBoots && !isSlipons && (
          <>
            <M g={G.box} c="#ffffff" srf="leather" p={[sx * 0.045 * ls, -0.404, 0.018]} r={[0, 0, -0.35]} s={[0.007, 0.026, 0.012]} />
            <M g={G.box} c="#ffffff" srf="leather" p={[sx * 0.045 * ls, -0.404, -0.004]} r={[0, 0, -0.35]} s={[0.007, 0.026, 0.012]} />
          </>
        )}
        <M g={G.box} m={shoeDetailM} p={[0, -0.390, -0.059]} s={[0.054 * ls, 0.042, 0.014]} />
      </group>
    </group>
  );
}

function PersonArm({
  r,
  er,
  sx,
  w,
  female,
  armScale,
  sleeve,
  top,
  topSurface = "cotton",
  skin,
  jacketOrHood,
  armorC,
  isHawaiian = false,
  handPose = "relaxed",
  children,
}) {
  const longSleeve = Boolean(jacketOrHood || armorC);
  const shX = sx * (female ? 0.156 : 0.222) * w;
  const shY = female ? 0.390 : 0.404;
  const handGeo = sx < 0 ? (female ? G.handLFemale : G.handLMale) : (female ? G.handRFemale : G.handRMale);
  const sleeveM = clothMat(sleeve, armorC ? "tactical" : topSurface, true);
  const deltoidM = longSleeve || sleeve ? clothMat(sleeve, armorC ? "tactical" : topSurface, false) : skinMat(skin, false);
  const skinV = skinMat(skin, true);
  const forearmM = jacketOrHood ? clothMat(top, topSurface, true) : skinV;
  const cuffM = clothMat(darken(top, 0.72), topSurface, false);

  return (
    <group ref={r} position={[shX, shY, 0.008]}>
      <M g={G.pad} m={deltoidM} p={[-sx * 0.012, 0.016, 0]} s={[0.92 * armScale, 0.84, 0.94 * armScale]} />
      {longSleeve ? (
        <MV g={female ? G.upperArmLongFemale : G.upperArmLongMale} m={sleeveM} s={[armScale, 1, armScale]} />
      ) : (
        <>
          <MV g={female ? G.sleeveShortFemale : G.sleeveShortMale} m={sleeveM} s={[armScale, 1, armScale]} />
          <MV g={female ? G.upperArmBareFemale : G.upperArmBareMale} m={skinV} s={[armScale, 1, armScale]} />
          {isHawaiian && (
            <group position={[sx * 0.056 * armScale, -0.072, 0.014]}>
              <M g={G.box} c={sx < 0 ? "#facc15" : "#fb923c"} srf="hawaiian" p={[0, 0, 0]} s={[0.011, 0.026, 0.026]} />
              <M g={G.box} c="#ffffff" srf="hawaiian" p={[sx * 0.003, 0, 0]} s={[0.009, 0.009, 0.009]} />
            </group>
          )}
        </>
      )}
      <group ref={er} position={[0, -0.272, 0]}>
        <MV g={female ? G.forearmFemale : G.forearmMale} m={forearmM} s={[armScale, 1, armScale]} />
        {jacketOrHood ? (
          <M g={G.box} m={cuffM} p={[0, -0.214, 0.002]} s={[0.072 * armScale, 0.028, 0.072 * armScale]} />
        ) : sx < 0 ? (
          <group position={[0, -0.208, 0.004]}>
            <M g={G.collarRing} m={leatherMat("#1e1f24")} p={[0, 0, 0]} s={[0.48 * armScale, 0.48 * armScale, 0.9]} />
            <M g={G.watchCase} m={metalMat("#cbd5e1", 0.22, 0.92)} p={[-0.032 * armScale, 0, 0.004]} />
            <M g={G.watchCase} m={glassMat("#0f172a", 0.72)} p={[-0.035 * armScale, 0, 0.004]} s={[0.8, 0.8, 0.6]} />
          </group>
        ) : null}
        <MV g={handGeo} m={skinV} s={[armScale, 1, armScale]} />
        <ArticulatedHandFingers sx={sx} skin={skin} handPose={handPose} armScale={armScale} />
        {children}
      </group>
    </group>
  );
}

function CharacterHair({ style, hair, hatC, hatM, female }) {
  const darkHair = darken(hair, 0.78);
  const lightHair = blendHex(hair, "#ffffff", 0.12);
  const isBraided = style === "braids" || style === "cornrows" || style === "dreads";
  const hairV = hairMat(hair, isBraided, true);
  const hairS = hairMat(hair, isBraided, false);
  const darkHairS = hairMat(darkHair, isBraided, false);
  const lightHairS = hairMat(lightHair, isBraided, false);
  const goldM = metalMat(PAL.gold, 0.22, 0.94);
  const underHat = Boolean(hatC);
  const domeTop = !underHat;

  if (style === "bald") return null;
  return (
    <group>
      {domeTop && style !== "afro" && (
        <MV g={style === "fade" || style === "flat_top_fade" ? G.hairFade : G.hairCrop} m={hairV} />
      )}
      {style !== "long" && style !== "afro" && (
        <>
          <M g={G.box} m={darkHairS} p={[-0.084, 0.140, 0.012]} s={[0.009, 0.056, 0.025]} />
          <M g={G.box} m={darkHairS} p={[0.084, 0.140, 0.012]} s={[0.009, 0.056, 0.025]} />
        </>
      )}
      {(style === "fade" || style === "flat_top_fade") && domeTop && (
        female ? (
          <group>
            <M g={G.highTopFade} m={hairS} p={[0, 0.280, 0.014]} r={[0.12, 0, 0]} s={[0.92, 0.56, 0.92]} />
            <M g={G.spike} m={lightHairS} p={[-0.036, 0.312, 0.068]} r={[0.45, 0, 0.22]} s={[0.75, 0.65, 0.75]} />
            <M g={G.spike} m={hairS} p={[0.032, 0.315, 0.072]} r={[0.50, 0, -0.18]} s={[0.78, 0.68, 0.78]} />
          </group>
        ) : (
          <group>
            <M g={G.highTopFade} m={hairS} p={[0, 0.296, 0.004]} r={[-0.06, 0, 0]} />
            <M g={G.afroLobe} m={lightHairS} p={[0, 0.354, 0.008]} s={[1.18, 0.22, 1.12]} />
          </group>
        )
      )}
      {(style === "spiky" || style === "messy" || style === "textured_crop") && domeTop && (
        <group>
          {[
            [0, 0.318, 0.028, 0.25, 0],
            [-0.042, 0.310, 0.018, 0.20, 0.28],
            [0.042, 0.310, 0.018, 0.20, -0.28],
            [0, 0.322, -0.028, -0.18, 0],
            [-0.052, 0.296, -0.040, -0.25, 0.35],
            [0.052, 0.296, -0.040, -0.25, -0.35],
            [0, 0.280, -0.082, -0.65, 0],
            [-0.024, 0.316, 0.064, 0.52, 0.16],
            [0.024, 0.316, 0.064, 0.52, -0.16],
          ].map(([x, y, z, rx, rz], idx) => (
            <M key={idx} g={G.spike} m={idx % 2 ? lightHairS : hairS} p={[x, y, z]} r={[rx, 0, rz]} s={[1.08, 1.12, 1.08]} />
          ))}
          {style === "messy" && (
            <>
              <M g={G.spike} m={hairS} p={[-0.086, 0.228, 0.024]} r={[0.15, 0, 0.78]} s={[0.92, 1.02, 0.92]} />
              <M g={G.spike} m={hairS} p={[0.086, 0.228, 0.024]} r={[0.15, 0, -0.78]} s={[0.92, 1.02, 0.92]} />
              <M g={G.spike} m={darkHairS} p={[-0.026, 0.246, 0.094]} r={[0.88, 0, 0.25]} s={[0.80, 0.90, 0.80]} />
              <M g={G.spike} m={lightHairS} p={[0.024, 0.252, 0.092]} r={[0.82, 0, -0.22]} s={[0.78, 0.86, 0.78]} />
            </>
          )}
        </group>
      )}
      {underHat && (
        <group>
          <M g={G.spike} m={hairS} p={[-0.032, 0.212, 0.086]} r={[0.75, 0, 0.28]} s={[0.72, 0.75, 0.72]} />
          <M g={G.spike} m={darkHairS} p={[0.018, 0.214, 0.088]} r={[0.78, 0, -0.18]} s={[0.68, 0.72, 0.68]} />
          <M g={G.spike} m={hairS} p={[-0.084, 0.165, -0.022]} r={[-0.25, 0, 0.55]} s={[0.75, 0.80, 0.75]} />
          <M g={G.spike} m={hairS} p={[0.084, 0.165, -0.022]} r={[-0.25, 0, -0.55]} s={[0.75, 0.80, 0.75]} />
        </group>
      )}
      {style === "afro" && (
        <group>
          {female && domeTop ? (
            <>
              <MV g={G.hairCrop} m={hairV} />
              <M g={G.afro} m={hairS} p={[0, 0.268, -0.028]} s={[0.98, 0.88, 0.96]} />
              <M g={G.bandanaWrap} c="#b91c1c" srf="kente" p={[0, 0.236, -0.006]} r={[-0.14, 0, 0]} />
              <M g={G.box} c="#f4f4f5" srf="cotton" p={[0, 0.244, 0.095]} s={[0.042, 0.010, 0.012]} />
              <M g={G.box} c="#7f1d1d" srf="cotton" p={[0.095, 0.215, -0.032]} r={[0, 0, -0.45]} s={[0.024, 0.052, 0.024]} />
            </>
          ) : domeTop ? (
            <>
              <M g={G.afro} m={hairS} p={[0, 0.236, -0.020]} s={[1.18, 1.06, 1.12]} />
              <M g={G.afroLobe} m={darkHairS} p={[-0.082, 0.214, -0.032]} s={[1.12, 1.08, 1.08]} />
              <M g={G.afroLobe} m={darkHairS} p={[0.082, 0.214, -0.032]} s={[1.12, 1.08, 1.08]} />
              <M g={G.afroLobe} m={lightHairS} p={[0, 0.312, 0.018]} s={[1.16, 0.96, 1.04]} />
              <M g={G.afroLobe} m={darkHairS} p={[0, 0.212, -0.105]} s={[1.12, 1.02, 0.96]} />
            </>
          ) : (
            <M g={G.afro} m={hairS} p={[0, 0.165, -0.072]} s={[0.92, 0.70, 0.70]} />
          )}
        </group>
      )}
      {style === "dreads" && (
        <group>
          {[
            [-0.088, 0.190, 0.014, 0.08, 0.18],
            [-0.095, 0.180, -0.034, 0.14, 0.16],
            [-0.078, 0.172, -0.078, 0.22, 0.10],
            [-0.042, 0.168, -0.100, 0.25, 0.04],
            [0.0, 0.168, -0.106, 0.26, 0],
            [0.042, 0.168, -0.100, 0.25, -0.04],
            [0.078, 0.172, -0.078, 0.22, -0.10],
            [0.095, 0.180, -0.034, 0.14, -0.16],
            [0.088, 0.190, 0.014, 0.08, -0.18],
            [-0.052, 0.252, -0.072, 0.34, 0.14],
            [0.052, 0.252, -0.072, 0.34, -0.14],
          ].map(([x, y, z, rx, rz], idx) => (
            <group key={idx} position={[x, y, z]} rotation={[rx, 0, rz]}>
              <M g={G.lock} m={idx % 3 === 0 ? darkHairS : hairS} s={[1.04, 1.06, 1.04]} />
              {idx % 4 === 1 && <M g={G.cuff} m={goldM} p={[0, -0.12, 0]} s={[0.92, 1.0, 0.92]} />}
            </group>
          ))}
        </group>
      )}
      {style === "braids" && (
        <group>
          {domeTop &&
            [-0.056, -0.028, 0, 0.028, 0.056].map((x, idx) => (
              <M key={`top_${idx}`} g={G.rowRidge} m={idx % 2 ? lightHairS : hairS} p={[x, 0.284 - Math.abs(x) * 0.25, -0.015]} r={[-0.12, 0, 0]} />
            ))}
          {[
            [-0.088, 0.182, 0.0, 0.10, 0.14],
            [-0.075, 0.168, -0.074, 0.18, 0.08],
            [-0.030, 0.162, -0.100, 0.22, 0.03],
            [0.030, 0.162, -0.100, 0.22, -0.03],
            [0.075, 0.168, -0.074, 0.18, -0.08],
            [0.088, 0.182, 0.0, 0.10, -0.14],
          ].map(([x, y, z, rx, rz], idx) => (
            <group key={idx} position={[x, y, z]} rotation={[rx, 0, rz]}>
              <M g={G.lock} m={hairS} s={[0.86, 1.15, 0.86]} />
              <M g={G.cuff} m={goldM} p={[0, -0.145, 0]} s={[0.9, 1, 0.9]} />
            </group>
          ))}
        </group>
      )}
      {style === "cornrows" && domeTop && (
        <group>
          {[-0.064, -0.042, -0.021, 0, 0.021, 0.042, 0.064].map((x, idx) => (
            <M key={idx} g={G.rowRidge} m={idx % 2 ? lightHairS : darkHairS} p={[x, 0.287 - Math.abs(x) * 0.30, -0.012]} r={[-0.10, 0, 0]} s={[0.84, 1.0, 0.84]} />
          ))}
        </group>
      )}
      {style === "long" && (
        <group>
          <M g={G.longHair} m={hairS} p={[0, 0.125, -0.038]} r={[0.12, 0, 0]} s={[1.04, 1.0, 0.90]} />
          <M g={G.lock} m={darkHairS} p={[-0.086, 0.182, 0.014]} r={[0.04, 0, 0.12]} s={[1.25, 1.08, 1.1]} />
          <M g={G.lock} m={darkHairS} p={[0.086, 0.182, 0.014]} r={[0.04, 0, -0.12]} s={[1.25, 1.08, 1.1]} />
        </group>
      )}
      {(style === "ponytail" || style === "space_buns" || (female && !style)) && (
        (female || style === "space_buns") && domeTop ? (
          <group>
            {[-1, 1].map((sx) => (
              <group key={`sb_${sx}`} position={[sx * 0.074, 0.288, -0.012]}>
                <M g={G.spaceBun} m={hairS} s={[1.0, 0.96, 1.0]} />
                <M g={G.cuff} m={goldM} p={[-sx * 0.012, -0.036, 0]} r={[0, 0, -sx * 0.48]} s={[1.55, 0.75, 1.55]} />
              </group>
            ))}
          </group>
        ) : (
          <group position={[0, hatC && hatM !== "kufi" ? 0.155 : 0.210, -0.106]}>
            <M g={G.bun} m={hairS} s={[0.92, 0.92, 0.92]} />
            <M g={G.cuff} m={goldM} p={[0, -0.012, -0.018]} r={[0.7, 0, 0]} />
            <M g={G.ponytail} m={darkHairS} p={[0, -0.022, -0.024]} r={[0.45, 0, 0]} />
          </group>
        )
      )}
    </group>
  );
}

function CharacterBeard({ beard, hair, skin, faceSpec }) {
  const beardGeo = useMemo(() => {
    if (beard === "stubble") return getBeardGeo("stubble", faceSpec.jawW * 1.06);
    if (beard === "full") return getBeardGeo("full", faceSpec.jawW * 1.06);
    return null;
  }, [beard, faceSpec.jawW]);
  if (!beard || beard === "none") return null;
  const darkHair = darken(hair, 0.85);
  const stubbleColor = blendHex(skin, hair, 0.44);
  const s = [faceSpec.sx * 1.01, faceSpec.sy, faceSpec.sz];
  if (beard === "stubble") {
    return (
      <group scale={s}>
        <MV g={beardGeo} m={hairMat(stubbleColor, false, true)} />
        <M g={G.moustache} m={hairMat(stubbleColor, false, false)} p={[0, 0.068, 0.100]} s={[0.92, 0.72, 0.75]} />
      </group>
    );
  }
  if (beard === "moustache") {
    return (
      <group scale={s}>
        <M g={G.moustache} m={hairMat(hair, false, false)} p={[0, 0.068, 0.104]} />
        <M g={G.box} m={hairMat(darkHair, false, false)} p={[-0.025, 0.064, 0.098]} r={[0, 0, 0.32]} s={[0.018, 0.009, 0.014]} />
        <M g={G.box} m={hairMat(darkHair, false, false)} p={[0.025, 0.064, 0.098]} r={[0, 0, -0.32]} s={[0.018, 0.009, 0.014]} />
      </group>
    );
  }
  if (beard === "goatee") {
    return (
      <group scale={s}>
        <M g={G.moustache} m={hairMat(hair, false, false)} p={[0, 0.068, 0.104]} s={[0.92, 0.9, 0.95]} />
        <M g={G.goatee} m={hairMat(hair, false, false)} p={[0, 0.014, 0.088]} />
      </group>
    );
  }
  return (
    <group scale={s}>
      <MV g={beardGeo} m={hairMat(hair, false, true)} />
      <M g={G.moustache} m={hairMat(darkHair, false, false)} p={[0, 0.068, 0.104]} s={[1.06, 1.05, 1.0]} />
    </group>
  );
}

function CharacterFace({ skin, hair, face, nose, brows, ears, marks, glasses, female, chain }) {
  const f = FACE_SPEC[face] || FACE_SPEC.oval;
  const headGeo = useMemo(() => getHeadGeo(face, nose, Boolean(female)), [face, nose, female]);
  const fz = f.sz * (female ? 0.96 : 1.00);
  const fx = f.sx * (female ? 0.94 : 1.01);
  const fy = f.sy;
  const lipColor = female ? blendHex(darken(skin, 0.65), "#a8384b", 0.50) : darken(skin, 0.68);
  const skinShade = darken(skin, 0.84);
  const irisColor = "#24140d";
  const browColor = darken(hair, 0.92);
  const earScale = ears === "big" ? 1.32 : ears === "small" ? 0.72 : 1.0;
  const browSpec = {
    thin: { s: [0.032, 0.0055, 0.010], tilt: 0.08 },
    thick: { s: [0.036, 0.0095, 0.012], tilt: 0.05 },
    bushy: { s: [0.040, 0.0130, 0.015], tilt: 0.04 },
    unibrow: { s: [0.082, 0.0105, 0.012], tilt: 0 },
  }[brows] || { s: [0.035, 0.009, 0.011], tilt: 0.06 };
  const browY = (female ? 0.168 : 0.164) * fy;
  const browZ = (female ? 0.092 : 0.099) * fz;

  const skinV = skinMat(skin, true);
  const goldM = metalMat(PAL.gold, 0.22, 0.94);
  const scleraM = mat("#f6f6f7", false, "flat", { roughness: 0.14, metalness: 0.02 });
  const irisM = mat(irisColor, false, "flat", { roughness: 0.10, metalness: 0.05 });
  const pupilM = mat("#070709", false, "flat", { roughness: 0.06, metalness: 0.08 });
  const catchlightM = mat("#ffffff", false, "flat", { roughness: 0.05, emissive: "#ffffff", emissiveIntensity: 0.45 });
  const lipM = mat(lipColor, false, "skin", { roughness: female ? 0.30 : 0.48 });
  const browM = hairMat(browColor, false, false);

  return (
    <group>
      <MV g={headGeo} m={skinV} />
      {[-1, 1].map((sx) => (
        <group key={`ear_${sx}`} position={[sx * 0.081 * fx, 0.125 * fy, -0.010 * fz]} scale={earScale}>
          <MV g={sx < 0 ? G.earL : G.earR} m={skinV} />
          {female ? (
            <M g={G.hoop} m={goldM} p={[sx * 0.016, -0.032, 0.004]} r={[0, Math.PI / 2, 0]} />
          ) : (
            <M g={G.cuff} m={goldM} p={[sx * 0.014, -0.022, 0.004]} s={[0.46, 0.62, 0.46]} />
          )}
        </group>
      ))}
      {(chain || marks === "scar" || glasses === "square") && (
        <M g={G.noseRing} m={goldM} p={[0, 0.084 * fy, 0.111 * fz]} r={[0.25, 0, 0]} />
      )}
      {[-1, 1].map((sx) => (
        <group key={`eye_${sx}`} position={[sx * 0.035 * fx, 0.140 * fy, 0.084 * fz]} rotation={[0.02, sx * 0.21, 0]}>
          {female && marks === "warpaint" && (
            <M g={G.box} c="#db2777" srf="skin" p={[0, 0.007, -0.001]} s={[0.038, 0.014, 0.007]} />
          )}
          <M g={G.eyeBall} m={scleraM} s={[1.15, female ? 0.86 : 0.78, 0.62]} />
          <M g={G.irisDisc} m={irisM} p={[-sx * 0.001, 0, 0.0072]} />
          <M g={G.irisDisc} m={pupilM} p={[-sx * 0.001, 0, 0.0086]} s={[0.52, 0.52, 0.6]} />
          <M g={G.knuckle} m={catchlightM} p={[-sx * 0.001 + 0.003, 0.003, 0.0094]} s={[0.38, 0.38, 0.35]} />
          <M g={G.lipRoll} m={skinMat(darken(skin, female ? 0.42 : 0.56), false)} p={[0, 0.009, 0.003]} s={[0.92, 0.75, 0.9]} />
          {female && (
            <M g={G.box} c="#110d0e" srf="flat" p={[sx * 0.015, 0.007, 0.004]} r={[0, 0, sx * 0.35]} s={[0.011, 0.004, 0.006]} />
          )}
        </group>
      ))}
      {brows === "unibrow" && !female ? (
        <M g={G.box} m={browM} p={[0, browY, browZ + 0.003]} s={browSpec.s} />
      ) : (
        [-1, 1].map((sx) => (
          <group key={`brow_${sx}`}>
            <M
              g={G.box}
              m={browM}
              p={[sx * 0.035 * fx, browY, browZ]}
              r={[0, sx * 0.20, -sx * (female ? browSpec.tilt + 0.06 : browSpec.tilt)]}
              s={female ? [browSpec.s[0], browSpec.s[1] * 0.72, browSpec.s[2]] : browSpec.s}
            />
            {marks === "scar" && sx === 1 && (
              <M g={G.box} m={skinMat(skin, false)} p={[0.044 * fx, browY, browZ + 0.003]} r={[0, 0.20, 0.18]} s={[0.0055, browSpec.s[1] * 1.25, 0.014]} />
            )}
          </group>
        ))
      )}
      <group position={[0, 0.052 * fy, 0.100 * fz]}>
        <M g={G.lipRoll} m={lipM} p={[0, 0.003, 0]} s={[female ? 0.98 : 1.02, female ? 0.95 : 0.72, 0.9]} />
        <M g={G.lipRoll} m={lipM} p={[0, -0.004, 0.001]} s={[female ? 0.88 : 0.92, female ? 1.12 : 0.84, 0.95]} />
        <M g={G.box} c={darken(skin, 0.40)} srf="skin" p={[0, -0.0005, 0.003]} s={[female ? 0.026 : 0.028, 0.0025, 0.004]} />
        {marks === "scar" && <M g={G.box} m={goldM} p={[0.008, 0.001, 0.005]} s={[0.006, 0.005, 0.005]} />}
      </group>
      {marks === "scar" && (
        <M g={G.box} c={blendHex(skin, "#9f1239", 0.44)} srf="skin" p={[0.042 * fx, 0.125 * fy, 0.088 * fz]} r={[0, 0.22, 0.42]} s={[0.007, 0.054, 0.007]} />
      )}
      {marks === "mole" && (
        <M g={G.knuckle} c="#1c1917" srf="skin" p={[-0.044 * fx, 0.080 * fy, 0.090 * fz]} s={[0.7, 0.7, 0.7]} />
      )}
      {marks === "wrinkles" && (
        <>
          <M g={G.box} c={skinShade} srf="skin" p={[0, 0.198 * fy, 0.095 * fz]} s={[0.054, 0.0035, 0.005]} />
          <M g={G.box} c={skinShade} srf="skin" p={[0, 0.212 * fy, 0.091 * fz]} s={[0.044, 0.0035, 0.005]} />
        </>
      )}
      {marks === "freckles" && (
        <>
          {[-0.044, -0.030, 0.030, 0.044].map((rx, i) => (
            <M key={i} g={G.knuckle} c={darken(skin, 0.62)} srf="skin" p={[rx * fx, (0.104 + (i % 2) * 0.007) * fy, 0.094 * fz]} s={[0.55, 0.55, 0.55]} />
          ))}
        </>
      )}
      {marks === "warpaint" && !female && (
        <>
          <M g={G.box} c="#dc2626" srf="skin" p={[-0.042 * fx, 0.104 * fy, 0.092 * fz]} r={[0, -0.22, 0]} s={[0.036, 0.009, 0.008]} />
          <M g={G.box} c="#dc2626" srf="skin" p={[0.042 * fx, 0.104 * fy, 0.092 * fz]} r={[0, 0.22, 0]} s={[0.036, 0.009, 0.008]} />
        </>
      )}
      {glasses && glasses !== "none" && (
        <group position={[0, 0.141 * fy, 0.106 * fz]}>
          <M g={G.box} m={metalMat(glasses === "square" ? "#e14a56" : glasses === "round" ? PAL.gold : "#18181b", 0.28, 0.85)} p={[0, 0.004, 0]} s={[0.028, 0.006, 0.006]} />
          <M g={G.box} m={metalMat(glasses === "square" ? "#e14a56" : glasses === "round" ? PAL.gold : "#18181b", 0.28, 0.85)} p={[-0.078 * fx, 0.004, -0.050]} s={[0.005, 0.006, 0.102]} />
          <M g={G.box} m={metalMat(glasses === "square" ? "#e14a56" : glasses === "round" ? PAL.gold : "#18181b", 0.28, 0.85)} p={[0.078 * fx, 0.004, -0.050]} s={[0.005, 0.006, 0.102]} />
          {glasses === "round" && (
            <group>
              <M g={G.box} m={goldM} p={[0, 0.015, 0.001]} s={[0.038, 0.004, 0.006]} />
              {[-1, 1].map((sx) => (
                <group key={`gl_r_${sx}`} position={[sx * 0.036 * fx, 0, 0]}>
                  <M g={G.ring} m={goldM} />
                  <MG g={G.lensRound} c="#451a03" o={0.58} p={[0, 0, -0.001]} />
                </group>
              ))}
            </group>
          )}
          {(glasses === "blue_frames" || glasses === "square") &&
            [-1, 1].map((sx) => {
              const frameCol = glasses === "blue_frames" ? "#1e242b" : "#e14a56";
              const lensCol = glasses === "blue_frames" ? "#56b4e9" : "#18181b";
              const fM = metalMat(frameCol, 0.30, 0.72);
              return (
                <group key={`gl_s_${sx}`} position={[sx * 0.036 * fx, 0, 0]} rotation={[0, 0, female ? sx * 0.07 : 0]}>
                  <M g={G.box} m={fM} p={[0, 0.016, 0]} s={[0.050, 0.007, 0.008]} />
                  <M g={G.box} m={fM} p={[0, -0.015, 0]} s={[0.048, 0.006, 0.008]} />
                  <M g={G.box} m={fM} p={[-0.022, 0, 0]} s={[0.006, 0.038, 0.008]} />
                  <M g={G.box} m={fM} p={[0.022, 0, 0]} s={[0.006, 0.038, 0.008]} />
                  <MG g={G.box} c={lensCol} o={glasses === "blue_frames" ? 0.62 : 0.46} p={[0, 0, -0.001]} s={[0.038, 0.026, 0.005]} />
                </group>
              );
            })}
          {glasses === "shades" && (
            <group>
              <M g={G.box} m={metalMat("#110d0e", 0.25, 0.85)} p={[0, 0.018, 0.001]} s={[0.142 * fx, 0.007, 0.009]} />
              {[-1, 1].map((sx) => (
                <group key={`gl_sh_${sx}`} position={[sx * 0.036 * fx, -0.002, 0.002]}>
                  <MG g={G.box} c={female ? "#831843" : "#09090b"} o={0.86} s={[0.052, 0.031, 0.008]} />
                </group>
              ))}
            </group>
          )}
        </group>
      )}
    </group>
  );
}

export default function VoxelPerson({
  look = {},
  pose = "idle",
  poseRef,
  facing = 1,
  position = [0, 0, 0],
  scale = 1,
  phase = 0,
  activeSlot = null,
  activeWeaponKind = null,
  activeWeaponColor = null,
}) {
  const root = useRef();
  const body = useRef();
  const chest = useRef();
  const head = useRef();
  const armL = useRef();
  const armR = useRef();
  const elbL = useRef();
  const elbR = useRef();
  const legL = useRef();
  const legR = useRef();
  const kneeL = useRef();
  const kneeR = useRef();
  const cur = useRef(null);
  const targetRef = useRef({
    bodyY: 0, bodyX: 0, lean: 0, roll: 0, twist: 0,
    aL: 0.04, aR: 0.04, aLy: 0, aRy: 0, aLz: 0.08, aRz: -0.08,
    eL: -0.22, eR: -0.22, lL: 0, lR: 0, kL: 0, kR: 0,
    dx: 0, dz: 0, rot: 0, headX: 0, headY: 0,
  });

  const female = Boolean(look.female);
  const skin = look.skin || PAL.skin[1];
  const top = look.top || "#55575c";
  const bottom = look.bottom || "#2f3034";
  const shoes = look.shoes || "#d4d4d8";
  const hairColor = look.hair_color || (typeof look.hair === "string" && look.hair.startsWith("#") ? look.hair : "#141414");
  const hairStyle = look.hairStyle || (typeof look.hair === "string" && !look.hair.startsWith("#") ? look.hair : look.bald ? "bald" : female ? "ponytail" : "fade");
  const glassesStyle = look.glasses && look.glasses !== "none" ? look.glasses : look.shades ? "shades" : "none";
  const beardStyle = female ? "none" : typeof look.beard === "string" ? look.beard : look.beard ? "full" : "none";
  const b = BUILD_SPEC[look.build] || BUILD_SPEC.regular;
  const hScale = HEIGHT_SCALE[look.height] || 1.0;
  const w = b.w;
  const hipW = b.hips ? b.hips : b.w;
  const tZ = b.torsoZ;
  const stanceHash = ((top.charCodeAt(1) || 7) + (bottom.charCodeAt(1) || 3)) % 5;
  const stanceMode = look.stance || (stanceHash === 1 ? "hips" : stanceHash === 2 ? "peace" : stanceHash === 3 ? "crossed" : "relaxed");
  const isArmedRight = Boolean(activeSlot || look.melee || look.weapon);
  const isTwoHanded = activeSlot === "primary";
  const rightHandPose = isArmedRight
    ? "grip"
    : pose === "win"
      ? "peace"
      : stanceMode === "peace" && pose === "idle"
        ? "peace"
        : stanceMode === "wave"
          ? "wave"
          : "relaxed";
  const leftHandPose = isTwoHanded
    ? "grip"
    : pose === "win"
      ? "open"
      : stanceMode === "hips" && !activeSlot
        ? "open"
        : "relaxed";

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + phase;
    const st = poseRef?.current;
    const p = (st && st.pose) || pose;
    const wSlot = (st && st.slot) || activeSlot;
    const wKind = (st && st.weaponKind) || activeWeaponKind;
    const k = Math.max(0, clock.elapsedTime - ((st && st.t0) || 0));
    const R = root.current;
    if (!R) return;

    const T = targetRef.current;
    T.bodyY = 0; T.bodyX = 0; T.lean = 0; T.roll = 0; T.twist = 0;
    T.aL = 0.04; T.aR = 0.04; T.aLy = 0; T.aRy = 0; T.aLz = 0.08; T.aRz = -0.08;
    T.eL = -0.22; T.eR = -0.22; T.lL = 0; T.lR = 0; T.kL = 0; T.kR = 0;
    T.dx = 0; T.dz = 0; T.rot = 0; T.headX = 0; T.headY = 0;

    if (p === "walk") {
      const g = t * 7.4;
      const s = Math.sin(g), c = Math.cos(g);
      T.lL = s * 0.56; T.lR = -s * 0.56;
      T.kL = Math.pow(Math.max(0, -c), 1.2) * 0.88 + Math.max(0, c) * 0.12;
      T.kR = Math.pow(Math.max(0, c), 1.2) * 0.88 + Math.max(0, -c) * 0.12;
      T.aL = -s * 0.44; T.aR = s * 0.44;
      T.aLz = 0.08 + Math.max(0, -s) * 0.04; T.aRz = -0.08 - Math.max(0, s) * 0.04;
      T.eL = -0.22 - Math.max(0, -s) * 0.38; T.eR = -0.22 - Math.max(0, s) * 0.38;
      T.bodyY = Math.abs(c) * 0.036 - 0.015;
      T.bodyX = c * 0.018;
      T.roll = -c * 0.032;
      T.twist = s * 0.15;
      T.lean = 0.055;
      T.headX = -0.025 + Math.abs(c) * 0.02;
      T.headY = -s * 0.045;
    } else if (p === "work") {
      const s = Math.sin(t * 4.6), c = Math.cos(t * 4.6);
      const breathe = Math.sin(t * 1.9);
      T.lean = 0.13 + breathe * 0.015;
      T.bodyY = breathe * 0.010;
      T.bodyX = Math.sin(t * 1.15) * 0.012;
      T.roll = Math.sin(t * 1.15) * 0.018;
      T.twist = s * 0.075;
      T.headX = 0.16 + Math.sin(t * 2.1) * 0.045;
      T.headY = Math.sin(t * 1.15) * 0.12;
      T.aL = -0.74 + s * 0.14; T.aR = -0.74 - s * 0.14;
      T.aLz = 0.13; T.aRz = -0.13;
      T.eL = -0.88 + c * 0.18; T.eR = -0.88 - c * 0.18;
      T.kL = 0.07; T.kR = 0.07;
    } else if (p === "guard") {
      const scan = Math.sin(t * 0.92), breathe = Math.sin(t * 1.9);
      T.bodyY = breathe * 0.008;
      T.bodyX = scan * 0.012;
      T.roll = scan * 0.015;
      T.lean = -0.015;
      T.twist = scan * 0.22;
      T.headX = Math.sin(t * 1.5) * 0.03;
      T.headY = scan * 0.28 + Math.sin(t * 0.43) * 0.08;
      T.aL = -0.42 + breathe * 0.025; T.aR = -0.48 - breathe * 0.025;
      T.aLz = -0.11; T.aRz = 0.11;
      T.eL = -1.02; T.eR = -1.08;
      T.lL = 0.06; T.lR = -0.06; T.kL = 0.06; T.kR = 0.06;
    } else if (p === "chill") {
      const beat = Math.sin(t * 3.8), groove = Math.sin(t * 1.9);
      T.bodyY = Math.abs(beat) * 0.022;
      T.bodyX = groove * 0.022;
      T.roll = groove * 0.032;
      T.twist = groove * 0.14;
      T.headX = beat * 0.075;
      T.headY = Math.sin(t * 0.95) * 0.14;
      T.aL = -0.20 + groove * 0.16; T.aR = -0.32 - groove * 0.16;
      T.aLz = 0.15; T.aRz = -0.15;
      T.eL = -0.54 - Math.max(0, beat) * 0.16; T.eR = -0.64 - Math.max(0, -beat) * 0.16;
      T.kL = 0.07 + Math.max(0, groove) * 0.08; T.kR = 0.07 + Math.max(0, -groove) * 0.08;
    } else if (p === "sleep") {
      const breathe = Math.sin(t * 1.85);
      T.rot = -Math.PI / 2;
      T.bodyY = breathe * 0.014;
      T.aL = 0.06 + breathe * 0.035; T.aR = 0.08 + breathe * 0.035;
      T.aLz = 0.18; T.aRz = -0.18;
      T.eL = -0.32; T.eR = -0.28;
      T.lL = 0.04; T.lR = -0.04;
      T.kL = 0.12; T.kR = 0.08;
      T.headX = 0.06;
    } else if (p === "combat_idle") {
      const bob = Math.sin(t * 3.4);
      const sway = Math.sin(t * 1.7);
      T.bodyY = bob * 0.020 - 0.024;
      T.bodyX = sway * 0.018;
      T.roll = sway * 0.028;
      T.lean = 0.08 + bob * 0.02;
      T.dx = sway * 0.032;
      T.lL = 0.24 + sway * 0.04;
      T.lR = -0.22 - sway * 0.04;
      T.kL = 0.28 - bob * 0.05;
      T.kR = 0.24 + bob * 0.05;
      T.headX = -0.02 + bob * 0.025;
      T.headY = -sway * 0.06;
      if (wSlot === "primary") {
        T.twist = -0.22 + sway * 0.04;
        T.aR = -0.72 + bob * 0.035; T.eR = -0.82; T.aRy = -0.20; T.aRz = -0.12;
        T.aL = -0.88 + bob * 0.035; T.eL = -0.68; T.aLy = 0.56; T.aLz = -0.16;
      } else if (wSlot === "secondary") {
        T.twist = -0.14 + sway * 0.05;
        T.aR = -0.88 + bob * 0.04; T.eR = -0.64; T.aRy = -0.12;
        T.aL = -0.80 - bob * 0.03; T.eL = -0.84; T.aLy = 0.34;
      } else {
        T.twist = 0.16 + sway * 0.06;
        T.aR = -0.78 + bob * 0.05; T.eR = -1.25; T.aRz = -0.22;
        T.aL = -1.05 - bob * 0.04; T.eL = -1.45; T.aLz = -0.14;
      }
    } else if (p === "shoot_primary") {
      const dur = wKind === "shotgun" ? 0.64 : 0.60;
      const q = clamp01(k / dur);
      const aimIn = easeOutCubic(clamp01(q / 0.18));
      const settleOut = 1 - ease(clamp01((q - 0.72) / 0.28));
      const aimW = aimIn * settleOut;
      let recoil = 0;
      if (q > 0.16 && q < 0.72) {
        if (wKind === "shotgun") {
          const rq = clamp01((q - 0.18) / 0.36);
          recoil = Math.sin(rq * Math.PI) * 1.45;
        } else if (wKind === "smg") {
          recoil = Math.max(0, Math.sin(((q - 0.16) / 0.54) * Math.PI * 8)) * 0.58;
        } else {
          recoil = Math.max(0, Math.sin(((q - 0.16) / 0.54) * Math.PI * 6)) * 0.78;
        }
      }
      T.bodyY = -0.048 * aimW + recoil * 0.015;
      T.lean = 0.14 * aimW - recoil * 0.12;
      T.twist = -0.34 * aimW + recoil * 0.06;
      T.dx = -0.06 * aimW - recoil * 0.075;
      T.lL = 0.34 * aimW; T.lR = -0.28 * aimW;
      T.kL = 0.34 * aimW; T.kR = 0.30 * aimW;
      T.aR = -1.46 * aimW - recoil * 0.24 + (1 - aimW) * -0.72;
      T.eR = -0.10 * aimW - recoil * 0.12 + (1 - aimW) * -0.82;
      T.aRy = -0.18 * aimW; T.aRz = -0.12;
      T.aL = -1.42 * aimW - recoil * 0.20 + (1 - aimW) * -0.88;
      T.eL = -0.24 * aimW + (1 - aimW) * -0.68;
      T.aLy = 0.62 * aimW; T.aLz = -0.18;
      T.headX = 0.06 * aimW - recoil * 0.10;
    } else if (p === "shoot_secondary") {
      const dur = 0.56;
      const q = clamp01(k / dur);
      const drawW = easeOutCubic(clamp01(q / 0.17)) * (1 - ease(clamp01((q - 0.74) / 0.26)));
      let recoil = 0;
      if (q > 0.16 && q < 0.70) {
        if (wKind === "revolver") recoil = Math.sin(clamp01((q - 0.18) / 0.34) * Math.PI) * 1.25;
        else if (wKind === "silenced") recoil = Math.max(0, Math.sin(((q - 0.16) / 0.48) * Math.PI * 4)) * 0.38;
        else recoil = Math.max(0, Math.sin(((q - 0.16) / 0.48) * Math.PI * 4)) * 0.72;
      }
      T.bodyY = -0.036 * drawW;
      T.lean = 0.11 * drawW - recoil * 0.07;
      T.twist = -0.26 * drawW;
      T.dx = 0.10 * drawW - recoil * 0.05;
      T.lL = 0.28 * drawW; T.lR = -0.22 * drawW;
      T.kL = 0.28 * drawW; T.kR = 0.26 * drawW;
      T.aR = -1.52 * drawW - recoil * 0.34 + (1 - drawW) * -0.85;
      T.eR = -0.06 * drawW - recoil * 0.14 + (1 - drawW) * -0.64;
      T.aRy = -0.10 * drawW; T.aRz = -0.06;
      T.aL = -1.32 * drawW - recoil * 0.16 + (1 - drawW) * -0.80;
      T.eL = -0.34 * drawW + (1 - drawW) * -0.84;
      T.aLy = 0.48 * drawW;
      T.headX = -0.02 - recoil * 0.06;
    } else if (p === "melee_slash" || p === "melee_combo") {
      const isCombo = p === "melee_combo";
      const dur = isCombo ? 0.88 : 0.68;
      const q = clamp01(k / dur);
      const dashIn = easeOutCubic(clamp01(q / 0.26));
      const dashOut = 1 - ease(clamp01((q - 0.66) / 0.34));
      const lunge = dashIn * dashOut;
      const runStride = q < 0.26 ? Math.sin((q / 0.26) * Math.PI * 2) : q > 0.66 ? Math.sin(((q - 0.66) / 0.34) * Math.PI * 2) * 0.7 : 0;
      let swingPhase = 0;
      if (isCombo) {
        if (q >= 0.20 && q < 0.44) swingPhase = (q - 0.20) / 0.24;
        else if (q >= 0.44 && q < 0.72) swingPhase = 1 - (q - 0.44) / 0.28;
        else if (q < 0.20) swingPhase = -ease(q / 0.20) * 0.6;
      } else {
        if (q < 0.26) swingPhase = -ease(q / 0.26) * 0.75;
        else if (q < 0.50) swingPhase = -0.75 + 1.75 * easeOutCubic((q - 0.26) / 0.24);
        else swingPhase = 1 - ease((q - 0.50) / 0.50);
      }
      T.dx = lunge * 0.92;
      T.bodyY = -0.055 * lunge + Math.abs(runStride) * 0.045;
      T.lean = 0.24 * lunge + Math.max(0, swingPhase) * 0.14;
      T.twist = swingPhase < 0 ? -0.58 * Math.abs(swingPhase) : 0.72 * swingPhase;
      T.aR = -1.65 - swingPhase * -1.05 + (swingPhase < 0 ? swingPhase * 0.95 : 0);
      T.aRz = -0.35 + swingPhase * 0.68;
      T.aRy = swingPhase * 0.48;
      T.eR = -0.85 + Math.max(0, swingPhase) * 0.65;
      T.aL = -0.95 + Math.max(0, swingPhase) * 0.45;
      T.eL = -1.35; T.aLz = 0.22;
      T.lL = 0.42 * lunge + runStride * 0.48;
      T.lR = -0.36 * lunge - runStride * 0.48;
      T.kL = 0.36 * lunge + Math.max(0, -runStride) * 0.4;
      T.kR = 0.32 * lunge + Math.max(0, runStride) * 0.4;
      T.headX = -0.06 * lunge;
    } else if (p === "idle") {
      const breath = Math.sin(t * 1.85) * 0.65 + Math.sin(t * 0.72) * 0.35;
      const wv = Math.sin(t * 0.54);
      const glance = Math.sin(t * 0.42) * 0.16 + Math.sin(t * 1.09) * 0.045;
      T.bodyY = breath * 0.009;
      T.bodyX = wv * 0.015;
      T.roll = wv * 0.022;
      T.twist = wv * 0.05;
      T.headX = breath * 0.022;
      T.headY = glance;
      T.lL = 0.04 * wv; T.lR = -0.05 * wv;
      T.kL = 0.05 + Math.max(0, wv) * 0.08; T.kR = 0.05 + Math.max(0, -wv) * 0.08;
      if (stanceMode === "hips" && !look.melee && !look.weapon) {
        T.aL = 0.22; T.aR = 0.07 - breath * 0.025;
        T.aLz = 0.42; T.aRz = -0.10;
        T.eL = -1.05; T.eR = -0.24;
      } else if (stanceMode === "crossed" && !look.melee && !look.weapon) {
        T.aL = -0.68; T.aR = -0.68;
        T.aLz = -0.32; T.aRz = 0.32;
        T.eL = -1.45; T.eR = -1.45;
      } else if (stanceMode === "peace" && !look.melee && !look.weapon) {
        const pulse = Math.max(0, Math.sin(t * 0.45));
        T.aL = 0.06 + breath * 0.025;
        T.aR = pulse > 0.3 ? -0.95 : 0.06 - breath * 0.025;
        T.eR = pulse > 0.3 ? -1.45 : -0.22;
        T.aRz = pulse > 0.3 ? -0.22 : -0.08;
      } else {
        T.aL = 0.06 + breath * 0.028; T.aR = 0.06 - breath * 0.028;
        T.eL = -0.24; T.eR = -0.24;
      }
    } else if (p === "win") {
      const s = Math.sin(t * 9);
      T.aL = T.aR = -2.65 + s * 0.15; T.eL = T.eR = -0.2;
      T.bodyY = Math.abs(Math.sin(t * 5)) * 0.09; T.headX = -0.18;
    } else if (p === "jab" || p === "punch" || p === "combo") {
      const n = p === "combo" ? 3 : 1;
      const dur = p === "combo" ? 1.0 : p === "punch" ? 0.45 : 0.35;
      const q = clamp01(k / dur);
      const sub = Math.min(0.999, (q * n) % 1);
      const strikeW = strike(sub);
      const right = p === "combo" ? Math.floor(q * n) % 2 === 0 : p === "punch";
      T.aL = T.aR = -1.1; T.eL = T.eR = -1.6;
      if (q < 1) {
        if (right) {
          T.aR = -1.1 - 0.45 * strikeW; T.eR = -1.6 + 1.55 * Math.max(0, strikeW);
        } else {
          T.aL = -1.1 - 0.45 * strikeW; T.eL = -1.6 + 1.55 * Math.max(0, strikeW);
        }
        T.twist = (right ? -1 : 1) * 0.35 * strikeW;
        T.lean = 0.12 * Math.max(0, strikeW);
        T.dx = 0.22 * Math.max(0, strikeW) * (p === "punch" ? 1.4 : 1);
      }
      T.kL = T.kR = 0.22; T.lL = 0.18; T.lR = -0.14;
    } else if (p === "kick") {
      const q = clamp01(k / 0.55), strikeW = strike(q);
      T.lR = -1.45 * Math.max(0, strikeW);
      T.kR = 0.85 - 0.85 * Math.max(0, strikeW);
      T.kL = 0.28; T.lean = -0.24 * Math.max(0, strikeW);
      T.aL = T.aR = -0.9; T.eL = T.eR = -1.4;
      T.dx = 0.1 * Math.max(0, strikeW);
    } else if (p === "block") {
      const wb = Math.sin(clamp01(k / 0.44) * Math.PI);
      T.aL = T.aR = -1.48; T.eL = T.eR = -2.05;
      T.aLy = 0.32; T.aRy = -0.32;
      T.lean = -0.10 - 0.08 * wb; T.dx = -0.14 * wb;
      T.bodyY = -0.05; T.kL = T.kR = 0.38; T.headX = 0.16;
    } else if (p === "dodge") {
      const wd = Math.sin(clamp01(k / 0.48) * Math.PI);
      T.lean = -0.32 * wd; T.dx = -0.26 * wd; T.dz = -0.28 * wd;
      T.bodyY = -0.14 * wd; T.twist = 0.42 * wd;
      T.kL = T.kR = 0.58 * wd; T.aL = T.aR = -1.05; T.eL = T.eR = -1.55;
    } else if (p === "hit") {
      const wh = Math.sin(clamp01(k / 0.40) * Math.PI);
      T.lean = -0.44 * wh; T.dx = -0.26 * wh; T.twist = -0.28 * wh;
      T.aL = T.aR = 0.55 * wh; T.headX = -0.44 * wh; T.kL = T.kR = 0.22 * wh;
    } else if (p === "down") {
      const q = ease(clamp01(k / 0.58));
      T.rot = (-q * Math.PI) / 2; T.bodyY = -0.05 * q;
      T.dx = -0.34 * q; T.aL = T.aR = -0.6 * q; T.kL = 0.35 * q;
    }

    if (!cur.current) cur.current = { ...T };
    const C = cur.current;
    const dampRate = p === "walk" || p === "idle" || p === "sleep" ? 11 : p === "combat_idle" ? 14 : 22;
    const f = 1 - Math.exp(-Math.min(0.08, delta || 0.016) * dampRate);
    for (let i = 0; i < JOINTS.length; i++) {
      const j = JOINTS[i];
      C[j] += (T[j] - C[j]) * f;
    }
    R.position.set(position[0] + C.dx * facing, position[1], position[2] + C.dz);
    R.rotation.set(0, facing > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    const B = body.current;
    if (B) {
      B.position.set(C.bodyX || 0, C.bodyY, 0);
      B.rotation.set(p === "down" || p === "sleep" ? C.rot : C.lean, 0, p === "down" || p === "sleep" ? 0 : C.roll || 0);
    }
    if (chest.current) chest.current.rotation.y = C.twist;
    if (head.current) head.current.rotation.set(C.headX, (C.headY || 0) - C.twist * 0.45, -(C.roll || 0) * 0.45);
    if (armL.current) armL.current.rotation.set(C.aL, C.aLy, C.aLz ?? 0.08);
    if (armR.current) armR.current.rotation.set(C.aR, C.aRy, C.aRz ?? -0.08);
    if (elbL.current) elbL.current.rotation.x = C.eL;
    if (elbR.current) elbR.current.rotation.x = C.eR;
    if (legL.current) legL.current.rotation.x = C.lL;
    if (legR.current) legR.current.rotation.x = C.lR;
    if (kneeL.current) kneeL.current.rotation.x = C.kL;
    if (kneeR.current) kneeR.current.rotation.x = C.kR;
  });

  const armorC = look.armor ? darken(look.armor === true ? "#4b5320" : look.armor, 0.9) : null;
  const sleeve = look.armor ? armorC : top;
  const hatC = look.hat ? (typeof look.hat === "object" ? look.hat.color : look.hat === true ? "#374151" : look.hat) : null;
  const hatM = look.hat && typeof look.hat === "object" ? look.hat.model : "cap";
  const isOpenHawaiian = look.topStyle === "open_hawaiian";
  const isClosedHawaiian = look.topStyle === "closed_hawaiian";
  const isHawaiian = Boolean(look.hawaiian || isOpenHawaiian || isClosedHawaiian);
  const isHoodie = Boolean(look.hood || look.topStyle === "hoodie");
  const isOpenFront = Boolean(look.openFront || isOpenHawaiian || isHoodie || look.jacket);
  const hasSkullTee = Boolean(look.skullTee || isOpenHawaiian || isHoodie || look.topStyle === "skull_tee");
  const jacketOrHood = Boolean(isHoodie || (look.jacket && !isOpenHawaiian));
  const topSurface = isHoodie
    ? "hoodie"
    : isHawaiian
      ? "hawaiian"
      : look.pattern === "kente"
        ? "kente"
        : String(look.outerwearStyle || "").includes("biker") || String(look.outerwearStyle || "").includes("leather")
          ? "leather"
          : look.jacket
            ? "tactical"
            : "cotton";
  const topM = clothMat(top, topSurface, true);
  const topTrimM = clothMat(darken(top, 0.80), topSurface, false);
  const pelvisM = clothMat(bottom, look.casualShorts ? "cotton" : look.bottomStyle || "denim", true);
  const goldM = metalMat(PAL.gold, 0.22, 0.94);
  const silverM = metalMat("#e4e4e7", 0.20, 0.94);
  const beltM = leatherMat("#18181b");
  const fSpec = FACE_SPEC[look.face] || FACE_SPEC.oval;
  const torsoGeo = female ? G.torsoFemale : G.torsoMale;
  const pelvisGeo = female ? G.pelvisFemale : G.pelvisMale;
  const finalScale =
    typeof scale === "number"
      ? [scale * (0.98 + 0.05 * hScale), scale * hScale, scale * (0.98 + 0.05 * hScale)]
      : scale;
  const frontZ = (female ? 0.118 : 0.106) * tZ;

  const idleMeleeKind = look.melee
    ? look.melee.model === "knuckles"
      ? "knuckles"
      : look.melee.model === "baton"
        ? "baton"
        : look.melee.model === "knife"
          ? "knife"
          : "machete"
    : look.weapon === "blade"
      ? "knife"
      : look.weapon
        ? "machete"
        : null;

  return (
    <group ref={root} position={position} scale={finalScale}>
      <group ref={body}>
        <PersonLeg
          r={legL}
          kr={kneeL}
          sx={-1}
          hipW={hipW}
          female={female}
          legScale={b.leg}
          bottom={bottom}
          bottomStyle={look.bottomStyle}
          skin={skin}
          shoes={shoes}
          shorts={look.shorts}
          casualShorts={look.casualShorts}
          cargoShorts={look.cargoShorts}
          shoeStyle={look.shoeStyle}
        />
        <PersonLeg
          r={legR}
          kr={kneeR}
          sx={1}
          hipW={hipW}
          female={female}
          legScale={b.leg}
          bottom={bottom}
          bottomStyle={look.bottomStyle}
          skin={skin}
          shoes={shoes}
          shorts={look.shorts}
          casualShorts={look.casualShorts}
          cargoShorts={look.cargoShorts}
          shoeStyle={look.shoeStyle}
        />
        <MV g={pelvisGeo} m={pelvisM} s={[hipW, 1, tZ * (0.92 + 0.08 * b.belly)]} />
        {look.casualShorts ? (
          <group>
            <M g={G.box} m={clothMat(darken(bottom, 0.80), "cotton", false)} p={[0, 1.015, 0]} s={[(female ? 0.22 : 0.25) * hipW, 0.032, 0.165 * tZ]} />
            <M g={G.box} c="#f4f4f5" srf="cotton" p={[-0.014, 0.972, (female ? 0.085 : 0.086) * tZ]} r={[0, 0, -0.14]} s={[0.008, 0.072, 0.008]} />
            <M g={G.box} c="#f4f4f5" srf="cotton" p={[0.014, 0.972, (female ? 0.085 : 0.086) * tZ]} r={[0, 0, 0.14]} s={[0.008, 0.072, 0.008]} />
          </group>
        ) : (
          <group>
            <M g={G.box} m={beltM} p={[0, 1.015, 0]} s={[(female ? 0.22 : 0.25) * hipW, 0.032, 0.165 * tZ]} />
            <M g={G.box} m={goldM} p={[0, 1.015, (female ? 0.085 : 0.086) * tZ]} s={[0.044, 0.038, 0.014]} />
            <M g={G.box} m={beltM} p={[0, 1.015, (female ? 0.088 : 0.089) * tZ]} s={[0.022, 0.020, 0.015]} />
            {[-0.085, 0.085].map((lx, idx) => (
              <M key={`bl_${idx}`} g={G.box} m={clothMat(darken(bottom, 0.78), "denim", false)} p={[lx * hipW, 1.015, 0.082 * tZ]} s={[0.014, 0.042, 0.016]} />
            ))}
          </group>
        )}
        {look.secondary && activeSlot !== "secondary" && (
          <HolsteredSidearm secondary={look.secondary} hipW={hipW} />
        )}
        <group ref={chest} position={[0, 1.03, 0]}>
          <MV g={torsoGeo} m={topM} s={[w * (0.94 + 0.06 * b.belly), 1, tZ * (0.88 + 0.18 * b.belly)]} />
          <M g={G.box} m={topTrimM} p={[0, 0.028, 0.004]} s={[(female ? 0.23 : 0.27) * w, 0.036, 0.168 * tZ]} />
          {isHawaiian ? (
            <group>
              <M g={G.box} m={topTrimM} p={[-0.062 * w, 0.468, 0.062 * tZ]} r={[0.25, 0.18, 0.48]} s={[0.048, 0.078, 0.016]} />
              <M g={G.box} m={topTrimM} p={[0.062 * w, 0.468, 0.062 * tZ]} r={[0.25, -0.18, -0.48]} s={[0.048, 0.078, 0.016]} />
              <M g={G.box} m={skinMat(skin, false)} p={[0, 0.478, 0.056 * tZ]} r={[0.2, 0, 0]} s={[0.054, 0.052, 0.020]} />
            </group>
          ) : female ? (
            <group>
              <M g={G.collarRing} m={topTrimM} p={[0, 0.486, 0.004]} s={[0.98 * w, 1.02 * tZ, 1.15]} />
            </group>
          ) : (
            <group>
              <M g={G.collarRing} m={topTrimM} p={[0, 0.486, 0.004]} s={[1.10 * w, 1.05 * tZ, 1.25]} />
            </group>
          )}
          {isOpenFront && (
            <>
              <M g={G.box} m={clothMat(look.under || "#18181b", "cotton", false)} p={[0, 0.23, frontZ + 0.006]} s={[0.092 * w, 0.40, 0.022]} />
              <M g={G.box} m={topTrimM} p={[-0.050 * w, 0.23, frontZ + 0.010]} s={[0.014, 0.39, 0.018]} />
              <M g={G.box} m={topTrimM} p={[0.050 * w, 0.23, frontZ + 0.010]} s={[0.014, 0.39, 0.018]} />
              {isHoodie && (
                <>
                  <M g={G.box} c="#f4f4f5" srf="cotton" p={[-0.036 * w, 0.36, frontZ + 0.018]} s={[0.007, 0.12, 0.007]} />
                  <M g={G.box} c="#f4f4f5" srf="cotton" p={[0.036 * w, 0.36, frontZ + 0.018]} s={[0.007, 0.12, 0.007]} />
                  <M g={G.box} m={clothMat(darken(top, 0.72), "hoodie", false)} p={[-0.088 * w, 0.12, frontZ + 0.004]} r={[0, 0, -0.22]} s={[0.016, 0.11, 0.014]} />
                  <M g={G.box} m={clothMat(darken(top, 0.72), "hoodie", false)} p={[0.088 * w, 0.12, frontZ + 0.004]} r={[0, 0, 0.22]} s={[0.016, 0.11, 0.014]} />
                </>
              )}
            </>
          )}
          {isClosedHawaiian && (
            <group>
              <M g={G.box} m={topTrimM} p={[0, 0.23, frontZ + 0.006]} s={[0.018, 0.38, 0.014]} />
              {[0.12, 0.22, 0.32].map((by, idx) => (
                <M key={`btn_${idx}`} g={G.knuckle} m={metalMat("#fef08a", 0.35, 0.55)} p={[0, by, frontZ + 0.013]} s={[0.9, 0.9, 0.6]} />
              ))}
            </group>
          )}
          {isHawaiian && (
            <group>
              {[
                [-0.088 * w, 0.33, frontZ + 0.008, "#facc15"],
                [0.088 * w, 0.28, frontZ + 0.008, "#fb923c"],
                [-0.084 * w, 0.15, frontZ + 0.006, "#84cc16"],
                [0.084 * w, 0.12, frontZ + 0.006, "#facc15"],
                [-0.075 * w, 0.30, -frontZ - 0.002, "#fb923c"],
                [0.075 * w, 0.18, -frontZ - 0.002, "#facc15"],
                ...(isClosedHawaiian ? [[-0.032 * w, 0.24, frontZ + 0.010, "#38bdf8"], [0.034 * w, 0.36, frontZ + 0.010, "#84cc16"]] : []),
              ].map(([fx, fy, fz, col], idx) => (
                <group key={`fl_${idx}`} position={[fx, fy, fz]}>
                  <M g={G.box} c={col} srf="hawaiian" s={[0.034, 0.013, 0.009]} />
                  <M g={G.box} c={col} srf="hawaiian" s={[0.013, 0.034, 0.009]} />
                  <M g={G.box} c="#ffffff" srf="hawaiian" p={[0, 0, fz >= 0 ? 0.003 : -0.003]} s={[0.011, 0.011, 0.009]} />
                </group>
              ))}
            </group>
          )}
          {hasSkullTee && (
            <group position={[0, 0.275, frontZ + (isOpenFront ? 0.018 : 0.010)]}>
              <M g={G.box} c="#f4f4f5" srf="cotton" p={[0, 0.044, 0]} s={[0.062, 0.054, 0.007]} />
              <M g={G.box} c="#f4f4f5" srf="cotton" p={[0, 0.008, 0]} s={[0.038, 0.026, 0.007]} />
              <M g={G.box} c="#18181b" srf="cotton" p={[-0.015, 0.044, 0.003]} s={[0.015, 0.017, 0.007]} />
              <M g={G.box} c="#18181b" srf="cotton" p={[0.015, 0.044, 0.003]} s={[0.015, 0.017, 0.007]} />
              <M g={G.box} c="#18181b" srf="cotton" p={[0, 0.025, 0.003]} s={[0.009, 0.011, 0.007]} />
              <M g={G.box} c="#18181b" srf="cotton" p={[-0.008, 0.002, 0.003]} s={[0.005, 0.012, 0.007]} />
              <M g={G.box} c="#18181b" srf="cotton" p={[0.008, 0.002, 0.003]} s={[0.005, 0.012, 0.007]} />
              <M g={G.box} c="#e4e4e7" srf="cotton" p={[0, -0.044, 0]} r={[0, 0, 0.62]} s={[0.078, 0.012, 0.007]} />
              <M g={G.box} c="#e4e4e7" srf="cotton" p={[0, -0.044, 0]} r={[0, 0, -0.62]} s={[0.078, 0.012, 0.007]} />
            </group>
          )}
          {look.stripes && (
            <M g={G.box} m={clothMat(look.stripeColor || "#d4d4d8", "kente", false)} p={[0, 0.25, 0]} s={[(female ? 0.30 : 0.36) * w, 0.046, 0.22 * tZ]} />
          )}
          {isHoodie && (
            <M g={G.pad} m={clothMat(darken(top, 0.85), "hoodie", false)} p={[0, female ? 0.40 : 0.42, -0.095 * tZ]} s={[(female ? 1.42 : 1.65) * w, 0.70, 0.90]} />
          )}
          {armorC && (
            <MV g={torsoGeo} m={clothMat(armorC, "tactical", true)} p={[0, 0.05, 0]} s={[1.07 * w, 0.82, tZ * 1.12]} />
          )}
          {look.backpack && !look.primary && (
            <group position={[0, 0.24, -0.135 * tZ]}>
              <M g={G.box} m={clothMat("#3f4652", "tactical", false)} s={[0.19 * w, 0.27, 0.095]} />
              <M g={G.box} m={clothMat("#2d333d", "tactical", false)} p={[0, -0.045, -0.052]} s={[0.14 * w, 0.13, 0.036]} />
              <M g={G.box} m={leatherMat("#18181b")} p={[0, 0.15, 0]} s={[0.055 * w, 0.024, 0.024]} />
              <M g={G.box} m={clothMat("#1f242b", "tactical", false)} p={[-0.076 * w, 0.04, 0.115 * tZ]} s={[0.024, 0.28, 0.14 * tZ]} />
              <M g={G.box} m={clothMat("#1f242b", "tactical", false)} p={[0.076 * w, 0.04, 0.115 * tZ]} s={[0.024, 0.28, 0.14 * tZ]} />
            </group>
          )}
          {look.chain && (
            <group>
              <M g={G.chain} m={goldM} p={[0, female ? 0.39 : 0.40, (female ? 0.072 : 0.064) * tZ]} r={[1.22, 0, 0]} />
              <M g={G.chainInner} m={female ? goldM : silverM} p={[0, female ? 0.43 : 0.44, (female ? 0.066 : 0.058) * tZ]} r={[1.28, 0, 0]} />
            </group>
          )}
          {look.primary && activeSlot !== "primary" && (
            <SlungBackWeapon primary={look.primary} tZ={tZ} />
          )}
          <PersonArm
            r={armL}
            er={elbL}
            sx={-1}
            w={w}
            female={female}
            armScale={b.arm}
            sleeve={sleeve}
            top={top}
            topSurface={topSurface}
            skin={skin}
            jacketOrHood={jacketOrHood}
            armorC={armorC}
            isHawaiian={isHawaiian}
            handPose={leftHandPose}
          />
          <PersonArm
            r={armR}
            er={elbR}
            sx={1}
            w={w}
            female={female}
            armScale={b.arm}
            sleeve={sleeve}
            top={top}
            topSurface={topSurface}
            skin={skin}
            jacketOrHood={jacketOrHood}
            armorC={armorC}
            isHawaiian={isHawaiian}
            handPose={rightHandPose}
          >
            {activeSlot ? (
              <HeldCombatWeapon slot={activeSlot} kind={activeWeaponKind} color={activeWeaponColor} />
            ) : idleMeleeKind ? (
              <HeldCombatWeapon slot="melee" kind={idleMeleeKind} color={look.melee?.color} />
            ) : null}
          </PersonArm>
          <MV g={female ? G.neckFemale : G.neckMale} m={skinMat(skin, true)} s={[0.96 + 0.04 * w, 1, 0.96 + 0.04 * tZ]} />
          <group ref={head} position={[0, 0.575, 0.024]}>
            <CharacterFace
              skin={skin}
              hair={hairColor}
              face={look.face}
              nose={look.nose}
              brows={look.brows}
              ears={look.ears}
              marks={look.marks}
              glasses={glassesStyle}
              female={female}
              chain={look.chain}
            />
            <CharacterBeard beard={beardStyle} hair={hairColor} skin={skin} faceSpec={fSpec} />
            <group scale={[Math.max(0.92, fSpec.sx * (female ? 0.94 : 1.01)), Math.max(0.98, fSpec.sy), Math.max(0.92, fSpec.sz * (female ? 0.96 : 1.0))]}>
              <CharacterHair style={hairStyle} hair={hairColor} hatC={hatC} hatM={hatM} female={female} />
            </group>
            {hatC && (
              <group scale={[Math.max(0.96, fSpec.sx * (female ? 0.94 : 1.01)), Math.max(1.0, fSpec.sy), Math.max(0.96, fSpec.sz * (female ? 0.96 : 1.0))]}>
                {hatM === "beanie" ? (
                  <>
                    <MV g={G.capDome} m={clothMat(hatC, "hoodie", true)} p={[0, 0.004, 0]} s={[1.02, 1.04, 1.02]} />
                    <M g={G.beanieCuff} m={clothMat(darken(hatC, 0.82), "hoodie", false)} p={[0, 0.205, -0.004]} r={[-0.10, 0, 0]} />
                  </>
                ) : hatM === "kufi" ? (
                  <>
                    <M g={G.kufiBody} m={clothMat(hatC, "kente", false)} p={[0, 0.268, -0.004]} />
                    <M g={G.kufiTrim} m={goldM} p={[0, 0.232, -0.004]} />
                  </>
                ) : hatM === "fedora" ? (
                  <>
                    <M g={G.fedoraBrim} m={clothMat(hatC, "hoodie", false)} p={[0, 0.216, 0.004]} r={[0.06, 0, 0]} />
                    <M g={G.fedoraCrown} m={clothMat(hatC, "hoodie", false)} p={[0, 0.266, 0.0]} r={[0.04, 0, 0]} />
                    <M g={G.fedoraBand} m={clothMat("#991b1b", "cotton", false)} p={[0, 0.228, 0.002]} r={[0.05, 0, 0]} />
                  </>
                ) : (
                  <>
                    <MV g={G.capDome} m={clothMat(hatC, "denim", true)} p={[0, 0.006, 0]} s={[1.04, 1.05, 1.04]} />
                    <M g={G.box} m={clothMat(darken(hatC, 0.72), "denim", false)} p={[0, 0.205, 0.095]} s={[0.056, 0.032, 0.012]} />
                    <M g={G.box} m={hairMat(hairColor, false, false)} p={[0, 0.196, 0.098]} s={[0.044, 0.022, 0.012]} />
                    <M g={G.capVisor} m={clothMat(darken(hatC, 0.78), "denim", false)} p={[0.018, 0.204, -0.104]} r={[-0.22, 0.18, 0]} />
                    <M g={G.knuckle} m={clothMat(darken(hatC, 0.65), "denim", false)} p={[0, 0.305, -0.008]} s={[1.6, 1.1, 1.6]} />
                  </>
                )}
              </group>
            )}
          </group>
        </group>
      </group>
    </group>
  );
}
