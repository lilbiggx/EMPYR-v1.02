import { APARTMENTS, type ApartmentVisualKind } from "../../data/gameData";
export const MAP_HALF_W = 240;
export const MAP_HALF_D = 200;
export const TERRAIN_SKIRT_W = 700;
export const TERRAIN_SKIRT_D = 580;
export function mapUV(u: number, v: number): [number, number] {return [Number(((u - 0.5) * MAP_HALF_W * 2).toFixed(2)), Number(((v - 0.5) * MAP_HALF_D * 2).toFixed(2)),];}
export interface SplineSpec {
  id: string;
  width: number;
  points: Array<[number, number]>;
}
export interface WetlandPondSpec {
  id: string;
  x: number;
  z: number;
  rx: number;
  rz: number;
  rot: number;
}
export interface MountainPeakSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  isMiningPeak?: boolean;
}
export interface UrbanClusterSpec {
  id: string;
  density: "core" | "medium" | "suburb" | "village";
  poly: Array<[number, number]>;
  bounds: [number, number, number, number];
}
export interface GreenPitchSpec {
  id: string;
  x: number;
  z: number;
  rx: number;
  rz: number;
  rot: number;
}
export interface EmpireTurfSpec {
  id: string;
  zoneNumber: number;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  parentDistrictId: string;
  box: [number, number, number, number];
  tier: 1 | 2 | 3 | 4;
  landmarkFeature: string;
  plotCoord: [number, number];
}
function uvPath(pts: Array<[number, number]>): Array<[number, number]> {return pts.map(([u, v]) => mapUV(u, v));}
function makeCluster(
  id: string,
  density: UrbanClusterSpec["density"],
  uvPoly: Array<[number, number]>
): UrbanClusterSpec {
  const poly = uvPath(uvPoly);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { id, density, poly, bounds: [minX, maxX, minZ, maxZ] };
}
export const PRIMARY_HIGHWAYS: SplineSpec[] = [
  {
    id: "trunk_ns_west",
    width: 7.4,
    points: uvPath([
      [0.395, 0.082],
      [0.395, 0.125],
      [0.365, 0.190],
      [0.315, 0.250],
      [0.258, 0.320],
      [0.215, 0.400],
      [0.185, 0.465],
      [0.168, 0.525],
      [0.166, 0.585],
      [0.158, 0.642],
      [0.145, 0.698],
      [0.138, 0.762],
      [0.146, 0.818],
      [0.168, 0.848],
      [0.198, 0.848],
    ]),
  },
  {
    id: "trunk_central_east",
    width: 7.2,
    points: uvPath([
      [0.185, 0.465],
      [0.248, 0.495],
      [0.305, 0.526],
      [0.375, 0.556],
      [0.445, 0.570],
      [0.528, 0.578],
      [0.618, 0.574],
      [0.688, 0.566],
      [0.745, 0.552],
      [0.818, 0.526],
      [0.865, 0.495],
      [0.916, 0.468],
      [0.942, 0.438],
      [0.938, 0.406],
    ]),
  },
];
export const SECONDARY_ROADS: SplineSpec[] = [
  {
    id: "feeder_nw",
    width: 4.4,
    points: uvPath([
      [0.395, 0.082],
      [0.315, 0.072],
      [0.232, 0.076],
      [0.175, 0.092],
      [0.152, 0.118],
      [0.152, 0.145],
      [0.168, 0.168],
      [0.238, 0.216],
      [0.315, 0.250],
    ]),
  },
  {
    id: "feeder_west_entry",
    width: 4.4,
    points: uvPath([
      [0.092, 0.345],
      [0.076, 0.398],
      [0.098, 0.442],
      [0.138, 0.460],
      [0.185, 0.465],
    ]),
  },
  {
    id: "feeder_mid_north_loop",
    width: 4.0,
    points: uvPath([
      [0.258, 0.320],
      [0.296, 0.340],
      [0.316, 0.388],
      [0.318, 0.424],
      [0.292, 0.450],
      [0.268, 0.472],
      [0.248, 0.495],
    ]),
  },
  {
    id: "feeder_sw_town_loop",
    width: 4.0,
    points: uvPath([
      [0.158, 0.642],
      [0.194, 0.692],
      [0.244, 0.694],
      [0.278, 0.668],
      [0.284, 0.605],
      [0.272, 0.545],
      [0.248, 0.495],
    ]),
  },
  {
    id: "feeder_sw_valley",
    width: 3.9,
    points: uvPath([
      [0.244, 0.694],
      [0.230, 0.775],
      [0.198, 0.848],
    ]),
  },
  {
    id: "feeder_south_central_west",
    width: 4.4,
    points: uvPath([
      [0.528, 0.578],
      [0.512, 0.665],
      [0.498, 0.752],
      [0.484, 0.806],
      [0.492, 0.836],
      [0.522, 0.848],
      [0.585, 0.848],
      [0.675, 0.844],
      [0.742, 0.838],
    ]),
  },
  {
    id: "feeder_harbour_port",
    width: 4.2,
    points: uvPath([
      [0.742, 0.838],
      [0.746, 0.886],
      [0.748, 0.924],
    ]),
  },
  {
    id: "feeder_south_central_east",
    width: 4.1,
    points: uvPath([
      [0.688, 0.566],
      [0.695, 0.648],
      [0.682, 0.708],
      [0.652, 0.728],
      [0.592, 0.740],
      [0.498, 0.752],
    ]),
  },
  {
    id: "feeder_east_south_spur",
    width: 3.9,
    points: uvPath([
      [0.818, 0.526],
      [0.842, 0.586],
      [0.858, 0.642],
      [0.862, 0.696],
    ]),
  },
  {
    id: "feeder_ne_estate",
    width: 3.8,
    points: uvPath([
      [0.745, 0.552],
      [0.768, 0.452],
      [0.785, 0.372],
      [0.786, 0.312],
    ]),
  },
  {
    id: "feeder_se_village",
    width: 3.8,
    points: uvPath([
      [0.652, 0.728],
      [0.704, 0.786],
      [0.742, 0.838],
    ]),
  },
  {
    id: "feeder_central_east_north",
    width: 4.1,
    points: uvPath([
      [0.528, 0.578],
      [0.528, 0.532],
      [0.552, 0.506],
      [0.618, 0.504],
      [0.688, 0.504],
      [0.740, 0.486],
      [0.768, 0.452],
    ]),
  },
  {
    id: "feeder_airport_parkway",
    width: 4.2,
    points: uvPath([
      [0.618, 0.504],
      [0.612, 0.438],
      [0.602, 0.365],
      [0.578, 0.302],
      [0.542, 0.264],
    ]),
  },
];
export const SUBROADS: SplineSpec[] = [
  {
    id: "sub_nw_ridge_town",
    width: 3.2,
    points: uvPath([
      [0.238, 0.216],
      [0.266, 0.168],
      [0.294, 0.118],
      [0.315, 0.072],
    ]),
  },
  {
    id: "sub_west_market_st",
    width: 3.3,
    points: uvPath([
      [0.138, 0.460],
      [0.145, 0.392],
      [0.172, 0.325],
      [0.208, 0.268],
      [0.238, 0.216],
    ]),
  },
  {
    id: "sub_west_industrial_lane",
    width: 3.0,
    points: uvPath([
      [0.145, 0.392],
      [0.114, 0.368],
      [0.092, 0.345],
    ]),
  },
  {
    id: "sub_west_pitch_ring",
    width: 3.1,
    points: uvPath([
      [0.318, 0.424],
      [0.276, 0.416],
      [0.245, 0.406],
      [0.215, 0.400],
    ]),
  },
  {
    id: "sub_sw_town_inner",
    width: 3.2,
    points: uvPath([
      [0.194, 0.692],
      [0.214, 0.638],
      [0.252, 0.602],
      [0.258, 0.548],
      [0.248, 0.495],
    ]),
  },
  {
    id: "sub_sw_west_lane",
    width: 3.0,
    points: uvPath([
      [0.098, 0.442],
      [0.100, 0.518],
      [0.114, 0.592],
      [0.158, 0.642],
    ]),
  },
  {
    id: "sub_central_rail_east",
    width: 3.2,
    points: uvPath([
      [0.528, 0.532],
      [0.448, 0.514],
      [0.402, 0.484],
      [0.374, 0.444],
      [0.352, 0.406],
      [0.316, 0.388],
    ]),
  },
  {
    id: "sub_central_alley_1",
    width: 3.0,
    points: uvPath([
      [0.448, 0.514],
      [0.446, 0.542],
      [0.445, 0.570],
    ]),
  },
  {
    id: "sub_central_market_cross",
    width: 3.3,
    points: uvPath([
      [0.375, 0.556],
      [0.386, 0.520],
      [0.402, 0.484],
    ]),
  },
  {
    id: "sub_rail_station_ave",
    width: 3.2,
    points: uvPath([
      [0.374, 0.444],
      [0.356, 0.478],
      [0.358, 0.518],
      [0.375, 0.556],
    ]),
  },
  {
    id: "sub_east_mid_connector",
    width: 3.3,
    points: uvPath([
      [0.688, 0.566],
      [0.688, 0.535],
      [0.688, 0.504],
    ]),
  },
  {
    id: "sub_west_core_link",
    width: 3.2,
    points: uvPath([
      [0.166, 0.585],
      [0.208, 0.598],
      [0.252, 0.602],
    ]),
  },
  {
    id: "sub_mid_east_upper",
    width: 3.1,
    points: uvPath([
      [0.618, 0.504],
      [0.630, 0.472],
      [0.654, 0.460],
      [0.678, 0.474],
      [0.688, 0.504],
    ]),
  },
  {
    id: "sub_mid_east_lower",
    width: 3.0,
    points: uvPath([
      [0.618, 0.504],
      [0.618, 0.538],
      [0.618, 0.574],
    ]),
  },
  {
    id: "sub_east_hub_north",
    width: 3.2,
    points: uvPath([
      [0.785, 0.372],
      [0.842, 0.380],
      [0.895, 0.392],
      [0.938, 0.406],
    ]),
  },
  {
    id: "sub_east_hub_inner",
    width: 3.0,
    points: uvPath([
      [0.740, 0.486],
      [0.795, 0.478],
      [0.842, 0.484],
      [0.865, 0.495],
    ]),
  },
  {
    id: "sub_east_south_loop",
    width: 3.1,
    points: uvPath([
      [0.842, 0.586],
      [0.896, 0.578],
      [0.936, 0.556],
      [0.950, 0.512],
      [0.948, 0.472],
      [0.942, 0.438],
    ]),
  },
  {
    id: "sub_east_port_strip",
    width: 3.0,
    points: uvPath([
      [0.842, 0.586],
      [0.794, 0.594],
      [0.762, 0.576],
      [0.745, 0.552],
    ]),
  },
  {
    id: "sub_sc_east_grid_1",
    width: 3.2,
    points: uvPath([
      [0.520, 0.622],
      [0.575, 0.604],
      [0.642, 0.602],
      [0.692, 0.620],
    ]),
  },
  {
    id: "sub_sc_east_grid_2",
    width: 3.1,
    points: uvPath([
      [0.498, 0.752],
      [0.548, 0.782],
      [0.616, 0.776],
      [0.652, 0.728],
    ]),
  },
  {
    id: "sub_sc_south_crescent",
    width: 3.1,
    points: uvPath([
      [0.484, 0.806],
      [0.538, 0.812],
      [0.592, 0.802],
      [0.616, 0.776],
    ]),
  },
  {
    id: "sub_sc_rail_south",
    width: 3.0,
    points: uvPath([
      [0.585, 0.848],
      [0.648, 0.820],
      [0.704, 0.786],
    ]),
  },
  {
    id: "sub_sw_suburb_loop",
    width: 3.1,
    points: uvPath([
      [0.230, 0.775],
      [0.190, 0.775],
      [0.172, 0.808],
      [0.168, 0.848],
    ]),
  },
  {
    id: "sub_sw_suburb_mid",
    width: 2.9,
    points: uvPath([
      [0.194, 0.692],
      [0.190, 0.734],
      [0.190, 0.775],
    ]),
  },
  {
    id: "sub_far_nw_village",
    width: 2.9,
    points: uvPath([
      [0.124, 0.198],
      [0.094, 0.214],
      [0.085, 0.244],
      [0.098, 0.272],
    ]),
  },
  {
    id: "sub_se_village_lane",
    width: 2.9,
    points: uvPath([
      [0.748, 0.924],
      [0.808, 0.920],
      [0.864, 0.896],
      [0.896, 0.858],
    ]),
  },
  {
    id: "sub_far_sw_lane",
    width: 2.9,
    points: uvPath([
      [0.168, 0.848],
      [0.184, 0.892],
      [0.228, 0.914],
    ]),
  },
];
export const DIRT_ROADS: SplineSpec[] = [
  {
    id: "dirt_nw_prison",
    width: 3.0,
    points: uvPath([
      [0.152, 0.145],
      [0.124, 0.198],
      [0.098, 0.272],
      [0.092, 0.345],
    ]),
  },
  {
    id: "dirt_north_ridge",
    width: 2.9,
    points: uvPath([
      [0.395, 0.082],
      [0.468, 0.080],
      [0.542, 0.078],
      [0.638, 0.080],
      [0.735, 0.088],
      [0.778, 0.122],
      [0.788, 0.175],
      [0.785, 0.248],
      [0.786, 0.312],
    ]),
  },
  {
    id: "dirt_airport_north_link",
    width: 2.9,
    points: uvPath([
      [0.542, 0.264],
      [0.632, 0.264],
      [0.718, 0.282],
      [0.786, 0.312],
    ]),
  },
  {
    id: "dirt_quarry_haul",
    width: 3.1,
    points: uvPath([
      [0.296, 0.340],
      [0.348, 0.305],
      [0.445, 0.272],
      [0.542, 0.264],
    ]),
  },
  {
    id: "dirt_east_highlands",
    width: 2.8,
    points: uvPath([
      [0.786, 0.312],
      [0.848, 0.330],
      [0.904, 0.362],
      [0.938, 0.406],
    ]),
  },
  {
    id: "dirt_se_farm",
    width: 2.9,
    points: uvPath([
      [0.862, 0.696],
      [0.902, 0.752],
      [0.914, 0.810],
      [0.896, 0.858],
    ]),
  },
  {
    id: "dirt_south_creek",
    width: 2.8,
    points: uvPath([
      [0.198, 0.848],
      [0.214, 0.888],
      [0.228, 0.914],
      [0.278, 0.922],
      [0.352, 0.918],
      [0.428, 0.888],
      [0.470, 0.848],
      [0.484, 0.806],
    ]),
  },
  {
    id: "dirt_west_marsh",
    width: 2.7,
    points: uvPath([
      [0.098, 0.442],
      [0.068, 0.482],
      [0.058, 0.556],
      [0.088, 0.648],
      [0.145, 0.698],
    ]),
  },
  {
    id: "dirt_south_peak",
    width: 2.7,
    points: uvPath([
      [0.278, 0.668],
      [0.345, 0.668],
      [0.418, 0.684],
      [0.465, 0.722],
      [0.498, 0.752],
    ]),
  },
];
export const DRIVABLE_ROAD_NETWORK: SplineSpec[] = [...PRIMARY_HIGHWAYS, ...SECONDARY_ROADS, ...SUBROADS, ...DIRT_ROADS,];
export const HUNTER_TRAILS: SplineSpec[] = [
  {id: "hunter_nw_watershed", width: 0.95, points: uvPath([[0.108, 0.145], [0.118, 0.082], [0.165, 0.062], [0.222, 0.068], [0.275, 0.062],]),},
  {id: "hunter_ne_rainforest", width: 0.95, points: uvPath([[0.775, 0.095], [0.818, 0.118], [0.858, 0.105], [0.905, 0.148], [0.932, 0.222],]),},
  {id: "hunter_north_peak_ridge", width: 0.9, points: uvPath([[0.422, 0.242], [0.448, 0.285], [0.470, 0.335], [0.478, 0.372],]),},
  {id: "hunter_east_wetland_bush", width: 0.9, points: uvPath([[0.618, 0.692], [0.685, 0.686], [0.752, 0.676], [0.812, 0.712], [0.858, 0.778],]),},
  {id: "hunter_south_peak_ascent", width: 0.9, points: uvPath([[0.318, 0.728], [0.365, 0.715], [0.418, 0.745], [0.412, 0.842], [0.372, 0.905],]),},
  {id: "hunter_se_smugglers_coast", width: 0.95, points: uvPath([[0.836, 0.782], [0.888, 0.835], [0.916, 0.885], [0.888, 0.922],]),},
  {id: "hunter_west_coast_cove", width: 0.9, points: uvPath([[0.056, 0.275], [0.054, 0.375], [0.052, 0.565], [0.056, 0.735], [0.068, 0.855],]),},
  {id: "hunter_central_creek_path", width: 0.85, points: uvPath([[0.525, 0.252], [0.568, 0.288], [0.602, 0.352], [0.625, 0.418],]),},
];
function buildSmoothClosedRailLoop(
  ctrl: Array<[number, number]>,
  lockedSegmentCount = 5
): Array<[number, number]> {
  let pts = ctrl.map((p) => [p[0], p[1]] as [number, number]);
  for (let pass = 0; pass < 2; pass++) {
    const next: Array<[number, number]> = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      if (pass === 0 && i < lockedSegmentCount - 1) {next.push(a); if (i === lockedSegmentCount - 2) next.push(b);} else if (pass > 0 && i < lockedSegmentCount - 1) {next.push(a); if (i === lockedSegmentCount - 2) next.push(b);} else {
        next.push([Number((a[0] * 0.75 + b[0] * 0.25).toFixed(2)), Number((a[1] * 0.75 + b[1] * 0.25).toFixed(2)),]);
        next.push([Number((a[0] * 0.25 + b[0] * 0.75).toFixed(2)), Number((a[1] * 0.25 + b[1] * 0.75).toFixed(2)),]);
      }
    }
    pts = next;
  }
  pts.push([pts[0][0], pts[0][1]]);
  return pts;
}
export const RAILWAY_PATH: SplineSpec = {
  id: "rail_city_ring_loop",
  width: 4.2,
  points: buildSmoothClosedRailLoop([
    [-75.5, -40.8],
    [-78.5, -24.4],
    [-81.5, -8.0],
    [-84.5, 8.4],
    [-87.5, 24.8],
    [-92.0, 56.0],
    [-94.0, 92.0],
    [-84.0, 126.0],
    [-58.0, 149.0],
    [-16.0, 158.0],
    [36.0, 160.0],
    [88.0, 158.0],
    [134.0, 154.0],
    [168.0, 138.0],
    [186.0, 104.0],
    [192.0, 56.0],
    [192.0, 8.0],
    [194.0, -40.0],
    [198.0, -82.0],
    [196.0, -108.0],
    [182.0, -120.0],
    [146.0, -120.0],
    [104.0, -114.0],
    [62.0, -107.5],
    [18.0, -107.5],
    [-26.0, -107.5],
    [-58.0, -104.0],
    [-70.0, -84.0],
    [-72.8, -60.0],
  ]),
};
export const STREAM_PATHS: SplineSpec[] = [
  {id: "stream_west_valley", width: 3.4, points: uvPath([[0.205, -0.04], [0.188, 0.112], [0.168, 0.205], [0.136, 0.295], [0.118, 0.378], [0.068, 0.442], [0.072, 0.525], [0.088, 0.648], [0.052, 0.768], [-0.04, 0.865],]),},
  {id: "stream_ne_drain", width: 3.0, points: uvPath([[0.688, -0.04], [0.692, 0.095], [0.686, 0.210], [0.648, 0.285], [0.638, 0.365], [0.654, 0.445], [0.658, 0.534],]),},
  {id: "stream_central_quarry", width: 3.0, points: uvPath([[0.495, 0.392], [0.518, 0.442], [0.576, 0.488], [0.576, 0.576], [0.592, 0.628], [0.614, 0.658],]),},
  {id: "stream_east_wetland", width: 3.8, points: uvPath([[0.658, 0.534], [0.655, 0.605], [0.618, 0.662], [0.576, 0.715], [0.542, 0.802], [0.522, 0.902], [0.535, 1.04],]),},
  {id: "stream_sw_meander", width: 2.9, points: uvPath([[0.100, 0.722], [0.125, 0.765], [0.148, 0.848], [0.114, 0.942], [0.082, 1.04],]),},
  {id: "stream_south_central", width: 3.1, points: uvPath([[0.348, 0.652], [0.322, 0.732], [0.346, 0.828], [0.312, 0.922], [0.285, 1.04],]),},
  {id: "stream_far_east", width: 2.8, points: uvPath([[0.888, -0.04], [0.896, 0.145], [0.925, 0.265], [0.958, 0.365], [1.04, 0.468],]),},
];
export const WETLAND_PONDS: WetlandPondSpec[] = [
  { id: "pond_wetland_1", ...(() => { const [x, z] = mapUV(0.618, 0.662); return { x, z }; })(), rx: 11.5, rz: 5.8, rot: -0.16 },
  { id: "pond_wetland_2", ...(() => { const [x, z] = mapUV(0.654, 0.672); return { x, z }; })(), rx: 8.6, rz: 4.8, rot: 0.12 },
  { id: "pond_west_marsh", ...(() => { const [x, z] = mapUV(0.128, 0.552); return { x, z }; })(), rx: 6.8, rz: 5.0, rot: 0.25 },
  { id: "pond_sw_marsh", ...(() => { const [x, z] = mapUV(0.100, 0.722); return { x, z }; })(), rx: 7.5, rz: 4.8, rot: -0.22 },
  { id: "pond_quarry_basin", ...(() => { const [x, z] = mapUV(0.495, 0.392); return { x, z }; })(), rx: 9.2, rz: 6.2, rot: 0.35 },
];
export const MOUNTAIN_PEAKS: MountainPeakSpec[] = [
  {id: "peak_north_mining", ...(() => { const [x, z] = mapUV(0.442, 0.322); return { x, z }; })(), radius: 39, height: 17.5, isMiningPeak: true,},
  {id: "peak_south_ridge", ...(() => { const [x, z] = mapUV(0.382, 0.718); return { x, z }; })(), radius: 34, height: 14.5,},
  {id: "hill_nw_highland", ...(() => { const [x, z] = mapUV(0.08, 0.10); return { x, z }; })(), radius: 58, height: 10.2,},
  {id: "hill_ne_forest", ...(() => { const [x, z] = mapUV(0.65, 0.18); return { x, z }; })(), radius: 66, height: 9.6,},
  {id: "hill_far_ne", ...(() => { const [x, z] = mapUV(0.92, 0.12); return { x, z }; })(), radius: 60, height: 11.4,},
  {id: "hill_se_escarpment", ...(() => { const [x, z] = mapUV(0.88, 0.84); return { x, z }; })(), radius: 64, height: 10.4,},
  {id: "hill_far_west", ...(() => { const [x, z] = mapUV(0.04, 0.60); return { x, z }; })(), radius: 44, height: 7.5,},
];
export const QUARRY_SITE = (() => {const [x, z] = mapUV(0.398, 0.372); return { x, z, radius: 17.5 };})();
export const URBAN_CLUSTERS: UrbanClusterSpec[] = [
  makeCluster("urban_nw_ridge", "medium", [[0.24, 0.03], [0.49, 0.04], [0.50, 0.22], [0.45, 0.32], [0.34, 0.34], [0.21, 0.30], [0.19, 0.18], [0.24, 0.08],]),
  makeCluster("urban_west_core", "core", [[0.11, 0.20], [0.39, 0.22], [0.42, 0.36], [0.40, 0.52], [0.37, 0.66], [0.27, 0.72], [0.13, 0.70], [0.08, 0.63], [0.08, 0.45], [0.10, 0.30],]),
  makeCluster("urban_central_rail", "core", [[0.28, 0.36], [0.60, 0.38], [0.62, 0.67], [0.44, 0.70], [0.28, 0.66],]),
  makeCluster("urban_mid_east", "core", [[0.48, 0.38], [0.77, 0.38], [0.79, 0.66], [0.49, 0.67],]),
  makeCluster("urban_east_hub", "core", [[0.69, 0.34], [0.88, 0.33], [0.99, 0.34], [0.99, 0.60], [0.95, 0.70], [0.76, 0.69], [0.69, 0.59],]),
  makeCluster("urban_south_central", "medium", [[0.34, 0.60], [0.72, 0.60], [0.74, 0.80], [0.64, 0.92], [0.52, 0.97], [0.36, 0.94], [0.33, 0.76],]),
  makeCluster("urban_sw_suburbs", "medium", [[0.08, 0.66], [0.34, 0.65], [0.35, 0.86], [0.22, 0.94], [0.07, 0.91], [0.04, 0.78],]),
  makeCluster("urban_far_west", "suburb", [[0.01, 0.34], [0.15, 0.35], [0.15, 0.58], [0.01, 0.58],]),
  makeCluster("urban_far_nw", "suburb", [[0.01, 0.14], [0.16, 0.15], [0.16, 0.34], [0.01, 0.33],]),
  makeCluster("urban_ne_village", "suburb", [[0.68, 0.16], [0.91, 0.16], [0.92, 0.37], [0.68, 0.37],]),
  makeCluster("urban_se_village", "suburb", [[0.68, 0.76], [0.92, 0.76], [0.92, 0.95], [0.68, 0.95],]),
  makeCluster("urban_far_sw", "suburb", [[0.02, 0.85], [0.24, 0.85], [0.24, 0.99], [0.02, 0.99],]),
];
export const GREEN_PITCHES: GreenPitchSpec[] = [
  { id: "pitch_central", ...(() => { const [x, z] = mapUV(0.292, 0.482); return { x, z }; })(), rx: 6.8, rz: 4.5, rot: 0.28 },
  { id: "pitch_sw_town", ...(() => { const [x, z] = mapUV(0.188, 0.648); return { x, z }; })(), rx: 7.8, rz: 5.0, rot: -0.22 },
  { id: "pitch_east", ...(() => { const [x, z] = mapUV(0.795, 0.495); return { x, z }; })(), rx: 6.5, rz: 4.2, rot: 0.15 },
];
export const RAW_MEGA_TERRAINS: Array<{ id: string; x: number; z: number; rx: number; rz: number }> = [
  { id: "airport", x: 18, z: -136, rx: 64, rz: 23 },
  { id: "harbour", x: 124, z: 185, rx: 24, rz: 10 },
  { id: "racing", x: 96, z: -42, rx: 20, rz: 16 },
  { id: "golf", x: 162, z: -92, rx: 19, rz: 15 },
  { id: "concert", x: 26, z: -32, rx: 14, rz: 12 },
  { id: "makolaGrandMarket", x: -134, z: 22, rx: 13, rz: 12 },
  { id: "kejetiaLorryStation", x: 112, z: 98, rx: 14, rz: 12 },
  { id: "koforiduaSecTech", x: 152, z: -26, rx: 13, rz: 11 },
  { id: "achimota", x: 114, z: -144, rx: 14, rz: 12 },
  { id: "prison", x: -210, z: -158, rx: 15, rz: 13 },
  { id: "trainStation", x: -81.5, z: -8, rx: 12, rz: 8 },
];
export function pointInPoly2D(x: number, z: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
export function distToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = vx * wx + vz * wz;
  if (c1 <= 0) return wx * wx + wz * wz;
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) {
    const dx = px - bx;
    const dz = pz - bz;
    return dx * dx + dz * dz;
  }
  const t = c1 / c2;
  const cx = ax + t * vx;
  const cz = az + t * vz;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}
export function minDistToPolyline(x: number, z: number, pts: Array<[number, number]>): number {
  let minSq = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {const dSq = distToSegmentSq(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); if (dSq < minSq) minSq = dSq;}
  return Math.sqrt(minSq);
}
export function closestPointOnPolyline(
  x: number,
  z: number,
  pts: Array<[number, number]>
): { x: number; z: number; dist: number } {
  let minSq = Infinity;
  let bestX = pts[0]?.[0] ?? x;
  let bestZ = pts[0]?.[1] ?? z;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const vx = bx - ax;
    const vz = bz - az;
    const wx = x - ax;
    const wz = z - az;
    const c1 = vx * wx + vz * wz;
    const c2 = vx * vx + vz * vz;
    const t = c1 <= 0 ? 0 : c2 <= c1 ? 1 : c1 / (c2 || 1e-9);
    const cx = ax + t * vx;
    const cz = az + t * vz;
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < minSq) {
      minSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ, dist: Math.sqrt(minSq) };
}
export function getNearestRoadDist(x: number, z: number): { dist: number; isPrimary: boolean } {
  let best = Infinity;
  let isPrimary = false;
  for (const r of PRIMARY_HIGHWAYS) {const d = minDistToPolyline(x, z, r.points) - r.width * 0.5; if (d < best) {best = d; isPrimary = true;}}
  for (const r of SECONDARY_ROADS) {const d = minDistToPolyline(x, z, r.points) - r.width * 0.5; if (d < best) {best = d; isPrimary = false;}}
  for (const r of SUBROADS) {const d = minDistToPolyline(x, z, r.points) - r.width * 0.5; if (d < best) {best = d; isPrimary = false;}}
  return { dist: best, isPrimary };
}
export function getSubRoadDist(x: number, z: number): number {
  let best = Infinity;
  for (const r of SUBROADS) {const d = minDistToPolyline(x, z, r.points) - r.width * 0.5; if (d < best) best = d;}
  return best;
}
export function getDirtRoadDist(x: number, z: number): number {
  let best = Infinity;
  for (const r of DIRT_ROADS) {const d = minDistToPolyline(x, z, r.points) - r.width * 0.5; if (d < best) best = d;}
  return best;
}
export function getHunterTrailDist(x: number, z: number): number {
  let best = Infinity;
  for (const t of HUNTER_TRAILS) {const d = minDistToPolyline(x, z, t.points) - t.width * 0.5; if (d < best) best = d;}
  return best;
}
export function getRailDist(x: number, z: number): number {return minDistToPolyline(x, z, RAILWAY_PATH.points) - RAILWAY_PATH.width * 0.5;}
export function getStreamDist(x: number, z: number): number {
  let best = Infinity;
  for (const s of STREAM_PATHS) {const d = minDistToPolyline(x, z, s.points) - s.width * 0.5; if (d < best) best = d;}
  for (const p of WETLAND_PONDS) {
    const dx = x - p.x;
    const dz = z - p.z;
    const cos = Math.cos(-p.rot);
    const sin = Math.sin(-p.rot);
    const lx = (dx * cos - dz * sin) / p.rx;
    const lz = (dx * sin + dz * cos) / p.rz;
    const radial = (Math.sqrt(lx * lx + lz * lz) - 1.0) * Math.min(p.rx, p.rz);
    if (radial < best) best = radial;
  }
  return best;
}
export function getUrbanClusterAt(x: number, z: number): UrbanClusterSpec | null {
  for (const c of URBAN_CLUSTERS) {if (x < c.bounds[0] || x > c.bounds[1] || z < c.bounds[2] || z > c.bounds[3]) continue; if (pointInPoly2D(x, z, c.poly)) return c;}
  return null;
}
export function isPointInGreenPitch(x: number, z: number): boolean {
  for (const gp of GREEN_PITCHES) {
    const dx = x - gp.x;
    const dz = z - gp.z;
    const cos = Math.cos(-gp.rot);
    const sin = Math.sin(-gp.rot);
    const lx = (dx * cos - dz * sin) / (gp.rx + 1.4);
    const lz = (dx * sin + dz * cos) / (gp.rz + 1.4);
    if (lx * lx + lz * lz <= 1.0) return true;
  }
  return false;
}
export const SEA_LEVEL = -0.35;
export function getCoastSignedDist(x: number, z: number): number {
  const hw = MAP_HALF_W + 14;
  const hd = MAP_HALF_D + 14;
  const cr = 26;
  const qx = Math.abs(x) - (hw - cr);
  const qz = Math.abs(z) - (hd - cr);
  const baseDist = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - cr;
  const coveNoise = Math.sin(x * 0.025 + z * 0.017) * 5.2 + Math.cos(z * 0.041 - x * 0.022) * 3.4 + Math.sin((x + z) * 0.072) * 1.6;
  const bayDx = 20.5 - Math.abs(x - 124);
  const bayDz = z - 191.5;
  const harbourBasin = Math.min(bayDx, bayDz);
  return Math.max(baseDist + coveNoise, harbourBasin);
}
const TERRAIN_CACHE_PAD = 24;
const TERRAIN_CACHE_MIN_X = -(MAP_HALF_W + TERRAIN_CACHE_PAD);
const TERRAIN_CACHE_MAX_X = MAP_HALF_W + TERRAIN_CACHE_PAD;
const TERRAIN_CACHE_MIN_Z = -(MAP_HALF_D + TERRAIN_CACHE_PAD);
const TERRAIN_CACHE_MAX_Z = MAP_HALF_D + TERRAIN_CACHE_PAD;
const TERRAIN_CACHE_NX = 400;
const TERRAIN_CACHE_NZ = 340;
const TERRAIN_CACHE_SPAN_X = TERRAIN_CACHE_MAX_X - TERRAIN_CACHE_MIN_X;
const TERRAIN_CACHE_SPAN_Z = TERRAIN_CACHE_MAX_Z - TERRAIN_CACHE_MIN_Z;
const TERRAIN_CACHE_INV_DX = (TERRAIN_CACHE_NX - 1) / TERRAIN_CACHE_SPAN_X;
const TERRAIN_CACHE_INV_DZ = (TERRAIN_CACHE_NZ - 1) / TERRAIN_CACHE_SPAN_Z;
let _terrainHeightCache: Float32Array | null = null;
function computeObuasiTerrainHeightRaw(x: number, z: number): number {
  let h = 0.45 + Math.sin(x * 0.015 + 0.6) * Math.cos(z * 0.017 - 0.4) * 0.65 + Math.sin(x * 0.032 - z * 0.026) * 0.28;
  for (const pk of MOUNTAIN_PEAKS) {
    const dx = x - pk.x;
    const dz = z - pk.z;
    const r2 = dx * dx + dz * dz;
    const maxR = pk.radius * 1.45;
    if (r2 < maxR * maxR) {
      const dist = Math.sqrt(r2);
      const t = Math.max(0, 1 - dist / maxR);
      const smooth = t * t * (3 - 2 * t);
      const ridgeNoise = 1 + 0.14 * Math.sin(dx * 0.18 + dz * 0.15);
      h += pk.height * smooth * ridgeNoise;
    }
  }
  const urban = getUrbanClusterAt(x, z);
  if (urban) {const urbanTarget = Math.min(h, urban.density === "core" ? 0.55 : 0.95); h = h * 0.2 + urbanTarget * 0.8;}
  const qd = Math.hypot(x - QUARRY_SITE.x, z - QUARRY_SITE.z);
  if (qd < QUARRY_SITE.radius * 1.35) {
    const qt = Math.max(0, 1 - qd / (QUARRY_SITE.radius * 1.35));
    const smoothQ = qt * qt * (3 - 2 * qt);
    h = h * (1 - smoothQ * 0.72) + 2.2 * (smoothQ * 0.72);
  }
  for (const mp of RAW_MEGA_TERRAINS) {
    if (mp.id === "airport") {
      const bx = Math.max(0, Math.abs(x - mp.x) - mp.rx) / 14;
      const bz = Math.max(0, Math.abs(z - mp.z) - mp.rz) / 12;
      const bd = Math.hypot(bx, bz);
      if (bd < 1.0) {
        const mt = 1 - bd;
        const smoothM = mt * mt * (3 - 2 * mt);
        h = h * (1 - smoothM) + 1.05 * smoothM;
      }
      continue;
    }
    const lx = (x - mp.x) / (mp.rx + 6);
    const lz = (z - mp.z) / (mp.rz + 6);
    const nd = Math.hypot(lx, lz);
    if (nd < 1.0) {
      const mt = 1 - nd;
      const smoothM = mt * mt * (3 - 2 * mt);
      const flatTarget = mp.id === "harbour" ? 0.45 : Math.min(h, 1.05);
      h = h * (1 - smoothM * 0.88) + flatTarget * (smoothM * 0.88);
    }
  }
  const roadInfo = getNearestRoadDist(x, z);
  const dirtDist = getDirtRoadDist(x, z);
  const effectiveRoadDist = Math.min(roadInfo.dist, dirtDist);
  const railDist = getRailDist(x, z);
  if (effectiveRoadDist < 6.5) {
    const rt = Math.max(0, 1 - Math.max(0, effectiveRoadDist) / 6.5);
    const smoothR = rt * rt * (3 - 2 * rt);
    const roadGrade = Math.max(0.42, Math.min(h, railDist < 6.0 ? 1.15 : 1.32));
    h = h * (1 - smoothR * 0.82) + roadGrade * (smoothR * 0.82);
  }
  if (railDist < 6.0) {
    const rt = Math.max(0, 1 - Math.max(0, railDist) / 6.0);
    const smoothR = rt * rt * (3 - 2 * rt);
    const railGrade = Math.max(0.55, Math.min(h, 1.18));
    h = h * (1 - smoothR * 0.88) + railGrade * (smoothR * 0.88);
  }
  const streamDist = getStreamDist(x, z);
  if (streamDist < 4.2) {
    // Always carve riverbeds & wetland basins cleanly below bank height (including underneath bridges so rivers flow below decks!)
    const st = Math.max(0, 1 - Math.max(0, streamDist) / 4.2);
    const smoothS = st * st * (3 - 2 * st);
    const channelTarget = streamDist <= 0.25 ? -0.44 : -0.32;
    h = h * (1 - smoothS * 0.92) + channelTarget * (smoothS * 0.92);
  }
  const coastDist = getCoastSignedDist(x, z);
  if (coastDist > -12) {
    const t = Math.max(0, Math.min(1, (coastDist + 12) / 11));
    const smoothB = t * t * (3 - 2 * t);
    let coastalTarget: number;
    if (coastDist <= 0) {const shoreFrac = Math.max(0, Math.min(1, -coastDist / 12)); coastalTarget = SEA_LEVEL + shoreFrac * 0.88;} else {coastalTarget = SEA_LEVEL - Math.min(3.55, coastDist * 0.088);}
    h = h * (1 - smoothB) + coastalTarget * smoothB;
  }
  return h;
}
function ensureTerrainHeightCache(): Float32Array {
  if (_terrainHeightCache) return _terrainHeightCache;
  const cache = new Float32Array(TERRAIN_CACHE_NX * TERRAIN_CACHE_NZ);
  const stepX = TERRAIN_CACHE_SPAN_X / (TERRAIN_CACHE_NX - 1);
  const stepZ = TERRAIN_CACHE_SPAN_Z / (TERRAIN_CACHE_NZ - 1);
  for (let iz = 0; iz < TERRAIN_CACHE_NZ; iz++) {
    const z = TERRAIN_CACHE_MIN_Z + iz * stepZ;
    const rowOff = iz * TERRAIN_CACHE_NX;
    for (let ix = 0; ix < TERRAIN_CACHE_NX; ix++) {const x = TERRAIN_CACHE_MIN_X + ix * stepX; cache[rowOff + ix] = computeObuasiTerrainHeightRaw(x, z);}
  }
  _terrainHeightCache = cache;
  return cache;
}
export function getObuasiTerrainHeight(x: number, z: number): number {
  if (x < TERRAIN_CACHE_MIN_X || x > TERRAIN_CACHE_MAX_X || z < TERRAIN_CACHE_MIN_Z || z > TERRAIN_CACHE_MAX_Z) {return Math.round(computeObuasiTerrainHeightRaw(x, z) * 1000) * 0.001;}
  const cache = ensureTerrainHeightCache();
  const fx = (x - TERRAIN_CACHE_MIN_X) * TERRAIN_CACHE_INV_DX;
  const fz = (z - TERRAIN_CACHE_MIN_Z) * TERRAIN_CACHE_INV_DZ;
  const ix = Math.min(TERRAIN_CACHE_NX - 2, Math.max(0, fx | 0));
  const iz = Math.min(TERRAIN_CACHE_NZ - 2, Math.max(0, fz | 0));
  const tx = fx - ix;
  const tz = fz - iz;
  const row0 = iz * TERRAIN_CACHE_NX + ix;
  const row1 = row0 + TERRAIN_CACHE_NX;
  const h00 = cache[row0];
  const h10 = cache[row0 + 1];
  const h01 = cache[row1];
  const h11 = cache[row1 + 1];
  const hx0 = h00 + (h10 - h00) * tx;
  const hx1 = h01 + (h11 - h01) * tx;
  return Math.round((hx0 + (hx1 - hx0) * tz) * 1000) * 0.001;
}

export type StreamBridgeKind = "primary" | "secondary" | "subroad" | "dirt" | "rail" | "access" | "trail";
export interface StreamBridgeSpec {
  id: string;
  corridorId: string;
  streamId: string;
  kind: StreamBridgeKind;
  x: number;
  z: number;
  yaw: number;
  streamYaw: number;
  sinAngle: number;
  corridorWidth: number;
  deckWidth: number;
  walkwayWidth: number;
  spanLength: number;
  deckY: number;
  waterY: number;
}

function segIntersect2DExactEarly(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): { x: number; z: number } | null {
  const rx = bx - ax;
  const rz = bz - az;
  const sx = dx - cx;
  const sz = dz - cz;
  const denom = rx * sz - rz * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = cx - ax;
  const qpz = cz - az;
  const t = (qpx * sz - qpz * sx) / denom;
  const u = (qpx * rz - qpz * rx) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { x: ax + t * rx, z: az + t * rz };
  }
  return null;
}

function computeStreamCrossingsForCorridors(
  corridors: Array<{ spec: SplineSpec; kind: StreamBridgeKind }>,
  existing: StreamBridgeSpec[] = []
): StreamBridgeSpec[] {
  const out: StreamBridgeSpec[] = [...existing];
  for (const { spec, kind } of corridors) {
    const cPts = spec.points;
    for (let ci = 0; ci < cPts.length - 1; ci++) {
      const [cx0, cz0] = cPts[ci];
      const [cx1, cz1] = cPts[ci + 1];
      const cMinX = Math.min(cx0, cx1) - 1;
      const cMaxX = Math.max(cx0, cx1) + 1;
      const cMinZ = Math.min(cz0, cz1) - 1;
      const cMaxZ = Math.max(cz0, cz1) + 1;
      for (const stream of STREAM_PATHS) {
        const sPts = stream.points;
        for (let si = 0; si < sPts.length - 1; si++) {
          const [sx0, sz0] = sPts[si];
          const [sx1, sz1] = sPts[si + 1];
          if (Math.max(sx0, sx1) < cMinX || Math.min(sx0, sx1) > cMaxX || Math.max(sz0, sz1) < cMinZ || Math.min(sz0, sz1) > cMaxZ) {
            continue;
          }
          const hit = segIntersect2DExactEarly(cx0, cz0, cx1, cz1, sx0, sz0, sx1, sz1);
          if (!hit) continue;
          if (getCoastSignedDist(hit.x, hit.z) > -5.0) continue;
          const yaw = Math.atan2(cx1 - cx0, cz1 - cz0);
          const streamYaw = Math.atan2(sx1 - sx0, sz1 - sz0);
          const sinAngle = Math.max(0.55, Math.abs(Math.sin(yaw - streamYaw)));
          const isPavedRoad = kind === "primary" || kind === "secondary" || kind === "subroad";
          const walkwayWidth = kind === "primary" ? 0.92 : kind === "secondary" ? 0.78 : kind === "subroad" ? 0.64 : 0;
          const deckWidth = isPavedRoad
            ? spec.width + walkwayWidth * 2 + 0.24
            : kind === "rail"
              ? spec.width + 0.85
              : kind === "dirt"
                ? spec.width + 0.55
                : Math.max(1.45, spec.width + 0.4);
          const baseSpan = (stream.width + 1.4) / sinAngle + (isPavedRoad || kind === "rail" ? 1.8 : 1.4);
          const spanLength = Number(
            Math.max(kind === "trail" || kind === "access" ? 4.8 : 6.4, Math.min(11.4, baseSpan)).toFixed(2)
          );
          // Skip duplicate hits on the SAME corridor or minor trail bridges right on top of a road/rail bridge
          let dup = false;
          for (const ex of out) {
            const d = Math.hypot(hit.x - ex.x, hit.z - ex.z);
            if (ex.corridorId === spec.id && d < Math.max(spanLength, ex.spanLength) * 0.65) {
              dup = true;
              break;
            }
            if ((kind === "trail" || kind === "access") && (ex.kind !== "trail" && ex.kind !== "access") && d < 6.5) {
              dup = true;
              break;
            }
          }
          if (dup) continue;
          const fx = Math.sin(yaw);
          const fz = Math.cos(yaw);
          const probeDist = spanLength * 0.56 + 1.8;
          const bankHA = getObuasiTerrainHeight(hit.x - fx * probeDist, hit.z - fz * probeDist);
          const bankHB = getObuasiTerrainHeight(hit.x + fx * probeDist, hit.z + fz * probeDist);
          const bedY = getObuasiTerrainHeight(hit.x, hit.z);
          const waterY = Number(Math.max(-0.22, Math.min(0.18, bedY + 0.24)).toFixed(3));
          const clearanceAboveWater = kind === "rail" ? 0.96 : isPavedRoad ? 0.88 : kind === "dirt" ? 0.76 : 0.66;
          const deckY = Number((Math.max(bankHA, bankHB, waterY + clearanceAboveWater) + 0.08).toFixed(3));
          out.push({
            id: `bridge_${kind}_${spec.id}_${out.length}`,
            corridorId: spec.id,
            streamId: stream.id,
            kind,
            x: Number(hit.x.toFixed(2)),
            z: Number(hit.z.toFixed(2)),
            yaw: Number(yaw.toFixed(4)),
            streamYaw: Number(streamYaw.toFixed(4)),
            sinAngle: Number(sinAngle.toFixed(3)),
            corridorWidth: spec.width,
            deckWidth: Number(deckWidth.toFixed(2)),
            walkwayWidth,
            spanLength,
            deckY,
            waterY,
          });
        }
      }
    }
  }
  return out;
}

let _cachedCoreStreamBridges: StreamBridgeSpec[] | null = null;
export function getCoreStreamBridges(): StreamBridgeSpec[] {
  if (_cachedCoreStreamBridges) return _cachedCoreStreamBridges;
  const corridors: Array<{ spec: SplineSpec; kind: StreamBridgeKind }> = [
    ...PRIMARY_HIGHWAYS.map((spec) => ({ spec, kind: "primary" as const })),
    ...SECONDARY_ROADS.map((spec) => ({ spec, kind: "secondary" as const })),
    ...SUBROADS.map((spec) => ({ spec, kind: "subroad" as const })),
    { spec: RAILWAY_PATH, kind: "rail" as const },
    ...DIRT_ROADS.map((spec) => ({ spec, kind: "dirt" as const })),
    ...HUNTER_TRAILS.map((spec) => ({ spec, kind: "trail" as const })),
  ];
  _cachedCoreStreamBridges = computeStreamCrossingsForCorridors(corridors);
  return _cachedCoreStreamBridges;
}

let _cachedAllStreamBridges: StreamBridgeSpec[] | null = null;
export function getStreamCrossings(): StreamBridgeSpec[] {
  if (_cachedAllStreamBridges) return _cachedAllStreamBridges;
  const base = getCoreStreamBridges();
  const accessCorridors = BUILDING_ACCESS_TRAILS.map((t) => ({
    spec: { id: t.id, width: t.width, points: t.points },
    kind: "access" as const,
  }));
  _cachedAllStreamBridges = computeStreamCrossingsForCorridors(accessCorridors, base);
  return _cachedAllStreamBridges;
}

export function getStreamBridgeDist(x: number, z: number, includeAccess = false): number {
  const bridges = includeAccess ? getStreamCrossings() : getCoreStreamBridges();
  let best = Infinity;
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    const dx = x - b.x;
    const dz = z - b.z;
    const maxR = b.spanLength * 0.5 + b.deckWidth * 0.5 + 4.0;
    if (Math.abs(dx) > maxR || Math.abs(dz) > maxR) continue;
    const sinY = Math.sin(b.yaw);
    const cosY = Math.cos(b.yaw);
    const along = dx * sinY + dz * cosY;
    const across = dx * cosY - dz * sinY;
    const ex = Math.max(0, Math.abs(across) - b.deckWidth * 0.5);
    const ez = Math.max(0, Math.abs(along) - b.spanLength * 0.5);
    const d = ex > 0 || ez > 0 ? Math.hypot(ex, ez) : -Math.min(b.deckWidth * 0.5 - Math.abs(across), b.spanLength * 0.5 - Math.abs(along));
    if (d < best) best = d;
  }
  return best;
}

export function getBridgeDeckHeightAt(
  x: number,
  z: number,
  mode: "road" | "rail" | "walk" | "any" = "any"
): number | null {
  const bridges = _cachedAllStreamBridges ?? getCoreStreamBridges();
  let bestY: number | null = null;
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    if (mode === "road" && (b.kind === "rail" || b.kind === "trail")) continue;
    if (mode === "rail" && b.kind !== "rail") continue;
    if (mode === "walk" && b.kind === "rail") continue;
    const halfSpan = b.spanLength * 0.5;
    const rampLen = b.kind === "trail" || b.kind === "access" ? 2.4 : 4.2;
    const halfW = b.deckWidth * 0.5 + 0.55;
    const dx = x - b.x;
    const dz = z - b.z;
    const reach = halfSpan + rampLen + halfW;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
    const sinY = Math.sin(b.yaw);
    const cosY = Math.cos(b.yaw);
    const along = Math.abs(dx * sinY + dz * cosY);
    const across = Math.abs(dx * cosY - dz * sinY);
    if (across > halfW || along > halfSpan + rampLen) continue;
    const baseTerrain = getObuasiTerrainHeight(x, z);
    let blend = 1.0;
    if (along > halfSpan) {
      const u = Math.max(0, Math.min(1, 1 - (along - halfSpan) / rampLen));
      blend = u * u * (3 - 2 * u);
    }
    const y = baseTerrain + Math.max(0, b.deckY - baseTerrain) * blend;
    if (bestY === null || y > bestY) bestY = y;
  }
  return bestY;
}

export function getRoadSurfaceHeight(x: number, z: number): number {
  const base = getObuasiTerrainHeight(x, z);
  const bridgeY = getBridgeDeckHeightAt(x, z, "road");
  return bridgeY !== null ? Math.max(base, bridgeY) : base;
}

export function getRailSurfaceHeight(x: number, z: number): number {
  const base = getObuasiTerrainHeight(x, z);
  const bridgeY = getBridgeDeckHeightAt(x, z, "rail");
  return bridgeY !== null ? Math.max(base, bridgeY) : base;
}

export function getWalkableSurfaceHeight(x: number, z: number): number {
  const base = getObuasiTerrainHeight(x, z);
  const bridgeY = getBridgeDeckHeightAt(x, z, "walk");
  return bridgeY !== null ? Math.max(base, bridgeY) : base;
}

export function getStreamWaterSurfaceY(x: number, z: number): number {
  const bedY = getObuasiTerrainHeight(x, z);
  let waterY = Math.min(bedY + 0.24, 0.28);
  const bridges = getCoreStreamBridges();
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    const d2 = (x - b.x) * (x - b.x) + (z - b.z) * (z - b.z);
    const r = b.spanLength * 0.75 + 2.5;
    if (d2 < r * r) {
      waterY = Math.min(waterY, b.deckY - 0.58);
    }
  }
  return Math.max(SEA_LEVEL + 0.06, waterY);
}

export function isOnPavedBridgeWalkway(x: number, z: number): boolean {
  const bridges = getCoreStreamBridges();
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    if (b.walkwayWidth <= 0) continue;
    const dx = x - b.x;
    const dz = z - b.z;
    const halfSpan = b.spanLength * 0.5 + 1.5;
    if (Math.abs(dx) > halfSpan + b.deckWidth || Math.abs(dz) > halfSpan + b.deckWidth) continue;
    const sinY = Math.sin(b.yaw);
    const cosY = Math.cos(b.yaw);
    const along = Math.abs(dx * sinY + dz * cosY);
    const across = Math.abs(dx * cosY - dz * sinY);
    if (along <= halfSpan && across >= b.corridorWidth * 0.5 + 0.15 && across <= b.deckWidth * 0.5 - 0.12) {
      return true;
    }
  }
  return false;
}
export const EMPIRE_33_TURFS: EmpireTurfSpec[] = [
  {
    id: "zone_1",
    zoneNumber: 28,
    code: "T28",
    name: "Turf 28 · Nsawam Prison & Armory",
    shortName: "T28",
    tagline: "High-security NW prison ridge & gunrunner depot (Plot #28)",
    parentDistrictId: "kanda",
    box: [-240, -144, -200, -138],
    tier: 4,
    landmarkFeature: "Nsawam Maximum Prison & Armory",
    plotCoord: [-182, -166],
  },
  {
    id: "zone_2",
    zoneNumber: 29,
    code: "T29",
    name: "Turf 29 · Volta Dam & North Toll",
    shortName: "T29",
    tagline: "Northern highway approach & ridge toll checkpoint (Plot #29)",
    parentDistrictId: "volta",
    box: [-144, -48, -200, -138],
    tier: 3,
    landmarkFeature: "North Ridge Toll & Highway",
    plotCoord: [-92, -166],
  },
  {
    id: "zone_3",
    zoneNumber: 30,
    code: "T30",
    name: "Turf 30 · North Aviation Pass",
    shortName: "T30",
    tagline: "Airport glidepath & northern rail cut strongpoint (Plot #30)",
    parentDistrictId: "ringroad",
    box: [-48, 48, -200, -138],
    tier: 4,
    landmarkFeature: "Northern Glidepath & Rail Cut",
    plotCoord: [6, -168],
  },
  {
    id: "zone_4",
    zoneNumber: 31,
    code: "T31",
    name: "Turf 31 · Achimota Sanctuary",
    shortName: "T31",
    tagline: "Protected forest sanctuary & northern broadcast hub (Plot #31)",
    parentDistrictId: "hills",
    box: [48, 144, -200, -138],
    tier: 4,
    landmarkFeature: "Achimota Forest Sanctuary",
    plotCoord: [96, -172],
  },
  {
    id: "zone_5",
    zoneNumber: 32,
    code: "T32",
    name: "Turf 32 · Sanso Canopy Summit",
    shortName: "T32",
    tagline: "Summit timber reserve & Highland Gold Mine (Plot #32)",
    parentDistrictId: "safari",
    box: [144, 240, -200, -138],
    tier: 4,
    landmarkFeature: "Highland Forest Mine Summit",
    plotCoord: [188, -166],
  },
  {
    id: "zone_6",
    zoneNumber: 27,
    code: "T27",
    name: "Turf 27 · Aburi Executive Ridge",
    shortName: "T27",
    tagline: "Cantonments Cartel stronghold & hilltop studios (Plot #27)",
    parentDistrictId: "aburi",
    box: [-240, -172, -138, -76],
    tier: 4,
    landmarkFeature: "West Ridge Cartel Outpost",
    plotCoord: [-202, -104],
  },
  {
    id: "zone_7",
    zoneNumber: 22,
    code: "T22",
    name: "Turf 22 · Pokuase Green Valley",
    shortName: "T22",
    tagline: "Fertile valley slopes, cocoa estate & greenhouses (Plot #22)",
    parentDistrictId: "pokuase",
    box: [-172, -110, -138, -76],
    tier: 2,
    landmarkFeature: "NW Cocoa & Hydroponic Farm",
    plotCoord: [-138, -104],
  },
  {
    id: "zone_8",
    zoneNumber: 23,
    code: "T23",
    name: "Turf 23 · Kokomlemle Tanker Terrace",
    shortName: "T23",
    tagline: "North Ring tanker depot & upper synthesis lab (Plot #23)",
    parentDistrictId: "kokomlemle",
    box: [-110, -52, -138, -76],
    tier: 3,
    landmarkFeature: "North Ring Tanker Depot",
    plotCoord: [-82, -104],
  },
  {
    id: "zone_9",
    zoneNumber: 24,
    code: "T24",
    name: "Turf 24 · Kotoka West & Rail",
    shortName: "T24",
    tagline: "Kotoka freight containers & Saddle Gold Mine (Plot #24)",
    parentDistrictId: "airport",
    box: [-52, 16, -138, -76],
    tier: 4,
    landmarkFeature: "Kotoka West & Rail Container Hub",
    plotCoord: [-16, -104],
  },
  {
    id: "zone_10",
    zoneNumber: 25,
    code: "T25",
    name: "Turf 25 · Kotoka East & Smelter",
    shortName: "T25",
    tagline: "Airport eastern runway, mineral smelter & Viper bastion (Plot #25)",
    parentDistrictId: "mine",
    box: [16, 130, -138, -76],
    tier: 3,
    landmarkFeature: "Minerals Smelter & Viper Bastion",
    plotCoord: [70, -104],
  },
  {
    id: "zone_11",
    zoneNumber: 26,
    code: "T26",
    name: "Turf 26 · Royal Golf & Heliport",
    shortName: "T26",
    tagline: "Royal Accra Golf Club & executive VIP heliport (Plot #26)",
    parentDistrictId: "sanso",
    box: [130, 240, -138, -76],
    tier: 4,
    landmarkFeature: "Royal Golf Club & VIP Heliport",
    plotCoord: [182, -110],
  },
  {
    id: "zone_12",
    zoneNumber: 21,
    code: "T21",
    name: "Turf 21 · West Ashanti Cyber Pass",
    shortName: "T21",
    tagline: "Western ridge relay & wire-fraud valley gate (Plot #21)",
    parentDistrictId: "ashantiw",
    box: [-240, -172, -76, -18],
    tier: 2,
    landmarkFeature: "West Valley Cyber Relay",
    plotCoord: [-202, -46],
  },
  {
    id: "zone_13",
    zoneNumber: 18,
    code: "T18",
    name: "Turf 18 · Kaneshie Industrial",
    shortName: "T18",
    tagline: "Electronics row, technical data vault & industrial belt (Plot #18)",
    parentDistrictId: "kaneshie",
    box: [-172, -104, -76, -18],
    tier: 2,
    landmarkFeature: "Technical Data Vault & Electronics Row",
    plotCoord: [-136, -46],
  },
  {
    id: "zone_14",
    zoneNumber: 4,
    code: "T04",
    name: "Turf 04 · Apex Pit & Rail Rim",
    shortName: "T04",
    tagline: "Apex Gold Mine, Blacksmith Forge & Zongo Lions stronghold (Plot #4)",
    parentDistrictId: "nima",
    box: [-104, -34, -76, -18],
    tier: 1,
    landmarkFeature: "Apex Gold Mine & Quarry Forge",
    plotCoord: [-72, -46],
  },
  {
    id: "zone_15",
    zoneNumber: 5,
    code: "T05",
    name: "Turf 05 · Central Civic Basin",
    shortName: "T05",
    tagline: "National Concert Arena, Mega Church & Sovereign Arch (Plot #5)",
    parentDistrictId: "achimota",
    box: [-34, 48, -76, -18],
    tier: 4,
    landmarkFeature: "National Concert Arena & Sovereign Arch",
    plotCoord: [6, -46],
  },
  {
    id: "zone_16",
    zoneNumber: 16,
    code: "T16",
    name: "Turf 16 · East Ridge Racing Circuit",
    shortName: "T16",
    tagline: "Street racing circuit, executive tower & library ridge (Plot #16)",
    parentDistrictId: "sectech",
    box: [48, 150, -76, -18],
    tier: 2,
    landmarkFeature: "Accra Street Racing Circuit",
    plotCoord: [78, -46],
  },
  {
    id: "zone_17",
    zoneNumber: 17,
    code: "T17",
    name: "Turf 17 · SecTech & Chem Synthesis",
    shortName: "T17",
    tagline: "Koforidua SecTech campus, cocoa works & cartel lab (Plot #17)",
    parentDistrictId: "kisseman",
    box: [150, 240, -76, -18],
    tier: 3,
    landmarkFeature: "SecTech Campus & Meth Lab",
    plotCoord: [192, -46],
  },
  {
    id: "zone_18",
    zoneNumber: 19,
    code: "T19",
    name: "Turf 19 · West Marsh Synthesis",
    shortName: "T19",
    tagline: "Bonded marsh cold store, express fuel & west lab (Plot #19)",
    parentDistrictId: "spintexw",
    box: [-240, -176, -18, 76],
    tier: 3,
    landmarkFeature: "West Marsh Cold Store & Lab",
    plotCoord: [-206, 28],
  },
  {
    id: "zone_19",
    zoneNumber: 3,
    code: "T03",
    name: "Turf 03 · Makola Market Square",
    shortName: "T03",
    tagline: "Makola Grand Market, bottling works & Circle Mafia HQ (Plot #3)",
    parentDistrictId: "makola",
    box: [-176, -116, -18, 76],
    tier: 2,
    landmarkFeature: "Makola Grand Market & Bottling Plant",
    plotCoord: [-144, 38],
  },
  {
    id: "zone_20",
    zoneNumber: 2,
    code: "T02",
    name: "Turf 02 · Rail Crossroads West",
    shortName: "T02",
    tagline: "Central Rail Terminal, Herbal Farm & Foundry crossroads (Plot #2)",
    parentDistrictId: "agbogbloshie",
    box: [-116, -60, -18, 76],
    tier: 1,
    landmarkFeature: "Central Rail Terminal & Farm",
    plotCoord: [-88, 34],
  },
  {
    id: "zone_21",
    zoneNumber: 1,
    code: "T01",
    name: "Turf 01 · Central High Street",
    shortName: "T01",
    tagline: "Starter turf: Home Base, Market, Bank, Police HQ, Hospital & Plot #1",
    parentDistrictId: "highstreet",
    box: [-60, 56, -18, 76],
    tier: 1,
    landmarkFeature: "Central High Street & Home Base",
    plotCoord: [-4, 24],
  },
  {
    id: "zone_22",
    zoneNumber: 6,
    code: "T06",
    name: "Turf 06 · Osu Oxford Strip",
    shortName: "T06",
    tagline: "Osu Highlife Studio, boutique arcade & Osu Silk estate (Plot #6)",
    parentDistrictId: "osu",
    box: [56, 144, -18, 76],
    tier: 2,
    landmarkFeature: "Osu Oxford Strip & Studio",
    plotCoord: [92, 22],
  },
  {
    id: "zone_23",
    zoneNumber: 13,
    code: "T13",
    name: "Turf 13 · Eastern Hub & Casino",
    shortName: "T13",
    tagline: "Underground Casino, VIP Boutique, Cyber Hub & BOST fuel (Plot #13)",
    parentDistrictId: "ashaiman",
    box: [144, 240, -18, 76],
    tier: 3,
    landmarkFeature: "Eastern Casino, Boutique & BOST",
    plotCoord: [186, 24],
  },
  {
    id: "zone_24",
    zoneNumber: 20,
    code: "T20",
    name: "Turf 20 · Labadi West Coast",
    shortName: "T20",
    tagline: "SW highway bend, beachfront flats & West X-Studio (Plot #20)",
    parentDistrictId: "labadiw",
    box: [-240, -150, 76, 138],
    tier: 3,
    landmarkFeature: "Labadi Coast & X-Studio",
    plotCoord: [-188, 106],
  },
  {
    id: "zone_25",
    zoneNumber: 9,
    code: "T09",
    name: "Turf 09 · Sukura & Stadium",
    shortName: "T09",
    tagline: "SW Community Stadium, Cathedral Ridge & Grocery Row (Plot #9)",
    parentDistrictId: "sukura",
    box: [-150, -68, 76, 138],
    tier: 2,
    landmarkFeature: "South-West Stadium & Cathedral",
    plotCoord: [-110, 106],
  },
  {
    id: "zone_26",
    zoneNumber: 7,
    code: "T07",
    name: "Turf 07 · Chorkor Strait & Peak",
    shortName: "T07",
    tagline: "Dry-Port Mineral Berth, conical gold peak & rail bridge (Plot #7)",
    parentDistrictId: "chorkor",
    box: [-68, 20, 76, 138],
    tier: 1,
    landmarkFeature: "Chorkor Peak & Dry-Port Berth",
    plotCoord: [-16, 106],
  },
  {
    id: "zone_27",
    zoneNumber: 8,
    code: "T08",
    name: "Turf 08 · Kejetia & Wetlands",
    shortName: "T08",
    tagline: "Kejetia Grand Lorry Station, resort hotel & Junction Kings (Plot #8)",
    parentDistrictId: "kejetia",
    box: [20, 130, 76, 138],
    tier: 2,
    landmarkFeature: "Kejetia Grand Lorry Station",
    plotCoord: [62, 106],
  },
  {
    id: "zone_28",
    zoneNumber: 15,
    code: "T15",
    name: "Turf 15 · Sakumono Silos & Studio",
    shortName: "T15",
    tagline: "Export yard, agribusiness silos & Velvet X-Studio (Plot #15)",
    parentDistrictId: "sakumono",
    box: [130, 240, 76, 138],
    tier: 3,
    landmarkFeature: "Agribusiness Silos & X-Studio",
    plotCoord: [178, 106],
  },
  {
    id: "zone_29",
    zoneNumber: 33,
    code: "T33",
    name: "Turf 33 · Iron Throne Overlook",
    shortName: "T33",
    tagline: "SW sovereign overlook: Big Man enclave & summit studio (Plot #33)",
    parentDistrictId: "ironthrone",
    box: [-240, -144, 138, 200],
    tier: 4,
    landmarkFeature: "Iron Throne & Big Man Overlook",
    plotCoord: [-190, 166],
  },
  {
    id: "zone_30",
    zoneNumber: 10,
    code: "T10",
    name: "Turf 10 · Jamestown Creek",
    shortName: "T10",
    tagline: "Pra River Barge clearing agency & Kpakpa compound (Plot #10)",
    parentDistrictId: "jamestown",
    box: [-144, -48, 138, 200],
    tier: 2,
    landmarkFeature: "Pra River Barge & Kpakpa HQ",
    plotCoord: [-96, 166],
  },
  {
    id: "zone_31",
    zoneNumber: 11,
    code: "T11",
    name: "Turf 11 · Tutuka Rail & Trade Hub",
    shortName: "T11",
    tagline: "Bullion Trade Hub, South Rail Heavy Works & Coastal HQ (Plot #11)",
    parentDistrictId: "tutuka",
    box: [-48, 48, 138, 200],
    tier: 3,
    landmarkFeature: "Bullion Trade Hub & South Rail",
    plotCoord: [4, 166],
  },
  {
    id: "zone_32",
    zoneNumber: 12,
    code: "T12",
    name: "Turf 12 · Tema Harbour & Labone",
    shortName: "T12",
    tagline: "Tema Deepwater Harbour & Labone Private Wealth Bank (Plot #12)",
    parentDistrictId: "labone",
    box: [48, 144, 138, 200],
    tier: 3,
    landmarkFeature: "Tema Harbour & Labone Bank",
    plotCoord: [98, 166],
  },
  {
    id: "zone_33",
    zoneNumber: 14,
    code: "T14",
    name: "Turf 14 · East Port Escarpment",
    shortName: "T14",
    tagline: "SE ridge cyber hub & Tema Container Cartel redoubt (Plot #14)",
    parentDistrictId: "tema",
    box: [144, 240, 138, 200],
    tier: 3,
    landmarkFeature: "SE Escarpment & Container Cartel",
    plotCoord: [188, 166],
  },
];
export const EMPIRE_TURF_BY_ID: Record<string, EmpireTurfSpec> = Object.fromEntries(EMPIRE_33_TURFS.map((t) => [t.id, t]));
export function getEmpireTurfAt(x: number, z: number): EmpireTurfSpec | null {
  for (let i = 0; i < EMPIRE_33_TURFS.length; i++) {
    const t = EMPIRE_33_TURFS[i];
    const [bx0, bx1, bz0, bz1] = t.box;
    if (x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1) return t;
  }
  return null;
}
export function isInDenseSlumPocket(x: number, z: number): boolean {
  const turf = getEmpireTurfAt(x, z);
  if (!turf || turf.tier !== 1) return false;
  if (getUrbanClusterAt(x, z)) return true;
  const pocketNoise = Math.sin(x * 0.044 + 0.85) * Math.cos(z * 0.048 - 0.65) + 0.42 * Math.cos((x - z) * 0.032);
  return pocketNoise > 0.04;
}
export type EmpireBuildingSource = "downtown" | "outer" | "mega" | "chain";
export type EmpireBuildingKind =
  | "post_office"
  | "fuel"
  | "transit"
  | "library"
  | "shops"
  | "hospital"
  | "hotel"
  | "bank"
  | "cultural"
  | "makola"
  | "chop_bar"
  | "fort"
  | "exec_tower"
  | "university"
  | "theatre"
  | "black_star"
  | "mosque"
  | "cathedral"
  | "stadium"
  | "mega_lorry"
  | "mega_harbour"
  | "mega_concert"
  | "mega_train"
  | "mega_airport"
  | "mega_mine"
  | "mega_makola"
  | "mega_racing"
  | "mega_golf"
  | "mega_achimota"
  | "mega_sectech"
  | "mega_prison"
  | "chain_shop"
  | "chain_factory"
  | "chain_container"
  | "chain_farm";
export interface EmpireBuildingSpec {
  key: string;
  source: EmpireBuildingSource;
  id: string;
  name: string;
  kind: EmpireBuildingKind;
  x: number;
  z: number;
  rotY: number;
  hw: number;
  hd: number;
  roofY: number;
  zoomZoneId: string | null;
}
export interface RivalStrongholdSpec {
  zoneId: string;
  name: string;
  x: number;
  z: number;
  rotY: number;
  roofY: number;
  style: "villa" | "warehouse" | "fire" | "ghetto";
}
interface OccupiedPad {
  x: number;
  z: number;
  r: number;
}
export interface CoreFacilitySite {
  id: string;
  name: string;
  sheetTitle?: string;
  subtitle?: string;
  x: number;
  z: number;
  y: number;
  rotY: number;
}
interface LogicalRoadAccess {
  roadX: number;
  roadZ: number;
  roadTanX: number;
  roadTanZ: number;
  roadHalfW: number;
  edgeDist: number;
  isPrimary: boolean;
  isDirt: boolean;
  blocked: boolean;
}
function closestSegmentOnPolyline(
  x: number,
  z: number,
  pts: Array<[number, number]>
): { x: number; z: number; dist: number; tanX: number; tanZ: number; isNearEndpoint: boolean } {
  let minSq = Infinity;
  let bestX = pts[0]?.[0] ?? x;
  let bestZ = pts[0]?.[1] ?? z;
  let bestTanX = 1;
  let bestTanZ = 0;
  let nearEnd = false;
  const lastIdx = pts.length - 2;
  for (let i = 0; i <= lastIdx; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const vx = bx - ax;
    const vz = bz - az;
    const wx = x - ax;
    const wz = z - az;
    const c1 = vx * wx + vz * wz;
    const c2 = vx * vx + vz * vz;
    const t = c1 <= 0 ? 0 : c2 <= c1 ? 1 : c1 / (c2 || 1e-9);
    const cx = ax + t * vx;
    const cz = az + t * vz;
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < minSq) {
      minSq = dSq;
      bestX = cx;
      bestZ = cz;
      const segLen = Math.sqrt(c2) || 1;
      bestTanX = vx / segLen;
      bestTanZ = vz / segLen;
      nearEnd = (i === 0 && t * segLen < 3.2) || (i === lastIdx && (1 - t) * segLen < 3.2);
    }
  }
  return { x: bestX, z: bestZ, dist: Math.sqrt(minSq), tanX: bestTanX, tanZ: bestTanZ, isNearEndpoint: nearEnd };
}
function findBestLogicalRoadAccess(bx: number, bz: number): LogicalRoadAccess {
  let bestScore = Infinity;
  let best: LogicalRoadAccess = {
    roadX: bx,
    roadZ: bz + 4,
    roadTanX: 1,
    roadTanZ: 0,
    roadHalfW: 2.0,
    edgeDist: Infinity,
    isPrimary: false,
    isDirt: false,
    blocked: true,
  };
  const evalGroup = (roads: SplineSpec[], tierPenalty: number, isPrimary: boolean, isDirt: boolean) => {
    for (const r of roads) {
      const res = closestSegmentOnPolyline(bx, bz, r.points);
      const edgeDist = res.dist - r.width * 0.5;
      let penalty = tierPenalty + (res.isNearEndpoint ? 3.5 : 0);
      let blocked = false;
      for (let s = 1; s <= 4; s++) {
        const f = s / 5;
        const mx = bx + (res.x - bx) * f;
        const mz = bz + (res.z - bz) * f;
        if (getRailDist(mx, mz) < 1.8) { penalty += 95; blocked = true; }
        if (getStreamDist(mx, mz) < 1.0) penalty += 28;
        if (getCoastSignedDist(mx, mz) > -1.2) { penalty += 140; blocked = true; }
      }
      const score = edgeDist + penalty;
      if (score < bestScore) {
        bestScore = score;
        best = {
          roadX: res.x,
          roadZ: res.z,
          roadTanX: res.tanX,
          roadTanZ: res.tanZ,
          roadHalfW: r.width * 0.5,
          edgeDist,
          isPrimary,
          isDirt,
          blocked,
        };
      }
    }
  };
  evalGroup(SUBROADS, 0, false, false);
  evalGroup(DIRT_ROADS, 2.5, false, true);
  evalGroup(SECONDARY_ROADS, 6.5, false, false);
  evalGroup(PRIMARY_HIGHWAYS, 46, true, false);
  return best;
}
function getStreetFacingYaw(x: number, z: number): number {
  const access = findBestLogicalRoadAccess(x, z);
  const dx = access.roadX - x;
  const dz = access.roadZ - z;
  if (dx * dx + dz * dz < 1e-4) return 0;
  return Number(Math.atan2(dx, dz).toFixed(3));
}
function isPadClear(
  x: number,
  z: number,
  clearanceR: number,
  occupied: OccupiedPad[],
  opts?: {allowOnRail?: boolean; allowNearWater?: boolean; allowInQuarry?: boolean; roadMin?: number; halfExtent?: number; relaxOccupiedScale?: number;}
): boolean {
  const ext = opts?.halfExtent ?? Math.max(2.6, clearanceR * 0.65);
  if (Math.abs(x) > MAP_HALF_W - 10 - ext * 0.3 || Math.abs(z) > MAP_HALF_D - 10 - ext * 0.3) return false;
  if (getCoastSignedDist(x, z) > -(ext + 6.8)) return false;
  const roadInfo = getNearestRoadDist(x, z);
  const sidewalkReserve = roadInfo.isPrimary ? 2.55 : 1.95;
  const roadMin = opts?.roadMin ?? (ext + sidewalkReserve);
  if (roadInfo.dist < roadMin) return false;
  if (getSubRoadDist(x, z) < ext + 1.65) return false;
  if (getDirtRoadDist(x, z) < ext + 1.45) return false;
  if (getHunterTrailDist(x, z) < ext * 0.72 + 0.75) return false;
  if (!opts?.allowOnRail && getRailDist(x, z) < ext + 2.0) return false;
  if (!opts?.allowNearWater && getStreamDist(x, z) < ext + 2.0) return false;
  if (opts?.allowNearWater && getStreamDist(x, z) < ext + 0.85) return false;
  if (getStreamBridgeDist(x, z) < ext + 2.8) return false;
  if (!opts?.allowInQuarry && Math.hypot(x - QUARRY_SITE.x, z - QUARRY_SITE.z) < QUARRY_SITE.radius + ext + 2.2) {return false;}
  for (const mp of RAW_MEGA_TERRAINS) {if (Math.abs(x - mp.x) < mp.rx * 0.90 + ext && Math.abs(z - mp.z) < mp.rz * 0.90 + ext) {return false;}}
  for (let i = 0; i < 2; i++) {const pk = MOUNTAIN_PEAKS[i]; if (Math.hypot(x - pk.x, z - pk.z) < 14.5 + ext) return false;}
  if (isPointInGreenPitch(x, z)) return false;
  // Reject steep cliffside pads so major compounds sit flat and grounded
  const y0 = getObuasiTerrainHeight(x, z);
  const yMax = Math.max(
    y0,
    getObuasiTerrainHeight(x + ext, z),
    getObuasiTerrainHeight(x - ext, z),
    getObuasiTerrainHeight(x, z + ext),
    getObuasiTerrainHeight(x, z - ext)
  );
  const yMin = Math.min(
    y0,
    getObuasiTerrainHeight(x + ext, z),
    getObuasiTerrainHeight(x - ext, z),
    getObuasiTerrainHeight(x, z + ext),
    getObuasiTerrainHeight(x, z - ext)
  );
  if (yMax - yMin > 3.6) return false;
  const occScale = opts?.relaxOccupiedScale ?? 1.0;
  for (let i = 0; i < occupied.length; i++) {
    const o = occupied[i];
    const minDist = (o.r + clearanceR) * occScale;
    const dx = x - o.x;
    const dz = z - o.z;
    if (dx * dx + dz * dz < minDist * minDist) return false;
  }
  return true;
}
function findClearPad(
  prefX: number,
  prefZ: number,
  clearanceR: number,
  occupied: OccupiedPad[],
  opts?: {minX?: number; maxX?: number; minZ?: number; maxZ?: number; allowOnRail?: boolean; allowNearWater?: boolean; allowInQuarry?: boolean; roadMin?: number; halfExtent?: number;}
): [number, number] {
  const minX = opts?.minX ?? -MAP_HALF_W + 12;
  const maxX = opts?.maxX ?? MAP_HALF_W - 12;
  const minZ = opts?.minZ ?? -MAP_HALF_D + 12;
  const maxZ = opts?.maxZ ?? MAP_HALF_D - 12;
  const clampX = (v: number) => Math.max(minX, Math.min(maxX, v));
  const clampZ = (v: number) => Math.max(minZ, Math.min(maxZ, v));
  const sx = clampX(prefX);
  const sz = clampZ(prefZ);
  if (isPadClear(sx, sz, clearanceR, occupied, opts)) {occupied.push({ x: sx, z: sz, r: clearanceR }); return [Number(sx.toFixed(2)), Number(sz.toFixed(2))];}
  for (let ring = 2.5; ring <= 52; ring += 2.5) {
    const steps = ring <= 15 ? 16 : 24;
    for (let a = 0; a < steps; a++) {
      const ang = (a / steps) * Math.PI * 2;
      const cx = clampX(sx + Math.cos(ang) * ring);
      const cz = clampZ(sz + Math.sin(ang) * ring);
      if (isPadClear(cx, cz, clearanceR, occupied, opts)) {occupied.push({ x: cx, z: cz, r: clearanceR }); return [Number(cx.toFixed(2)), Number(cz.toFixed(2))];}
    }
  }
  // Fine deterministic box grid scan (nearest clear pad within bounds, relaxing only neighbor padding if tightly packed)
  for (const relax of [0.85, 0.72]) {
    let bestX = NaN;
    let bestZ = NaN;
    let bestD2 = Infinity;
    for (let gx = minX + 2; gx <= maxX - 2; gx += 4) {
      for (let gz = minZ + 2; gz <= maxZ - 2; gz += 4) {
        if (!isPadClear(gx, gz, clearanceR, occupied, { ...opts, relaxOccupiedScale: relax })) continue;
        const d2 = (gx - sx) * (gx - sx) + (gz - sz) * (gz - sz);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestX = gx;
          bestZ = gz;
        }
      }
    }
    if (Number.isFinite(bestX) && Number.isFinite(bestZ)) {
      occupied.push({ x: bestX, z: bestZ, r: clearanceR });
      return [Number(bestX.toFixed(2)), Number(bestZ.toFixed(2))];
    }
  }
  // Final safe fallback outside strict turf bounds (never overlapping roads/rivers/rail/mega-sites)
  for (let ring = 8; ring <= 90; ring += 4) {
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2;
      const cx = Math.max(-MAP_HALF_W + 14, Math.min(MAP_HALF_W - 14, sx + Math.cos(ang) * ring));
      const cz = Math.max(-MAP_HALF_D + 14, Math.min(MAP_HALF_D - 14, sz + Math.sin(ang) * ring));
      if (isPadClear(cx, cz, clearanceR, occupied, { ...opts, relaxOccupiedScale: 0.78 })) {
        occupied.push({ x: cx, z: cz, r: clearanceR });
        return [Number(cx.toFixed(2)), Number(cz.toFixed(2))];
      }
    }
  }
  occupied.push({ x: sx, z: sz, r: clearanceR });
  return [Number(sx.toFixed(2)), Number(sz.toFixed(2))];
}
const _occupied: OccupiedPad[] = [];
_occupied.push({ x: QUARRY_SITE.x, z: QUARRY_SITE.z, r: 16.0 });
_occupied.push({ x: -81.5, z: -8, r: 9.5 });
for (const mp of RAW_MEGA_TERRAINS) {_occupied.push({ x: mp.x, z: mp.z, r: Math.max(mp.rx, mp.rz) * 0.65 });}
for (const turf of EMPIRE_33_TURFS) {
  const [bx0, bx1, bz0, bz1] = turf.box;
  const [px, pz] = findClearPad(turf.plotCoord[0], turf.plotCoord[1], 5.6, _occupied, {
    minX: bx0 + 6,
    maxX: bx1 - 6,
    minZ: bz0 + 6,
    maxZ: bz1 - 6,
    halfExtent: 3.0,
    allowNearWater: turf.id === "zone_27" || turf.id === "zone_18",
  });
  turf.plotCoord = [px, pz];
}
export const NEW_TURF_PLOT_ORDER: string[] = [
  "zone_21", "zone_20", "zone_19", "zone_14", "zone_15", "zone_22", "zone_26",
  "zone_27", "zone_25", "zone_30", "zone_31", "zone_32", "zone_23", "zone_33",
  "zone_28", "zone_16", "zone_17", "zone_13", "zone_18", "zone_24", "zone_12",
  "zone_7",  "zone_8",  "zone_9",  "zone_10", "zone_11", "zone_6",  "zone_1",
  "zone_2",  "zone_3",  "zone_4",  "zone_5",  "zone_29",
];
export const NEW_LAND_COORDS: Array<[number, number]> = NEW_TURF_PLOT_ORDER.map((zid) => {const turf = EMPIRE_TURF_BY_ID[zid]; return turf ? turf.plotCoord : [0, 0];});
const _rawFacilityPrefs: Array<{ x: number; z: number; turfId: string }> = [
  { x: -34,  z: 14,  turfId: "zone_21" }, // Central HQ Annex (Turf 1)
  { x: -138, z: 14,  turfId: "zone_19" }, // Makola Annex (Turf 3)
  { x: 76,   z: 18,  turfId: "zone_22" }, // Osu Oxford Annex (Turf 6)
  { x: 170,  z: 12,  turfId: "zone_23" }, // Eastern Hub Annex (Turf 13)
  { x: -78,  z: -94, turfId: "zone_8"  }, // Upper Terrace Annex (Turf 23)
  { x: 46,   z: 102, turfId: "zone_27" }, // Kejetia Annex (Turf 8)
];
export const NEW_FACILITY_COORDS: Array<[number, number]> = _rawFacilityPrefs.map(({ x: fx, z: fz, turfId }) => {
  const turf = EMPIRE_TURF_BY_ID[turfId];
  return findClearPad(fx, fz, 5.4, _occupied, turf ? {minX: turf.box[0] + 6, maxX: turf.box[1] - 6, minZ: turf.box[2] + 6, maxZ: turf.box[3] - 6, halfExtent: 3.0,} : { halfExtent: 3.0 });
});
function placeCore(
  id: string,
  name: string,
  px: number,
  pz: number,
  y: number,
  radius = 6.2,
  extra?: { sheetTitle?: string; subtitle?: string; allowInQuarry?: boolean; turfId?: string }
): CoreFacilitySite {
  if (extra?.allowInQuarry) {return {id, name, x: px, z: pz, y, rotY: getStreetFacingYaw(px, pz), sheetTitle: extra.sheetTitle, subtitle: extra.subtitle,};}
  const turf = extra?.turfId ? EMPIRE_TURF_BY_ID[extra.turfId] : null;
  const [x, z] = findClearPad(px, pz, radius, _occupied, turf ? {minX: turf.box[0] + 6, maxX: turf.box[1] - 6, minZ: turf.box[2] + 6, maxZ: turf.box[3] - 6, halfExtent: 5.0,} : { halfExtent: 5.1 });
  return {id, name, x, z, y, rotY: getStreetFacingYaw(x, z), sheetTitle: extra?.sheetTitle, subtitle: extra?.subtitle,};
}
export const NEW_CORE_FACILITY_SITES: Record<string, CoreFacilitySite> = {
  mansion:     placeCore("mansion",     "Home Base",    -14,   34,  7.4, 6.2, { turfId: "zone_21" }),
  market:      placeCore("market",      "Market",       -28,   48,  6.8, 6.2, { turfId: "zone_21" }),
  bank:        placeCore("statement",   "Bank",         -44,   34,  8.8, 6.0, { turfId: "zone_21" }),
  police:      placeCore("heat",        "Police HQ",    -28,   18,  8.2, 6.0, { turfId: "zone_21" }),
  clinic:      placeCore("medical",     "Hospital",      18,   20,  8.2, 6.0, { turfId: "zone_21" }),
  farm:        placeCore("farm",        "Farm",         -78,   54,  6.6, 6.4, { turfId: "zone_20" }),
  mining:      placeCore("mining",      "Apex Gold Mine", QUARRY_SITE.x, QUARRY_SITE.z, 9.6, 8.5, { allowInQuarry: true, sheetTitle: "Obuasi Apex Gold Mine", subtitle: "Open-Pit Gold Mine & Excavators" }),
  workshop:    placeCore("workshop",    "Forge",        -88,  -46,  7.6, 6.2, { turfId: "zone_14" }),
  church:      placeCore("church",      "Church",       -10,  -58,  9.2, 6.0, { turfId: "zone_15" }),
  streaming:   placeCore("streaming",   "Streaming",     30,  -56,  7.8, 6.0, { turfId: "zone_15" }),
  musicstudio: placeCore("musicstudio", "Studio",       114,   48,  8.2, 6.0, { turfId: "zone_22" }),
  commodities: placeCore("commodities", "Trade Hub",    -30,  158,  7.8, 6.2, { turfId: "zone_31" }),
  betting:     placeCore("betting",     "Casino",       162,   32,  8.2, 6.2, { turfId: "zone_23" }),
  shop:        placeCore("shop",        "Boutique",     198,   14,  6.8, 6.0, { turfId: "zone_23" }),
  cyberfraud:  placeCore("cyberfraud",  "Cyber Scam",   162,   -4,  7.6, 6.0, { turfId: "zone_23" }),
  xstudio:     placeCore("xstudio",     "X-Studio",     158,  116,  7.8, 6.0, { turfId: "zone_28" }),
  methlab:     placeCore("methlab",     "Meth Lab",     188,  -42,  8.2, 6.2, { turfId: "zone_17" }),
  luxury:      placeCore("luxury",      "VIP Heliport", 160, -102, 13.2, 6.6, {turfId: "zone_11", sheetTitle: "Highland Heliport · Luxury", subtitle: "Jets, Exotic Cars & Estates",}),
  robbery:     placeCore("robbery",     "Assassins",   -174, -158,  7.6, 6.0, { turfId: "zone_1" }),
  bigman:      placeCore("bigman",      "Big Man",     -186,  158,  7.8, 6.4, {turfId: "zone_29", sheetTitle: "Highland Overlook · Big Man", subtitle: "Political Immunity & Elite Contacts",}),
};
const _buildingsList: EmpireBuildingSpec[] = [];
function addBuilding(
  source: EmpireBuildingSource,
  id: string,
  name: string,
  kind: EmpireBuildingKind,
  prefX: number,
  prefZ: number,
  radius: number,
  hw: number,
  hd: number,
  roofY: number,
  rotY = 0,
  zoomZoneId: string | null = null,
  opts?: {fixed?: boolean; allowOnRail?: boolean; allowNearWater?: boolean; turfId?: string;}
) {
  let x = prefX;
  let z = prefZ;
  let yaw = rotY;
  if (!opts?.fixed) {
    const ext = Math.hypot(hw, hd) * 1.38;
    const turf = opts?.turfId ? EMPIRE_TURF_BY_ID[opts.turfId] : null;
    [x, z] = findClearPad(prefX, prefZ, Math.max(radius, ext + 0.8), _occupied, {
      allowOnRail: opts?.allowOnRail,
      allowNearWater: opts?.allowNearWater,
      halfExtent: ext,
      ...(turf ? {minX: turf.box[0] + 5, maxX: turf.box[1] - 5, minZ: turf.box[2] + 5, maxZ: turf.box[3] - 5,} : {}),
    });
    yaw = rotY !== 0 ? rotY : getStreetFacingYaw(x, z);
  }
  _buildingsList.push({key: `${source}:${id}`, source, id, name, kind, x, z, rotY: yaw, hw, hd, roofY, zoomZoneId,});
}
addBuilding("mega", "mine", "Apex Gold Mine", "mega_mine", QUARRY_SITE.x, QUARRY_SITE.z, 15.0, 12.0, 10.0, 7.8, 0, "mega_mine", { fixed: true });
addBuilding("mega", "airport", "Kotoka International Airport", "mega_airport", 18, -136, 56.0, 56.0, 19.0, 14.2, 0, "mega_airport", { fixed: true });
addBuilding("mega", "harbour", "Tema Deepwater Harbour", "mega_harbour", 124, 185, 20.0, 19.0, 12.0, 6.4, 0, "mega_harbour", { fixed: true });
addBuilding("mega", "makolaGrandMarket", "Makola Grand Market", "mega_makola", -134, 22, 11.0, 8.0, 7.0, 5.4, 0, "mega_makola", { fixed: true });
addBuilding("mega", "kejetiaLorryStation", "Kejetia Grand Lorry Station", "mega_lorry", 112, 98, 11.5, 9.0, 7.5, 5.4, 0, "mega_kejetia", { fixed: true });
addBuilding("mega", "trainStation", "Central Rail Terminal", "mega_train", -81.5, -8, 12.0, 9.0, 4.0, 6.8, 1.39, "mega_train", { fixed: true });
addBuilding("mega", "racing", "Accra Street Racing Circuit", "mega_racing", 96, -42, 14.0, 11.0, 9.0, 5.4, 0, "mega_racing", { fixed: true });
addBuilding("mega", "golf", "Royal Accra Golf Club", "mega_golf", 162, -92, 14.0, 11.0, 9.0, 5.2, 0, "mega_golf", { fixed: true });
addBuilding("mega", "concert", "National Concert Arena", "mega_concert", 26, -32, 11.0, 8.5, 7.5, 5.8, 0, "mega_concert", { fixed: true });
addBuilding("mega", "koforiduaSecTech", "Koforidua SecTech Campus", "mega_sectech", 152, -26, 10.0, 8.0, 6.5, 5.4, 0, "mega_sectech", { fixed: true });
addBuilding("mega", "achimota", "Achimota Forest Sanctuary", "mega_achimota", 114, -144, 10.0, 8.0, 7.0, 5.4, 0, "mega_achimota", { fixed: true });
addBuilding("mega", "prison", "Nsawam Maximum Prison", "mega_prison", -210, -158, 13.5, 11.0, 10.0, 6.8, 0, "mega_prison", { fixed: true });
addBuilding("downtown", "post_office", "Central Post & MoMo Kiosk", "post_office", 12, 34, 4.2, 1.8, 1.5, 4.8, 0, "dt_post_office", { turfId: "zone_21" });
addBuilding("downtown", "fuel", "Downtown 24/7 Fuel Station", "fuel", -44, 18, 4.2, 1.8, 1.6, 3.4, 0, "dt_fuel", { turfId: "zone_21" });
addBuilding("downtown", "transit_terminal", "Central Trotro Terminal", "transit", -8, 54, 4.2, 1.8, 1.5, 4.4, 0, "dt_transit_terminal", { turfId: "zone_21" });
addBuilding("downtown", "health_library", "Health & Pharma Supply Hub", "library", 34, 34, 4.2, 1.8, 1.5, 4.2, 0, "dt_health_library", { turfId: "zone_21" });
addBuilding("downtown", "shops", "Osu Cozy Mall", "shops", 18, 52, 4.6, 2.4, 2.0, 4.4, 0, "dt_shops", { turfId: "zone_21" });
addBuilding("downtown", "hospital", "General Hospital Specialist Wing", "hospital", 34, 18, 4.4, 2.0, 1.6, 5.2, 0, "dt_hospital", { turfId: "zone_21" });
addBuilding("downtown", "boutique_hotel", "Gold Trade Presidential Suites", "hotel", -44, 52, 4.6, 2.1, 1.7, 7.2, 0, "dt_boutique_hotel", { turfId: "zone_21" });
addBuilding("downtown", "bank_of_ghana", "Central Reserve Vault", "bank", -16, 10, 4.6, 2.1, 1.7, 5.8, 0, "dt_bank_of_ghana", { turfId: "zone_21" });
addBuilding("downtown", "cultural_center", "Civic Rotunda State Strongroom", "cultural", 6, 10, 4.6, 2.0, 1.6, 4.8, 0, "dt_cultural_center", { turfId: "zone_21" });
addBuilding("downtown", "makola", "Makola Market Circle", "makola", 34, 54, 5.4, 3.6, 3.4, 4.0, 0, "dt_makola", { turfId: "zone_21" });
addBuilding("outer", "ext_chop_garden", "Highlife Chop Bar Garden", "chop_bar", -96, 44, 4.6, 2.2, 1.8, 3.8, 0, "outer_ext_chop_garden");
addBuilding("outer", "ext_makola_1", "Central Wholesale & Timber Stalls", "makola", -154, 12, 6.0, 3.6, 3.4, 4.0, 0, "outer_ext_makola_1");
addBuilding("outer", "ext_hotel_2", "Coastal Beach Resort Hotel", "hotel", 66, 86, 4.8, 2.1, 1.7, 7.2, 0, "outer_ext_hotel_2");
addBuilding("outer", "ext_jamestown_fort", "Pra River Barge & Clearing Agency", "fort", -92, 152, 5.0, 2.5, 2.2, 5.2, 0, "outer_ext_jamestown_fort", { allowNearWater: true });
addBuilding("outer", "ext_fuel_1", "North Ring Tanker Fuel Depot", "fuel", -76, -110, 4.4, 1.8, 1.6, 3.4, 0, "outer_ext_fuel_1");
addBuilding("outer", "ext_univ_upsa", "Ridge Telecom & Commerce Tower", "exec_tower", 68, -6, 5.2, 2.2, 2.0, 9.6, 0, "outer_ext_univ_upsa");
addBuilding("outer", "ext_bank_1", "Labone Private Wealth Bank", "bank", 88, 148, 4.8, 2.1, 1.7, 5.8, 0, "outer_ext_bank_1");
addBuilding("outer", "ext_fuel_3", "BOST Petroleum Storage Office", "fuel", 184, 38, 4.4, 1.8, 1.6, 3.4, 0, "outer_ext_fuel_3");
addBuilding("outer", "ext_hotel_1", "East Ridge Executive Tower", "exec_tower", 136, -34, 5.2, 2.2, 2.0, 9.6, 0, "outer_ext_hotel_1");
addBuilding("outer", "ext_univ_west", "Technical Data & Crypto Vault", "university", -144, -46, 6.5, 4.5, 3.8, 5.6, 0, "outer_ext_univ_west");
addBuilding("outer", "ext_nat_theatre", "Civic Pavilion & Lotteries Vault", "theatre", -10, 62, 4.8, 2.6, 2.2, 5.4, 0, "outer_ext_nat_theatre", { turfId: "zone_21" });
addBuilding("outer", "ext_black_star", "Golden Valley Sovereign Arch Vault", "black_star", 16, -42, 5.0, 2.4, 2.0, 5.6, 0, "outer_ext_black_star");
addBuilding("outer", "ext_mosque_kanda", "Highland Zongo Grand Mosque", "mosque", -64, -36, 5.2, 2.8, 2.6, 6.0, 0, "outer_ext_mosque_kanda");
addBuilding("outer", "ext_lorry_park", "Northern Ridge Lorry Toll Vault", "chop_bar", -96, -148, 4.8, 2.2, 1.8, 3.8, 0, "outer_ext_lorry_park");
addBuilding("outer", "ext_cathedral_ridge", "South-West Ridge Cathedral", "cathedral", -114, 108, 4.8, 2.2, 2.2, 6.4, 0, "outer_ext_cathedral_ridge");
addBuilding("outer", "ext_stad_1", "South-West Community Stadium", "stadium", -124, 82, 6.5, 4.2, 4.5, 4.6, 0, "outer_ext_stad_1");
addBuilding("outer", "ext_fuel_2", "West Gateway Express Station", "fuel", -196, 18, 4.4, 1.8, 1.6, 3.4, 0, "outer_ext_fuel_2");
addBuilding("outer", "ext_transit_1", "Eastern Hub Transit Terminal", "transit", 174, 8, 4.6, 1.8, 1.5, 4.4, 0, "outer_ext_transit_1");
addBuilding("outer", "ext_cult_1", "Mid-East Cultural Lounge", "cultural", 68, 36, 4.6, 2.0, 1.6, 4.8, 0, "outer_ext_cult_1");
addBuilding("outer", "ext_hosp_1", "East Valley Medical Clinic", "hospital", 168, -14, 4.6, 2.0, 1.6, 5.2, 0, "outer_ext_hosp_1");
addBuilding("outer", "ext_lib_1", "Foothill Innovation Library", "library", 104, -54, 4.4, 1.8, 1.5, 4.2, 0, "outer_ext_lib_1");
addBuilding("chain", "chain_shop_1", "Golden Mile Betting Shop", "chain_shop", 44, 42, 4.4, 2.5, 2.2, 4.4, 0, "chain_chain_shop_1", { turfId: "zone_21" });
addBuilding("chain", "chain_shop_2", "Central Retail Depot", "chain_shop", -28, 62, 4.4, 2.5, 2.2, 4.4, 0, "chain_chain_shop_2", { turfId: "zone_21" });
addBuilding("chain", "chain_shop_3", "West Town Electronics Row", "chain_shop", -152, -20, 4.6, 2.5, 2.2, 4.4, 0, "chain_chain_shop_3");
addBuilding("chain", "chain_shop_4", "West Marsh Cold Store", "chain_shop", -188, 46, 4.6, 2.5, 2.2, 4.4, 0, "chain_chain_shop_4");
addBuilding("chain", "chain_shop_5", "East Town Retail Plaza", "chain_shop", 196, 28, 4.6, 2.5, 2.2, 4.4, 0, "chain_chain_shop_5");
addBuilding("chain", "chain_shop_6", "South Gate Grocery Row", "chain_shop", -128, 126, 4.6, 2.5, 2.2, 4.4, 0, "chain_chain_shop_6");
addBuilding("chain", "chain_shop_7", "East Legon Boutique Arcade", "chain_shop", 118, 22, 4.6, 2.5, 2.2, 4.4, 0, "chain_chain_shop_7");
addBuilding("chain", "chain_shop_8", "Adansi High Street Auto & Mart Row", "chain_shop", -76, 52, 4.6, 2.5, 2.2, 4.4, 0, "chain_chain_shop_8");
addBuilding("chain", "chain_container_1", "West Harbour Container Yard", "chain_container", 72, 48, 5.2, 3.0, 2.6, 4.6, 0, "chain_chain_container_1");
addBuilding("chain", "chain_container_2", "Meridian Supply Container Berth", "chain_container", 136, 62, 5.2, 3.0, 2.6, 4.6, 0, "chain_chain_container_2");
addBuilding("chain", "chain_container_3", "East Port Export Processing Yard", "chain_container", 148, 86, 5.2, 3.0, 2.6, 4.6, 0, "chain_chain_container_3");
addBuilding("chain", "chain_container_4", "Dry-Port Mineral Berth Depot", "chain_container", -40, 124, 5.2, 3.0, 2.6, 4.6, 0, "chain_chain_container_4");
addBuilding("chain", "chain_container_5", "Bonded Freight Logistics Yard", "chain_container", -176, 62, 5.2, 3.0, 2.6, 4.6, 0, "chain_chain_container_5");
addBuilding("chain", "chain_container_6", "North Rail Freight Container Hub", "chain_container", -22, -118, 5.2, 3.0, 2.6, 4.6, 0, "chain_chain_container_6");
addBuilding("chain", "chain_factory_1", "Valley Cocoa Processing Factory", "chain_factory", 154, -46, 5.8, 3.6, 3.2, 7.6, 0, "chain_chain_factory_1");
addBuilding("chain", "chain_factory_2", "Minerals Smelter & Dispatch", "chain_factory", 44, -84, 5.8, 3.6, 3.2, 7.6, 0, "chain_chain_factory_2");
addBuilding("chain", "chain_factory_3", "Ashanti Cement & Clinker Mill", "chain_factory", -86, -60, 5.8, 3.6, 3.2, 7.6, 0, "chain_chain_factory_3");
addBuilding("chain", "chain_factory_4", "Central Steel & Gold Foundry", "chain_factory", -86, 12, 5.8, 3.6, 3.2, 7.6, 0, "chain_chain_factory_4");
addBuilding("chain", "chain_factory_5", "Beverage Bottling Plant", "chain_factory", -156, 36, 5.8, 3.6, 3.2, 7.6, 0, "chain_chain_factory_5");
addBuilding("chain", "chain_factory_6", "West Industrial Textile Mill", "chain_factory", -156, -12, 5.8, 3.6, 3.2, 7.6, 0, "chain_chain_factory_6");
addBuilding("chain", "chain_factory_7", "South Rail Heavy Works", "chain_factory", -18, 138, 5.8, 3.6, 3.2, 7.6, 0, "chain_chain_factory_7");
addBuilding("chain", "chain_farm_1", "North-West Cocoa Estate", "chain_farm", -164, -92, 5.2, 3.2, 2.8, 4.2, 0, "chain_chain_farm_1");
addBuilding("chain", "chain_farm_5", "East Valley Agribusiness Silos", "chain_farm", 198, 108, 5.2, 3.2, 2.8, 4.2, 0, "chain_chain_farm_5");
export const EMPIRE_BUILDINGS_LIST: EmpireBuildingSpec[] = _buildingsList;
export const EMPIRE_BUILDINGS: Record<string, EmpireBuildingSpec> = Object.fromEntries(_buildingsList.map((b) => [b.key, b]));
const RIVAL_DEFS: Array<{zoneId: string; name: string; prefX: number; prefZ: number; style: RivalStrongholdSpec["style"];}> = [
  { zoneId: "zone_30", name: "Creekside Compound",    prefX: -116, prefZ: 174, style: "villa" },
  { zoneId: "zone_31", name: "South Rail Bunker",     prefX:  22,  prefZ: 172, style: "warehouse" },
  { zoneId: "zone_14", name: "Quarry Rim Stronghold", prefX: -66,  prefZ: -44, style: "fire" },
  { zoneId: "zone_21", name: "High Street Stronghold", prefX:  40,  prefZ:   4, style: "ghetto" },
  { zoneId: "zone_22", name: "Mid-East VIP Estate",   prefX:  98,  prefZ:  40, style: "villa" },
  { zoneId: "zone_6",  name: "West Ridge Outpost",    prefX: -206, prefZ: -116, style: "fire" },
  { zoneId: "zone_27", name: "Wetland Loop Fortress", prefX:  68,  prefZ:  116, style: "ghetto" },
  { zoneId: "zone_10", name: "Quarry Ridge Bastion",  prefX:  88,  prefZ: -114, style: "warehouse" },
  { zoneId: "zone_19", name: "West Market Bastion",   prefX: -152, prefZ:  50, style: "villa" },
  { zoneId: "zone_23", name: "Eastern Syndicate HQ",  prefX:  208, prefZ:  48, style: "warehouse" },
  { zoneId: "zone_33", name: "SE Escarpment Redoubt", prefX:  208, prefZ:  176, style: "fire" },
];
export const RIVAL_STRONGHOLD_SITES: Record<string, RivalStrongholdSpec> = Object.fromEntries(
  RIVAL_DEFS.map((r) => {
    const turf = EMPIRE_TURF_BY_ID[r.zoneId];
    const [x, z] = findClearPad(r.prefX, r.prefZ, 5.2, _occupied, turf ? {minX: turf.box[0] + 8, maxX: turf.box[1] - 8, minZ: turf.box[2] + 8, maxZ: turf.box[3] - 8, halfExtent: 3.4,} : { halfExtent: 3.4 });
    const roofY = r.style === "fire" ? 5.0 : r.style === "warehouse" ? 4.8 : 4.2;
    return [r.zoneId, {zoneId: r.zoneId, name: r.name, x, z, rotY: getStreetFacingYaw(x, z), roofY, style: r.style,},];
  })
);
export type ExtraFacilityVisualKind =
  | "farm" | "mining" | "galamsey" | "methlab" | "church" | "musicstudio" | "xstudio" | "cyberfraud" | "streaming";
export interface ExtraFacilitySite extends CoreFacilitySite {
  siteKey: string;
  panelId: string;
  turfId: string;
  visualKind: ExtraFacilityVisualKind;
  isClone: boolean;
}
function placeExtraFacility(
  siteKey: string,
  panelId: string,
  name: string,
  turfId: string,
  visualKind: ExtraFacilityVisualKind,
  px: number,
  pz: number,
  y: number,
  subtitle: string,
  isClone: boolean,
  sheetTitle?: string
): ExtraFacilitySite {const placed = placeCore(panelId, name, px, pz, y, 5.8, {turfId, subtitle, sheetTitle: sheetTitle || name,}); return {...placed, siteKey, panelId, turfId, visualKind, isClone,};}
const _baseExtraFacilitySites: ExtraFacilitySite[] = [
  placeExtraFacility("church_mideast", "church", "Mid-East Chapel", "zone_22", "church", 126, 8, 9.0, "Revivals, Pastors & Offerings", true, "Mid-East Revival Chapel"),
  placeExtraFacility("church_kaneshie", "church", "Kaneshie Chapel", "zone_13", "church", -128, -48, 9.0, "Revivals, Pastors & Offerings", true, "Kaneshie Revival Chapel"),
  placeExtraFacility("meth_marsh", "methlab", "West Marsh Meth Lab", "zone_18", "methlab", -208, 42, 8.2, "Chemical Synthesis & Batch Cooks", true, "West Marsh Synthesis Lab"),
  placeExtraFacility("meth_upper", "methlab", "Upper Meth Lab", "zone_8", "methlab", -84, -114, 8.2, "Chemical Synthesis & Batch Cooks", true, "Upper Terrace Meth Lab"),
  placeExtraFacility("mine_saddle", "mining", "Saddle Gold Mine", "zone_9", "mining", -18, -112, 8.6, "Open-Pit Gold Mine & Excavators", true, "North Saddle Gold Mine"),
  placeExtraFacility("mine_canopy", "mining", "Highland Gold Mine", "zone_5", "mining", 186, -166, 8.6, "Highland Gold Mine & Excavators", true, "NE Canopy Gold Mine"),
  placeExtraFacility("stream_rail", "streaming", "South Rail Stream", "zone_31", "streaming", 26, 156, 7.8, "Live Broadcast & Creator Hub", true, "South Rail Streaming Hub"),
  placeExtraFacility("stream_achimota", "streaming", "Achimota Stream", "zone_4", "streaming", 84, -156, 7.8, "Creator Network & Live Streams", true, "Achimota Canopy Streaming Hub"),
  placeExtraFacility("scam_se", "cyberfraud", "SE Ridge Cyber Scam", "zone_33", "cyberfraud", 188, 168, 7.6, "Underground Wire & Server Ops", true, "SE Escarpment Cyber Scam Hub"),
  placeExtraFacility("scam_west", "cyberfraud", "West Valley Cyber", "zone_12", "cyberfraud", -196, -34, 7.6, "Digital Wire & Fraud Ops", true, "West Valley Cyber Scam Hub"),
  placeExtraFacility("studio_kejetia", "musicstudio", "Kejetia Studio", "zone_27", "musicstudio", 42, 112, 8.2, "Label, Artists & Royalties", true, "Kejetia Highlife Studio"),
  placeExtraFacility("studio_sw", "musicstudio", "Overlook Studio", "zone_29", "musicstudio", -166, 168, 8.2, "Record Label & Royalty Sessions", true, "Far SW Overlook Music Studio"),
  placeExtraFacility("xstudio_labadi", "xstudio", "Labadi X-Studio", "zone_24", "xstudio", -174, 96, 7.8, "Midnight Film Studio & Directors", true, "Labadi Coast X-Studio"),
  placeExtraFacility("xstudio_west", "xstudio", "West Ridge X-Studio", "zone_6", "xstudio", -192, -92, 7.8, "Velvet Midnight Productions", true, "Far West Clearing X-Studio"),
  placeExtraFacility("farm_se", "farm", "SE Wetland Farm", "zone_27", "farm", 92, 118, 6.6, "Herbal Plots & Harvest", true, "SE Wetland Herbal Farmstead"),
  placeExtraFacility("farm_sw", "farm", "SW Valley Farm", "zone_25", "farm", -92, 120, 6.6, "Herbal Plots & Harvest", true, "SW Valley Herbal Farmstead"),
  placeExtraFacility("farm_pokuase", "farm", "Pokuase Greenhouse", "zone_7", "farm", -142, -112, 6.6, "Herbal Plots & Harvest", true, "Pokuase Valley Greenhouse Farm"),
];
export interface GalamseySiteSpec {
  id: string;
  siteKey: string;
  name: string;
  sheetTitle: string;
  turfId: string;
  streamX: number;
  streamZ: number;
  waterY: number;
  bankX: number;
  bankZ: number;
  bankY: number;
  ux: number;
  uz: number;
  nx: number;
  nz: number;
  yawToWater: number;
}
export const GALAMSEY_SITE_PLACEMENTS: GalamseySiteSpec[] = (() => {
  const reserved: Array<[number, number, number]> = [];
  for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) reserved.push([cf.x, cf.z, 10.5]);
  for (const ef of _baseExtraFacilitySites) reserved.push([ef.x, ef.z, 10.0]);
  for (const b of EMPIRE_BUILDINGS_LIST) reserved.push([b.x, b.z, Math.max(b.hw, b.hd) * 1.45 + 7.5]);
  for (const [lx, lz] of NEW_LAND_COORDS) reserved.push([lx, lz, 8.5]);
  for (const [fx, fz] of NEW_FACILITY_COORDS) reserved.push([fx, fz, 8.5]);
  for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) reserved.push([rs.x, rs.z, 9.5]);
  const targetStreams: Array<{ id: string; siteKey: string; name: string; sheetTitle: string; frac: number; side: 1 | -1 }> = [
    { id: "stream_central_quarry", siteKey: "galamsey_quarry",  name: "Quarry Galamsey",   sheetTitle: "Quarry Creek Galamsey Site",    frac: 0.42, side: 1 },
    { id: "stream_east_wetland",   siteKey: "galamsey_wetland", name: "Wetland Galamsey",  sheetTitle: "Kejetia Wetland Galamsey Site", frac: 0.56, side: 1 },
    { id: "stream_south_central",  siteKey: "galamsey_south",   name: "Creek Galamsey",    sheetTitle: "Jamestown Creek Galamsey Site", frac: 0.34, side: -1 },
    { id: "stream_west_valley",    siteKey: "galamsey_west",    name: "West Galamsey Pit", sheetTitle: "West Valley Galamsey Site",     frac: 0.56, side: 1 },
    { id: "stream_sw_meander",     siteKey: "galamsey_sw",      name: "Pra Galamsey Pit",  sheetTitle: "Pra Meander Galamsey Site",     frac: 0.68, side: 1 },
    { id: "stream_ne_drain",       siteKey: "galamsey_ne",      name: "Achimota Galamsey", sheetTitle: "Achimota River Galamsey Site",  frac: 0.54, side: 1 },
    { id: "stream_far_east",       siteKey: "galamsey_east",    name: "East Galamsey Pit", sheetTitle: "East Ridge River Galamsey Site", frac: 0.48, side: -1 },
  ];
  const isPointClearForGalamsey = (sx: number, sz: number, bx: number, bz: number) => {
    if (Math.abs(bx) > MAP_HALF_W - 15 || Math.abs(bz) > MAP_HALF_D - 15) return false;
    if (Math.abs(sx) > MAP_HALF_W - 12 || Math.abs(sz) > MAP_HALF_D - 12) return false;
    if (getCoastSignedDist(bx, bz) > -15 || getCoastSignedDist(sx, sz) > -13) return false;
    if (getRailDist(sx, sz) < 14.5 || getRailDist(bx, bz) < 14.5) return false;
    if (getStreamBridgeDist(sx, sz) < 8.5 || getStreamBridgeDist(bx, bz) < 8.5) return false;
    if (getNearestRoadDist(sx, sz).dist < 10.5 || getNearestRoadDist(bx, bz).dist < 10.5) return false;
    if (getSubRoadDist(sx, sz) < 9.0 || getSubRoadDist(bx, bz) < 9.0) return false;
    if (getDirtRoadDist(sx, sz) < 8.0 || getDirtRoadDist(bx, bz) < 8.0) return false;
    if (getHunterTrailDist(bx, bz) < 4.5) return false;
    if (isPointInGreenPitch(bx, bz)) return false;
    for (const p of WETLAND_PONDS) {
      const dx = bx - p.x;
      const dz = bz - p.z;
      if (Math.hypot(dx / (p.rx + 4.5), dz / (p.rz + 4.5)) < 1.0) return false;
    }
    for (let i = 0; i < reserved.length; i++) {
      const [rx, rz, rr] = reserved[i];
      if ((bx - rx) * (bx - rx) + (bz - rz) * (bz - rz) < rr * rr) return false;
      if ((sx - rx) * (sx - rx) + (sz - rz) * (sz - rz) < (rr - 1.5) * (rr - 1.5)) return false;
    }
    return true;
  };
  const sites: GalamseySiteSpec[] = [];
  for (let sIdx = 0; sIdx < targetStreams.length; sIdx++) {
    const cfg = targetStreams[sIdx];
    const stream = STREAM_PATHS.find((sp) => sp.id === cfg.id);
    if (!stream) continue;
    const samples = samplePolyline(stream.points, 2.0);
    if (samples.length < 7) continue;
    const idealIdx = Math.max(3, Math.min(samples.length - 4, Math.floor(samples.length * cfg.frac)));
    let chosenIdx = -1;
    let chosenSide: 1 | -1 = cfg.side;
    for (let delta = 0; delta < samples.length; delta++) {
      for (const sign of [1, -1]) {
        const ci = idealIdx + delta * sign;
        if (ci < 3 || ci > samples.length - 4) continue;
        const pt = samples[ci];
        const prev = samples[ci - 1];
        const next = samples[ci + 1];
        const tx = next.x - prev.x;
        const tz = next.z - prev.z;
        const tLen = Math.hypot(tx, tz) || 1;
        for (const trySide of [cfg.side, (cfg.side === 1 ? -1 : 1) as 1 | -1]) {
          const nx = (-tz / tLen) * trySide;
          const nz = (tx / tLen) * trySide;
          const bankX = pt.x + nx * 4.4;
          const bankZ = pt.z + nz * 4.4;
          if (isPointClearForGalamsey(pt.x, pt.z, bankX, bankZ)) {
            chosenIdx = ci;
            chosenSide = trySide;
            break;
          }
        }
        if (chosenIdx >= 0) break;
      }
      if (chosenIdx >= 0) break;
    }
    if (chosenIdx < 0) continue;
    const pt = samples[chosenIdx];
    const prev = samples[chosenIdx - 1];
    const next = samples[chosenIdx + 1];
    if (!pt || !prev || !next || !Number.isFinite(pt.x) || !Number.isFinite(pt.z)) continue;
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tLen = Math.hypot(tx, tz) || 1;
    const ux = tx / tLen;
    const uz = tz / tLen;
    const nx = (-tz / tLen) * chosenSide;
    const nz = (tx / tLen) * chosenSide;
    const bankX = pt.x + nx * 4.4;
    const bankZ = pt.z + nz * 4.4;
    const bankY = getObuasiTerrainHeight(bankX, bankZ);
    const waterY = getObuasiTerrainHeight(pt.x, pt.z);
    if (!Number.isFinite(bankY) || !Number.isFinite(waterY)) continue;
    const yawToWater = Math.atan2(-nx, -nz);
    const turf = getEmpireTurfAt(bankX, bankZ);
    reserved.push([bankX, bankZ, 22.0]);
    sites.push({
      id: cfg.id,
      siteKey: cfg.siteKey,
      name: cfg.name,
      sheetTitle: cfg.sheetTitle,
      turfId: turf?.id || "zone_15",
      streamX: pt.x,
      streamZ: pt.z,
      waterY,
      bankX,
      bankZ,
      bankY,
      ux,
      uz,
      nx,
      nz,
      yawToWater,
    });
  }
  return sites;
})();
export const EXTRA_FACILITY_SITES: ExtraFacilitySite[] = [
  ..._baseExtraFacilitySites,
  ...GALAMSEY_SITE_PLACEMENTS.filter((gs) => gs.turfId !== "zone_21").map((gs): ExtraFacilitySite => ({
    id: "mining",
    siteKey: gs.siteKey,
    panelId: "mining",
    name: gs.name,
    sheetTitle: gs.sheetTitle,
    subtitle: "Riverbed Galamsey · Excavators & Changfan",
    turfId: gs.turfId,
    visualKind: "galamsey",
    isClone: true,
    x: gs.bankX,
    z: gs.bankZ,
    y: 5.8,
    rotY: gs.yawToWater,
  })),
];
export type ConfidanteVenueKind = "lounge" | "cafe" | "boutique" | "villa";
export interface ConfidanteMapSite extends CoreFacilitySite {
  siteKey: string;
  girlfriendId: string;
  ladyName: string;
  ladyTitle: string;
  venueName: string;
  turfId: string;
  districtLabel: string;
  visualKind: ConfidanteVenueKind;
  accentHex: string;
}
function placeConfidanteVenue(
  girlfriendId: string,
  ladyName: string,
  ladyTitle: string,
  venueName: string,
  turfId: string,
  districtLabel: string,
  visualKind: ConfidanteVenueKind,
  accentHex: string,
  px: number,
  pz: number,
  y: number
): ConfidanteMapSite {
  const siteKey = `confidante_${girlfriendId}`;
  const placed = placeCore("girlfriend", ladyName, px, pz, y, 5.4, {turfId, sheetTitle: `${ladyName} · ${venueName}`, subtitle: `${venueName} · ${ladyTitle}`,});
  return {...placed, siteKey, girlfriendId, ladyName, ladyTitle, venueName, turfId, districtLabel, visualKind, accentHex,};
}
export const CONFIDANTE_MAP_SITES: ConfidanteMapSite[] = [
  placeConfidanteVenue("akosua", "Akosua", "The Bank Insider", "Adansi Executive Lounge", "zone_15", "Turf 05 · Central Civic Basin", "lounge", "#fb7185", 26, -34, 7.8),
  placeConfidanteVenue("abena", "Abena", "Police Dispatcher", "West Dispatch Café", "zone_20", "Turf 02 · Rail Crossroads West", "cafe", "#f472b6", -102, 14, 7.2),
  placeConfidanteVenue("efua", "Efua", "Osu Fashion Icon", "Osu Velvet Boutique", "zone_22", "Turf 06 · Osu Oxford Strip", "boutique", "#ec4899", 88, 10, 7.4),
  placeConfidanteVenue("yaa", "Yaa", "Cartel Heiress", "Gold Coast Syndicate Villa", "zone_27", "Turf 08 · Kejetia & Wetlands", "villa", "#e879f9", 76, 96, 7.8),
];
export const CONFIDANTE_MAP_SITE_BY_ID: Record<string, ConfidanteMapSite> = Object.fromEntries(CONFIDANTE_MAP_SITES.map((s) => [s.girlfriendId, s]));
export type BigManVenueKind = "forex" | "vault" | "compound" | "union";
export interface BigManMapSite extends CoreFacilitySite {
  siteKey: string;
  perkId: string;
  perkName: string;
  shortLabel: string;
  brokerTitle: string;
  venueName: string;
  turfId: string;
  districtLabel: string;
  visualKind: BigManVenueKind;
  accentHex: string;
}
function placeBigManVenue(
  perkId: string,
  perkName: string,
  shortLabel: string,
  brokerTitle: string,
  venueName: string,
  turfId: string,
  districtLabel: string,
  visualKind: BigManVenueKind,
  accentHex: string,
  px: number,
  pz: number,
  y: number
): BigManMapSite {
  const siteKey = `bigman_${perkId}`;
  const placed = placeCore("bigman", shortLabel, px, pz, y, 5.6, {turfId, sheetTitle: `${perkName} · ${venueName}`, subtitle: `${venueName} · ${brokerTitle}`,});
  return {...placed, siteKey, perkId, perkName, shortLabel, brokerTitle, venueName, turfId, districtLabel, visualKind, accentHex,};
}
export const BIG_MAN_MAP_SITES: BigManMapSite[] = [
  placeBigManVenue("forex_bureau", "Shadow Forex Bureau", "Forex Broker", "Currency & Clean-Cash Broker", "Shadow Forex Chambers", "zone_20", "Turf 02 · Rail Crossroads West", "forex", "#10b981", -94, 48, 8.2),
  placeBigManVenue("bullion_ambush", "Bullion Van Ambush", "Bullion Fixer", "Armored Convoy Fixer", "Armored Vault Syndicate", "zone_19", "Turf 03 · Makola Market Square", "vault", "#f59e0b", -158, -4, 7.8),
  placeBigManVenue("iron_compound", "Iron-Gate Compound", "Iron Patron", "Highland Security Patron", "Iron-Gate Patron Estate", "zone_14", "Turf 04 · Apex Pit & Rail Rim", "compound", "#34d399", -48, -58, 7.8),
  placeBigManVenue("trotro_union", "Trotro Fleet Union", "Union Chief", "Transport Union Chairman", "Trotro Union Directorate", "zone_26", "Turf 07 · Chorkor Strait & Peak", "union", "#eab308", 6, 118, 7.8),
];
export const BIG_MAN_MAP_SITE_BY_ID: Record<string, BigManMapSite> = Object.fromEntries(BIG_MAN_MAP_SITES.map((s) => [s.perkId, s]));
export interface ApartmentMapSite extends CoreFacilitySite {
  siteKey: string;
  apartmentId: string;
  turfId: string;
  turfLabel: string;
  tier: 1 | 2 | 3 | 4;
  crewBonus: number;
  visualKind: ApartmentVisualKind;
  accentHex: string;
}
const _apartmentCoords: Record<string, [number, number, number]> = {
  apt_1: [32, 46, 7.6],     // zone_21 (T1) — Central High Street
  apt_2: [-24, 110, 8.0],   // zone_26 (T1) — Chorkor Strait & Peak (South-Central)
  apt_3: [-140, -48, 8.6],  // zone_13 (T18, T2) — Kaneshie Industrial (Mid-West)
  apt_4: [120, 4, 8.4],     // zone_22 (T06, T2) — Osu Oxford Strip (Mid-East)
  apt_5: [192, 170, 9.2],   // zone_33 (T14, T3) — East Port Escarpment (Far SE)
  apt_6: [-96, -168, 9.8],  // zone_2  (T29, T3) — Volta Dam & North Toll (Far NW)
  apt_7: [-192, 168, 10.6], // zone_29 (T33, T4) — Iron Throne Overlook (Far SW)
  apt_8: [192, -168, 11.4], // zone_5  (T32, T4) — Sanso Canopy Summit (Far NE)
};
export const APARTMENT_MAP_SITES: ApartmentMapSite[] = APARTMENTS.map((apt) => {
  const [px, pz, y] = _apartmentCoords[apt.id] || [0, 0, 8.0];
  const siteKey = `apartment_${apt.id}`;
  const placed = placeCore("apartments", apt.name, px, pz, y, 5.6, {
    turfId: apt.turfId,
    sheetTitle: `${apt.name} · Tier ${apt.tier} (+${apt.crewBonus} Crew)`,
    subtitle: `${apt.turfLabel} · Tier ${apt.tier} Apartment (+${apt.crewBonus} Crew Cap)`,
  });
  return {
    ...placed,
    siteKey,
    apartmentId: apt.id,
    turfId: apt.turfId,
    turfLabel: apt.turfLabel,
    tier: apt.tier,
    crewBonus: apt.crewBonus,
    visualKind: apt.visualKind,
    accentHex: apt.accentHex,
  };
});
export const APARTMENT_MAP_SITE_BY_ID: Record<string, ApartmentMapSite> = Object.fromEntries(APARTMENT_MAP_SITES.map((s) => [s.apartmentId, s]));
export function samplePolyline(
  pts: Array<[number, number]>,
  spacing: number
): Array<{ x: number; z: number; yaw: number; t: number }> {
  const out: Array<{ x: number; z: number; yaw: number; t: number }> = [];
  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(l);
    totalLen += l;
  }
  if (totalLen <= 0.001) return out;
  const steps = Math.max(2, Math.floor(totalLen / spacing));
  for (let s = 0; s <= steps; s++) {
    const targetDist = (s / steps) * totalLen;
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      const l = segLens[i];
      if (acc + l >= targetDist || i === segLens.length - 1) {
        const localT = l > 1e-6 ? Math.max(0, Math.min(1, (targetDist - acc) / l)) : 0;
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * localT;
        const z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * localT;
        const dx = pts[i + 1][0] - pts[i][0];
        const dz = pts[i + 1][1] - pts[i][1];
        const yaw = Math.atan2(dx, dz);
        out.push({ x, z, yaw, t: s / steps });
        break;
      }
      acc += l;
    }
  }
  return out;
}
export interface AccessTrailSpec {
  id: string;
  width: number;
  kind: "paved_access" | "dirt_access" | "footpath";
  points: Array<[number, number]>;
}
export interface DrivewayApronSpec {
  id: string;
  x: number;
  z: number;
  yaw: number;
  width: number;
  length: number;
  isPaved: boolean;
}
function isPolylineClearOfHazards(pts: Array<[number, number]>): boolean {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(3, Math.ceil(len / 1.5));
    for (let s = 1; s < steps; s++) {
      const f = s / steps;
      const mx = ax + (bx - ax) * f;
      const mz = az + (bz - az) * f;
      if (getRailDist(mx, mz) < 1.55) return false;
      if (getCoastSignedDist(mx, mz) > -1.0) return false;
    }
  }
  return true;
}
function buildConnectorTrail(
  id: string,
  bx: number,
  bz: number,
  padR: number,
  preferDirtDriveway: boolean,
  facingYaw?: number
): { trail: AccessTrailSpec | null; apron: DrivewayApronSpec | null } {
  const access = findBestLogicalRoadAccess(bx, bz);
  if (!Number.isFinite(access.edgeDist) || access.edgeDist > 95) return { trail: null, apron: null };
  const dx = access.roadX - bx;
  const dz = access.roadZ - bz;
  const fullLen = Math.hypot(dx, dz) || 1;
  const ux = dx / fullLen;
  const uz = dz / fullLen;

  // Compute road outward normal pointing toward the building so driveways meet the curb perpendicularly
  let rnx = -access.roadTanZ;
  let rnz = access.roadTanX;
  if (rnx * (-ux) + rnz * (-uz) < 0) {
    rnx = -rnx;
    rnz = -rnz;
  }

  const isUrbanOrDowntown = Boolean(getUrbanClusterAt(bx, bz)) || getEmpireTurfAt(bx, bz)?.tier === 1;
  const isPaved = isUrbanOrDowntown && !access.isDirt;
  const apronX = access.roadX + rnx * (access.roadHalfW * 0.78);
  const apronZ = access.roadZ + rnz * (access.roadHalfW * 0.78);
  const apronSafe =
    getRailDist(apronX, apronZ) >= 1.85 &&
    getStreamDist(apronX, apronZ) >= 1.65 &&
    getStreamBridgeDist(apronX, apronZ) >= 2.8 &&
    getCoastSignedDist(apronX, apronZ) <= -1.6;

  // Determine front entrance start point aligned with building facade when facing the street
  let startUx = ux;
  let startUz = uz;
  if (typeof facingYaw === "number" && Number.isFinite(facingYaw)) {
    const fx = Math.sin(facingYaw);
    const fz = Math.cos(facingYaw);
    if (fx * ux + fz * uz > 0.35) {
      startUx = fx;
      startUz = fz;
    }
  }

  const startOffset = Math.min(padR * 0.64, fullLen * 0.34);
  const endBackOff = Math.max(0, access.roadHalfW * 0.42);
  const sx = bx + startUx * startOffset;
  const sz = bz + startUz * startOffset;
  const ex = access.roadX + rnx * endBackOff;
  const ez = access.roadZ + rnz * endBackOff;
  const segLen = Math.hypot(ex - sx, ez - sz);

  const width = isPaved
    ? (preferDirtDriveway ? 2.15 : 1.62)
    : (preferDirtDriveway || segLen > 7.5 ? 1.92 : 1.24);
  const kind: AccessTrailSpec["kind"] = isPaved
    ? "paved_access"
    : (preferDirtDriveway || segLen > 7.5 ? "dirt_access" : "footpath");

  const clearGap = access.edgeDist - padR * 0.64;
  if (clearGap <= 0.65 || segLen < 1.05) {
    // Building sits flush on the street frontage: emit a clean curb-cut driveway apron only
    const apron: DrivewayApronSpec | null = apronSafe && !access.blocked
      ? {
          id: `apron_${id}`,
          x: apronX,
          z: apronZ,
          yaw: Math.atan2(rnx, rnz),
          width: width + 1.15,
          length: 1.85,
          isPaved,
        }
      : null;
    return { trail: null, apron };
  }

  // Construct clean orthogonal/filleted driveway path: front-exit setback -> perpendicular curb-cut approach
  let pts: Array<[number, number]>;
  if (segLen > 5.5) {
    const frontRun = Math.min(2.2, segLen * 0.28);
    const curbRun = Math.min(2.6, segLen * 0.32);
    const p1x = sx + startUx * frontRun;
    const p1z = sz + startUz * frontRun;
    const p2x = ex + rnx * curbRun;
    const p2z = ez + rnz * curbRun;
    const midCandidate: Array<[number, number]> = [[sx, sz], [p1x, p1z], [p2x, p2z], [ex, ez]];
    pts = isPolylineClearOfHazards(midCandidate) ? midCandidate : [[sx, sz], [ex, ez]];
  } else {
    pts = [[sx, sz], [ex, ez]];
  }

  if (!isPolylineClearOfHazards(pts)) {
    return { trail: null, apron: null };
  }

  const trail: AccessTrailSpec = { id, width, kind, points: pts };
  const apron: DrivewayApronSpec | null = apronSafe
    ? {
        id: `apron_${id}`,
        x: apronX,
        z: apronZ,
        yaw: Math.atan2(rnx, rnz),
        width: width + 1.15,
        length: 1.95,
        isPaved,
      }
    : null;
  return { trail, apron };
}
const _buildingAccessSystem = (() => {
  const trails: AccessTrailSpec[] = [];
  const aprons: DrivewayApronSpec[] = [];
  const push = (res: { trail: AccessTrailSpec | null; apron: DrivewayApronSpec | null }) => {
    if (res.trail) trails.push(res.trail);
    if (res.apron) aprons.push(res.apron);
  };
  for (const b of EMPIRE_BUILDINGS_LIST) {
    const padR = b.source === "mega" ? Math.max(b.hw, b.hd) * 0.85 : Math.max(b.hw, b.hd) + 0.85;
    push(buildConnectorTrail(`acc_bld_${b.key}`, b.x, b.z, padR, b.source === "mega" || b.kind === "chain_farm" || b.kind === "chain_factory", b.rotY));
  }
  for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) {
    push(buildConnectorTrail(`acc_core_${cf.id}`, cf.x, cf.z, 3.4, cf.id === "farm" || cf.id === "mining" || cf.id === "robbery" || cf.id === "bigman", cf.rotY));
  }
  for (const ef of EXTRA_FACILITY_SITES) {
    if (ef.visualKind === "galamsey") continue;
    push(buildConnectorTrail(`acc_extra_${ef.siteKey}`, ef.x, ef.z, 3.4, ef.visualKind === "mining" || ef.visualKind === "methlab" || ef.visualKind === "farm", ef.rotY));
  }
  for (const cs of CONFIDANTE_MAP_SITES) {
    push(buildConnectorTrail(`acc_confidante_${cs.siteKey}`, cs.x, cs.z, 3.2, false, cs.rotY));
  }
  for (const bm of BIG_MAN_MAP_SITES) {
    push(buildConnectorTrail(`acc_bigman_${bm.siteKey}`, bm.x, bm.z, 3.4, false, bm.rotY));
  }
  for (const apt of APARTMENT_MAP_SITES) {
    push(buildConnectorTrail(`acc_apt_${apt.siteKey}`, apt.x, apt.z, 3.2, false, apt.rotY));
  }
  for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) {
    push(buildConnectorTrail(`acc_rival_${rs.zoneId}`, rs.x, rs.z, 3.2, true, rs.rotY));
  }
  NEW_LAND_COORDS.forEach(([px, pz], i) => {
    push(buildConnectorTrail(`acc_plot_${i}`, px, pz, 2.5, false));
  });
  NEW_FACILITY_COORDS.forEach(([fx, fz], i) => {
    push(buildConnectorTrail(`acc_fac_${i}`, fx, fz, 2.5, false));
  });
  return { trails, aprons };
})();
export const BUILDING_ACCESS_TRAILS: AccessTrailSpec[] = _buildingAccessSystem.trails;
export const BUILDING_DRIVEWAY_APRONS: DrivewayApronSpec[] = _buildingAccessSystem.aprons;
export function getAccessTrailDist(x: number, z: number): number {
  let best = Infinity;
  for (const t of BUILDING_ACCESS_TRAILS) {const d = minDistToPolyline(x, z, t.points) - t.width * 0.5; if (d < best) best = d;}
  return best;
}
export function getDrivewayApronDist(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < BUILDING_DRIVEWAY_APRONS.length; i++) {
    const a = BUILDING_DRIVEWAY_APRONS[i];
    const dx = x - a.x;
    const dz = z - a.z;
    const rad = Math.max(a.width, a.length) * 0.5 + 0.4;
    if (Math.abs(dx) > rad + 6 || Math.abs(dz) > rad + 6) continue;
    const d = Math.hypot(dx, dz) - rad;
    if (d < best) best = d;
  }
  return best;
}
export interface RailwayCrossingInfo {
  x: number;
  z: number;
  yaw: number;
  roadYaw: number;
  roadWidth: number;
  isPrimary: boolean;
  isDirt: boolean;
  roadId: string;
}
function segIntersect2DExact(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): { x: number; z: number } | null {
  const rx = bx - ax;
  const rz = bz - az;
  const sx = dx - cx;
  const sz = dz - cz;
  const denom = rx * sz - rz * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = cx - ax;
  const qpz = cz - az;
  const t = (qpx * sz - qpz * sx) / denom;
  const u = (qpx * rz - qpz * rx) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { x: ax + t * rx, z: az + t * rz };
  }
  return null;
}
let _cachedCrossings: RailwayCrossingInfo[] | null = null;
export function getRailwayCrossings(): RailwayCrossingInfo[] {
  if (_cachedCrossings) return _cachedCrossings;
  const crossings: RailwayCrossingInfo[] = [];
  const railPts = RAILWAY_PATH.points;
  const roadGroups: Array<{ list: SplineSpec[]; isPrimary: boolean; isDirt: boolean }> = [
    { list: PRIMARY_HIGHWAYS, isPrimary: true, isDirt: false },
    { list: SECONDARY_ROADS, isPrimary: false, isDirt: false },
    { list: SUBROADS, isPrimary: false, isDirt: false },
    { list: DIRT_ROADS, isPrimary: false, isDirt: true },
  ];
  for (const grp of roadGroups) {
    for (const road of grp.list) {
      const rPts = road.points;
      for (let ri = 0; ri < rPts.length - 1; ri++) {
        const [rx0, rz0] = rPts[ri];
        const [rx1, rz1] = rPts[ri + 1];
        const rMinX = Math.min(rx0, rx1);
        const rMaxX = Math.max(rx0, rx1);
        const rMinZ = Math.min(rz0, rz1);
        const rMaxZ = Math.max(rz0, rz1);
        for (let ti = 0; ti < railPts.length - 1; ti++) {
          const [tx0, tz0] = railPts[ti];
          const [tx1, tz1] = railPts[ti + 1];
          if (Math.max(tx0, tx1) < rMinX || Math.min(tx0, tx1) > rMaxX || Math.max(tz0, tz1) < rMinZ || Math.min(tz0, tz1) > rMaxZ) {
            continue;
          }
          const hit = segIntersect2DExact(rx0, rz0, rx1, rz1, tx0, tz0, tx1, tz1);
          if (!hit) continue;
          let dup = false;
          for (const ex of crossings) {
            if ((hit.x - ex.x) * (hit.x - ex.x) + (hit.z - ex.z) * (hit.z - ex.z) < 120) {
              dup = true;
              break;
            }
          }
          if (dup) continue;
          const railYaw = Math.atan2(tx1 - tx0, tz1 - tz0);
          const roadYaw = Math.atan2(rx1 - rx0, rz1 - rz0);
          crossings.push({
            x: Number(hit.x.toFixed(2)),
            z: Number(hit.z.toFixed(2)),
            yaw: railYaw,
            roadYaw,
            roadWidth: Math.max(road.width + 0.6, grp.isPrimary ? 7.8 : grp.isDirt ? 3.8 : 4.8),
            isPrimary: grp.isPrimary,
            isDirt: grp.isDirt,
            roadId: road.id,
          });
        }
      }
    }
  }
  _cachedCrossings = crossings;
  return crossings;
}
