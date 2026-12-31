import { create } from "zustand";
import type { CityEraId } from "../types/worldSim";

export type AvatarRenderMode = "cel-ink" | "pbr-real";

interface WorldStoreState {
  avatarRenderMode: AvatarRenderMode;
  activeEraId: CityEraId;

  setAvatarRenderMode: (mode: AvatarRenderMode) => void;
  setActiveEraId: (eraId: CityEraId) => void;
}

export const useWorldStore = create<WorldStoreState>((set) => ({
  avatarRenderMode: "cel-ink",
  activeEraId: "SUSU_BOOM",

  setAvatarRenderMode: (mode) => set({ avatarRenderMode: mode }),
  setActiveEraId: (eraId) => set({ activeEraId: eraId }),
}));
