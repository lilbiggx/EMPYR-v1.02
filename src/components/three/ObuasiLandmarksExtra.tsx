import React from "react";
import * as THREE from "three";
import {
  AccraConcertCenter,
  AccraGhettoQuarterLandmark,
  AccraRacingArena,
  AccraRidgeCathedral,
  AchimotaForestPark,
  BlackStarGateMonument,
  ChopBarAndLorryLandmark,
  GrandMosqueLandmark,
  JamestownFortLandmark,
  LegonUniversityCampus,
  NationalTheatreLandmark,
  RoyalAccraGolfCourse,
} from "./VenueLandmarks";
import {
  CentralTrainStationComplex,
  DeepwaterHarbourComplex,
  KotokaAirportComplex,
} from "./MajorTransitHubs";
import {
  KejetiaGrandLorryStation,
  KoforiduaSecTechCampus,
  MakolaGrandMarketComplex,
} from "./GhanaMunicipalOverhaul";

export interface ObuasiLandmarkExtraProps {
  kind: string;
  id: string;
  isNight: boolean;
  terrainMats: Record<string, THREE.Material>;
}

export function ObuasiGhettoQuarterExtra(props: any) {
  return <AccraGhettoQuarterLandmark {...props} />;
}

export function ObuasiNationalTheatreExtra(props: any) {
  return <NationalTheatreLandmark {...props} />;
}

export default function ObuasiLandmarkExtra({
  kind,
  id,
  isNight,
  terrainMats,
}: ObuasiLandmarkExtraProps) {
  switch (kind) {
    case "chop_bar":
      return (
        <ChopBarAndLorryLandmark
          x={0}
          z={0}
          variant={id.includes("lorry") ? "lorry_park" : "chop_bar"}
          isNight={isNight}
        />
      );
    case "fort":
      return <JamestownFortLandmark x={0} z={0} isNight={isNight} />;
    case "university":
      return <LegonUniversityCampus x={0} z={0} isNight={isNight} />;
    case "theatre":
      return <NationalTheatreLandmark x={0} z={0} isNight={isNight} />;
    case "black_star":
      return <BlackStarGateMonument x={0} z={0} isNight={isNight} />;
    case "mosque":
      return <GrandMosqueLandmark x={0} z={0} isNight={isNight} />;
    case "cathedral":
      return <AccraRidgeCathedral x={0} z={0} isNight={isNight} />;
    case "mega_airport":
      return <KotokaAirportComplex x={0} z={0} scale={0.96} isNight={isNight} terrainMats={terrainMats} />;
    case "mega_harbour":
      return <DeepwaterHarbourComplex x={0} z={0} isNight={isNight} terrainMats={terrainMats} />;
    case "mega_makola":
      return <MakolaGrandMarketComplex x={0} z={0} isNight={isNight} />;
    case "mega_lorry":
      return <KejetiaGrandLorryStation x={0} z={0} isNight={isNight} />;
    case "mega_train":
      return <CentralTrainStationComplex x={0} z={0} scale={0.58} isNight={isNight} terrainMats={terrainMats} />;
    case "mega_racing":
      return <AccraRacingArena x={0} z={0} scale={0.54} inTown={true} isNight={isNight} terrainMats={terrainMats} />;
    case "mega_golf":
      return <RoyalAccraGolfCourse x={0} z={0} scale={0.54} inTown={true} isNight={isNight} terrainMats={terrainMats} />;
    case "mega_concert":
      return (
        <group scale={0.72}>
          <AccraConcertCenter x={0} z={0} isNight={isNight} terrainMats={terrainMats} />
        </group>
      );
    case "mega_sectech":
      return <KoforiduaSecTechCampus x={0} z={0} isNight={isNight} />;
    case "mega_achimota":
      return <AchimotaForestPark x={0} z={0} scaleX={0.55} scaleZ={0.55} isNight={isNight} terrainMats={terrainMats} />;
    default:
      return null;
  }
}
