import { useMemo, useState } from "react";
import { toast } from "../../../lib/toastGate";
import { useGame, useGamePick } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { BLACK_MARKET, FRONTS, HEISTS, RIVALS, ROBBERIES, TRAFFICKING_ROUTES } from "../../../data/gameData";
import {
  CHAPTER_UNLOCK_LABELS,
  STORY_CHAPTERS,
  evaluateChapterState,
  getStreetIdentityTitle,
} from "../../../store/slices/storySlice";
import { B, Box, Label, Num, Row, Sel, dur, fmtN, runTT } from "./ttShared";

export function EconomyTab() {
  const p = useGame((s) => s.player);
  const [mode, setMode] = useState("add");
  const [f, setF] = useState({ clean: "", dirty: "", respect: "", heat: "", xp: "", level: "", points: "" });
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const apply = async (vals, m = mode) => {
    const r = await runTT("economy", { mode: m, ...vals }, "Economy updated (booked as TEST)");
    if (r) setF({ clean: "", dirty: "", respect: "", heat: "", xp: "", level: "", points: "" });
  };
  const fields = [
    ["clean", "Clean cash"],
    ["dirty", "Dirty cash"],
    ["respect", "Respect"],
    ["heat", "Heat (0-100)"],
    ["xp", "XP"],
    ["level", "Level"],
    ["points", "Perk points"],
  ];

  return (
    <div data-testid="tt-tab-economy">
      <Box title="Now">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-zinc-300 tabular-nums">
          <div>Clean <b className="text-kgreen" data-testid="tt-now-clean">₵{fmtN(p.clean)}</b></div>
          <div>Dirty <b className="text-blood" data-testid="tt-now-dirty">₵{fmtN(p.dirty)}</b></div>
          <div>Respect <b>{p.prestige?.respect || 0}</b></div>
          <div>Heat <b>{Math.round(p.heat)}</b></div>
          <div>Level <b data-testid="tt-now-level">{p.level}</b> · XP {fmtN(p.xp)}</div>
          <div>Perk pts <b>{p.skill_points || 0}</b></div>
        </div>
      </Box>
      <Box title="Set or add">
        <Row>
          {["add", "set"].map((m) => (
            <B key={m} variant={mode === m ? "gold" : "ghost"} onClick={() => setMode(m)} data-testid={`tt-eco-mode-${m}`}>
              {m === "add" ? "Add (+/-)" : "Set to"}
            </B>
          ))}
        </Row>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {fields.map(([k, l]) => (
            <label key={k} className="text-[10px] uppercase text-zinc-500">
              {l}
              <Num value={f[k]} onChange={set(k)} placeholder={mode === "add" ? "+0" : "value"} testid={`tt-eco-${k}`} />
            </label>
          ))}
        </div>
        <B variant="gold" className="mt-3 w-full" onClick={() => apply(f)} data-testid="tt-eco-apply">
          Apply
        </B>
      </Box>
      <Box title="Presets">
        <div className="grid grid-cols-2 gap-2">
          <B onClick={() => apply({ clean: 10000, dirty: 10000 }, "add")} data-testid="tt-eco-p-10k">+10k clean &amp; dirty</B>
          <B onClick={() => apply({ clean: 1000000, dirty: 1000000 }, "add")} data-testid="tt-eco-p-1m">+1M clean &amp; dirty</B>
          <B onClick={() => apply({ clean: 100000000, dirty: 100000000 }, "set")} data-testid="tt-eco-p-rich">Set 100M each</B>
          <B onClick={() => apply({ clean: 0, dirty: 0 }, "set")} data-testid="tt-eco-p-broke">Broke (0 / 0)</B>
          <B onClick={() => apply({ heat: 0 }, "set")} data-testid="tt-eco-p-heat0">Heat 0</B>
          <B onClick={() => apply({ heat: 90 }, "set")} data-testid="tt-eco-p-heat90">Heat 90</B>
          <B onClick={() => apply({ level: 25 }, "set")} data-testid="tt-eco-p-lvl25">Level 25</B>
          <B onClick={() => apply({ points: 10 }, "add")} data-testid="tt-eco-p-pts">+10 perk points</B>
          <B onClick={() => apply({ respect: 5 }, "add")} data-testid="tt-eco-p-resp">+5 respect</B>
          <B onClick={() => apply({ xp: 5000 }, "add")} data-testid="tt-eco-p-xp">+5,000 XP</B>
          <B onClick={() => runTT("pass_xp", { xp: 500 }, "+500 Street Pass XP")} data-testid="tt-eco-p-pass">+500 Pass XP</B>
        </div>
      </Box>
    </div>
  );
}

export function StoryBuffsTab() {
  const {
    player: p,
    derived,
    storyProgress,
    openStoryModal,
    jumpToStoryChapter,
    unlockAllStoryChapters,
    restartStoryFromBeginning,
    act,
    openMore,
    setTab,
  } = useGamePick(
    "player",
    "derived",
    "storyProgress",
    "openStoryModal",
    "jumpToStoryChapter",
    "unlockAllStoryChapters",
    "restartStoryFromBeginning",
    "act",
    "openMore",
    "setTab"
  );
  const now = useNow(1000);
  const activeIdx = storyProgress?.currentChapterIndex || 0;
  const [targetCh, setTargetCh] = useState(String(activeIdx));
  const [bmId, setBmId] = useState(BLACK_MARKET[0]?.id || "burner");
  const activeChapter = STORY_CHAPTERS[activeIdx] || STORY_CHAPTERS[0];
  const completedCount = (storyProgress?.completedChapterIds || []).length;
  const evalState = useMemo(
    () => (p && activeChapter ? evaluateChapterState(activeChapter, p, derived, storyProgress) : null),
    [p, derived, activeChapter, storyProgress]
  );
  const identity = getStreetIdentityTitle(storyProgress);
  const activeBuffs = (p?.active_consumable_buffs || []).filter((b) => Number(b?.expires_at || 0) > now);
  const invEntries = Object.entries(p?.inv || {}).filter(([, qty]) => Number(qty) > 0);
  const medBoostLeft = Math.max(0, Math.ceil((p?.medical_boost_until || 0) - now));

  return (
    <div data-testid="tt-tab-story" className="space-y-3">
      <Box title={`${STORY_CHAPTERS.length}-Chapter Obuasi Story Campaign Control`} testid="tt-story-campaign">
        <div className="mb-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-zinc-300 tabular-nums">
          <div>Active: <b className="text-gold">Ch.{activeChapter.number}/{STORY_CHAPTERS.length} · {activeChapter.title}</b></div>
          <div>Identity: <b className="text-zinc-100">{identity}</b></div>
          <div>Cleared: <b className="text-kgreen">{completedCount}/{STORY_CHAPTERS.length}</b> · {activeChapter.actTitle}</div>
          <div>Objectives: <b className={evalState?.allDone ? "text-kgreen" : "text-amber-300"}>{evalState ? `${evalState.completedCount}/${evalState.objectives.length}` : "—"}</b></div>
        </div>
        {(CHAPTER_UNLOCK_LABELS[activeChapter.number] || []).length > 0 && (
          <div className="mb-2 text-[11px] text-zinc-400">
            Unlocks at Ch.{activeChapter.number}: <b className="text-gold">{CHAPTER_UNLOCK_LABELS[activeChapter.number].join(", ")}</b>
          </div>
        )}
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Sel
            value={targetCh}
            onChange={setTargetCh}
            options={STORY_CHAPTERS.map((ch, idx) => [String(idx), `Ch.${ch.number} (Act ${ch.actNumber}) · ${ch.title}`])}
            testid="tt-story-chapter-sel"
          />
          <B
            variant="gold"
            onClick={() => {
              const idx = Number(targetCh);
              jumpToStoryChapter?.(idx, { openModal: false });
              toast.success(`Jumped Story to Chapter ${idx + 1}`);
            }}
            data-testid="tt-story-jump"
          >
            Jump
          </B>
        </div>
        <Row className="mt-2">
          <B onClick={() => openStoryModal?.(activeIdx, 0, "manual")} data-testid="tt-story-open-scene">Open Scene</B>
          <B onClick={() => openStoryModal?.(activeIdx, activeChapter.openingScene.length + 1, "manual")} data-testid="tt-story-open-mission">Open Live Mission</B>
          <B
            variant="green"
            onClick={() => {
              unlockAllStoryChapters?.();
              toast.success(`All ${STORY_CHAPTERS.length} Story Chapters & Game Systems unlocked!`);
            }}
            data-testid="tt-story-unlock-all"
          >
            Unlock All {STORY_CHAPTERS.length} Ch.
          </B>
          <B
            variant="red"
            onClick={() => {
              restartStoryFromBeginning?.();
              toast.info("Story restarted from Chapter 1");
            }}
            data-testid="tt-story-reset"
          >
            Restart Story (Ch.1)
          </B>
        </Row>
        {evalState && (
          <div className="mt-3 divide-y divide-zinc-800 border border-zinc-800 bg-black/40 text-[11px] tabular-nums">
            {evalState.objectives.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-2 px-2 py-1.5">
                <span className={o.done ? "text-kgreen" : "text-zinc-200"}>[{o.done ? "OK" : ".."}] {o.label}</span>
                <span className="shrink-0 font-mono text-[10px] text-zinc-400">{o.currentText} / {o.targetText}</span>
              </div>
            ))}
          </div>
        )}
      </Box>
      <Box title="Black Market Supplies & Tactical Items" testid="tt-supplies">
        <div className="grid grid-cols-[1fr_auto_auto] gap-2">
          <Sel
            value={bmId}
            onChange={setBmId}
            options={BLACK_MARKET.map((item) => [item.id, `${item.name} (GH₵${fmtN(item.price)} · owned: ${p?.inv?.[item.id] || 0})`])}
            testid="tt-bm-sel"
          />
          <B variant="gold" onClick={() => act("store_buy", { store: "black_market", id: bmId })} data-testid="tt-bm-buy">Buy</B>
          <B variant="green" onClick={() => act("use_item", { item: bmId })} data-testid="tt-bm-use">Use</B>
        </div>
        <div className="mt-2 text-[11px] text-zinc-400">
          Owned Supplies:{" "}
          {invEntries.length > 0 ? invEntries.map(([id, qty]) => `${BLACK_MARKET.find((b) => b.id === id)?.name || id} x${qty}`).join(" · ") : <span className="text-zinc-500">None in stash</span>}
        </div>
        <Row className="mt-2">
          <B onClick={() => openMore("inventory")} data-testid="tt-open-supplies">Open Supplies &amp; Buffs</B>
          <B onClick={() => setTab("market")} data-testid="tt-open-market">Open Market</B>
        </Row>
      </Box>
      <Box title={`Active Buffs & Timers (${activeBuffs.length} active)`} testid="tt-buffs">
        <Row className="mt-1">
          <B variant="green" onClick={() => runTT("finish_timers", {}, "Finished pending build & operation timers")} data-testid="tt-drop-finish">
            Finish Build &amp; Op Timers
          </B>
          <B onClick={() => act("medical_boost", {})} data-testid="tt-clinic-plasma">
            Clinic Plasma Boost {medBoostLeft > 0 ? `(${dur(medBoostLeft)})` : ""}
          </B>
          <B variant="gold" onClick={() => runTT("collect_all_plots", {}, (r) => `Collected GH₵${fmtN(r?.collected || 0)} from Side Hustles`)} data-testid="tt-story-collect-hustles">
            Collect Manual Side Hustles
          </B>
        </Row>
        <div className="mt-2 divide-y divide-zinc-800 border border-zinc-800 bg-black/40 text-[11px] tabular-nums">
          {activeBuffs.length === 0 && medBoostLeft <= 0 && <div className="px-2 py-2 text-zinc-500">No active timed buffs right now.</div>}
          {medBoostLeft > 0 && (
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="font-semibold text-emerald-300">Clinic Plasma Infusion (+Combat Boost)</span>
              <span className="font-mono text-gold">{dur(medBoostLeft)}</span>
            </div>
          )}
          {activeBuffs.map((b, i) => (
            <div key={`${b.id || b.name}_${i}`} className="flex items-center justify-between gap-2 px-2 py-1.5">
              <span className="truncate text-zinc-200"><b>{b.name}</b> · <span className="text-zinc-400">{b.stat_label || b.category}</span></span>
              <span className="shrink-0 font-mono text-gold">{dur(Math.max(0, Math.ceil((b.expires_at || 0) - now)))}</span>
            </div>
          ))}
        </div>
      </Box>
    </div>
  );
}

export function CooldownsTab() {
  const p = useGame((s) => s.player);
  const now = useNow(1000);
  const cd = p.cooldowns || { launder_until: 0, heist_until: 0, front: {} };
  const [kind, setKind] = useState("heist_by");
  const [key, setKey] = useState("");
  const [mins, setMins] = useState("30");
  const [repHeist, setRepHeist] = useState(HEISTS[0]?.id || "");
  const [repCount, setRepCount] = useState("1");

  const active = [];
  if (cd.launder_until > now) active.push(["launder", "", "Laundering lock", cd.launder_until]);
  if (cd.heist_until > now) active.push(["heist", "", "Global heist lock", cd.heist_until]);
  if ((cd.robbery_until || 0) > now) active.push(["robbery", "", "Robbery global lock", cd.robbery_until]);
  if ((cd.methlab_until || 0) > now) active.push(["facility_lock", "", "Meth Lab lockout", cd.methlab_until]);
  if ((cd.workshop_until || 0) > now) active.push(["facility_lock", "", "Workshop lockout", cd.workshop_until]);
  if ((cd.mining_until || 0) > now) active.push(["facility_lock", "", "Mining lockout", cd.mining_until]);
  if ((cd.farm_until || 0) > now) active.push(["facility_lock", "", "Farm lockout", cd.farm_until]);
  Object.entries(cd.heist_by || {}).forEach(([id, t]) => t > now && active.push(["heist_by", id, `Heist: ${HEISTS.find((h) => h.id === id)?.name || id}`, t]));
  Object.entries(cd.front || {}).forEach(([id, t]) => t > now && active.push(["front", id, `Front run: ${FRONTS.find((f) => f.id === id)?.name || id}`, t]));
  Object.entries(cd.smuggling_by || {}).forEach(([id, t]) => t > now && active.push(["smuggling", id, `Smuggling: ${TRAFFICKING_ROUTES.find((r) => r.id === id)?.name || id}`, t]));
  Object.entries(cd.robbery_by || {}).forEach(([id, t]) => t > now && active.push(["robbery", id, `Robbery: ${ROBBERIES.find((r) => r.id === id)?.name || id}`, t]));
  if ((cd.ped_intel_until || 0) > now) active.push(["ped_intel", "", "3D Street Citizen Intel", cd.ped_intel_until]);
  Object.entries(p.rival_cd || {}).forEach(([id, t]) => t > now && active.push(["rival", id, `Rival corner: ${RIVALS.find((r) => r.id === id)?.name || id}`, t]));
  if ((p.pvp_cd || 0) > now) active.push(["pvp", "", "Turf war regroup", p.pvp_cd]);
  if ((p.arrested_until || 0) > now) active.push(["arrest", "", "Arrested", p.arrested_until]);

  const repeatRows = Object.entries(p.heist_daily_runs?.counts || {}).filter(([, c]) => Number(c) > 0);
  const keyOpts =
    kind === "heist_by"
      ? HEISTS.map((h) => [h.id, h.name])
      : kind === "front"
      ? FRONTS.map((f) => [f.id, f.name])
      : kind === "smuggling"
      ? TRAFFICKING_ROUTES.map((r) => [r.id, r.name])
      : kind === "robbery"
      ? ROBBERIES.map((r) => [r.id, r.name])
      : kind === "rival"
      ? RIVALS.map((r) => [r.id, r.name])
      : null;

  return (
    <div data-testid="tt-tab-cooldowns">
      <Box title={`Active cooldowns (${active.length})`} testid="tt-cd-active">
        {!active.length && <div className="text-xs text-zinc-500">Nothing on cooldown.</div>}
        {active.map(([k, id, label, t]) => (
          <div key={k + id + label} className="flex items-center justify-between gap-2 border-b border-zinc-800 py-1.5 text-xs last:border-0 tabular-nums" data-testid={`tt-cd-${k}${id ? `-${id}` : ""}`}>
            <div className="min-w-0 text-zinc-300">{label} · <span className="text-gold">{dur(t - now)}</span></div>
            <B className="!px-2" onClick={() => runTT("cooldown", { kind: k, key: id || undefined }, `Cleared ${label}`)} data-testid={`tt-cd-clear-${k}${id ? `-${id}` : ""}`}>Clear</B>
          </div>
        ))}
        <Row className="mt-2">
          <B variant="gold" onClick={() => runTT("cooldown", { kind: "all" }, "All cooldowns cleared")} data-testid="tt-cd-clear-all">Clear all cooldowns</B>
          <B onClick={() => runTT("finish_timers", {}, "Running timers finished")} data-testid="tt-finish-timers">Finish All Timers</B>
          <B onClick={() => runTT("reset_heist_limit", {}, "Daily heist limit & repeat penalties reset")} data-testid="tt-reset-heist-limit">Reset heist limit</B>
        </Row>
      </Box>

      <Box title={`Same-Day Heist Repeat Penalties (${repeatRows.length} active)`} testid="tt-heist-repeats">
        <div className="text-[11px] text-zinc-400 mb-2">
          1st clean run/day uses normal 1x timer &amp; 1x heat. Re-running the same heist on the same UTC day imposes 1.5x timer &amp; 2x heat.
        </div>
        {repeatRows.length > 0 && (
          <div className="mb-2 space-y-1 border border-zinc-800 bg-ink p-2 text-[11px] font-mono tabular-nums">
            {repeatRows.map(([hid, cnt]) => (
              <div key={hid} className="flex items-center justify-between gap-2">
                <span className="text-zinc-200">{HEISTS.find((h) => h.id === hid)?.name || hid}</span>
                <span className="text-amber-300">{cnt} run(s) today · 1.5x timer / 2x heat</span>
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-[1fr_72px_auto] gap-2">
          <Sel value={repHeist} onChange={setRepHeist} options={HEISTS.map((h) => [h.id, h.name])} testid="tt-heist-repeat-id" />
          <Num value={repCount} onChange={setRepCount} testid="tt-heist-repeat-count" />
          <B variant="gold" onClick={() => runTT("heist_repeat", { heistId: repHeist, count: repCount }, (r) => `Heist repeats set: ${r?.runsToday || 0} today`)} data-testid="tt-heist-repeat-apply">Set</B>
        </div>
      </Box>

      <Box title="Set remaining time" testid="tt-cd-set">
        <Sel
          value={kind}
          onChange={(v) => {
            setKind(v);
            setKey("");
          }}
          options={[
            ["heist_by", "Per heist"],
            ["launder", "Laundering"],
            ["front", "Front run (per front)"],
            ["heist", "Global heist lock"],
            ["robbery", "Robbery (per target)"],
            ["facility_lock", "Facility Heat Lockouts (12h cycle)"],
            ["smuggling", "Smuggling (per route)"],
            ["ped_intel", "3D Street Citizen Intel"],
            ["rival", "Rival corner (per rival)"],
            ["pvp", "Turf war (PvP)"],
            ["arrest", "Arrest"],
          ]}
          testid="tt-cd-kind"
        />
        {keyOpts && <Sel className="mt-2" value={key} onChange={setKey} options={[["", "All of them"], ...keyOpts]} testid="tt-cd-key" />}
        <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
          <Num value={mins} onChange={setMins} placeholder="minutes" testid="tt-cd-mins" />
          <B variant="gold" onClick={() => runTT("cooldown", { kind, key: key || undefined, seconds: Math.round(Number(mins) * 60) }, `Cooldown set to ${mins} min`)} data-testid="tt-cd-apply">Set (min)</B>
        </div>
        <Row className="mt-2">
          {[1, 5, 60, 480].map((m) => (
            <B key={m} className="!px-2" onClick={() => setMins(String(m))}>{m >= 60 ? `${m / 60}h` : `${m}m`}</B>
          ))}
          <B className="!px-2" onClick={() => setMins("0")}>0 = clear</B>
        </Row>
      </Box>
    </div>
  );
}
