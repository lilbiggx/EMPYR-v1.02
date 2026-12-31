import { useAAAQualityStore } from "../engine/aaa/qualitySettings";

export type HapticPatternKind =
  | "tap" | "confirm" | "heist_launch" | "heist_success" | "turf_capture" | "warning" | "error" | "countdown_3" | "countdown_2" | "countdown_1" | "heartbeat" | "halftime" | "clash" | "crit_hit" | "lethal_hit";
const HAPTIC_STORAGE_KEY = "ge_haptics_enabled_v1";
const PATTERNS: Record<HapticPatternKind, number | number[]> = {
  tap: 12,
  confirm: [18, 30, 28],
  heist_launch: [35, 40, 65, 35, 45],
  heist_success: [45, 35, 80, 40, 130],
  turf_capture: [65, 30, 65, 30, 150],
  warning: [85, 50, 85],
  error: [110, 45, 110],
  countdown_3: 24,
  countdown_2: [34, 48, 24],
  countdown_1: [58, 36, 78],
  heartbeat: [42, 105, 28],
  halftime: [55, 65, 42, 85, 125],
  clash: [48, 30, 68, 30, 48],
  crit_hit: [75, 28, 125],
  lethal_hit: [110, 38, 85, 32, 165],
};
let hapticsEnabled: boolean = (() => {
  if (typeof window === "undefined") return true;
  try {const saved = window.localStorage.getItem(HAPTIC_STORAGE_KEY); return saved === null ? true : saved === "1";} catch {return true;}
})();
export function isHapticsEnabled(): boolean {return hapticsEnabled;}
export function setHapticsEnabled(enabled: boolean): boolean {
  hapticsEnabled = Boolean(enabled);
  if (typeof window !== "undefined") {try {window.localStorage.setItem(HAPTIC_STORAGE_KEY, hapticsEnabled ? "1" : "0");} catch {}}
  if (hapticsEnabled) {triggerHaptic("confirm");}
  return hapticsEnabled;
}
const RUMBLE_INTENSITY: Record<HapticPatternKind, { duration: number; weak: number; strong: number }> = {
  tap: { duration: 25, weak: 0.25, strong: 0.05 },
  confirm: { duration: 45, weak: 0.35, strong: 0.15 },
  heist_launch: { duration: 160, weak: 0.55, strong: 0.65 },
  heist_success: { duration: 220, weak: 0.65, strong: 0.8 },
  turf_capture: { duration: 240, weak: 0.7, strong: 0.85 },
  warning: { duration: 140, weak: 0.5, strong: 0.45 },
  error: { duration: 180, weak: 0.6, strong: 0.7 },
  countdown_3: { duration: 40, weak: 0.3, strong: 0.15 },
  countdown_2: { duration: 55, weak: 0.45, strong: 0.25 },
  countdown_1: { duration: 90, weak: 0.6, strong: 0.45 },
  heartbeat: { duration: 85, weak: 0.25, strong: 0.55 },
  halftime: { duration: 180, weak: 0.55, strong: 0.65 },
  clash: { duration: 130, weak: 0.65, strong: 0.7 },
  crit_hit: { duration: 165, weak: 0.8, strong: 0.9 },
  lethal_hit: { duration: 260, weak: 0.95, strong: 1.0 },
};

export function triggerHaptic(kind: HapticPatternKind = "tap"): boolean {
  if (typeof window === "undefined" || !hapticsEnabled) return false;
  if (!useAAAQualityStore.getState().switches.haptics_rumble) return false;

  let fired = false;
  try {
    const nav = window.navigator as Navigator & {
      vibrate?: (pattern: number | number[]) => boolean;
      getGamepads?: () => Array<Gamepad | null>;
    };
    if (typeof nav?.vibrate === "function") {
      fired = Boolean(nav.vibrate(PATTERNS[kind] ?? PATTERNS.tap));
    }
    if (typeof nav?.getGamepads === "function") {
      const pads = nav.getGamepads();
      const spec = RUMBLE_INTENSITY[kind] ?? RUMBLE_INTENSITY.tap;
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i] as (Gamepad & {
          vibrationActuator?: { playEffect?: (type: string, params: Record<string, number>) => Promise<string> };
        }) | null;
        if (pad?.vibrationActuator && typeof pad.vibrationActuator.playEffect === "function") {
          void pad.vibrationActuator.playEffect("dual-rumble", {
            startDelay: 0,
            duration: spec.duration,
            weakMagnitude: spec.weak,
            strongMagnitude: spec.strong,
          });
          fired = true;
        }
      }
    }
  } catch {}
  return fired;
}
