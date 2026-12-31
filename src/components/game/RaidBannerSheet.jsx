import { useState } from "react";
import { Shield, Siren, Swords } from "lucide-react";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { dur, cedi } from "../../lib/fmt";
import { getRivalTierBucketLabel, resolveRaidGeneral } from "../compound/rivalBaseData";
import { Btn, Sheet } from "./ui";
import EnemyCrewStrip from "./EnemyCrewStrip";
import { buildRaidEnemyProfile } from "../../lib/enemyLoadout";

export default function RaidBannerSheet() {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const config = useGame((s) => s.config);
  const act = useGame((s) => s.act);
  const setTab = useGame((s) => s.setTab);
  const openTacticalArena = useGame((s) => s.openTacticalArena);
  const now = useNow();
  const [open, setOpen] = useState(false);
  if (!p?.raid) return null;
  const rival = config.rivals.find((r) => r.id === p.raid.rival);
  const raidGen = resolveRaidGeneral(p, p.raid);
  const raidProfile = buildRaidEnemyProfile(p.raid, rival, raidGen);
  const raidTierLabel = getRivalTierBucketLabel(p.raid.tierBucket || "low");
  const left = p.raid.resolve_at - now;
  const exposed = Math.max(0, Number(p.dirty) - Number(d.vault_cap));
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="raid-pulse z-30 flex min-h-[38px] w-full shrink-0 items-center justify-between gap-2 px-3 sm:px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white"
        data-testid="raid-banner"
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate"><Siren className="h-4 w-4 shrink-0" /><span className="truncate">{rival?.name} ({raidTierLabel}) incoming!</span></span>
        <span className="font-mono font-black tabular-nums shrink-0 rounded-full bg-black/25 px-2 py-0.5" data-testid="raid-countdown">{dur(left)}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={rival?.name || "Incoming Raid"} kicker="Compound Raid Warning" testid="raid-sheet">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-xl border border-zinc-700/80 bg-surface p-3">
              <div className="flex items-center justify-center gap-1 text-[10px] font-mono font-bold uppercase text-zinc-400"><Shield className="h-3.5 w-3.5 text-kgreen" /><span>Your Defence</span></div>
              <div className="mt-1 font-display text-2xl text-kgreen tabular-nums" data-testid="raid-defence">{d.defence}</div>
            </div>
            <div className="rounded-xl border border-zinc-700/80 bg-surface p-3">
              <div className="flex items-center justify-center gap-1 text-[10px] font-mono font-bold uppercase text-zinc-400"><Swords className="h-3.5 w-3.5 text-blood" /><span>Their Muscle</span></div>
              <div className="mt-1 font-display text-2xl text-blood tabular-nums" data-testid="raid-attack">~{p.raid.attack}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-700/70 bg-surface2 px-3 py-2 text-[11px] font-mono text-zinc-300 tabular-nums">
            <span>Exposed: <b className="text-blood">{cedi(exposed)}</b></span>
            <span>Vault: <b className="text-zinc-100">{cedi(d.vault_cap)}</b></span>
            <span>ETA: <b className="text-gold">{dur(left)}</b></span>
          </div>
          <EnemyCrewStrip profile={raidProfile} compact />
          <div className="grid grid-cols-1 gap-2">
            <Btn
              variant="red"
              className="min-h-[44px] py-2.5 font-bold"
              onClick={() => {
                setOpen(false);
                openTacticalArena({
                  kind: "confront_raid",
                  rivalId: p.raid.rival,
                  title: `Defend Compound vs ${rival?.name || "Raiders"}`,
                  enemyName: raidProfile.name,
                  enemyBoss: raidGen ? `${raidGen.rank} · ${rival?.name || "Raiders"}` : p.raid.generalRank || "Raid Commander",
                  enemyPower: p.raid.attack,
                  enemyLook: raidGen?.look || raidProfile.look,
                  enemyGender: raidGen?.gender || raidProfile.gender,
                  enemyGear: raidProfile.loadout,
                  enemyStats: raidProfile.stats,
                  enemyGeneralId: raidGen?.id || p.raid.generalId,
                  enemyGeneralRank: raidGen?.rank || p.raid.generalRank,
                  enemyTraits: [`${raidTierLabel} Raid Squad`, "Compound Breach"],
                  rewardPreview: `Defend vault & seize ~${cedi(Math.floor(p.raid.attack * 25 + (p.level || 1) * 60))} Dirty`,
                  actionType: "confront_raid",
                  actionPayload: {},
                });
              }}
              data-testid="raid-engage-btn"
            >
              <Swords className="h-4 w-4" />
              <span>Engage Raiders in Tactical Arena</span>
            </Btn>
            <Btn variant="gold" className="min-h-[42px]" onClick={() => act("fortify")} data-testid="raid-fortify-btn" disabled={p.raid.fortify >= 5}>
              Fortify +15 def ({cedi(d.fortify_cost)} dirty) · {p.raid.fortify}/5
            </Btn>
            {config.black_market
              .filter((i) => i.kind === "fortify" && p.inv[i.id] > 0)
              .map((i) => (
                <Btn key={i.id} variant="red" className="min-h-[42px]" onClick={() => act("use_item", { item: i.id })} disabled={p.raid.fortify >= 7} data-testid={`raid-item-btn-${i.id}`}>
                  {i.name} (+{i.value} fortify) · {p.inv[i.id]}
                </Btn>
              ))}
            <Btn variant="ghost" className="min-h-[42px]" onClick={() => { setOpen(false); setTab("crew"); }} data-testid="raid-assign-crew-btn">
              Put crew on compound defence
            </Btn>
            <Btn variant="ghost" className="min-h-[42px]" disabled={!p.inv.lawyer || d.lawyer_left <= 0} onClick={() => { act("use_item", { item: "lawyer" }); setOpen(false); }} data-testid="raid-lawyer-btn">
              Call lawyer (cancels raid) · {p.inv.lawyer} owned
            </Btn>
          </div>
        </div>
      </Sheet>
    </>
  );
}
