import { useEffect, useState, lazy, Suspense } from "react";
import { toast } from "../../../lib/toastGate";
import {
  Check,
  Clock,
  Crown,
  Eye,
  Focus,
  Gift,
  Heart,
  LayoutGrid,
  Lock,
  MapPin,
  Star,
} from "lucide-react";
import { useGamePick } from "../../../store/game";
import { cedi, dur, big } from "../../../lib/fmt";
import { Btn, Card, Bar } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import { getGirlfriendPersona } from "../../../lib/npcPersonas";
import { useNow } from "../../../hooks/useNow";
import { CONFIDANTE_MAP_SITE_BY_ID, EMPIRE_TURF_BY_ID } from "../../../components/three/ObuasiMapData";
import { getZonePlotIndex, isZoneClearedByPlot } from "../../../components/three/MapFogOfWar";

const ConfidanteSuiteView = lazy(() => import("../../../components/compound/ConfidanteSuiteView"));

export default function Girlfriend({ focusGirlfriendId = null, siteKey = null, insideSuite = false } = {}) {
  const { config, player: p, derived: d, act } = useGamePick("config", "player", "derived", "act");
  useNow();
  const [suiteGirlfriendId, setSuiteGirlfriendId] = useState(null);
  const resolvedFocusId =
    focusGirlfriendId ||
    (String(siteKey || "").startsWith("confidante_") ? String(siteKey).slice("confidante_".length) : null);
  const [showAll, setShowAll] = useState(!resolvedFocusId);
  useEffect(() => {
    setShowAll(!resolvedFocusId);
  }, [resolvedFocusId]);

  const girlfriendState = p.girlfriend || { active_id: null, companions: {} };
  const activeId = girlfriendState.active_id;
  const companions = girlfriendState.companions || {};
  const list = config.girlfriends || [];

  const handleSelect = (id) => {
    act("gf_select", { id: activeId === id ? null : id }, {
      onResult: (r) => {
        toast.success(r?.active_id ? list.find((g) => g.id === id)?.name || "Active" : "—");
      },
    });
  };
  const handleCourt = (id) => {
    act("gf_court", { id }, { onResult: (r) => toast.success(`${r?.impress_score ?? 0}%`) });
  };
  const handleCommit = (id) => {
    act("gf_commit", { id }, { onResult: () => toast.success("Official") });
  };
  const handleGift = (id) => {
    act("gf_gift", { id }, { onResult: (r) => toast.success(`${r?.happiness ?? 0}%`) });
  };
  const handleDate = (id) => {
    act("gf_date", { id }, { onResult: (r) => toast.success(`${r?.happiness ?? 0}%`) });
  };

  const orderedGirlfriends = (() => {
    if (!resolvedFocusId) return list;
    const focused = list.find((g) => g.id === resolvedFocusId);
    if (!focused) return list;
    if (!showAll) return [focused];
    return [focused, ...list.filter((g) => g.id !== resolvedFocusId)];
  })();

  return (
    <div data-testid="girlfriend-page" className="space-y-2.5 pb-6">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2 font-mono text-xs font-black text-zinc-100">
          <Heart className="h-4 w-4 text-pink-400 shrink-0" />
          <span className="tabular-nums">
            {Object.values(companions).filter((c) => c?.status === "dating").length}/{list.length}
          </span>
        </div>
        {resolvedFocusId && (
          <button
            type="button"
            title={showAll ? "Focus" : `All ${list.length}`}
            aria-label={showAll ? "Focus" : `All ${list.length}`}
            onClick={() => setShowAll((prev) => !prev)}
            className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 text-pink-300 hover:border-pink-400"
          >
            {showAll ? <Focus className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          </button>
        )}
      </div>

      <div className="space-y-2">
        {orderedGirlfriends.map((gf) => {
          const comp = companions[gf.id] || { status: "courting", impress_score: 0, happiness: 50 };
          const isDating = comp.status === "dating";
          const isActive = activeId === gf.id;
          const isImpressiveDone = (comp.impress_score || 0) >= 100;
          const isHappy = comp.happiness >= 70;
          const isFocusedCard = resolvedFocusId === gf.id;
          const mapSite = CONFIDANTE_MAP_SITE_BY_ID[gf.id] || null;
          const persona = getGirlfriendPersona(gf.id);
          const turf = mapSite ? EMPIRE_TURF_BY_ID[mapSite.turfId] : null;
          const plotNumber = mapSite ? getZonePlotIndex(mapSite.turfId) + 1 : 1;
          const isVenueOnMap = mapSite ? isZoneClearedByPlot(mapSite.turfId, p?.player_plots) : true;
          const gfCourtLeft = d?.cooldowns?.gf_court_left_by?.[gf.id] || 0;
          const isCourtingCd = gfCourtLeft > 0;
          const canAffordCourt = big(p.dirty) >= big(gf.courtCost);
          const canAffordGift = big(p.dirty) >= big(gf.giftCost);
          const canAffordDate = big(p.dirty) >= big(gf.dateCost);

          return (
            <Card
              key={gf.id}
              accent={isActive ? "gold" : isDating ? "good" : "zinc"}
              title={gf.perkDesc}
              className={`p-2.5 ${isFocusedCard ? "ring-1 ring-pink-400/75" : ""}`}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  {persona ? (
                    <Portrait
                      look={persona.look}
                      gender={persona.gender}
                      size={42}
                      className="!rounded-[6px] !border-pink-400/85 !bg-[#1A1E26] shrink-0"
                      title={persona.name}
                    />
                  ) : (
                    <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[6px] border border-pink-500/50 bg-[#1B0E17] text-pink-400">
                      <Heart className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-sm font-bold text-zinc-100">{gf.name}</span>
                      {isActive && <Crown className="h-3.5 w-3.5 shrink-0 text-gold" />}
                      {mapSite && (
                        <span
                          title={turf?.name || mapSite.districtLabel}
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded border px-1 py-0.5 font-mono text-[9px] font-bold ${
                            isVenueOnMap
                              ? "border-emerald-500/40 bg-emerald-950/70 text-emerald-300"
                              : "border-zinc-700 bg-zinc-900 text-zinc-400"
                          }`}
                        >
                          {isVenueOnMap ? <MapPin className="h-2.5 w-2.5" /> : <Lock className="h-2.5 w-2.5" />}
                          <span>#{plotNumber}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isDating ? (
                        <Heart className={`h-3 w-3 shrink-0 ${isHappy ? "text-emerald-400" : "text-rose-400"}`} />
                      ) : (
                        <Star className="h-3 w-3 shrink-0 text-gold" />
                      )}
                      <div className="flex-1">
                        <Bar pct={isDating ? comp.happiness ?? 50 : comp.impress_score || 0} className="h-1.5" />
                      </div>
                      <span className={`font-mono text-[10px] font-black tabular-nums ${isDating ? (isHappy ? "text-emerald-400" : "text-gold") : "text-gold"}`}>
                        {isDating ? `${comp.happiness ?? 50}%` : `${comp.impress_score || 0}%`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!insideSuite && isVenueOnMap && (
                    <Btn
                      variant="zinc"
                      title="3D Room"
                      aria-label="3D Room"
                      onClick={() => setSuiteGirlfriendId(gf.id)}
                      className="flex h-8 w-8 items-center justify-center p-0 text-pink-300 border-pink-500/40"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Btn>
                  )}
                  {isDating && isVenueOnMap && (
                    <Btn
                      variant={isActive ? "gold" : "zinc"}
                      title={isActive ? "Active" : "Set Active"}
                      aria-label={isActive ? "Active" : "Set Active"}
                      onClick={() => handleSelect(gf.id)}
                      className="flex h-8 w-8 items-center justify-center p-0"
                    >
                      {isActive ? <Check className="h-3.5 w-3.5" /> : <Crown className="h-3.5 w-3.5" />}
                    </Btn>
                  )}
                </div>
              </div>

              {!isVenueOnMap ? (
                <div className="mt-2 flex items-center justify-center gap-1.5 border-t border-zinc-800 pt-2 font-mono text-[10px] font-bold text-amber-300">
                  <Lock className="h-3 w-3 shrink-0" />
                  <span>#{plotNumber}</span>
                </div>
              ) : !isDating ? (
                <div className="mt-2 flex gap-1.5 border-t border-zinc-800 pt-2">
                  <Btn
                    variant="gold"
                    disabled={!canAffordCourt || isImpressiveDone || isCourtingCd}
                    onClick={() => handleCourt(gf.id)}
                    title={`Court (${cedi(gf.courtCost)})`}
                    className="flex flex-1 items-center justify-center gap-1 py-1.5 font-mono text-[10px] font-black tabular-nums"
                  >
                    {isCourtingCd ? <Clock className="h-3 w-3" /> : <Star className="h-3 w-3" />}
                    <span>{isCourtingCd ? dur(gfCourtLeft) : cedi(gf.courtCost)}</span>
                  </Btn>
                  {isImpressiveDone && (
                    <Btn
                      variant="good"
                      onClick={() => handleCommit(gf.id)}
                      title="Ask Official"
                      aria-label="Ask Official"
                      className="flex flex-1 items-center justify-center gap-1 py-1.5 text-[10px] font-black"
                    >
                      <Heart className="h-3.5 w-3.5" />
                    </Btn>
                  )}
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-zinc-800 pt-2">
                  <Btn
                    variant="gold"
                    disabled={!canAffordGift}
                    onClick={() => handleGift(gf.id)}
                    title={`Gift (${cedi(gf.giftCost)})`}
                    className="flex items-center justify-center gap-1 py-1.5 font-mono text-[10px] font-black tabular-nums"
                  >
                    <Gift className="h-3 w-3" />
                    <span>{cedi(gf.giftCost)}</span>
                  </Btn>
                  <Btn
                    variant="good"
                    disabled={!canAffordDate}
                    onClick={() => handleDate(gf.id)}
                    title={`VIP Date (${cedi(gf.dateCost)})`}
                    className="flex items-center justify-center gap-1 py-1.5 font-mono text-[10px] font-black tabular-nums"
                  >
                    <Heart className="h-3 w-3" />
                    <span>{cedi(gf.dateCost)}</span>
                  </Btn>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {!insideSuite && suiteGirlfriendId && (
        <Suspense fallback={null}>
          <ConfidanteSuiteView initialGirlfriendId={suiteGirlfriendId} embedded={false} onClose={() => setSuiteGirlfriendId(null)} />
        </Suspense>
      )}
    </div>
  );
}
