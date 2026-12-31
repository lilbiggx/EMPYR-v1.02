export interface FarmPlotSlot {
  idx: number;
  terrace: 0 | 1 | 2;
  row: number;
  col: number;
  x: number;
  y: number;
  z: number;
}
export interface TerraceSpec {
  id: 0 | 1 | 2;
  label: string;
  y: number;
  zCenter: number;
  depth: number;
  width: number;
  xCenter: number;
}
export const PLOT_BED_W = 2.02;
export const PLOT_BED_H = 0.28;
export const PLOT_BED_D = 1.56;
export const TERRACES: TerraceSpec[] = [
  { id: 0, label: "Lower Terrace", y: 0.0, zCenter: 4.85, depth: 4.8, width: 16.4, xCenter: 0.2 },
  { id: 1, label: "Mid Terrace", y: 1.05, zCenter: 0.2, depth: 4.6, width: 16.4, xCenter: 0.2 },
  { id: 2, label: "Upper Ridge", y: 2.1, zCenter: -4.4, depth: 4.6, width: 16.4, xCenter: 0.2 },
];
const PLOT_COLS_X = [-4.45, -2.15, 0.15, 2.45];
const TERRACE_ROW_Z: [number, number][] = [
  [5.75, 3.9],   // Terrace 0 (Plots 0..7)
  [1.1, -0.75],  // Terrace 1 (Plots 8..15)
  [-3.5, -5.35], // Terrace 2 (Plots 16..23)
];
export const FARM_PLOT_SLOTS: FarmPlotSlot[] = (() => {
  const slots: FarmPlotSlot[] = [];
  let idx = 0;
  for (let t = 0; t < 3; t++) {
    const terraceY = TERRACES[t].y;
    const [zFront, zBack] = TERRACE_ROW_Z[t];
    const rowZs = [zFront, zBack];
    for (let r = 0; r < 2; r++) {for (let c = 0; c < 4; c++) {slots.push({idx, terrace: t as 0 | 1 | 2, row: r, col: c, x: PLOT_COLS_X[c], y: terraceY, z: rowZs[r],}); idx += 1;}}
  }
  return slots;
})();
export const CROP_OFFSETS: readonly [number, number][] = [[-0.54, -0.32], [0.0, -0.32], [0.54, -0.32], [-0.54, 0.32], [0.0, 0.32], [0.54, 0.32],];
export const BARN_POS: [number, number, number] = [6.15, 1.05, -0.25];
export const GREENHOUSE_POS: [number, number, number] = [6.15, 2.1, -4.4];
export const WATER_TOWER_POS: [number, number, number] = [-6.6, 2.1, -4.5];
export const WATCHTOWER_POS: [number, number, number] = [-6.65, 1.05, 0.45];
export const PICKUP_POS: [number, number, number] = [6.15, 0.0, 4.95];
export const PICKUP_ROT_Y = -0.45;
export const DIORAMA_CENTER: [number, number, number] = [0.25, 1.05, 0.35];
export const DEFAULT_ISO_PITCH = (35.264 * Math.PI) / 180;
export const DEFAULT_ISO_YAW = Math.PI / 4;
export const DEFAULT_CAM_DIST = 23.0;
export const PALM_SPOTS: { pos: [number, number, number]; scale: number; rotY: number; phase: number }[] = [
  { pos: [-7.6, 2.1, -6.1], scale: 1.05, rotY: 0.4, phase: 0.2 },
  { pos: [-4.6, 2.1, -6.35], scale: 0.92, rotY: 1.7, phase: 1.1 },
  { pos: [0.2, 2.1, -6.4], scale: 0.96, rotY: 2.8, phase: 1.6 },
  { pos: [4.2, 2.1, -6.35], scale: 0.98, rotY: 2.1, phase: 2.2 },
  { pos: [7.65, 2.1, -5.9], scale: 1.08, rotY: 0.9, phase: 2.9 },
  { pos: [-7.7, 1.05, -1.6], scale: 0.88, rotY: 4.1, phase: 0.8 },
];
export const FENCE_POSTS: [number, number, number][] = (() => {
  const posts: [number, number, number][] = [];
  for (let x = -7.6; x <= 4.1; x += 1.65) {posts.push([x, 0.0, 7.0]);}
  for (let x = -7.6; x <= 7.8; x += 1.7) {posts.push([x, 2.1, -6.5]);}
  posts.push([-7.75, 0.0, 5.4], [-7.75, 0.0, 3.7], [-7.75, 1.05, 1.9], [-7.75, 1.05, 0.1], [-7.75, 1.05, -1.6], [-7.75, 2.1, -3.3], [-7.75, 2.1, -5.0]);
  posts.push([8.15, 0.0, 3.2], [8.15, 1.05, 1.4], [8.15, 1.05, -0.4], [8.15, 1.05, -1.9], [8.15, 2.1, -3.3], [8.15, 2.1, -5.0]);
  return posts;
})();
export function getTerraceElevationAtZ(z: number): number {
  if (z <= -2.05) return 2.1;
  if (z <= 2.45) return 1.05;
  return 0.0;
}
export interface FarmhandLook {
  skin: string;
  top: string;
  bottom: string;
  shoes: string;
  hairStyle: string;
  hat: { model: string; color: string } | null;
  shoeStyle: string;
  build: string;
  height: string;
  female?: boolean;
}
export const FARMHAND_LOOKS: FarmhandLook[] = [
  {skin: "#7a492e", top: "#16a34a", bottom: "#3f3f46", shoes: "#451a03", hairStyle: "fade", hat: { model: "cap", color: "#15803d" }, shoeStyle: "boots", build: "athletic", height: "regular",},
  {skin: "#633620", top: "#d97706", bottom: "#27272a", shoes: "#3b2314", hairStyle: "braids", hat: { model: "beanie", color: "#1e293b" }, shoeStyle: "boots", build: "regular", height: "regular", female: true,},
];
