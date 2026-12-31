import * as THREE from "three";
export interface FarmTextureBundle {
  tilledSoil: THREE.CanvasTexture;
  corrugatedRoof: THREE.CanvasTexture;
  lateriteEarth: THREE.CanvasTexture;
  hillsideGrass: THREE.CanvasTexture;
  timberPlank: THREE.CanvasTexture;
  dirtyConcrete: THREE.CanvasTexture;
  cinderblockWall: THREE.CanvasTexture;
  sootBrick: THREE.CanvasTexture;
  contactBlob: THREE.CanvasTexture;
  dispose: () => void;
}
function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}
function makePrng(initialSeed: number) {let seed = initialSeed; return () => {seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646;};}
function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {tex.colorSpace = THREE.SRGBColorSpace;}
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}
function createTilledSoilTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#4b2e1d";
  ctx.fillRect(0, 0, 256, 256);
  const rows = 6;
  const band = 256 / rows;
  for (let i = 0; i < rows; i++) {
    const y0 = i * band;
    const grad = ctx.createLinearGradient(0, y0, 0, y0 + band);
    grad.addColorStop(0.0, "#2c1a0f");
    grad.addColorStop(0.28, "#5c3924");
    grad.addColorStop(0.55, "#6f472e");
    grad.addColorStop(0.84, "#422717");
    grad.addColorStop(1.0, "#26150c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, 256, band);
    ctx.fillStyle = "rgba(148, 102, 68, 0.24)";
    ctx.fillRect(0, y0 + band * 0.46, 256, 2.5);
  }
  const rand = makePrng(1337);
  for (let i = 0; i < 460; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1.2 + rand() * 2.6;
    ctx.fillStyle = rand() > 0.5 ? "rgba(138, 92, 58, 0.34)" : "rgba(28, 16, 10, 0.44)";
    ctx.fillRect(x, y, r, r * 0.85);
  }
  return finalizeTexture(canvas, 1, 1, true);
}
function createCorrugatedRoofTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#6e7170";
  ctx.fillRect(0, 0, 256, 256);
  const ribs = 22;
  const w = 256 / ribs;
  for (let i = 0; i < ribs; i++) {
    const x0 = i * w;
    const grad = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    grad.addColorStop(0.0, "#474a49");
    grad.addColorStop(0.35, "#838785");
    grad.addColorStop(0.55, "#949896");
    grad.addColorStop(0.85, "#5c5f5e");
    grad.addColorStop(1.0, "#3b3e3d");
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, w, 256);
  }
  ctx.fillStyle = "rgba(116, 62, 34, 0.36)";
  ctx.fillRect(0, 0, 128, 86);
  ctx.fillStyle = "rgba(92, 46, 24, 0.28)";
  ctx.fillRect(128, 168, 128, 88);
  ctx.fillStyle = "rgba(22, 20, 18, 0.62)";
  ctx.fillRect(0, 84, 256, 3.5);
  ctx.fillRect(0, 170, 256, 3.5);
  const rand = makePrng(4209);
  for (let i = 0; i < 110; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const rw = 5 + rand() * 28;
    const rh = 6 + rand() * 26;
    const pick = rand();
    ctx.fillStyle = pick > 0.55 ? "rgba(128, 56, 24, 0.42)" : pick > 0.25 ? "rgba(86, 38, 18, 0.36)" : "rgba(32, 28, 25, 0.32)";
    ctx.fillRect(x, y, rw, rh);
  }
  for (let i = 0; i < 40; i++) {
    const x = rand() * 256;
    ctx.fillStyle = rand() > 0.4 ? "rgba(72, 36, 18, 0.28)" : "rgba(25, 22, 20, 0.24)";
    ctx.fillRect(x, rand() * 60, 2 + rand() * 3, 80 + rand() * 140);
  }
  return finalizeTexture(canvas, 2, 1, true);
}
function createLateriteEarthTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#7a3b20";
  ctx.fillRect(0, 0, 256, 256);
  const rand = makePrng(9001);
  for (let i = 0; i < 65; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 14 + rand() * 44;
    ctx.fillStyle = i % 4 === 0 ? "rgba(148, 76, 42, 0.30)" : i % 4 === 1 ? "rgba(74, 34, 18, 0.38)" : i % 4 === 2 ? "rgba(48, 28, 18, 0.34)" : "rgba(118, 60, 32, 0.28)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(42, 22, 14, 0.26)";
  ctx.fillRect(0, 52, 256, 16);
  ctx.fillRect(0, 164, 256, 14);
  for (let i = 0; i < 680; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 1.1 + rand() * 2.8;
    const p = rand();
    ctx.fillStyle = p > 0.65 ? "rgba(176, 102, 62, 0.34)" : p > 0.25 ? "rgba(48, 24, 14, 0.42)" : "rgba(92, 86, 78, 0.36)";
    ctx.fillRect(x, y, s, s);
  }
  return finalizeTexture(canvas, 3, 3, true);
}
function createHillsideGrassTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#3f5327";
  ctx.fillRect(0, 0, 256, 256);
  const rand = makePrng(7711);
  for (let i = 0; i < 65; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 12 + rand() * 38;
    ctx.fillStyle = i % 4 === 0 ? "rgba(82, 106, 44, 0.34)" : i % 4 === 1 ? "rgba(42, 58, 24, 0.38)" : i % 4 === 2 ? "rgba(110, 82, 42, 0.32)" : "rgba(96, 62, 34, 0.24)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 620; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? "rgba(98, 124, 54, 0.34)" : "rgba(34, 46, 20, 0.40)";
    ctx.fillRect(x, y, 2, 4 + rand() * 5);
  }
  return finalizeTexture(canvas, 4, 4, true);
}
function createTimberPlankTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = "#6b482c";
  ctx.fillRect(0, 0, 128, 128);
  const planks = 4;
  const h = 128 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * h;
    ctx.fillStyle = i % 2 === 0 ? "#734e31" : "#5e3e26";
    ctx.fillRect(0, y, 128, h - 2);
    ctx.fillStyle = "#332012";
    ctx.fillRect(0, y + h - 2, 128, 2);
  }
  const rand = makePrng(3105);
  for (let i = 0; i < 42; i++) {ctx.fillStyle = rand() > 0.5 ? "rgba(32, 20, 12, 0.28)" : "rgba(96, 72, 48, 0.22)"; ctx.fillRect(rand() * 128, rand() * 128, 12 + rand() * 34, 2 + rand() * 4);}
  return finalizeTexture(canvas, 1, 1, true);
}
function createDirtyConcreteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#686258";
  ctx.fillRect(0, 0, 256, 256);
  const rand = makePrng(5519);
  for (let i = 0; i < 72; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 10 + rand() * 42;
    const p = rand();
    ctx.fillStyle = p > 0.72 ? "rgba(44, 40, 36, 0.34)" : p > 0.45 ? "rgba(122, 68, 38, 0.22)" : p > 0.2 ? "rgba(86, 84, 74, 0.28)" : "rgba(52, 58, 42, 0.22)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(28, 25, 22, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.stroke();
  ctx.strokeStyle = "rgba(24, 20, 18, 0.55)";
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 6; c++) {
    let cx = rand() * 256;
    let cy = rand() * 256;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rand() - 0.5) * 44;
      cy += (rand() - 0.5) * 44;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 600; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const sz = 1 + rand() * 2.2;
    ctx.fillStyle = rand() > 0.5 ? "rgba(146, 138, 126, 0.24)" : "rgba(32, 29, 26, 0.34)";
    ctx.fillRect(x, y, sz, sz);
  }
  return finalizeTexture(canvas, 3, 3, true);
}
function createCinderblockWallTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#6e6a61";
  ctx.fillRect(0, 0, 256, 256);
  const rand = makePrng(6421);
  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const shade = 92 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade - 8})`;
      ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }
  ctx.fillStyle = "rgba(34, 32, 28, 0.58)";
  for (let r = 0; r <= rows; r++) {ctx.fillRect(0, r * bh - 1, 256, 2.5);}
  const bottomGrad = ctx.createLinearGradient(0, 175, 0, 256);
  bottomGrad.addColorStop(0, "rgba(44, 48, 30, 0)");
  bottomGrad.addColorStop(0.55, "rgba(42, 48, 28, 0.42)");
  bottomGrad.addColorStop(1, "rgba(86, 44, 24, 0.58)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, 175, 256, 81);
  for (let i = 0; i < 24; i++) {
    const x = rand() * 256;
    ctx.fillStyle = rand() > 0.4 ? "rgba(96, 44, 20, 0.28)" : "rgba(28, 26, 22, 0.30)";
    ctx.fillRect(x, 0, 3 + rand() * 6, 35 + rand() * 115);
  }
  return finalizeTexture(canvas, 2, 1, true);
}
function createSootBrickTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#542c20";
  ctx.fillRect(0, 0, 256, 256);
  const rand = makePrng(8821);
  const rows = 10;
  const cols = 5;
  const bh = 256 / rows;
  const bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + off;
      const y = r * bh;
      const v = rand();
      ctx.fillStyle = v > 0.65 ? "#693626" : v > 0.3 ? "#53291d" : "#3e221a";
      ctx.fillRect(x + 2, y + 2, bw - 3, bh - 3);
    }
  }
  const sootGrad = ctx.createLinearGradient(0, 0, 0, 256);
  sootGrad.addColorStop(0, "rgba(18, 16, 15, 0.62)");
  sootGrad.addColorStop(0.5, "rgba(22, 18, 16, 0.28)");
  sootGrad.addColorStop(1, "rgba(28, 22, 18, 0.46)");
  ctx.fillStyle = sootGrad;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = "rgba(16, 14, 14, 0.35)";
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 8 + rand() * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, 2, 2, true);
}
function createContactBlobTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0.0, "rgba(12, 9, 7, 0.56)");
  grad.addColorStop(0.55, "rgba(12, 9, 7, 0.26)");
  grad.addColorStop(1.0, "rgba(12, 9, 7, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
export function createFarmTextureBundle(): FarmTextureBundle {
  const tilledSoil = createTilledSoilTexture();
  const corrugatedRoof = createCorrugatedRoofTexture();
  const lateriteEarth = createLateriteEarthTexture();
  const hillsideGrass = createHillsideGrassTexture();
  const timberPlank = createTimberPlankTexture();
  const dirtyConcrete = createDirtyConcreteTexture();
  const cinderblockWall = createCinderblockWallTexture();
  const sootBrick = createSootBrickTexture();
  const contactBlob = createContactBlobTexture();
  return {
    tilledSoil,
    corrugatedRoof,
    lateriteEarth,
    hillsideGrass,
    timberPlank,
    dirtyConcrete,
    cinderblockWall,
    sootBrick,
    contactBlob,
    dispose: () => {
      tilledSoil.dispose();
      corrugatedRoof.dispose();
      lateriteEarth.dispose();
      hillsideGrass.dispose();
      timberPlank.dispose();
      dirtyConcrete.dispose();
      cinderblockWall.dispose();
      sootBrick.dispose();
      contactBlob.dispose();
    },
  };
}
let _farmAudioCtx: AudioContext | null = null;
function getFarmAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!_farmAudioCtx) {try {_farmAudioCtx = new Ctor();} catch {return null;}}
  if (_farmAudioCtx.state === "suspended") {_farmAudioCtx.resume().catch(() => {});}
  return _farmAudioCtx;
}
export function playFarmChime(kind: "harvest" | "water" | "unlock" | "plant"): void {
  const ctx = getFarmAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes: Record<typeof kind, number[]> = {harvest: [523.25, 659.25, 783.99, 1046.5], unlock: [392.0, 523.25, 659.25], plant: [329.63, 440.0], water: [660.0, 880.0, 740.0],};
    const freqs = notes[kind];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "water" ? "sine" : "triangle";
      const t0 = now + i * (kind === "water" ? 0.055 : 0.065);
      const dur = kind === "harvest" ? 0.22 : 0.16;
      osc.frequency.setValueAtTime(freq, t0);
      if (kind === "water") {osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t0 + dur);}
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(kind === "harvest" ? 0.095 : 0.065, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  } catch {
    // Ignore audio context restrictions
  }
}
