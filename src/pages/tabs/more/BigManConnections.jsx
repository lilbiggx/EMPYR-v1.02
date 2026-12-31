import { useEffect, useState } from "react";
import { toast } from "../../../lib/toastGate";
import {
  Banknote,
  CheckCircle2,
  Crown,
  Focus,
  LayoutGrid,
  Lock,
  MapPin,
  ShoppingCart,
} from "lucide-react";
import { useGamePick } from "../../../store/game";
import { cedi, big } from "../../../lib/fmt";
import { Btn, Card } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import { getBigManPersona } from "../../../lib/npcPersonas";
import { BIG_MAN_PERKS } from "../../../data/gameData";
import { BIG_MAN_MAP_SITE_BY_ID, EMPIRE_TURF_BY_ID } from "../../../components/three/ObuasiMapData";
import { getZonePlotIndex, isZoneClearedByPlot } from "../../../components/three/MapFogOfWar";

export default function BigManConnections({ focusBigManId = null, siteKey = null } = {}) {
  const { player: p, act } = useGamePick("player", "act");
  const ownedPerks = p.big_man_perks || [];
  const resolvedFocusId =
    focusBigManId || (String(siteKey || "").startsWith("bigman_") ? String(siteKey).slice("bigman_".length) : null);
  const [showAll, setShowAll] = useState(!resolvedFocusId);
  useEffect(() => {
    setShowAll(!resolvedFocusId);
  }, [resolvedFocusId]);

  const orderedPerks = (() => {
    if (!resolvedFocusId) return BIG_MAN_PERKS;
    const focused = BIG_MAN_PERKS.find((perk) => perk.id === resolvedFocusId);
    if (!focused) return BIG_MAN_PERKS;
    if (!showAll) return [focused];
    return [focused, ...BIG_MAN_PERKS.filter((perk) => perk.id !== resolvedFocusId)];
  })();

  return (
    <div className="space-y-2.5 pb-6" data-testid="bigman-connections-tab">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2 font-mono text-xs font-black text-zinc-100">
          <Crown className="h-4 w-4 text-gold shrink-0" />
          <span className="tabular-nums">{ownedPerks.length}/{BIG_MAN_PERKS.length}</span>
        </div>
        {resolvedFocusId && (
          <button
            type="button"
            title={showAll ? "Focus" : `All ${BIG_MAN_PERKS.length}`}
            aria-label={showAll ? "Focus" : `All ${BIG_MAN_PERKS.length}`}
            onClick={() => setShowAll((prev) => !prev)}
            className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 text-emerald-300 hover:border-emerald-400"
          >
            {showAll ? <Focus className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2">
        {orderedPerks.map((perk) => {
          const isOwned = ownedPerks.includes(perk.id);
          const afford = big(p.clean) >= big(perk.flatCost);
          const isFocusedCard = resolvedFocusId === perk.id;
          const mapSite = BIG_MAN_MAP_SITE_BY_ID[perk.id] || null;
          const persona = getBigManPersona(perk.id);
          const turf = mapSite ? EMPIRE_TURF_BY_ID[mapSite.turfId] : null;
          const plotNumber = mapSite ? getZonePlotIndex(mapSite.turfId) + 1 : 1;
          const isEstateOnMap = mapSite ? isZoneClearedByPlot(mapSite.turfId, p?.player_plots) : true;
          const descTitle =
            perk.id === "trotro_union"
              ? "GH₵25,000 clean cash every 3rd day"
              : perk.desc || perk.name;

          return (
            <Card
              key={perk.id}
              accent={isOwned ? "gold" : "none"}
              title={descTitle}
              className={`p-2.5 transition-all ${isOwned ? "bg-gold/5 border-gold/40" : "bg-surface/80 border-zinc-800"} ${isFocusedCard ? "ring-1 ring-emerald-400/75" : ""}`}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  {persona ? (
                    <Portrait
                      look={persona.look}
                      gender={persona.gender}
                      size={42}
                      className="!rounded-[6px] !border-emerald-400/85 !bg-[#1A1E26] shrink-0"
                      title={persona.name}
                    />
                  ) : (
                    <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[6px] border border-emerald-500/50 bg-[#081713] text-emerald-400">
                      <Crown className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-sm font-bold uppercase tracking-tight text-zinc-100">
                        {persona ? persona.name : perk.name}
                      </span>
                      {isOwned && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-gold" />}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular-nums">
                      {mapSite && (
                        <span
                          title={turf?.name || mapSite.districtLabel}
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-bold ${
                            isEstateOnMap
                              ? "border-emerald-500/40 bg-emerald-950/70 text-emerald-300"
                              : "border-zinc-700 bg-zinc-900 text-zinc-400"
                          }`}
                        >
                          {isEstateOnMap ? <MapPin className="h-2.5 w-2.5" /> : <Lock className="h-2.5 w-2.5" />}
                          <span>#{plotNumber}</span>
                        </span>
                      )}
                      <span
                        title={`${cedi(perk.flatCost)} Clean`}
                        className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900/90 px-1.5 py-0.5 font-bold text-kgreen"
                      >
                        <Banknote className="h-2.5 w-2.5" />
                        <span>{cedi(perk.flatCost)}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {isOwned ? (
                    <div
                      title="Active"
                      className="flex h-9 w-9 items-center justify-center rounded-md border border-gold/40 bg-gold/10 text-gold"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  ) : !isEstateOnMap ? (
                    <div
                      title={`Plot #${plotNumber} Locked`}
                      className="flex h-9 items-center gap-1 rounded-md border border-amber-500/40 bg-amber-950/35 px-2 font-mono text-[10px] font-bold text-amber-300"
                    >
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>#{plotNumber}</span>
                    </div>
                  ) : (
                    <Btn
                      variant={afford ? "green" : "ghost"}
                      disabled={!afford}
                      title={`Enlist ${perk.name} (${cedi(perk.flatCost)})`}
                      aria-label={`Enlist ${perk.name}`}
                      className="flex h-9 items-center gap-1 px-2.5 font-mono text-[11px] font-black"
                      onClick={() =>
                        act("buy_big_man_perk", { perkId: perk.id }, {
                          onResult: () => toast.success(perk.name),
                        })
                      }
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                    </Btn>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
