import { getObuasiTerrainHeight } from "./ObuasiMapData";
export function getCityHillElevation(x: number, z: number): number {return getObuasiTerrainHeight(x, z);}
