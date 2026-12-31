import {
  AlertTriangle,
  Building2,
  Coins,
  Film,
  Flame,
  HeartHandshake,
  Radio,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wifi,
} from "lucide-react";
import { useGame } from "../../store/game";
import { useRunStore } from "../../stores/useRunStore";
import { addCash, recordCash, recordHeatAudit } from "../../engine/gameEngine";
import {
  collectChurchTithe,
  createInitialChurchMinistry,
  getChurchTitheMultiplier,
  runCharityOutreach,
} from "../../engine/ventures/churchMinistry";
import {
  createInitialStreamingBusiness,
  getEffectiveVodMultiplier,
  isCancelWaveActive,
  runPrClipPush,
  runStreamingBroadcast,
} from "../../engine/ventures/streamingBusiness";
import {
  createInitialCyberFraud,
  refreshBurnerVpn,
  runCyberPayloadOp,
} from "../../engine/ventures/cyberFraud";
import {
  collectPpvRoyalties,
  computeEstateRoyaltyMultiplier,
  createInitialAdultStudio,
  producePpvRelease,
} from "../../engine/ventures/adultStudio";
import { playCoinClink, playLockdownKlaxon, playNodeAdvanceSfx } from "../../audio/sfxEngine";
import { cedi } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";

type VentureKind = "church" | "streaming" | "cyber" | "adult";

export default function VentureMechanicBar({ kind }: { kind: VentureKind }) {
  const player = useGame((s) => s.player);
  const applyV3Mutation = useGame((s) => s.applyV3Mutation);
  const pushFeedback = useRunStore((s) => s.pushFeedback);
  const triggerScreenShake = useRunStore((s) => s.triggerScreenShake);

  if (!player) return null;

  const cleanCash = Math.max(0, Number(player.clean || 0));
  const dirtyCash = Math.max(0, Number(player.dirty || 0));

  if (kind === "church") {
    const st = player.v3_ventures?.church || createInitialChurchMinistry();
    const mult = getChurchTitheMultiplier(st);
    const frozen = st.tithesFrozen || st.scrutinyMeter >= 80;

    const handleTithe = () => {
      const res = collectChurchTithe(st);
      if (res.cleanCashGain > 0) {
        playCoinClink(2);
        pushFeedback(`+${cedi(res.cleanCashGain)} CLEAN TITHES`, "emerald");
      } else {
        playLockdownKlaxon();
      }
      applyV3Mutation((draft, now) => {
        draft.v3_ventures = { ...(draft.v3_ventures || {}), church: res.nextState };
        if (res.cleanCashGain > 0) {
          addCash(draft, "clean", BigInt(res.cleanCashGain));
          recordCash(draft, now, res.cleanCashGain, "clean", "Church Ministry", "Clean Tithe Collection");
        }
      });
      if (res.frozen) toast.error(res.message);
      else toast.success(res.message);
    };

    const handleOutreach = () => {
      const res = runCharityOutreach(st, cleanCash);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      playNodeAdvanceSfx(false);
      pushFeedback(`SCRUTINY ${res.nextState.scrutinyMeter}% · FAITH ${res.nextState.faithScore}%`, "cyan");
      applyV3Mutation((draft, now) => {
        draft.v3_ventures = { ...(draft.v3_ventures || {}), church: res.nextState };
        addCash(draft, "clean", BigInt(-res.costClean));
        recordCash(draft, now, -res.costClean, "clean", "Church Ministry", "Community Charity Outreach");
      });
      toast.success(res.message);
    };

    return (
      <div
        className="mb-3 rounded-xl border border-[#A855F7]/35 bg-[#121623] p-3.5 space-y-2.5"
        data-testid="venture-mechanic-church"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-[#A855F7] shrink-0" />
            <span className="text-xs font-black uppercase tracking-wider text-zinc-100">
              Audit &amp; Faith Balance
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold text-zinc-300 tabular-nums">
            Faith {st.faithScore}% · Scrutiny {st.scrutinyMeter}% · {frozen ? "FROZEN" : `${mult}x Tithe`}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-emerald-400" style={{ width: `${st.faithScore}%` }} />
          </div>
          <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full"
              style={{
                width: `${st.scrutinyMeter}%`,
                backgroundColor: st.scrutinyMeter >= 80 ? "#E74C3C" : "#F5A623",
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTithe}
            disabled={frozen}
            data-testid="church-collect-tithe-btn"
            className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 rounded-lg bg-[#2ECC71] py-2 px-3 text-[11px] font-black uppercase text-[#07150D] disabled:opacity-40 whitespace-nowrap"
          >
            <Coins className="h-3.5 w-3.5" />
            <span>{frozen ? "Tithes Frozen (Scrutiny ≥80)" : "Collect Clean Tithes"}</span>
          </button>
          <button
            type="button"
            onClick={handleOutreach}
            data-testid="church-charity-outreach-btn"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#A855F7]/50 bg-[#A855F7]/15 py-2 px-3 text-[11px] font-black uppercase text-purple-200 hover:bg-[#A855F7]/25 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Charity Outreach</span>
          </button>
        </div>
      </div>
    );
  }

  if (kind === "streaming") {
    const st = player.v3_ventures?.streaming || createInitialStreamingBusiness();
    const cancelActive = isCancelWaveActive(st);
    const effMult = getEffectiveVodMultiplier(st);

    const handleBroadcast = (mode: "chill" | "edgy") => {
      const res = runStreamingBroadcast(st, mode);
      if (res.triggeredCancelWave) {
        playLockdownKlaxon();
        triggerScreenShake();
        pushFeedback("CANCEL WAVE (-50% VOD 4H)", "red");
        toast.error(res.message);
      } else {
        playCoinClink(mode === "edgy" ? 3 : 1);
        pushFeedback(`+${cedi(res.payoutClean)} STREAM`, "emerald");
        toast.success(res.message);
      }
      applyV3Mutation((draft, now) => {
        draft.v3_ventures = { ...(draft.v3_ventures || {}), streaming: res.nextState };
        if (res.payoutClean > 0) {
          addCash(draft, "clean", BigInt(res.payoutClean));
          recordCash(draft, now, res.payoutClean, "clean", "Streaming Network", res.nextState.lastStreamTitle);
        }
      });
    };

    const handlePrPush = () => {
      const res = runPrClipPush(st, cleanCash);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      playNodeAdvanceSfx(false);
      pushFeedback("PR CLIP PUSH · DRAMA COOLED", "cyan");
      applyV3Mutation((draft, now) => {
        draft.v3_ventures = { ...(draft.v3_ventures || {}), streaming: res.nextState };
        addCash(draft, "clean", BigInt(-res.costClean));
        recordCash(draft, now, -res.costClean, "clean", "Streaming Network", "PR Clip Push");
      });
      toast.success(res.message);
    };

    return (
      <div
        className="mb-3 rounded-xl border border-[#A855F7]/35 bg-[#121623] p-3.5 space-y-2.5"
        data-testid="venture-mechanic-streaming"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-[#A855F7] shrink-0" />
            <span className="text-xs font-black uppercase tracking-wider text-zinc-100">
              Live Hype Volatility
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold text-zinc-300 tabular-nums">
            Hype {effMult}x · Drama {st.dramaRisk}%{cancelActive ? " · CANCEL WAVE" : ""}
          </span>
        </div>
        {cancelActive && (
          <div className="flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-950/35 px-2.5 py-1.5 text-[11px] text-rose-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Cancel Wave active: passive VOD revenue halved for 4h. Run PR Clip Push to recover!</span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleBroadcast("chill")}
            className="flex-1 min-w-[110px] rounded-lg border border-white/15 bg-white/5 py-2 px-2.5 text-[11px] font-black uppercase text-zinc-200 hover:bg-white/10 whitespace-nowrap"
          >
            Safe Stream (-Drama)
          </button>
          <button
            type="button"
            onClick={() => handleBroadcast("edgy")}
            data-testid="streaming-edgy-btn"
            className="flex-1 min-w-[120px] rounded-lg bg-[#A855F7] py-2 px-2.5 text-[11px] font-black uppercase text-white hover:brightness-110 whitespace-nowrap"
          >
            Edgy Roast (Up to 4x)
          </button>
          <button
            type="button"
            onClick={handlePrPush}
            data-testid="streaming-pr-push-btn"
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 py-2 px-2.5 text-[11px] font-black uppercase text-emerald-300 whitespace-nowrap"
          >
            PR Push (GH₵5K)
          </button>
        </div>
      </div>
    );
  }

  if (kind === "cyber") {
    const st = player.v3_ventures?.cyber || createInitialCyberFraud();
    const vpnDanger = st.vpnHealth < 25;

    const handlePayload = () => {
      const res = runCyberPayloadOp(st);
      if (res.globalHeatSpike >= 10) {
        playLockdownKlaxon();
        triggerScreenShake();
        pushFeedback(`+${res.globalHeatSpike} POLICE HEAT`, "red");
        toast.error(res.message);
      } else {
        playCoinClink(3);
        pushFeedback(`+${cedi(res.dirtyCashGain)} CYBER`, "gold");
        toast.success(res.message);
      }
      applyV3Mutation((draft, now) => {
        draft.v3_ventures = { ...(draft.v3_ventures || {}), cyber: res.nextState };
        addCash(draft, "dirty", BigInt(res.dirtyCashGain));
        recordCash(draft, now, res.dirtyCashGain, "dirty", "Cyber Network", "Encrypted Payload Siphon");
        if (res.globalHeatSpike > 0) {
          const prevH = Number(draft.heat || 0);
          const nextH = Math.min(100, prevH + res.globalHeatSpike);
          draft.heat = nextH;
          recordHeatAudit(draft, now, nextH - prevH, "Cyber", vpnDanger ? "Exposed Burner VPN" : "Cyber Trace", prevH, nextH, "cyber");
        }
      });
    };

    const handleRefreshVpn = () => {
      const res = refreshBurnerVpn(st, dirtyCash);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      playNodeAdvanceSfx(false);
      pushFeedback("VPN 100% · NODE ROTATED", "cyan");
      applyV3Mutation((draft, now) => {
        draft.v3_ventures = { ...(draft.v3_ventures || {}), cyber: res.nextState };
        addCash(draft, "dirty", BigInt(-res.costDirty));
        recordCash(draft, now, -res.costDirty, "dirty", "Cyber Network", "Fresh Burner VPN Uplinks");
      });
      toast.success(res.message);
    };

    return (
      <div
        className="mb-3 rounded-xl border border-[#A855F7]/35 bg-[#121623] p-3.5 space-y-2.5"
        data-testid="venture-mechanic-cyber"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wifi className={`h-4 w-4 shrink-0 ${vpnDanger ? "text-rose-400" : "text-cyan-400"}`} />
            <span className="text-xs font-black uppercase tracking-wider text-zinc-100">
              Burner VPN Durability · Node #{st.activeOperatorSlot + 1}
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold text-zinc-300 tabular-nums">
            VPN {st.vpnHealth}% · Trace {st.traceLevel}%
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full"
              style={{ width: `${st.vpnHealth}%`, backgroundColor: vpnDanger ? "#E74C3C" : "#38BDF8" }}
            />
          </div>
          <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-amber-400" style={{ width: `${st.traceLevel}%` }} />
          </div>
        </div>
        {vpnDanger && (
          <div className="flex items-center gap-1.5 text-[11px] text-rose-400 font-semibold">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>VPN below 25% — running ops now spikes global Police Heat!</span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePayload}
            data-testid="cyber-run-payload-btn"
            className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 rounded-lg bg-[#F5A623] py-2 px-3 text-[11px] font-black uppercase text-[#0B0E14] whitespace-nowrap"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Route Payload</span>
          </button>
          <button
            type="button"
            onClick={handleRefreshVpn}
            data-testid="cyber-refresh-vpn-btn"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 py-2 px-3 text-[11px] font-black uppercase text-sky-300 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Rotate VPN (GH₵4.8K)</span>
          </button>
        </div>
      </div>
    );
  }

  // Adult Studio: Estate-Scaled PPV Catalog
  const st = player.v3_ventures?.adult || createInitialAdultStudio();
  const luxuryVals = Object.values((player.luxury || {}) as Record<string, unknown>);
  const luxuryBonus = luxuryVals.reduce<number>((acc, v) => acc + Number(v || 0) * 12000, 0);
  const estateValue =
    Number(player.luxury_value || 0) +
    Number(player.mansion?.level || player.mansion_lvl || 1) * 18000 +
    luxuryBonus;
  const estateMult = computeEstateRoyaltyMultiplier(estateValue);

  const handleProduce = () => {
    const res = producePpvRelease(st, estateValue);
    playNodeAdvanceSfx(false);
    pushFeedback(`NEW PPV HIT · ${res.estateMult}x ESTATE`, "gold");
    applyV3Mutation((draft) => {
      draft.v3_ventures = { ...(draft.v3_ventures || {}), adult: res.nextState };
    });
    toast.success(res.message);
  };

  const handleCollectRoyalties = () => {
    const res = collectPpvRoyalties(st, estateValue);
    if (res.cleanPayout > 0) {
      playCoinClink(3);
      pushFeedback(`+${cedi(res.cleanPayout)} PPV ROYALTIES`, "emerald");
    }
    applyV3Mutation((draft, now) => {
      draft.v3_ventures = { ...(draft.v3_ventures || {}), adult: res.nextState };
      if (res.cleanPayout > 0) {
        addCash(draft, "clean", BigInt(res.cleanPayout));
        recordCash(draft, now, res.cleanPayout, "clean", "VIP Studio", `Top-${res.nextState.catalogLibrary.length} PPV Residuals (${res.estateMult}x Estate)`);
      }
    });
    toast.success(`Collected ${cedi(res.cleanPayout)} clean PPV royalties (${res.estateMult}x Mansion Luxury boost).`);
  };

  return (
    <div
      className="mb-3 rounded-xl border border-[#A855F7]/35 bg-[#121623] p-3.5 space-y-2.5"
      data-testid="venture-mechanic-adult"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Film className="h-4 w-4 text-[#A855F7] shrink-0" />
          <span className="text-xs font-black uppercase tracking-wider text-zinc-100">
            Estate-Scaled PPV Catalog (Top 5)
          </span>
        </div>
        <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums flex items-center gap-1">
          <Building2 className="h-3.5 w-3.5" />
          <span>{estateMult}x Estate Boost</span>
        </span>
      </div>
      <div className="space-y-1">
        {st.catalogLibrary.slice(0, 5).map((hit) => (
          <div
            key={hit.id}
            className="flex items-center justify-between gap-2 rounded-md border border-white/8 bg-white/[0.02] px-2.5 py-1 text-[11px]"
          >
            <span className="truncate font-semibold text-zinc-200">{hit.title}</span>
            <span className="font-mono text-emerald-400 tabular-nums shrink-0">
              {cedi(Math.round(hit.baseRoyalty * hit.decayFactor))} · {Math.round(hit.decayFactor * 100)}%
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleProduce}
          data-testid="adult-produce-ppv-btn"
          className="flex-1 min-w-[120px] rounded-lg border border-[#A855F7]/50 bg-[#A855F7]/20 py-2 px-3 text-[11px] font-black uppercase text-purple-200 whitespace-nowrap"
        >
          Shoot New PPV Hit
        </button>
        <button
          type="button"
          onClick={handleCollectRoyalties}
          data-testid="adult-collect-royalties-btn"
          className="flex-1 min-w-[130px] rounded-lg bg-[#2ECC71] py-2 px-3 text-[11px] font-black uppercase text-[#07150D] whitespace-nowrap"
        >
          Collect Catalog Royalties
        </button>
      </div>
    </div>
  );
}
