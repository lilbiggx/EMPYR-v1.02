/**
 * Canonical 3-Tier UI Layering Architecture
 *
 * Strictly enforces the visual stacking order across the entire game:
 *   Layer 1 (Background) : Empire 3D Map & Map HUD            (z: 10..50)
 *   Layer 2 (Middle)     : Compound UI (Sheets & Fullscreen)  (z: 60..79)
 *   Layer 3 (Top)        : All Menus, Drawers & Pop-ups       (z: 100..190)
 *   System Top           : Toasts, Dev Banner, FPS, Tooltips  (z: 200+)
 */
export const UI_LAYERS = {
  // Layer 1: Empire Map (Background)
  MAP_BASE: 10,
  MAP_HUD: 20,
  MAP_OVERLAY: 30,
  MAP_CONTROLS: 40,
  MAP_FULLSCREEN: 50,

  // Layer 2: Compound UI (Always above Empire Map, strictly below Menus & Pop-ups)
  COMPOUND_SHEET_BASE: 62,
  COMPOUND_SHEET_MAX: 70,
  COMPOUND_FULLSCREEN: 72,
  COMPOUND_FULLSCREEN_TOP: 76,

  // Layer 3: Menus & Pop-ups (Always above BOTH Empire Map & Compound UI)
  MENU_SHEET_BASE: 100,
  MENU_SHEET_MAX: 124,
  MENU_OVERLAY: 120,
  POPUP_MODAL: 135,
  DIALOG: 145,
  CRITICAL_MODAL: 155,
  CONFIRM_MODAL: 165,
  FULLSCREEN_MINIGAME: 185,

  // System overlays
  SYSTEM_TOP: 200,
} as const;

export type BottomSheetLayer = "compound" | "menu";

/** Tabs that render a bespoke 3D compound viewport when opened as a sheet. */
export const BESPOKE_COMPOUND_TABS = new Set([
  "mansion",
  "farm",
  "methlab",
  "mining",
  "workshop",
  "rivals",
  "girlfriend",
  "heat",
  "apartments",
]);
