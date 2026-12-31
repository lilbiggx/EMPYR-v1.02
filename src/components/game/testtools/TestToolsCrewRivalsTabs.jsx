import { useState } from "react";
import { useGame } from "../../../store/game";
import { RIVALS } from "../../../data/gameData";
import { GLOBAL_CITY_EVENTS, INJURY_SEV, RIVAL_EVENT_TYPES } from "../../../engine/gameEngine";
import { getCrewPerkTotals, getCrewSkillTree } from "../../../engine/crewProgression";
import { B, Box, Label, Num, Row, Sel, runTT } from "./ttShared";

export function RivalsTab() {
  const p = useGame((s) => s.player);
  const [type, setType] = useState("random");
  const [rival, setRival] = useState("random");
  const [hate, setHate] = useState({});
  const force = p.test_force_fight || "off";
  const rivalOpts = RIVALS.map((r) => [r.id, r.name]);

  return (
    <div data-testid="tt-tab-rivals">
      <Box title="Trigger a rival event" testid="tt-rev">
        <Sel value={type} onChange={setType} options={[["random", "Random type"], ...Object.entries(RIVAL_EVENT_TYPES).map(([k, v]) => [k, v.label])]} testid="tt-rev-type" />
        <Sel className="mt-2" value={rival} onChange={setRival} options={[["random", "Pick by hate (normal)"], ...rivalOpts]} testid="tt-rev-rival" />
        <Row className="mt-2">
          <B variant="gold" onClick={() => runTT("rival_event", { type, rival, replace: true }, "Rival event sent")} data-testid="tt-rev-fire">Trigger event</B>
          <B variant="red" onClick={() => runTT("rival_event", { type, arch: true, replace: true }, "Arch rival popup sent")} data-testid="tt-rev-arch">Arch rival popup</B>
        </Row>
        <Label>Arch-rival crisis</Label>
        <Row>
          {[["rival_war", "Territory war"], ["kidnap", "Kidnap"], ["ambush", "Convoy ambush"]].map(([t, l]) => (
            <B key={t} className="!px-2" onClick={() => runTT("crisis", { type: t, replace: true }, `${l} crisis sent`)} data-testid={`tt-crisis-${t}`}>{l}</B>
          ))}
        </Row>
        <Label>Raids &amp; police</Label>
        <Row>
          <B className="!px-2" onClick={() => runTT("raid_now", { rival: rival === "random" ? undefined : rival, seconds: 45 }, "Raid incoming in 45s")} data-testid="tt-raid">Raid in 45s</B>
          <B className="!px-2" onClick={() => runTT("alliance_raid", { rival: rival === "random" ? undefined : rival }, "Alliance raid incoming in 45s")} data-testid="tt-alliance-raid">Alliance raid</B>
          <B className="!px-2" onClick={() => runTT("arrest", {}, "Arrested")} data-testid="tt-arrest">Arrest me</B>
          <B className="!px-2" onClick={() => runTT("heist_event", {}, (r) => `Heist crisis: ${r.event}`)} data-testid="tt-heist-event">Heist crisis</B>
          <B className="!px-2" onClick={() => runTT("assassin_hit", { rival: rival === "random" ? undefined : rival }, "Boss hit contract active for 1h")} data-testid="tt-assassin">Boss hit contract</B>
          <B className="!px-2" onClick={() => runTT("area_don_reset", {}, "Area Don cooldown reset")} data-testid="tt-area-don-reset">Reset Area Don CD</B>
          <B className="!px-2" onClick={() => runTT("trigger_news", {}, "Street news triggered")} data-testid="tt-trigger-news">Trigger Street News</B>
        </Row>
      </Box>

      <Box title="Global City Events" testid="tt-global-events">
        <div className="mb-2 text-[11px] text-zinc-400">
          Active: <b className="text-gold">{p.global_city_event?.name || "None (Normal City Rhythm)"}</b>
        </div>
        <Row>
          {GLOBAL_CITY_EVENTS.map((ev) => (
            <B
              key={ev.id}
              className="!px-2"
              variant={p.global_city_event?.id === ev.id ? "gold" : "ghost"}
              onClick={() => runTT("global_event", { id: ev.id }, `City Event: ${ev.name}`)}
              data-testid={`tt-gce-${ev.id}`}
            >
              {ev.shortLabel}
            </B>
          ))}
          <B className="!px-2" onClick={() => runTT("global_event", { clear: true }, "City Event cleared")} data-testid="tt-gce-clear">Clear Event</B>
        </Row>
      </Box>

      <Box title="Force fights" testid="tt-force">
        <Row>
          {[["off", "Normal odds"], ["win", "Always win"], ["lose", "Always lose"]].map(([m, l]) => (
            <B key={m} variant={force === m ? "gold" : "ghost"} onClick={() => runTT("force_fight", { mode: m }, l)} data-testid={`tt-force-${m}`}>{l}</B>
          ))}
        </Row>
        <div className="mt-1 text-[10px] text-zinc-500">Applies to raids, rival hits, turf war and arch-rival fights until set back to normal.</div>
        <Row className="mt-2">
          <B onClick={() => runTT("fight_now", { mode: "win", rival: rival === "random" ? undefined : rival })} data-testid="tt-fight-win">Play a won fight</B>
          <B onClick={() => runTT("fight_now", { mode: "lose", rival: rival === "random" ? undefined : rival })} data-testid="tt-fight-lose">Play a lost fight</B>
        </Row>
      </Box>

      <Box title="Gang hate" testid="tt-hate">
        {RIVALS.map((r) => (
          <div key={r.id} className="grid grid-cols-[1fr_64px_auto] items-center gap-2 border-b border-zinc-800 py-1 text-xs last:border-0 tabular-nums">
            <div className="truncate text-zinc-300">{r.name} <span className="text-zinc-500">({p.grudges?.[r.id] || 0})</span></div>
            <Num value={hate[r.id] ?? ""} onChange={(v) => setHate((h) => ({ ...h, [r.id]: v }))} placeholder={String(p.grudges?.[r.id] || 0)} testid={`tt-hate-${r.id}`} />
            <B className="!px-2" onClick={() => runTT("set_hate", { rival: r.id, value: hate[r.id] ?? 0 }, `${r.name} hate set`)} data-testid={`tt-hate-set-${r.id}`}>Set</B>
          </div>
        ))}
        <Row className="mt-2">
          {[0, 50, 100].map((v) => (
            <B key={v} className="!px-2" onClick={() => runTT("set_hate", { rival: "all", value: v }, `All hate set to ${v}`)} data-testid={`tt-hate-all-${v}`}>All {v}</B>
          ))}
        </Row>
      </Box>
    </div>
  );
}

export function CrewTab() {
  const p = useGame((s) => s.player);
  const [sev, setSev] = useState("2");
  const [n, setN] = useState("1");
  const [lvl, setLvl] = useState("5");
  const [arch, setArch] = useState("");
  const firstCrewId = (p.crew || []).find((c) => !c.merc)?.id || "";
  const [targetCid, setTargetCid] = useState(firstCrewId);
  const selectedCrew = (p.crew || []).find((c) => c.id === targetCid) || (p.crew || []).find((c) => !c.merc);
  const skillTree = selectedCrew ? getCrewSkillTree(selectedCrew.arch) : [];
  const perkTotals = selectedCrew ? getCrewPerkTotals(selectedCrew) : null;

  return (
    <div data-testid="tt-tab-crew">
      <Box title="Injure / heal & HP telemetry">
        <Sel value={sev} onChange={setSev} options={Object.entries(INJURY_SEV).map(([k, v]) => [k, `${v.name} (${Math.round(v.need / 3600)}h)`])} testid="tt-inj-sev" />
        {(p.crew || []).map((c) => {
          const xpGoal = 30 * Math.max(1, Number(c.lvl || 1));
          const perksCount = Array.isArray(c.perks) ? c.perks.length : 0;
          return (
            <div key={c.id} className="flex items-center justify-between gap-2 border-b border-zinc-800 py-1.5 text-xs last:border-0 tabular-nums" data-testid={`tt-crew-${c.id}`}>
              <div className="min-w-0 truncate text-zinc-300">
                {c.name} · Lv {c.lvl} ({c.xp || 0}/{xpGoal} XP) · {c.arch} · Perks {perksCount}/3
                {c.merc ? " · merc" : ""}{" "}
                {c.injury ? <span className="text-blood">· {INJURY_SEV[c.injury.sev]?.name}</span> : <span className="text-kgreen">· fit</span>}
              </div>
              <div className="flex shrink-0 gap-1">
                <B className="!px-2" onClick={() => runTT("injure", { cid: c.id, sev }, `${c.name} injured`)} data-testid={`tt-injure-${c.id}`}>Injure</B>
                {c.injury && <B className="!px-2" onClick={() => runTT("heal", { cid: c.id }, `${c.name} healed`)} data-testid={`tt-heal-${c.id}`}>Heal</B>}
              </div>
            </div>
          );
        })}
        <Row className="mt-2">
          <B variant="red" onClick={() => runTT("injure", { cid: "all", sev }, "All crew injured")} data-testid="tt-injure-all">Injure all</B>
          <B variant="green" onClick={() => runTT("heal", { cid: "all" }, "All crew healed")} data-testid="tt-heal-all">Heal all</B>
        </Row>
      </Box>

      <Box title="Combat XP vs Dojo Drill & 3-Tier Specialization Perks" testid="tt-crew-progression">
        {selectedCrew ? (
          <>
            <Sel
              value={selectedCrew.id}
              onChange={setTargetCid}
              options={(p.crew || []).filter((c) => !c.merc).map((c) => [c.id, `${c.name} (Lv ${c.lvl} ${c.arch})`])}
              testid="tt-crew-prog-sel"
            />
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-zinc-300">
              <div className="border border-zinc-800 bg-ink p-2">
                XP: <b>{selectedCrew.xp || 0}</b> / {30 * Math.max(1, selectedCrew.lvl || 1)}
              </div>
              <div className="border border-zinc-800 bg-ink p-2">
                Perks: <b className="text-gold">{perkTotals?.unlockedPerks.length || 0}/3</b> · Open picks: {perkTotals?.availablePicks || 0}
              </div>
            </div>
            <Row className="mt-2">
              <B variant="gold" className="!px-2" onClick={() => runTT("combat_xp", { cid: selectedCrew.id, won: true, enemyPower: 220, roundsPlayed: 4, isDojo: false }, (r) => `Street Fight: +${r?.xpGained || 0} XP`)} data-testid="tt-combat-xp-street">
                Test Street Fight XP
              </B>
              <B className="!px-2" onClick={() => runTT("combat_xp", { cid: selectedCrew.id, won: true, enemyPower: 220, roundsPlayed: 4, isDojo: true }, "Dojo Drill verified: +0 XP")} data-testid="tt-combat-xp-dojo">
                Test Dojo (0 XP)
              </B>
              <B variant="green" className="!px-2" onClick={() => runTT("crew_perk", { cid: selectedCrew.id, unlock_all: true }, "Unlocked Tier 1-3 perks")} data-testid="tt-crew-perk-all">
                Unlock T1-T3 Perks
              </B>
              <B variant="red" className="!px-2" onClick={() => runTT("crew_perk", { cid: selectedCrew.id, clear: true }, "Cleared crew perks")} data-testid="tt-crew-perk-clear">
                Clear Perks
              </B>
            </Row>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {skillTree.map((node) => {
                const picked = (selectedCrew.perks || []).includes(node.id);
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => runTT("crew_perk", { cid: selectedCrew.id, perk_id: node.id }, `Selected ${node.name}`)}
                    className={`border p-2 text-left transition ${picked ? "border-gold bg-gold/10 text-gold" : "border-zinc-800 bg-ink text-zinc-300 hover:border-zinc-600"}`}
                  >
                    <div className="font-bold">T{node.tier} (Lv {node.reqLvl}) · {node.name}</div>
                    <div className="text-[10px] text-zinc-400">{node.summary}</div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="text-xs text-zinc-500">No non-mercenary crew available.</div>
        )}
      </Box>

      <Box title="Add crew">
        <div className="grid grid-cols-3 gap-2">
          <label className="text-[10px] uppercase text-zinc-500">Count<Num value={n} onChange={setN} testid="tt-crew-n" /></label>
          <label className="text-[10px] uppercase text-zinc-500">Level<Num value={lvl} onChange={setLvl} testid="tt-crew-lvl" /></label>
          <label className="text-[10px] uppercase text-zinc-500">
            Type
            <Sel value={arch} onChange={setArch} options={[["", "Any"], ["enforcer", "Enforcer"], ["hacker", "Hacker"], ["driver", "Driver"], ["infiltrator", "Infiltrator"]]} testid="tt-crew-arch" />
          </label>
        </div>
        <Row className="mt-2">
          <B variant="gold" onClick={() => runTT("add_crew", { count: n, lvl, arch }, (r) => `Added ${r.added.join(", ")}`)} data-testid="tt-crew-add">Add crew</B>
          <B onClick={() => runTT("crew_xp", { xp: 250 }, "+250 XP to all crew")} data-testid="tt-crew-xp">+250 crew XP</B>
        </Row>
      </Box>
    </div>
  );
}
