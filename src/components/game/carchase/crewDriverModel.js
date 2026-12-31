import * as THREE from "three";
import {BUILD_SPEC, FACE_SPEC, G, HEIGHT_SCALE, blendHex, darken, getBeardGeo, getHeadGeo, glassMat, mat, resolveCharacterLook, voxelLook,} from "../../three/characterMesh";
function buildLookForDriver(driver, player, config) {
  if (driver?.isBoss) {return resolveCharacterLook({ boss: true, player, config });}
  if (driver?.sourceCrew) {return resolveCharacterLook({crew: driver.sourceCrew, player, config,});}
  const app = driver?.appearance || {};
  const rawLook = {
    gender: app.gender || "male",
    skin: app.skin || "#5a3825",
    hair: app.hairStyle || (app.gender === "female" ? "ponytail" : "fade"),
    hair_color: "#151518",
    build: app.gender === "female" ? "slim" : "regular",
    height: "average",
    face: "oval",
    nose: "broad",
    glasses: app.glasses || (app.headwear === "shades" ? "gold_aviators" : "none"),
    beard: app.gender === "female" ? "none" : "stubble",
    outfit: {top: app.jacketColor || "#1f2937", bottom: app.bottomColor || "#18181b", shoes: "#18181b", top_style: "jacket", bottom_style: "pants", pattern: "plain",},
  };
  const gear = {};
  if (app.headwear === "cap" || app.headwear === "fedora") {gear.hat = {model: app.headwear, color: app.accentColor || "#f59e0b",};}
  return {gender: rawLook.gender, vLook: voxelLook(rawLook, gear),};
}
function addPart(parent, geo, material, p, r, s) {
  const m = new THREE.Mesh(geo, material);
  if (p) m.position.set(p[0], p[1], p[2]);
  if (r) m.rotation.set(r[0], r[1], r[2]);
  if (s) m.scale.set(s[0], s[1], s[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  m.userData.sharedGeometry = true;
  m.userData.sharedMaterial = true;
  parent.add(m);
  return m;
}
export function buildCrewDriver3D(driver, player = null, config = null, scale = 1.05) {
  const { vLook } = buildLookForDriver(driver, player, config);
  const female = Boolean(vLook.female);
  const bSpec = BUILD_SPEC[vLook.build] || BUILD_SPEC.regular;
  const fSpec = FACE_SPEC[vLook.face] || FACE_SPEC.oval;
  const hScale = HEIGHT_SCALE[vLook.height] || 1.0;
  const skin = vLook.skin || "#5c3a21";
  const top = vLook.top || "#1f2937";
  const bottom = vLook.bottom || "#18181b";
  const shoes = vLook.shoes || "#18181b";
  const hair = vLook.hair || "#111111";
  const accent = driver?.appearance?.accentColor || "#f59e0b";
  const jacketDark = darken(top, 0.72);
  const sleeveCol = vLook.jacket || vLook.hood ? top : blendHex(top, "#ffffff", 0.06);
  const root = new THREE.Group();
  const rig = new THREE.Group();
  rig.rotation.y = Math.PI;
  rig.scale.setScalar(scale * hScale);
  root.add(rig);
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.92;
  rig.add(upperBody);
  addPart(rig, female ? G.pelvisFemale : G.pelvisMale, mat(bottom, true), [0, 0.91, 0], null, [bSpec.w, 1, bSpec.torsoZ]);
  addPart(upperBody, female ? G.torsoFemale : G.torsoMale, mat(top, true), [0, 0, 0], null, [bSpec.w, 1, bSpec.torsoZ]);
  addPart(upperBody, G.box, mat(accent, false), [0, 0.36, 0.085 * bSpec.torsoZ], null, [0.095 * bSpec.w, 0.24, 0.03]);
  addPart(upperBody, G.box, mat(jacketDark, false), [0, 0.04, 0], null, [0.34 * bSpec.w, 0.05, 0.22 * bSpec.torsoZ]);
  if (vLook.chain) {addPart(upperBody, G.chain, mat("#f59e0b", false), [0, 0.38, 0.05], [Math.PI * 0.44, 0, 0], [1, 1, 1]);}
  addPart(upperBody, female ? G.neckFemale : G.neckMale, mat(skin, true), [0, 0.45, 0]);
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.52, 0);
  upperBody.add(headGroup);
  const headGeo = getHeadGeo(vLook.face || "oval", vLook.nose || "broad", female);
  addPart(headGroup, headGeo, mat(skin, true), [0, 0, 0], null, [fSpec.sx, fSpec.sy, fSpec.sz]);
  addPart(headGroup, G.earL, mat(skin, true), [-0.095 * fSpec.sx, 0.125, -0.004]);
  addPart(headGroup, G.earR, mat(skin, true), [0.095 * fSpec.sx, 0.125, -0.004]);
  addPart(headGroup, G.box, mat("#111111", false), [-0.034, 0.148, 0.088 * fSpec.sz], null, [0.022, 0.015, 0.01]);
  addPart(headGroup, G.box, mat("#111111", false), [0.034, 0.148, 0.088 * fSpec.sz], null, [0.022, 0.015, 0.01]);
  if (vLook.shades || (vLook.glasses && vLook.glasses !== "none")) {
    addPart(headGroup, G.box, glassMat("#0b1220", 0.78), [-0.036, 0.148, 0.104 * fSpec.sz], null, [0.056, 0.032, 0.014]);
    addPart(headGroup, G.box, glassMat("#0b1220", 0.78), [0.036, 0.148, 0.104 * fSpec.sz], null, [0.056, 0.032, 0.014]);
    addPart(headGroup, G.box, mat("#f59e0b", false), [0, 0.152, 0.105 * fSpec.sz], null, [0.132, 0.008, 0.012]);
  }
  if (!female && vLook.beard && vLook.beard !== "none") {
    const bGeo = getBeardGeo(vLook.beard === "stubble" ? "full" : vLook.beard, fSpec.jawW);
    addPart(headGroup, bGeo, mat(hair, true), [0, 0, 0], null, [fSpec.sx, fSpec.sy, fSpec.sz]);
  }
  const hatModel = vLook.hat?.model || driver?.appearance?.headwear;
  const hatCol = vLook.hat?.color || accent;
  if (hatModel === "fedora") {
    addPart(headGroup, G.fedoraBrim, mat(darken(hatCol, 0.45), false), [0, 0.228, 0.005], [-0.05, 0, 0]);
    addPart(headGroup, G.fedoraCrown, mat(darken(hatCol, 0.55), false), [0, 0.275, 0.004], [-0.05, 0, 0]);
    addPart(headGroup, G.fedoraBand, mat(accent, false), [0, 0.242, 0.004], [-0.05, 0, 0]);
  } else if (hatModel === "cap") {
    addPart(headGroup, G.capDome, mat(hatCol, true), [0, 0.215, 0], null, [1.05, 1.05, 1.05]);
    addPart(headGroup, G.box, mat(darken(hatCol, 0.72), false), [0, 0.205, 0.105], [0.08, 0, 0], [0.15, 0.018, 0.11]);
  } else if (!vLook.bald) {
    const style = vLook.hairStyle || "fade";
    if (style === "afro") {addPart(headGroup, G.afro, mat(hair, false), [0, 0.24, -0.01], null, [1.18, 1.08, 1.18]);} else {
      addPart(headGroup, style === "fade" ? G.hairFade : G.hairCrop, mat(hair, true));
      if (style === "fade" && !female) {
        addPart(headGroup, G.highTopFade, mat(hair, false), [0, 0.295, 0.005], [-0.06, 0, 0]);
      } else if (style === "ponytail" || style === "braids" || style === "long") {addPart(headGroup, G.ponytail, mat(hair, false), [0, 0.19, -0.105], [0.28, 0, 0], [1.25, 1.2, 1.25]);} else if (style === "dreads") {for (let i = -2; i <= 2; i++) {addPart(headGroup, G.lock, mat(hair, false), [i * 0.036, 0.22, -0.085], [0.18, 0, i * 0.08]);}}
    }
  }
  const buildArm = (sx) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(sx * (female ? 0.156 : 0.222) * bSpec.w, female ? 0.39 : 0.404, 0.008);
    addPart(armGroup, female ? G.upperArmLongFemale : G.upperArmLongMale, mat(sleeveCol, true), [0, 0, 0], null, [bSpec.arm, 1, bSpec.arm]);
    addPart(armGroup, female ? G.forearmFemale : G.forearmMale, mat(top, true), [0, -0.272, 0], null, [bSpec.arm, 1, bSpec.arm]);
    const handGeo = sx < 0 ? (female ? G.handLFemale : G.handLMale) : (female ? G.handRFemale : G.handRMale);
    addPart(armGroup, handGeo, mat("#18181b", true), [0, -0.272, 0], null, [bSpec.arm, 1, bSpec.arm]);
    addPart(armGroup, G.box, mat(accent, false), [0, -0.49, 0.002], null, [0.068 * bSpec.arm, 0.024, 0.068 * bSpec.arm]);
    upperBody.add(armGroup);
    return armGroup;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const legsGroup = new THREE.Group();
  rig.add(legsGroup);
  const buildLeg = (sx) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(sx * (female ? 0.094 : 0.088) * bSpec.w, 0.91, 0);
    addPart(legGroup, female ? G.thighFullFemale : G.thighFullMale, mat(bottom, true), [0, 0, 0], null, [bSpec.leg, 1, bSpec.leg]);
    addPart(legGroup, female ? G.shinFemale : G.shinMale, mat(darken(bottom, 0.92), true), [0, -0.44, 0], null, [bSpec.leg, 1, bSpec.leg]);
    addPart(legGroup, female ? G.shoeUpperFemale : G.shoeUpperMale, mat(shoes, true), [0, -0.44, 0], null, [bSpec.leg, 1, 1]);
    addPart(legGroup, female ? G.shoeSoleFemale : G.shoeSoleMale, mat(darken(shoes, 0.45), true), [0, -0.44, 0], null, [bSpec.leg, 1, 1]);
    legsGroup.add(legGroup);
    return legGroup;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  return {
    root,
    rig,
    upperBody,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    legsGroup,
    vLook,
    setSeated(isSeated) {
      legsGroup.visible = !isSeated;
      if (isSeated) {
        upperBody.position.y = 0.22;
        upperBody.rotation.x = 0.08;
        leftArm.rotation.set(-1.15, 0, 0.14);
        rightArm.rotation.set(-1.15, 0, -0.14);
        headGroup.rotation.set(0, 0, 0);
      } else {
        upperBody.position.y = 0.92;
        upperBody.rotation.x = 0;
        leftArm.rotation.set(0, 0, 0);
        rightArm.rotation.set(0, 0, 0);
      }
    },
    animateRun(elapsed, moveRatio, steerBias = 0) {
      if (moveRatio > 0.08) {
        const freq = 13.5;
        const swing = Math.sin(elapsed * freq) * 0.85 * Math.min(1, moveRatio);
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.9;
        rightArm.rotation.x = swing * 0.9;
        upperBody.position.y = 0.92 + Math.abs(Math.sin(elapsed * freq)) * 0.08 * moveRatio;
        upperBody.rotation.x = 0.16 * moveRatio;
        headGroup.rotation.y = THREE.MathUtils.clamp(steerBias * 0.35, -0.35, 0.35);
      } else {
        const breathe = Math.sin(elapsed * 2.8) * 0.025;
        leftLeg.rotation.x *= 0.82;
        rightLeg.rotation.x *= 0.82;
        leftArm.rotation.x *= 0.82;
        rightArm.rotation.x *= 0.82;
        upperBody.position.y = 0.92 + breathe;
        upperBody.rotation.x *= 0.82;
      }
    },
    dispose() {
      // Geometries & materials from characterMesh.js are shared global caches — do not dispose them
    },
  };
}
