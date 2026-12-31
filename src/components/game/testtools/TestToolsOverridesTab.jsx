import { useState } from "react";
import { toast } from "../../../lib/toastGate";
import { useGame } from "../../../store/game";
import {
  ORIGINAL_DEFAULTS,
  OVERRIDES_ACTIVE_KEY,
  OVERRIDES_DATA_KEY,
  applyValueOverrides,
  buildOverridesExportPayload,
} from "../../../lib/valueOverrides";
import { B, Box, Label, Sel, fmtN, inputCls } from "./ttShared";

const OVERRIDE_CATEGORIES = [
  ["all", "All Categories"],
  ["general", "General, Rush & Land"],
  ["hustles", "Street Hustles"],
  ["fronts", "Laundering Fronts"],
  ["facilities", "Compound Facilities"],
  ["upgrades", "Mansion & Garage"],
  ["gear", "Weapons & Street Gear"],
  ["boutique", "Boutique Gear"],
  ["cosmetics", "Wardrobe Cosmetics"],
  ["bm", "Black Market"],
  ["consumables", "Legacy Supplies (Archived)"],
  ["farm", "Grow Farm & Strains"],
  ["workshop", "Workshop & Forging"],
  ["robberies", "Robberies"],
  ["smuggling", "Smuggling Routes"],
  ["girlfriends", "Girlfriends"],
  ["assassin", "Assassin Contracts"],
  ["studio", "Music Studio"],
  ["heists", "Heists & Prep"],
  ["luxury", "Luxury Boutique"],
];

export function OverridesTab() {
  const [active, setActive] = useState(() => localStorage.getItem(OVERRIDES_ACTIVE_KEY) === "true");
  const [cat, setCat] = useState("all");
  const [search, setSearch] = useState("");
  const [overrides, setOverrides] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(OVERRIDES_DATA_KEY) || "{}");
    } catch {
      return {};
    }
  });

  const syncLiveGame = (nextOverrides, nextActive) => {
    applyValueOverrides(nextOverrides, nextActive);
    try {
      useGame.getState().load();
    } catch {
      // ignore if store not ready
    }
  };

  const updateVal = (k, v) => {
    const updated = { ...overrides };
    if (v === "" || v === null || v === undefined) {
      delete updated[k];
    } else {
      const n = Number(v);
      updated[k] = Number.isFinite(n) ? n : v;
    }
    setOverrides(updated);
    localStorage.setItem(OVERRIDES_DATA_KEY, JSON.stringify(updated));
    if (!active) {
      setActive(true);
      localStorage.setItem(OVERRIDES_ACTIVE_KEY, "true");
    }
    syncLiveGame(updated, true);
  };

  const toggleActive = () => {
    const n = !active;
    setActive(n);
    localStorage.setItem(OVERRIDES_ACTIVE_KEY, String(n));
    syncLiveGame(overrides, n);
    toast.success(n ? "Value overrides enabled & applied live!" : "Value overrides disabled (reverted to defaults).");
  };

  const downloadJson = () => {
    const payload = buildOverridesExportPayload(overrides, active);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `game_value_overrides_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded game_value_overrides.json!");
  };

  const copyJson = async () => {
    try {
      const payload = buildOverridesExportPayload(overrides, active);
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      toast.success("Copied Overrides JSON to clipboard!");
    } catch {
      toast.error("Could not copy to clipboard — use Download Overrides JSON.");
    }
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const importedOverrides = parsed.overrides && typeof parsed.overrides === "object" ? parsed.overrides : parsed;
        setOverrides(importedOverrides);
        setActive(true);
        localStorage.setItem(OVERRIDES_DATA_KEY, JSON.stringify(importedOverrides));
        localStorage.setItem(OVERRIDES_ACTIVE_KEY, "true");
        syncLiveGame(importedOverrides, true);
        toast.success(`Imported ${Object.keys(importedOverrides).length} value overrides!`);
      } catch {
        toast.error("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  const resetAll = () => {
    setOverrides({});
    localStorage.removeItem(OVERRIDES_DATA_KEY);
    syncLiveGame({}, active);
    toast.info("All overrides reset to game defaults.");
  };

  const q = search.trim().toLowerCase();
  const match = (text) => !q || String(text || "").toLowerCase().includes(q);
  const showCat = (c) => cat === "all" || cat === c;
  const changedCount = Object.keys(overrides).length;

  const Field = ({ label, k, defVal, step = 1 }) => (
    <label className="block text-[9px] uppercase text-zinc-400">
      <span className="flex items-center justify-between gap-1 truncate">
        <span className="truncate">{label}</span>
        <span className="font-mono text-zinc-500 tabular-nums">def: {fmtN(defVal)}</span>
      </span>
      <input
        type="number"
        step={step}
        inputMode="decimal"
        value={overrides[k] !== undefined ? overrides[k] : defVal}
        onChange={(e) => updateVal(k, e.target.value)}
        className={`${inputCls} mt-0.5 min-h-[34px] font-mono text-xs tabular-nums ${
          overrides[k] !== undefined && Number(overrides[k]) !== Number(defVal) ? "border-gold bg-gold/10 font-bold text-gold" : ""
        }`}
        data-testid={`ov-${k}`}
      />
    </label>
  );

  return (
    <div data-testid="tt-tab-overrides" className="space-y-3">
      <Box title="Master Game Cost & Value Overrides">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <B variant={active ? "gold" : "ghost"} onClick={toggleActive} data-testid="tt-overrides-toggle">
            {active ? `Overrides ACTIVE (${changedCount} edited)` : "Overrides Disabled"}
          </B>
          <div className="flex flex-wrap gap-1.5">
            <B variant="gold" onClick={downloadJson} data-testid="tt-overrides-download">Download Overrides JSON</B>
            <B onClick={copyJson} data-testid="tt-overrides-copy">Copy JSON</B>
            <label className="inline-flex min-h-[40px] cursor-pointer items-center border border-zinc-700 bg-surface px-3 text-xs font-bold uppercase text-zinc-200 hover:border-gold">
              Import JSON
              <input type="file" accept=".json,application/json" onChange={importJson} className="hidden" />
            </label>
            <B onClick={resetAll} data-testid="tt-overrides-reset">Reset Defaults</B>
          </div>
        </div>
        <p className="mt-2 text-xs text-zinc-400">
          Change any cost, fee, timer, or payout in the game below. Changes apply live immediately.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Sel value={cat} onChange={setCat} options={OVERRIDE_CATEGORIES} testid="tt-overrides-category" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter items by name or id..." className={inputCls} data-testid="tt-overrides-search" />
        </div>
      </Box>

      {showCat("general") && (
        <Box title="General Economy, Rush & Land Unlock Fees">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Side Hustle Rush Build Fee (Clean)" k="rush_hustle_fee" defVal={ORIGINAL_DEFAULTS.general.rush_hustle_fee} />
            <Field label="Crew Recruit Base Cost (Dirty)" k="crew_hire_base" defVal={ORIGINAL_DEFAULTS.general.crew_hire_base} />
            <Field label="Crew Daily Salary Base (Clean/day)" k="crew_wage_base" defVal={ORIGINAL_DEFAULTS.general.crew_wage_base} />
            <Field label="Crew Daily Salary Step per Lvl" k="crew_wage_step" defVal={ORIGINAL_DEFAULTS.general.crew_wage_step} />
            <Field label="Clinic Plasma Boost Cost (Clean)" k="plasma_boost_cost" defVal={ORIGINAL_DEFAULTS.general.plasma_boost_cost} />
          </div>
          <Label>Land Plot Unlock Fees (Clean Cash)</Label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ORIGINAL_DEFAULTS.land_fees.map((fee, i) => (
              <Field key={i} label={`Land Plot #${i + 1}`} k={`land_fee_${i}`} defVal={fee} />
            ))}
          </div>
        </Box>
      )}

      {showCat("hustles") && (
        <Box title="Street Hustles (Base Income/min, Clean Build Cost, Time, Crew)">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.hustles.filter((h) => match(h.name) || match(h.id)).map((h) => (
              <div key={h.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{h.name} <span className="text-zinc-500">({h.id})</span></div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Base Income (/min)" k={`hustle_rate_${h.id}`} defVal={h.income} />
                  <Field label="Build Cost (Clean)" k={`hustle_cost_${h.id}`} defVal={h.cost} />
                  <Field label="Build Time (sec)" k={`hustle_time_${h.id}`} defVal={h.build_time} />
                  <Field label="Builders Needed" k={`hustle_crew_${h.id}`} defVal={h.build_crew} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("fronts") && (
        <Box title="Money Laundering Fronts (Clean Cost, Wash Cap, Duration)">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.fronts.filter((f) => match(f.name) || match(f.id)).map((f) => (
              <div key={f.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{f.name}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Field label="Cost (Clean)" k={`front_cost_${f.id}`} defVal={f.cost} />
                  <Field label="Wash Cap" k={`front_cap_${f.id}`} defVal={f.cap} />
                  <Field label="Duration (s)" k={`front_dur_${f.id}`} defVal={f.dur} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("facilities") && (
        <Box title="Compound Facilities (Dirty & Clean Build Costs)">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.facilities.filter((f) => match(f.name) || match(f.id)).map((f) => (
              <div key={f.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{f.name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Dirty Cost" k={`facility_dirty_${f.id}`} defVal={f.base_cost_dirty} />
                  <Field label="Clean Cost" k={`facility_clean_${f.id}`} defVal={f.base_cost_clean} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("upgrades") && (
        <Box title="Mansion & Garage Upgrades">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.upgrades.filter((u) => match(u.name) || match(u.id)).map((u) => (
              <div key={u.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{u.name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Base Cost" k={`upgrade_cost_${u.id}`} defVal={u.cost} />
                  <Field label="AP Cost" k={`upgrade_ap_${u.id}`} defVal={u.ap_cost} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("gear") && (
        <Box title="Weapons & Street Gear">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.gear.filter((g) => match(g.name) || match(g.id) || match(g.slot)).map((g) => (
              <div key={g.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-zinc-200">{g.name} <span className="text-zinc-500">[{g.slot}]</span></div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Price" k={`gear_price_${g.id}`} defVal={g.price} />
                  <Field label="Power / Bonus" k={`gear_power_${g.id}`} defVal={g.power} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("boutique") && (
        <Box title="Boutique Designer Catalog (Clean Cash)">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.boutique_catalog.filter((b) => match(b.name) || match(b.id)).map((b) => (
              <div key={b.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-zinc-200">{b.name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Clean Price" k={`boutique_price_${b.id}`} defVal={b.price} />
                  <Field label="Power / Bonus" k={`boutique_power_${b.id}`} defVal={b.power} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("cosmetics") && (
        <Box title="Wardrobe Cosmetics (Clean Cash)">
          <div className="grid grid-cols-2 gap-2">
            {ORIGINAL_DEFAULTS.cosmetics.filter((c) => match(c.name) || match(c.id)).map((c) => (
              <Field key={c.id} label={c.name} k={`cosmetic_clean_${c.id}`} defVal={c.clean} />
            ))}
          </div>
        </Box>
      )}

      {showCat("bm") && (
        <Box title="Black Market Items (Dirty Cash)">
          <div className="grid grid-cols-2 gap-2">
            {ORIGINAL_DEFAULTS.black_market.filter((b) => match(b.name) || match(b.id)).map((b) => (
              <Field key={b.id} label={b.name} k={`bm_price_${b.id}`} defVal={b.price} />
            ))}
          </div>
        </Box>
      )}

      {showCat("consumables") && (
        <Box title="Legacy Supplies Catalog (Archived Express Courier Removed)">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.consumables.filter((c) => match(c.name) || match(c.id)).map((c) => (
              <div key={c.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 truncate text-[10px] font-bold uppercase text-zinc-200">{c.name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Clean Price" k={`consumable_price_${c.id}`} defVal={c.clean_price} />
                  <Field label="Legacy Fee" k={`consumable_fee_${c.id}`} defVal={c.delivery_fee} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("farm") && (
        <Box title="Grow Farm & Botanical Strains">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Field label="Farm Plot Base Cost (Clean)" k="farm_plot_base" defVal={ORIGINAL_DEFAULTS.farm.plot_base} />
            <Field label="Farm Plot Cost Growth" k="farm_plot_growth" defVal={ORIGINAL_DEFAULTS.farm.plot_growth} step={0.1} />
            {Object.entries(ORIGINAL_DEFAULTS.farm.upgrades).map(([k, u]) => (
              <Field key={k} label={`${u.name} Cost`} k={`farm_up_cost_${k}`} defVal={u.cost} />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.strains.filter((s) => match(s.name) || match(s.id)).map((s) => (
              <div key={s.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-kgreen">{s.name}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Field label="Seed Cost (Dirty)" k={`strain_seed_${s.id}`} defVal={s.seed} />
                  <Field label="Unit Sell Price" k={`strain_price_${s.id}`} defVal={s.price} />
                  <Field label="Grow Time (s)" k={`strain_grow_${s.id}`} defVal={s.grow} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("workshop") && (
        <Box title="Weapon Workshop & Craftable Weapons">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Field label="Bench Cost (Clean)" k="workshop_bench_cost" defVal={ORIGINAL_DEFAULTS.workshop.bench_cost} />
            <Field label="Bench Growth Mult" k="workshop_bench_growth" defVal={ORIGINAL_DEFAULTS.workshop.bench_growth} step={0.1} />
            {Object.entries(ORIGINAL_DEFAULTS.workshop.upgrades).map(([k, u]) => (
              <Field key={k} label={`${u.name} Cost`} k={`workshop_up_cost_${k}`} defVal={u.cost} />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.craftable_weapons.filter((w) => match(w.name) || match(w.id)).map((w) => (
              <div key={w.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{w.name}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Field label="Mat Cost (Dirty)" k={`craft_cost_${w.id}`} defVal={w.cost} />
                  <Field label="Craft Time (s)" k={`craft_dur_${w.id}`} defVal={w.dur} />
                  <Field label="Power" k={`craft_power_${w.id}`} defVal={w.power} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("robberies") && (
        <Box title="Street Robberies">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.robberies.filter((r) => match(r.name) || match(r.id)).map((r) => (
              <div key={r.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{r.name}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Field label="Prep Cost (Dirty)" k={`robbery_cost_${r.id}`} defVal={r.cost} />
                  <Field label="Base Payout" k={`robbery_reward_${r.id}`} defVal={r.reward} />
                  <Field label="Duration (s)" k={`robbery_dur_${r.id}`} defVal={r.duration} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("smuggling") && (
        <Box title="Smuggling & Trafficking Routes">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.trafficking_routes.filter((s) => match(s.name) || match(s.id)).map((s) => (
              <div key={s.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{s.name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Payout" k={`smuggle_payout_${s.id}`} defVal={s.payout} />
                  <Field label="Duration (s)" k={`smuggle_dur_${s.id}`} defVal={s.duration} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("girlfriends") && (
        <Box title="Girlfriends & Companions (Dirty Cash)">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.girlfriends.filter((g) => match(g.name) || match(g.id)).map((g) => (
              <div key={g.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{g.name}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Field label="Court Cost" k={`gf_court_${g.id}`} defVal={g.courtCost} />
                  <Field label="Gift Cost" k={`gf_gift_${g.id}`} defVal={g.giftCost} />
                  <Field label="Date Cost" k={`gf_date_${g.id}`} defVal={g.dateCost} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("assassin") && (
        <Box title="Assassin Syndicate Contracts">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.assassin_contracts.filter((c) => match(c.name) || match(c.id)).map((c) => (
              <div key={c.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{c.name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Dirty Cost" k={`assassin_dirty_${c.id}`} defVal={c.cost_dirty} />
                  <Field label="Clean Cost" k={`assassin_clean_${c.id}`} defVal={c.cost_clean} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("studio") && (
        <Box title="Music Studio & Recording Tracks">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Field label="Studio Booth Cost (Clean)" k="studio_booth_cost" defVal={ORIGINAL_DEFAULTS.studio.booth_cost} />
            <Field label="Booth Cost Growth" k="studio_booth_growth" defVal={ORIGINAL_DEFAULTS.studio.booth_growth} step={0.1} />
            {Object.entries(ORIGINAL_DEFAULTS.studio.upgrades).map(([k, u]) => (
              <Field key={k} label={`${u.name} Cost`} k={`studio_up_cost_${k}`} defVal={u.cost} />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.music_tracks.filter((t) => match(t.name) || match(t.id)).map((t) => (
              <div key={t.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{t.name}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Field label="Prod Cost (Dirty)" k={`music_cost_${t.id}`} defVal={t.cost} />
                  <Field label="Royalty Payout" k={`music_payout_${t.id}`} defVal={t.payout} />
                  <Field label="Duration (s)" k={`music_dur_${t.id}`} defVal={t.dur} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("heists") && (
        <Box title="Heists & Rewards">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.heists.filter((h) => match(h.name) || match(h.id)).map((h) => (
              <div key={h.id} className="border border-zinc-800 bg-black/30 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-gold">{h.name}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Base Reward" k={`heist_reward_${h.id}`} defVal={h.reward} />
                  <Field label="Duration (s)" k={`heist_dur_${h.id}`} defVal={h.dur} />
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}

      {showCat("luxury") && (
        <Box title="Luxury Boutique (Tier Prices & Individual Item Prices)">
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7].map((tier) => (
              <Field key={tier} label={`Tier ${tier} Base Price`} k={`luxury_tier_price_${tier}`} defVal={ORIGINAL_DEFAULTS.luxury_tiers[tier]} />
            ))}
          </div>
          <div className="grid max-h-[380px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {ORIGINAL_DEFAULTS.luxury_items.filter((it) => match(it.name) || match(it.id)).slice(0, 60).map((it) => (
              <Field key={it.id} label={`[T${it.tier}] ${it.name}`} k={`luxury_item_price_${it.id}`} defVal={it.price} />
            ))}
          </div>
        </Box>
      )}
    </div>
  );
}
