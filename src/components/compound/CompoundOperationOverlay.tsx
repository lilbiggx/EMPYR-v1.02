import React, { Suspense, lazy } from "react";
import { Lock, MapPin } from "lucide-react";
import { useGame } from "../../store/game";
import { getBuildingFogLockInfo } from "../three/MapFogOfWar";
import BottomSheet from "../game/BottomSheet";
interface OpOverlayMeta {
  title: string;
  kicker: string;
  fullBleed?: boolean;
  maxH?: string;
  skipFogLock?: boolean;
  componentProps?: Record<string, any>;
  Component: React.LazyExoticComponent<React.ComponentType<any>>;
}
const OP_REGISTRY: Record<string, OpOverlayMeta> = {
  heists: {title: "Heist Staging Yard", kicker: "Crew Briefings & Big Scores", Component: lazy(() => import("../../pages/tabs/Heists")),},
  crew: {title: "Crew Squad & Training", kicker: "Operatives, Mercs & Armory", Component: lazy(() => import("../../pages/tabs/Crew")),},
  crew_ops: {title: "Street Crew Operations", kicker: "Tactical Street Mini-Games", Component: lazy(() => import("../../pages/tabs/CrewOps")),},
  market: {title: "Underworld Market", kicker: "Crew Trading & Black Market", Component: lazy(() => import("../../pages/tabs/Market")),},
  farm: {title: "Herbal Farmstead", kicker: "Cultivation, Greenhouses & Harvest", fullBleed: true, maxH: "86dvh", Component: lazy(() => import("../../pages/tabs/more/Farm")),},
  methlab: {title: "Synthesis Lab", kicker: "Chemical Processing & Batch Cooks", fullBleed: true, maxH: "86dvh", Component: lazy(() => import("../../pages/tabs/more/Methlab")),},
  hq_syndicate_lab: {
    title: "Syndicate Lab",
    kicker: "Command HQ Lab · 4 Labs",
    fullBleed: true,
    maxH: "86dvh",
    skipFogLock: true,
    componentProps: {
      siteKey: "hq_syndicate_lab",
      maxBenches: 4,
      benchCost: 6000,
      benchGrowth: 1.65,
      hubTitle: "HQ Syndicate Lab",
      hubSubtitle: "4-Lab Command HQ Synthesis · Independent of Street Lab",
      indoorRoom: true,
    },
    Component: lazy(() => import("../../pages/tabs/more/Methlab")),
  },
  mining: {title: "Obuasi Gold Mine", kicker: "Shafts & Bullion Refining", fullBleed: true, maxH: "86dvh", Component: lazy(() => import("../../pages/tabs/more/Mining")),},
  workshop: {title: "Blacksmith Forge", kicker: "Weapon Crafting & Gear Mods", fullBleed: true, maxH: "86dvh", Component: lazy(() => import("../../pages/tabs/more/Workshop")),},
  strap_forge: {
    title: "Strap Room Forge",
    kicker: "1-Bench Compound Forge · Weapon Upgrade Kits",
    fullBleed: true,
    maxH: "86dvh",
    skipFogLock: true,
    componentProps: {
      siteKey: "strap_forge",
      maxBenches: 1,
      benchCost: 6000,
      hubBadgeLabel: "STRAP ROOM · FIT KITS",
      hubTitle: "Strap Room Forge",
      hubSubtitle: "1-Bench Compound Forge · Weapon Upgrade Kits",
      indoorRoom: true,
    },
    Component: lazy(() => import("../../pages/tabs/more/Workshop")),
  },
  robbery: {title: "Assassins School", kicker: "Shadow Contracts & Armed Robberies", Component: lazy(() => import("../../pages/tabs/more/Robbery")),},
  skills: {title: "Boss Perks & Skills", kicker: "Attributes & Syndicate Mastery", Component: lazy(() => import("../../pages/tabs/more/Skills")),},
  bigman: {title: "Big Man Contacts", kicker: "Political Immunity & Elite Favors", Component: lazy(() => import("../../pages/tabs/more/BigManConnections")),},
  statement: {title: "Accra Commercial Bank", kicker: "Cash Flow & Financial Ledger", Component: lazy(() => import("../../pages/tabs/more/CashStatement")),},
  commodities: {title: "Commodities Exchange", kicker: "Bullion, Contraband & Live Markets", Component: lazy(() => import("../../pages/tabs/more/Commodities")),},
  cyberfraud: {title: "Cyber Scam Hub", kicker: "Server Racks & Digital Wire Ops", Component: lazy(() => import("../../pages/tabs/more/CyberFraud")),},
  burner_den: {
    title: "Burner & Hack Den",
    kicker: "Compound Scam Lab · 1 Lab",
    skipFogLock: true,
    componentProps: {siteKey: "burner_den", maxHubs: 1, hubCost: 6000, brandKicker: "COMMAND HQ · BURNER & HACK DEN", brandTitle: "Burner Scam Lab",},
    Component: lazy(() => import("../../pages/tabs/more/CyberFraud")),
  },
  rivals: {title: "Syndicate War Room", kicker: "Rival Syndicates, Raids & PvP", Component: lazy(() => import("../../pages/tabs/more/Rivals")),},
  rivalevents: {title: "Turf Defense & Raids", kicker: "Active Rival Clashes & Events", Component: lazy(() => import("../../pages/tabs/more/RivalEvents")),},
  areadon: {title: "Area Don Stronghold", kicker: "District Arch-Rival & Direct Strikes", Component: lazy(() => import("../../pages/tabs/more/AreaDonPanel")),},
  shop: {title: "VIP Boutique", kicker: "Rare Syndicate Gear & Upgrades", Component: lazy(() => import("../../pages/tabs/more/Shop")),},
  mercs: {title: "Mercenary Guild", kicker: "Hire & Rent Street Operatives", Component: lazy(() => import("../../pages/tabs/more/Mercs")),},
  daily: {title: "Daily Rewards", kicker: "Login Bonuses & Streak", Component: lazy(() => import("../../pages/tabs/more/Daily")),},
  season: {title: "Syndicate Season Pass", kicker: "Tier Rewards & Progression", Component: lazy(() => import("../../pages/tabs/more/Season")),},
  girlfriend: {title: "Confidante Lounge", kicker: "Relationships & Social Perks", Component: lazy(() => import("../../pages/tabs/more/Girlfriend")),},
  medical: {title: "Underground Hospital", kicker: "Trauma Care & Crew Recovery", Component: lazy(() => import("../../pages/tabs/more/Medical")),},
  musicstudio: {title: "Highlife Music Studio", kicker: "Record Label, Artists & Royalties", Component: lazy(() => import("../../pages/tabs/more/MusicStudio")),},
  streaming: {title: "Live Streaming Studio", kicker: "Creator Network & Broadcasts", Component: lazy(() => import("../../pages/tabs/more/StreamingBusiness")),},
  church: {title: "Mega Church Ministry", kicker: "Revivals, Pastors & Offerings", Component: lazy(() => import("../../pages/tabs/more/ChurchMinistry")),},
  heat: {title: "Police Precinct HQ", kicker: "Wanted Stars, Bribes & Heat Control", Component: lazy(() => import("../../pages/tabs/more/HeatPanel")),},
  betting: {title: "Underground Casino", kicker: "High-Stakes Street Betting", Component: lazy(() => import("../../pages/tabs/more/Betting")),},
  leaderboard: {title: "Syndicate Leaderboard", kicker: "Top Underworld Bosses", Component: lazy(() => import("../../pages/tabs/more/Leaderboard")),},
  luxury: {title: "Luxury Fleet & Estates", kicker: "Private Jets, Exotic Cars & Real Estate", Component: lazy(() => import("../game/LuxuryShop")),},
  xstudio: {title: "Velvet Midnight Films", kicker: "Film Studio & Productions", Component: lazy(() => import("../../pages/tabs/more/AdultStudio")),},
  inventory: {title: "Armory & Fits Inventory", kicker: "Weapons, Gear & Supplies", Component: lazy(() => import("../../pages/tabs/more/Inventory")),},
  vault: {title: "Safehouse Vault", kicker: "Dirty Cash Shield & Raid Protection", Component: lazy(() => import("../../pages/tabs/more/Vault")),},
  locker: {title: "Crew Armory & Locker", kicker: "Weapons, Armor & Squad Loadouts", Component: lazy(() => import("../../pages/tabs/more/Locker")),},
  more: {title: "All Command Modules", kicker: "Full Directory of Empyr Systems", Component: lazy(() => import("../../pages/tabs/More")),},
};
export function hasCompoundOpOverlay(target?: string): boolean {if (!target) return false; return Boolean(OP_REGISTRY[target.toLowerCase()]);}
interface CompoundOperationOverlayProps {
  opKey: string | null;
  onClose: () => void;
  onOpenFronts: () => void;
  zIndex?: number;
}
export default function CompoundOperationOverlay({opKey, onClose, onOpenFronts, zIndex,}: CompoundOperationOverlayProps) {
  const player = useGame((s) => s.player);
  if (!opKey) return null;
  const key = opKey.toLowerCase();
  const entry = OP_REGISTRY[key];
  if (!entry) return null;
  const fogLock = entry.skipFogLock ? null : getBuildingFogLockInfo(key, player?.player_plots, player?.area_don);
  const isLocked = Boolean(fogLock?.locked);
  const OpComponent = entry.Component;
  return (
    <BottomSheet
      title={entry.title}
      kicker={isLocked && fogLock ? `Locked Under Fog · Plot #${fogLock.plotNumber}` : `${entry.kicker} · Command HQ`}
      onClose={onClose}
      testid={`compound-op-overlay-${key}`}
      maxH={isLocked ? "60dvh" : entry.maxH || "82dvh"}
      fullBleed={!isLocked && Boolean(entry.fullBleed)}
      zIndex={zIndex}
    >
      {isLocked && fogLock ? (
        <div className="mx-auto my-4 max-w-md rounded-[6px] border-2 border-[#16181D] bg-[#161A22] p-5 text-center shadow-[4px_4px_0_#16181D] space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] border-2 border-amber-400/60 bg-amber-500/15 text-amber-400"><Lock className="h-6 w-6" /></div>
          <div className="space-y-1">
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-400">Territory Under Fog · Plot #{fogLock.plotNumber}</div>
            <h3 className="font-display text-lg font-black uppercase tracking-wide text-[#F4EFE1]">{entry.title} Locked</h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              This operation sits inside <b className="text-zinc-100">{fogLock.turfName}</b> and is covered by Fog of War.
              Unlock <b className="text-amber-300">Plot #{fogLock.plotNumber}</b> to open it from Command HQ.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {onClose(); onOpenFronts();}}
              className="btn-press inline-flex items-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-[#F59E0B]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Open Plots Manager</span>
            </button>
          </div>
        </div>
      ) : (
        <div className={entry.fullBleed ? "flex min-h-0 flex-1 flex-col overflow-hidden h-full" : "mx-auto w-full min-w-0 max-w-4xl space-y-3"} >
          <Suspense fallback={<div className="p-8 text-center text-xs font-mono uppercase tracking-widest text-zinc-400"> Loading operation... </div>} > <OpComponent {...(entry.componentProps || {})} /> </Suspense>
        </div>
      )}
    </BottomSheet>
  );
}
