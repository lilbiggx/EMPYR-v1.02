import { useState } from "react";
import { Wrench } from "lucide-react";
import { useGame } from "../../../store/game";
import DebugPanel from "./DebugPanel";
import { runTT } from "./ttShared";
import { CooldownsTab, EconomyTab, StoryBuffsTab } from "./TestToolsEconomyTabs";
import { AssetsTab, WorldSimTab } from "./TestToolsOpsTabs";
import { CrewTab, RivalsTab } from "./TestToolsCrewRivalsTabs";
import { AtmosphereTab, BoutiqueTab, HoodOpsTab, MicroTab, TimeTab } from "./TestToolsWorldTabs";
import { AuditLogTab, SaveTab } from "./TestToolsAuditSaveTabs";
import { OverridesTab } from "./TestToolsOverridesTab";

export { reconcileLedger as reconcile } from "../../../lib/debugBus";
export { runTT };

export function DebugTab() {
  return <DebugPanel onManualTick={() => runTT("tick", {}, "Game tick triggered")} />;
}

const TABS = [
  ["economy", "Economy"],
  ["story", "Story & Buffs"],
  ["assets", "Assets"],
  ["worldsim", "WorldSim"],
  ["cooldowns", "Cooldowns"],
  ["rivals", "Rivals & Events"],
  ["crew", "Crew & Medical"],
  ["hoodops", "Hood Ops"],
  ["boutique", "Boutique"],
  ["time", "Time"],
  ["micro", "Micro"],
  ["atmosphere", "Map Atmosphere"],
  ["audit", "Audit Log"],
  ["overrides", "Overrides"],
  ["save", "Save"],
  ["debug", "Debug"],
];

const VIEWS = {
  economy: EconomyTab,
  story: StoryBuffsTab,
  assets: AssetsTab,
  worldsim: WorldSimTab,
  cooldowns: CooldownsTab,
  rivals: RivalsTab,
  crew: CrewTab,
  hoodops: HoodOpsTab,
  boutique: BoutiqueTab,
  time: TimeTab,
  micro: MicroTab,
  atmosphere: AtmosphereTab,
  audit: AuditLogTab,
  overrides: OverridesTab,
  save: SaveTab,
  debug: DebugTab,
};

export default function TestToolsPanel() {
  const [tab, setTab] = useState(() => sessionStorage.getItem("ge_tt_tab") || "economy");
  const p = useGame((s) => s.player);
  const V = VIEWS[tab] || EconomyTab;
  if (!p) return null;

  return (
    <div className="mt-3 pb-6" data-testid="test-tools-panel">
      <div className="flex items-center gap-2">
        <Wrench className="h-5 w-5 text-gold" />
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-gold">Test build only</div>
          <h2 className="font-display text-xl uppercase leading-none text-zinc-100">Test Tools</h2>
        </div>
      </div>
      <div className="no-scrollbar sticky top-0 z-10 -mx-1 mt-3 flex gap-1 overflow-x-auto bg-ink px-1 py-1 border-b border-zinc-800" role="tablist">
        {TABS.map(([id, l]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              sessionStorage.setItem("ge_tt_tab", id);
            }}
            data-testid={`tt-tab-btn-${id}`}
            className={`btn-press min-h-[40px] shrink-0 border px-3 text-[11px] font-extrabold uppercase tracking-wider ${
              tab === id ? "border-gold bg-gold text-ink" : "border-zinc-700 text-zinc-300"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      <V />
    </div>
  );
}
