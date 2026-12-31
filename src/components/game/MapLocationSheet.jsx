import React, { Suspense, lazy } from "react";
import BottomSheet from "./BottomSheet";
import { Portrait } from "./v9";
import { getAreaDonPersona } from "../../lib/npcPersonas";
import { useGame } from "../../store/game";
import { RIVAL_SYNDICATE_TURFS } from "../three/TurfMap3DOverlay";
import { canonicalTabKey, getLazyTab } from "../../lib/tabRegistry";
import { getWeeklyEliteBosses } from "../../data/eliteBountyData";
import { getActiveEliteBountyBoss } from "../../lib/archrivalSuccession";
const RivalBaseView = lazy(() => import("../compound/RivalBaseView"));
const ConfidanteSuiteView = lazy(() => import("../compound/ConfidanteSuiteView"));
const PoliceStationView = lazy(() => import("../compound/PoliceStationView"));
const WeeklyEliteBountyBoard = lazy(() => import("./WeeklyEliteBountyBoard"));
const EliteContractTargetView = lazy(() => import("../compound/EliteContractTargetView"));
const OperationCompoundView = lazy(() => import("../compound/OperationCompoundView"));
import { hasOperationCompoundSpec } from "../compound/operationCompoundData";
import { getApartmentCompoundSpec } from "../compound/apartmentCompoundData";
import { BESPOKE_COMPOUND_TABS } from "../../lib/uiLayers";
const SheetLoadingSkeleton = () => (
  <div className="space-y-3 p-4 animate-pulse" aria-busy="true" aria-label="Loading location panel">
    <div className="h-20 rounded-md border border-slate-800 bg-slate-900/80" />
    <div className="grid grid-cols-2 gap-2"><div className="h-24 rounded-md border border-slate-800 bg-slate-900/70" /><div className="h-24 rounded-md border border-slate-800 bg-slate-900/70" /></div>
    <div className="h-32 rounded-md border border-slate-800 bg-slate-900/60" />
  </div>
);
const LOCATION_META = {
  mansion: { title: "Home Base Compound", kicker: "8-Plot Syndicate Command HQ", fullBleed: true, maxH: "86dvh" },
  vault: { title: "Safehouse Vault", kicker: "Dirty Cash Shield & Raid Protection" },
  mining: { title: "Gold Mine Operations", kicker: "Obuasi Shafts & Bullion Refining", fullBleed: true, maxH: "86dvh" },
  farm: { title: "Herbal Farmstead", kicker: "Cultivation, Greenhouses & Harvest", fullBleed: true, maxH: "86dvh" },
  methlab: { title: "Synthesis Lab", kicker: "Chemical Processing & Batch Cooks", fullBleed: true, maxH: "86dvh" },
  workshop: { title: "Blacksmith Forge", kicker: "Weapon Crafting & Gear Mods", fullBleed: true, maxH: "86dvh" },
  medical: { title: "Underground Hospital", kicker: "Trauma Care & Crew Recovery" },
  heat: { title: "Police Precinct HQ", kicker: "6 Precinct Offices · 9 Cells · 13 Ranked Officers", Component: PoliceStationView, fullBleed: true, maxH: "86dvh" },
  musicstudio: { title: "Highlife Music Studio", kicker: "Record Label, Artists & Royalties" },
  streaming: { title: "Live Streaming Studio", kicker: "Creator Network & Broadcasts" },
  xstudio: { title: "Velvet Midnight Films", kicker: "X-Rated Film Studio & Directors" },
  church: { title: "Mega Church Ministry", kicker: "Revivals, Pastors & Offerings" },
  cyberfraud: { title: "Cyber Scam Hub", kicker: "Server Racks & Digital Wire Ops" },
  robbery: { title: "Assassins School", kicker: "Shadow Contracts & Armed Robberies" },
  statement: { title: "Accra Commercial Bank", kicker: "Cash Flow & Financial Ledger" },
  commodities: { title: "Commodities Exchange", kicker: "Bullion, Contraband & Live Markets" },
  betting: { title: "Underground Casino", kicker: "High-Stakes Street Betting" },
  heists: { title: "Heist Staging Yard", kicker: "Crew Briefings & Big Scores" },
  rivals: { title: "Syndicate War Room", kicker: "11 Rival Syndicates, Raids & PvP", fullBleed: true, maxH: "88dvh" },
  elite_bounties: { title: "Elite Bounties", kicker: "High-Priority Underworld Targets", Component: WeeklyEliteBountyBoard, fullBleed: true, maxH: "86dvh" },
  areadon: { title: "Area Don", kicker: "District Arch-Rival", },
  luxury: { title: "Luxury Estates", kicker: "Fleet & Real Estate" },
  shop: { title: "VIP Boutique", kicker: "Rare Gear & Upgrades" },
  locker: { title: "Crew Locker", kicker: "Weapons, Armor & Squad Loadouts" },
  skills: { title: "Boss Skills", kicker: "Attributes & Mastery" },
  bigman: { title: "Big Man", kicker: "Political Immunity & Elite Favors" },
  apartments: { title: "Apartments", kicker: "Tiered Turf Residences (+1 to +5)" },
  mercs: { title: "Mercs Guild", kicker: "Hire & Rent Operatives" },
  crew: { title: "Crew", kicker: "Recruit, Train & Assign Squad" },
  market: { title: "Market", kicker: "Crew Trading & Rentals" },
  girlfriend: { title: "Confidante", kicker: "Relationships & Social Perks", fullBleed: true, maxH: "86dvh" },
  encyclopedia: { title: "Empyr Codex", kicker: "City Lore, Chapters & Field Guide" },
  rivalevents: { title: "Turf Defense", kicker: "Active Rival Clashes & Events" },
};
class SheetErrorBoundary extends React.Component {
  constructor(props) {super(props); this.state = { hasError: false, error: null };}
  static getDerivedStateFromError(error) {return { hasError: true, error };}
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-[6px] border-2 border-[#C63327] bg-[#FDECEA] dark:bg-rose-950/40 p-4 text-center space-y-2">
          <div className="font-display text-sm uppercase text-blood">Could not load location panel</div>
          <p className="text-xs text-zinc-400">{this.state.error?.message || "Tap retry to reopen."}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, error: null })}
            className="btn-press rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-3 py-1.5 font-display text-xs uppercase text-[#16181D]"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
function stripPrefix(str, prefix) {return String(str).startsWith(prefix) ? String(str).slice(prefix.length) : null;}
export default function MapLocationSheet({ selection, onClose }) {
  const player = useGame((s) => s.player);
  if (!selection) return null;
  if (selection.kind === "syndicate") {
    const synTurf = RIVAL_SYNDICATE_TURFS.find((st) => st.rival.id === selection.id) || null;
    const title = synTurf?.rival?.name || selection.name || "Rival Syndicate";
    const kicker = synTurf ? `${synTurf.zoneName} · ${synTurf.rival.bloc}` : selection.subtitle || "Syndicate Stronghold";
    return (
      <BottomSheet title={title} kicker={kicker} onClose={onClose} layer="compound" maxH="86dvh" testid={`map-location-sheet-syndicate-${selection.id}`}>
        <SheetErrorBoundary key={`syndicate-${selection.id}`}>
          <Suspense fallback={<SheetLoadingSkeleton />}>
            <div className="-m-3 flex h-[74dvh] min-h-[460px] flex-col overflow-hidden">
              <RivalBaseView initialRivalId={selection.id} embedded onClose={onClose} focusSyndicateMeta={synTurf ? { zoneName: synTurf.zoneName, color: synTurf.color, personality: synTurf.rival?.personality } : null} />
            </div>
          </Suspense>
        </SheetErrorBoundary>
      </BottomSheet>
    );
  }
  if (selection.kind !== "core_op") return null;
  const key = String(selection.id || "").toLowerCase();
  const canon = canonicalTabKey(key);
  const entry = LOCATION_META[canon];
  if (!entry) return null;
  const Component = entry.Component || getLazyTab(canon);
  if (!Component) return null;
  let title = selection.title || entry.title;
  let kicker = selection.subtitle || entry.kicker;
  if (canon === "areadon" && player?.area_don?.name) {title = `Area Don: ${player.area_don.name}`; kicker = selection.subtitle || `Tier ${player.area_don.tier || 1} District Arch-Rival`;}
  const siteKey = selection.siteKey || key;
  const focusGirlfriendId = canon === "girlfriend" ? selection.focusGirlfriendId || stripPrefix(siteKey, "confidante_") : null;
  const focusBigManId = canon === "bigman" ? selection.focusBigManId || stripPrefix(siteKey, "bigman_") : null;
  const focusApartmentId = canon === "apartments" ? selection.focusApartmentId || stripPrefix(siteKey, "apartment_") : null;
  const focusBossId = canon === "elite_bounties" ? selection.focusBossId || stripPrefix(siteKey, "elite_bounty_") : null;
  if (canon === "elite_bounties" && focusBossId) {
    const weeklyBosses = getWeeklyEliteBosses(Math.floor(Date.now() / 1000)).map((b) => getActiveEliteBountyBoss(player, b));
    const targetBoss = weeklyBosses.find((b) => b.id === focusBossId) || weeklyBosses.find((b) => b.id === `elite_${focusBossId}`) || weeklyBosses[0];
    if (targetBoss) {title = `${targetBoss.name.toUpperCase()} · ${targetBoss.tierLabel.toUpperCase()}`; kicker = `${targetBoss.title} · ${targetBoss.faction}`;}
  }
  const donPersona = canon === "areadon" && player?.area_don?.name ? getAreaDonPersona(player.area_don) : null;
  const useOpCompound = hasOperationCompoundSpec(canon);
  const useFullBleed = useOpCompound || canon === "rivals" || (Boolean(entry.fullBleed) && !donPersona && !(canon === "elite_bounties" && !focusBossId));
  const innerLegacyContent = (
    <>
      {donPersona && (
        <div className="mb-2.5 flex items-center gap-2.5 rounded-[6px] border-2 border-[#16181D] bg-[#1A1E26] comic-dark px-3 py-1.5 text-xs text-zinc-200 shadow-[2px_2px_0_#16181D]">
          <Portrait look={donPersona.look} gender={donPersona.gender} size={28} className="!rounded-[5px] !border-rose-500/85 !bg-[#1A1E26] shrink-0" title={player.area_don.name} />
          <span className="truncate">Active Map Stronghold: <b className="text-[#EA8C22]">{player.area_don.name}</b>{selection.subtitle ? ` · ${selection.subtitle}` : ""}</span>
        </div>
      )}
      {canon === "heists" && selection.focusHeistId ? (
        <Component focusHeistId={selection.focusHeistId} />
      ) : canon === "bigman" && focusBigManId ? (
        <Component focusBigManId={focusBigManId} siteKey={siteKey} siteTitle={title} />
      ) : canon === "apartments" && focusApartmentId ? (
        <Component focusApartmentId={focusApartmentId} siteKey={siteKey} siteTitle={title} />
      ) : (
        <Component siteKey={siteKey} siteTitle={title} />
      )}
    </>
  );
  const isCompoundView =
    useOpCompound ||
    canon === "apartments" ||
    BESPOKE_COMPOUND_TABS.has(canon) ||
    (canon === "elite_bounties" && Boolean(focusBossId));
  return (
    <BottomSheet title={title} kicker={kicker} onClose={onClose} layer={isCompoundView ? "compound" : "menu"} maxH={useOpCompound || canon === "apartments" ? "88dvh" : entry.maxH || "78dvh"} fullBleed={useFullBleed || canon === "apartments"} testid={`map-location-sheet-${key}-${siteKey}`} >
      <SheetErrorBoundary key={`core-${key}-${siteKey}-${selection.focusHeistId || ""}-${focusGirlfriendId || ""}-${focusBigManId || ""}-${focusApartmentId || ""}-${focusBossId || ""}`}>
        <Suspense fallback={<SheetLoadingSkeleton />}>
          {canon === "girlfriend" ? (
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"><ConfidanteSuiteView initialGirlfriendId={focusGirlfriendId} siteKey={siteKey} embedded onClose={onClose} /></div>
          ) : canon === "rivals" ? (
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"><RivalBaseView initialRivalId={RIVAL_SYNDICATE_TURFS[0]?.rival?.id || "adum_wolves"} embedded onClose={onClose} /></div>
          ) : canon === "elite_bounties" && focusBossId ? (
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"><EliteContractTargetView bossId={focusBossId} siteKey={siteKey} embedded onClose={onClose} /></div>
          ) : canon === "heat" ? (
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"><PoliceStationView embedded onClose={onClose} /></div>
          ) : canon === "apartments" ? (
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
              <OperationCompoundView
                customSpec={getApartmentCompoundSpec(focusApartmentId || "apt_1")}
                apartmentId={focusApartmentId || "apt_1"}
                onClose={onClose}
                ledgerTitle={title}
              >
                {innerLegacyContent}
              </OperationCompoundView>
            </div>
          ) : useOpCompound ? (
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
              <OperationCompoundView opKey={canon} onClose={onClose} ledgerTitle={entry.title}>
                {innerLegacyContent}
              </OperationCompoundView>
            </div>
          ) : useFullBleed ? (
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"><Component siteKey={siteKey} siteTitle={title} /></div>
          ) : (
            innerLegacyContent
          )}
        </Suspense>
      </SheetErrorBoundary>
    </BottomSheet>
  );
}
