import React, { lazy } from "react";
declare const __GE_TEST_TOOLS__: boolean | undefined;
type ModuleLoader = () => Promise<{ default: React.ComponentType<any> }>;
const TAB_LOADERS: Record<string, ModuleLoader> = {
  mansion: () => import("../pages/tabs/more/Mansion"),
  farm: () => import("../pages/tabs/more/Farm"),
  methlab: () => import("../pages/tabs/more/Methlab"),
  mining: () => import("../pages/tabs/more/Mining"),
  workshop: () => import("../pages/tabs/more/Workshop"),
  crew: () => import("../pages/tabs/Crew"),
  crew_ops: () => import("../pages/tabs/CrewOps"),
  heists: () => import("../pages/tabs/Heists"),
  market: () => import("../pages/tabs/Market"),
  vault: () => import("../pages/tabs/more/Vault"),
  musicstudio: () => import("../pages/tabs/more/MusicStudio"),
  streaming: () => import("../pages/tabs/more/StreamingBusiness"),
  xstudio: () => import("../pages/tabs/more/AdultStudio"),
  church: () => import("../pages/tabs/more/ChurchMinistry"),
  cyberfraud: () => import("../pages/tabs/more/CyberFraud"),
  robbery: () => import("../pages/tabs/more/Robbery"),
  medical: () => import("../pages/tabs/more/Medical"),
  rivals: () => import("../pages/tabs/more/Rivals"),
  rivalevents: () => import("../pages/tabs/more/RivalEvents"),
  heat: () => import("../pages/tabs/more/HeatPanel"),
  mercs: () => import("../pages/tabs/more/Mercs"),
  skills: () => import("../pages/tabs/more/Skills"),
  mastery: () => import("../pages/tabs/more/Mastery"),
  locker: () => import("../pages/tabs/more/Locker"),
  inventory: () => import("../pages/tabs/more/Inventory"),
  statement: () => import("../pages/tabs/more/CashStatement"),
  commodities: () => import("../pages/tabs/more/Commodities"),
  betting: () => import("../pages/tabs/more/Betting"),
  shop: () => import("../pages/tabs/more/Shop"),
  luxury: () => import("../components/game/LuxuryShop"),
  stats: () => import("../pages/tabs/more/StatsAchievements"),
  leaderboard: () => import("../pages/tabs/more/Leaderboard"),
  daily: () => import("../pages/tabs/more/Daily"),
  settings: () => import("../pages/tabs/more/Settings"),
  encyclopedia: () => import("../pages/tabs/more/Encyclopedia"),
  pass: () => import("../pages/tabs/more/Pass"),
  season: () => import("../pages/tabs/more/Season"),
  prestige: () => import("../pages/tabs/more/Prestige"),
  blackmail: () => import("../pages/tabs/more/Blackmail"),
  girlfriend: () => import("../pages/tabs/more/Girlfriend"),
  areadon: () => import("../pages/tabs/more/AreaDonPanel"),
  bigman: () => import("../pages/tabs/more/BigManConnections"),
  apartments: () => import("../pages/tabs/more/Apartments"),
  ...(typeof __GE_TEST_TOOLS__ !== "undefined" && __GE_TEST_TOOLS__
    ? { testtools: () => import("../components/game/testtools/TestToolsPanel") }
    : {}),
  more: () => import("../pages/tabs/More"),
};
const TAB_ALIASES: Record<string, string> = {
  directors: "xstudio",
  pastors: "church",
  fraudsters: "cyberfraud",
  assassins: "robbery",
  clinic: "medical",
  war: "rivalevents",
  police: "heat",
  merchant: "mercs",
  contraband: "commodities",
  ledger: "statement",
  vip: "shop",
  achievements: "stats",
  confidante: "girlfriend",
  raidlog: "vault",
};
const LAZY_CACHE: Record<string, React.LazyExoticComponent<React.ComponentType<any>>> = {};
const PRELOADED = new Set<string>();
export function canonicalTabKey(key: string): string {const lower = String(key || "").toLowerCase(); return TAB_ALIASES[lower] || lower;}
export function getLazyTab(key: string): React.LazyExoticComponent<React.ComponentType<any>> | null {
  const canon = canonicalTabKey(key);
  const loader = TAB_LOADERS[canon];
  if (!loader) return null;
  return LAZY_CACHE[canon] || (LAZY_CACHE[canon] = lazy(loader));
}
export function preloadTab(key: string): void {
  const canon = canonicalTabKey(key);
  if (PRELOADED.has(canon) || !TAB_LOADERS[canon]) return;
  PRELOADED.add(canon);
  TAB_LOADERS[canon]().catch(() => {PRELOADED.delete(canon);});
}
export function preloadHotTabs(): void {
  // Load tabs strictly on demand to keep initial network payload minimal.
}
