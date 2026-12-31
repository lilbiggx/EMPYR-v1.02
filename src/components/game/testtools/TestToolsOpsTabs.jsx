import { useState } from "react";
import { useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { FRONTS, HUSTLES, MANSION_FACILITIES } from "../../../data/gameData";
import { ensurePlots } from "../../../engine/gameEngine";
import { ACCRA_DISTRICT_SPECS, CITY_ERA_ORDER, ERA_MODIFIERS, INITIAL_RIVAL_DONS } from "../../../engine/WorldSimEngine";
import { SIDE_BIZ_SPECS } from "../../../engine/sideBusinesses";
import { B, Box, Label, Num, Row, Sel, runTT } from "./ttShared";

export function AssetsTab() {
  const p = useGame((s) => s.player);
  const plots = p.player_plots && p.player_plots.length ? p.player_plots : ensurePlots(JSON.parse(JSON.stringify(p)));
  const [hid, setHid] = useState(HUSTLES[0].id);
  const [hl, setHl] = useState("5");
  const [fid, setFid] = useState(FRONTS[0].id);
  const [fl, setFl] = useState("1");
  const [fac, setFac] = useState("vault");
  const [fal, setFal] = useState("1");
  const [vault, setVault] = useState(String(p.facilities?.vault || 0));
  const [bizKey, setBizKey] = useState("church");

  const hqLabBenches = (p.facility_sites?.methlab?.hq_syndicate_lab?.benches || []).length;
  const mainLabBenches = (p.methlab?.benches || []).length;
  const strapBenches = (p.facility_sites?.workshop?.strap_forge?.benches || []).length;
  const mainForgeBenches = (p.workshop?.benches || []).length;

  return (
    <div data-testid="tt-tab-assets">
      <Box title="Land plots" testid="tt-land">
        {plots.map((pl) => (
          <div key={pl.plotID} className="flex items-center justify-between gap-2 border-b border-zinc-800 py-1.5 text-xs last:border-0 tabular-nums" data-testid={`tt-land-${pl.plotID}`}>
            <div className="min-w-0 text-zinc-300">
              Plot {pl.plotID + 1} · <span className={pl.isUnlocked ? "text-kgreen" : "text-zinc-500"}>{pl.isUnlocked ? "owned" : "locked"}</span>
              {pl.hustleID ? ` · ${pl.hustleID}` : pl.frontID ? ` · front:${pl.frontID}` : ""}
            </div>
            <div className="flex shrink-0 gap-1">
              {!pl.isUnlocked ? (
                <B className="!px-2" onClick={() => runTT("land", { idx: pl.plotID, action: "unlock" }, `Plot ${pl.plotID + 1} unlocked`)} data-testid={`tt-land-unlock-${pl.plotID}`}>Unlock</B>
              ) : (
                <B className="!px-2" onClick={() => runTT("land", { idx: pl.plotID, action: "lock" }, `Plot ${pl.plotID + 1} locked`)} data-testid={`tt-land-lock-${pl.plotID}`}>Lock</B>
              )}
              {(pl.hustleID || pl.frontID) && (
                <B className="!px-2" onClick={() => runTT("land", { idx: pl.plotID, action: "clear" }, "Plot cleared")} data-testid={`tt-land-clear-${pl.plotID}`}>Clear</B>
              )}
            </div>
          </div>
        ))}
        <Row className="mt-2">
          <B onClick={() => runTT("land", { idx: "all", action: "unlock" }, "All land unlocked")} data-testid="tt-land-unlock-all">Unlock all</B>
          <B variant="gold" onClick={() => runTT("collect_all_plots", {}, (r) => `Collected GH₵${Number(r?.collected || 0).toLocaleString()} dirty cash`)} data-testid="tt-collect-all-plots">Collect all plots</B>
          <B variant="red" onClick={() => runTT("land", { idx: "all", action: "reset" }, "Land reset (all plots locked, hustles removed)")} data-testid="tt-land-reset-all">Reset all land</B>
        </Row>
      </Box>

      <Box title="4 Labs, Forges & Separate HQ Sites" testid="tt-site-facilities">
        <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums mb-2">
          <div className="border border-zinc-800 bg-ink p-2">
            <div className="text-[10px] text-zinc-400">Underground Lab</div>
            <div className="text-zinc-100 font-bold">{mainLabBenches} / 6 benches</div>
          </div>
          <div className="border border-zinc-800 bg-ink p-2">
            <div className="text-[10px] text-zinc-400">HQ Syndicate Lab</div>
            <div className="text-emerald-300 font-bold">{hqLabBenches} / 4 benches</div>
          </div>
          <div className="border border-zinc-800 bg-ink p-2">
            <div className="text-[10px] text-zinc-400">Munitions Forge</div>
            <div className="text-zinc-100 font-bold">{mainForgeBenches} / 6 benches</div>
          </div>
          <div className="border border-zinc-800 bg-ink p-2">
            <div className="text-[10px] text-zinc-400">HQ Strap Forge</div>
            <div className="text-amber-300 font-bold">{strapBenches} / 1 bench</div>
          </div>
        </div>
        <Row>
          <B className="!px-2" onClick={() => runTT("site_facility", { kind: "methlab", siteKey: "hq_syndicate_lab", action: "add_bench" }, "Added HQ Syndicate Lab bench")} data-testid="tt-site-hqlab-bench">+HQ Lab Bench</B>
          <B className="!px-2" onClick={() => runTT("site_facility", { kind: "workshop", siteKey: "strap_forge", action: "add_bench" }, "Added Strap Forge bench")} data-testid="tt-site-strap-bench">+Strap Forge Bench</B>
          <B className="!px-2" onClick={() => runTT("site_facility", { kind: "methlab", siteKey: "hq_syndicate_lab", action: "seed_stash" }, "Seeded HQ Lab stash")} data-testid="tt-site-hqlab-stash">+10 HQ Lab Stash</B>
          <B className="!px-2" onClick={() => runTT("site_facility", { kind: "methlab", siteKey: "hq_syndicate_lab", action: "clear_heat" }, "Cleared HQ Lab heat")} data-testid="tt-site-hqlab-heat">Clear HQ Lab Heat</B>
        </Row>
      </Box>

      <Box title="6 Engine Side Businesses" testid="tt-side-businesses">
        <Sel
          value={bizKey}
          onChange={setBizKey}
          options={Object.values(SIDE_BIZ_SPECS).map((s) => [s.key, `${s.operationLabel} (${(p.side_businesses?.[s.key]?.[s.slotField] || []).length} slots)`])}
          testid="tt-sidebiz-sel"
        />
        <Row className="mt-2">
          <B variant="gold" className="!px-2" onClick={() => runTT("side_biz", { bizKey, action: "finish" }, "Finished active side biz timers")} data-testid="tt-sidebiz-finish">Finish Slots</B>
          <B className="!px-2" onClick={() => runTT("side_biz", { bizKey, action: "upgrade_max" }, "Maxed side biz upgrades")} data-testid="tt-sidebiz-max">Max Upgrades</B>
          <B variant="red" className="!px-2" onClick={() => runTT("side_biz", { bizKey, action: "clear" }, "Side business reset")} data-testid="tt-sidebiz-clear">Reset Biz</B>
        </Row>
      </Box>

      <Box title="Street hustle level" testid="tt-hustle">
        <div className="grid grid-cols-[1fr_72px] gap-2">
          <Sel value={hid} onChange={setHid} options={HUSTLES.map((h) => [h.id, `${h.name}${p.hustles?.[h.id] ? ` (Lv ${p.hustles[h.id].lvl})` : ""}`])} testid="tt-hustle-id" />
          <Num value={hl} onChange={setHl} testid="tt-hustle-lvl" />
        </div>
        <div className="mt-1 text-[10px] text-zinc-500">Level 0 removes it. A new hustle gets the next free land plot.</div>
        <B variant="gold" className="mt-2 w-full" onClick={() => runTT("hustle", { id: hid, lvl: hl }, `Hustle set to Lv ${hl}`)} data-testid="tt-hustle-set">Grant / set level</B>
      </Box>

      <Box title="Front business level" testid="tt-front">
        <div className="grid grid-cols-[1fr_72px] gap-2">
          <Sel value={fid} onChange={setFid} options={FRONTS.map((f) => [f.id, `${f.name}${p.fronts?.[f.id] ? ` (Lv ${p.fronts[f.id]})` : ""}`])} testid="tt-front-id" />
          <Num value={fl} onChange={setFl} testid="tt-front-lvl" />
        </div>
        <B variant="gold" className="mt-2 w-full" onClick={() => runTT("front", { id: fid, lvl: fl }, `Front set to Lv ${fl}`)} data-testid="tt-front-set">Grant / set level</B>
      </Box>

      <Box title="Facility level" testid="tt-facility">
        <div className="grid grid-cols-[1fr_72px] gap-2">
          <Sel value={fac} onChange={setFac} options={Object.values(MANSION_FACILITIES).map((x) => [x.id, `${x.name} (Lv ${p.facilities?.[x.id] || 0})`])} testid="tt-facility-id" />
          <Num value={fal} onChange={setFal} testid="tt-facility-lvl" />
        </div>
        <B variant="gold" className="mt-2 w-full" onClick={() => runTT("facility", { id: fac, lvl: fal }, `Facility set to Lv ${fal}`)} data-testid="tt-facility-set">Grant / set level</B>
      </Box>

      <Box title="Vault level" testid="tt-vault">
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Num value={vault} onChange={setVault} testid="tt-vault-lvl" />
          <B variant="gold" onClick={() => runTT("facility", { id: "vault", lvl: vault }, `Vault set to Lv ${vault}`)} data-testid="tt-vault-set">Set vault</B>
        </div>
      </Box>
    </div>
  );
}

export function WorldSimTab() {
  const worldSim = useGame((s) => s.worldSim || s.player?.worldSim);
  const now = useNow(1000);
  const [districtId, setDistrictId] = useState("makola");
  const [controllerId, setControllerId] = useState("player");
  const [plotDonId, setPlotDonId] = useState(INITIAL_RIVAL_DONS[0].id);
  const [plotType, setPlotType] = useState("RAID");
  const activeEra = ERA_MODIFIERS[worldSim?.era?.eraId] || ERA_MODIFIERS.SUSU_BOOM;
  const distList = ACCRA_DISTRICT_SPECS.map((s) => worldSim?.districts?.[s.id] || s);
  const activePlots = (worldSim?.activePlots || []).filter((pl) => pl.status === "active");

  return (
    <div data-testid="tt-tab-worldsim">
      <Box title="City Era Clock (Layer E)" testid="tt-worldsim-era">
        <div className="mb-2 text-xs text-zinc-300 tabular-nums">
          Active Era: <b className="text-gold">{activeEra.name}</b> · Tick #{worldSim?.tickCount || 0}
          <div className="mt-0.5 text-[11px] text-zinc-400">{activeEra.description}</div>
        </div>
        <Row>
          {CITY_ERA_ORDER.map((eid) => (
            <B
              key={eid}
              className="!px-2"
              variant={activeEra.id === eid ? "gold" : "ghost"}
              onClick={() => runTT("worldsim", { action: "set_era", eraId: eid }, `Era set to ${ERA_MODIFIERS[eid].name}`)}
              data-testid={`tt-ws-era-${eid}`}
            >
              {ERA_MODIFIERS[eid].shortLabel}
            </B>
          ))}
        </Row>
        <Label>Fast-Forward Simulation Ticks</Label>
        <Row>
          <B className="!px-2" onClick={() => runTT("worldsim", { action: "step_ticks", ticks: 10, dtSec: 1 }, "Stepped WorldSim +10 ticks")} data-testid="tt-ws-step-10">+10 Ticks</B>
          <B className="!px-2" onClick={() => runTT("worldsim", { action: "step_ticks", ticks: 60, dtSec: 1 }, "Stepped WorldSim +60 ticks")} data-testid="tt-ws-step-60">+60 Ticks</B>
          <B className="!px-2" onClick={() => runTT("worldsim", { action: "step_ticks", ticks: 300, dtSec: 6 }, "Stepped WorldSim +30m (300x6s)")} data-testid="tt-ws-step-300">+30m Era Jump</B>
        </Row>
      </Box>

      <Box title="Obuasi District Grid Control (Layers A & B)" testid="tt-worldsim-districts">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Sel value={districtId} onChange={setDistrictId} options={[["all", "All 8 Districts"], ...ACCRA_DISTRICT_SPECS.map((d) => [d.id, d.name])]} testid="tt-ws-district-sel" />
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Sel
              value={controllerId}
              onChange={setControllerId}
              options={[["player", "Player Syndicate"], ["neutral", "Neutral"], ...INITIAL_RIVAL_DONS.map((d) => [d.id, `${d.name} (${d.factionName})`])]}
              testid="tt-ws-controller-sel"
            />
            <B variant="gold" onClick={() => runTT("worldsim", { action: "set_district", districtId, controllerId }, "District controller updated")} data-testid="tt-ws-controller-set">Set</B>
          </div>
        </div>
        <Label>Loyalty &amp; Heat / Lockdown Presets</Label>
        <Row>
          {[0, 20, 65, 100].map((val) => (
            <B key={val} className="!px-2" onClick={() => runTT("worldsim", { action: "set_district", districtId, loyalty: val }, `Loyalty set to ${val}%`)} data-testid={`tt-ws-loyalty-${val}`}>
              Loyalty {val}%
            </B>
          ))}
        </Row>
        <Row className="mt-2">
          <B className="!px-2" onClick={() => runTT("worldsim", { action: "set_district", districtId, heat: 0, isLockdown: false }, "Heat cleared")} data-testid="tt-ws-heat-0">Heat 0% (Clear)</B>
          <B className="!px-2" onClick={() => runTT("worldsim", { action: "set_district", districtId, heat: 45, isLockdown: false }, "Heat set to 45%")} data-testid="tt-ws-heat-45">Heat 45%</B>
          <B variant="red" className="!px-2" onClick={() => runTT("worldsim", { action: "set_district", districtId, heat: 90, isLockdown: true }, "Lockdown triggered!")} data-testid="tt-ws-lockdown">90% Lockdown</B>
          <B variant="green" className="!px-2" onClick={() => runTT("worldsim", { action: "set_district", districtId, heatSinkSec: 180 }, "3m Heat Sink deployed")} data-testid="tt-ws-heatsink">Deploy Heat Sink</B>
        </Row>
        <div className="mt-3 max-h-[210px] overflow-y-auto divide-y divide-zinc-800 border border-zinc-800 bg-black/40 text-[11px] tabular-nums">
          {distList.map((d) => {
            const sinkLeft = Math.max(0, Math.ceil((d.heatSinkUntil || 0) - now));
            return (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5">
                <div><b className="text-zinc-200">{d.shortName}</b> <span className="text-zinc-500">({d.controllerId})</span></div>
                <div className="flex items-center gap-2 font-mono text-[10px]">
                  <span className={d.loyalty < 30 ? "text-blood" : d.loyalty >= 60 ? "text-kgreen" : "text-zinc-300"}>L:{Math.round(d.loyalty)}%</span>
                  <span className={d.heat >= 75 ? "text-blood" : "text-amber-300"}>H:{Math.round(d.heat)}%</span>
                  {d.isLockdown && <span className="bg-blood/20 px-1 text-blood font-bold">LOCKDOWN</span>}
                  {sinkLeft > 0 && <span className="bg-emerald-500/20 px-1 text-emerald-300">SINK {sinkLeft}s</span>}
                </div>
              </div>
            );
          })}
        </div>
      </Box>

      <Box title={`Rival Don Plots & Yam Phone (${activePlots.length} active)`} testid="tt-worldsim-plots">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Sel value={plotDonId} onChange={setPlotDonId} options={INITIAL_RIVAL_DONS.map((d) => [d.id, `${d.name} (${d.trait})`])} testid="tt-ws-plot-don" />
          <Sel value={districtId === "all" ? "makola" : districtId} onChange={setDistrictId} options={ACCRA_DISTRICT_SPECS.map((d) => [d.id, d.shortName])} testid="tt-ws-plot-target" />
          <Sel value={plotType} onChange={setPlotType} options={[["RAID", "RAID"], ["POACH_FRONT", "POACH FRONT"], ["SNITCH_LEAK", "SNITCH LEAK"]]} testid="tt-ws-plot-type" />
        </div>
        <Row className="mt-2">
          <B variant="gold" className="!px-2" onClick={() => runTT("worldsim", { action: "spawn_plot", donId: plotDonId, districtId: districtId === "all" ? "makola" : districtId, type: plotType, seconds: 45 }, "Spawned 45s Rival Plot")} data-testid="tt-ws-spawn-plot">Spawn 45s Plot</B>
          <B className="!px-2" onClick={() => runTT("worldsim", { action: "clear_plots" }, "Cleared active plots")} data-testid="tt-ws-clear-plots">Clear Plots</B>
          <B variant="red" className="!px-2" onClick={() => runTT("worldsim", { action: "power_vacuum", donId: plotDonId }, (r) => `Power Vacuum: ${r?.fractured?.length || 0} district(s) fractured`)} data-testid="tt-ws-vacuum">Topple Don (Vacuum)</B>
          <B className="!px-2" onClick={() => runTT("worldsim", { action: "yam_message" }, "Sent Yam Phone dispatch")} data-testid="tt-ws-yam">Send Yam Alert</B>
        </Row>
      </Box>
    </div>
  );
}
