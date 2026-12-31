import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { useAAAQualityStore } from "../engine/aaa/qualitySettings";
export const GRAPHICS_STORAGE_KEY = "gangster-empire-graphics";
export function shouldDefaultToLowGraphics(userAgentOverride?: string): boolean {
  if (userAgentOverride === undefined && typeof navigator === "undefined") {return false;}
  const ua = userAgentOverride !== undefined ? userAgentOverride : navigator.userAgent || "";
  if (!ua) return true;
  if (/Xbox|iPhone|iPad|iPod/i.test(ua)) {return true;}
  const hasChrome = ua.includes("Chrome/") || ua.includes("CriOS/");
  const hasNonChromeToken = /Edg\/|EdgA\/|EdgiOS\/|OPR\/|SamsungBrowser\/|Xbox/i.test(ua);
  return !(hasChrome && !hasNonChromeToken);
}
const memoryFallbackStorage = new Map<string, string>();
const safeGraphicsStorage: StateStorage = {
  getItem: (name) => {try {if (typeof window !== "undefined" && window.localStorage) {return window.localStorage.getItem(name);}} catch {} return memoryFallbackStorage.get(name) ?? null;},
  setItem: (name, value) => {try {if (typeof window !== "undefined" && window.localStorage) {window.localStorage.setItem(name, value); return;}} catch {} memoryFallbackStorage.set(name, value);},
  removeItem: (name) => {try {if (typeof window !== "undefined" && window.localStorage) {window.localStorage.removeItem(name); return;}} catch {} memoryFallbackStorage.delete(name);},
};
function notifyGraphicsChange(lowGraphics: boolean) {try {if (typeof window !== "undefined") {window.dispatchEvent(new CustomEvent("uw:map-quality-change", { detail: { lowGraphics } }));}} catch {}}
export interface GraphicsState {
  lowGraphics: boolean;
  setLowGraphics: (value: boolean) => void;
  toggleLowGraphics: () => void;
}
export const useGraphicsStore = create<GraphicsState>()(
  persist(
    (set, get) => ({
      lowGraphics: false,
      setLowGraphics: (value: boolean) => {
        const next = Boolean(value);
        set({ lowGraphics: next });
        try {
          useAAAQualityStore.getState().setPreset(next ? "low" : "ultra");
        } catch {}
        notifyGraphicsChange(next);
      },
      toggleLowGraphics: () => {
        const next = !get().lowGraphics;
        set({ lowGraphics: next });
        try {
          useAAAQualityStore.getState().setPreset(next ? "low" : "ultra");
        } catch {}
        notifyGraphicsChange(next);
      },
    }),
    {name: GRAPHICS_STORAGE_KEY, storage: createJSONStorage(() => safeGraphicsStorage), partialize: (state) => ({ lowGraphics: state.lowGraphics }),}
  )
);
