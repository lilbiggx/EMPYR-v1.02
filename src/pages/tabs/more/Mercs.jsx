import { useState, useEffect } from "react";
import { toast } from "../../../lib/toastGate";
import { useGamePick, useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { cedi, dur, big } from "../../../lib/fmt";
import { Btn, Card } from "../../../components/game/ui";
import { useConfirm } from "../../../components/game/ConfirmContext";
import { Portrait } from "../../../components/game/v9";
import { CrewCard, getCrewTraits } from "../Crew";
import CrewTypeIcon from "../../../components/game/CrewTypeIcon";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../../../components/ui/dialog";
import { Plus, Handshake, Users, Sparkles, Clock, Eye, Coins } from "lucide-react";
import {subscribeCrewMarket, rentCrewListing, cancelCrewListing,} from "../../../lib/multiplayer";
import { auth, savePlayerToCloud } from "../../../lib/firebase";
import {generateRandomMerchantListings, MERCHANT_ROTATION_SECONDS,} from "../../../engine/gameEngine";
export default function Mercs() {
  const { player: p, act, config, authUser, derived: d, syncPendingRent } = useGamePick("player", "act", "config", "authUser", "derived", "syncPendingRent");
  const { confirmAction } = useConfirm();
  const now = useNow();
  const [selectedItem, setSelectedItem] = useState(null);
  const [remoteListings, setRemoteListings] = useState([]);
  const [rentingId, setRentingId] = useState(null);
  useEffect(() => {const unsub = subscribeCrewMarket((listings) => {setRemoteListings(listings);}); return () => unsub();}, [authUser?.uid]);
  useEffect(() => {if (authUser?.uid && syncPendingRent) {syncPendingRent().catch(() => {});}}, [authUser?.uid, syncPendingRent]);
  useEffect(() => {
    if (!p) return;
    const nextRef = p.market_next_refresh || (Math.floor(now / MERCHANT_ROTATION_SECONDS) + 1) * MERCHANT_ROTATION_SECONDS;
    if (now >= nextRef || !p.market_listings || p.market_listings.length === 0) {act("refresh_merchants");}
  }, [p?.market_next_refresh, now, p?.market_listings?.length, act]);
  if (!p) return null;
  const guestUid = typeof window !== "undefined" ? localStorage.getItem("ge_guest_uid") : null;
  const currentUid = authUser?.uid || auth.currentUser?.uid || guestUid;
  const nextRefresh = p.market_next_refresh || d?.merchant_next_refresh || (Math.floor(now / MERCHANT_ROTATION_SECONDS) + 1) * MERCHANT_ROTATION_SECONDS;
  const refreshSeconds = Math.max(0, nextRefresh - now);
  const otherPlayerListings = remoteListings.filter(
    (l) => l.status === "available" && l.ownerId !== currentUid && !(p.crew || []).some((c) => c.merc && (c.listing_id === l.id || (c.owner_id && c.owner_id === l.ownerId && c.original_crew_id === l.crew?.id)))
  );
  const rawLocalListings = (p.market_listings && p.market_listings.length > 0) ? p.market_listings : generateRandomMerchantListings(p, now);
  const systemListings = rawLocalListings .filter((l) => !(p.crew || []).some((c) => (c.listing_id === l.id || c.origin_listing?.id === l.id) && c.merc))
    .map((l) => ({id: l.id, ownerId: "system_npc", ownerName: l.owner_name || l.ownerName || "Merchant Syndicate", crew: l.crew, price: l.price, hours: l.hours, status: "available", createdAt: l.createdAt || Date.now(),}));
  const myRemoteListings = remoteListings.filter((l) => l.ownerId === currentUid);
  const remoteIds = new Set(myRemoteListings.map((l) => l.id));
  const myLocalRentals = (p.rentals || []) .filter((r) => !remoteIds.has(r.id))
    .map((r) => {
      const fullCrew = (p.crew || []).find((x) => x.id === r.crew_id);
      return {
        id: r.id,
        ownerId: currentUid,
        crew_id: r.crew_id,
        crew: fullCrew ? { ...fullCrew, owner_name: p?.name || "You" } : { name: r.crew_name, arch: r.arch, lvl: r.lvl, owner_name: p?.name || "You" },
        price: r.price,
        hours: r.hours,
        status: r.status,
        end: r.end,
      };
    });
  const myListingsCombined = [...myRemoteListings, ...myLocalRentals];
  const rosterFull = (p.crew || []).length >= 60;
  const executeRent = async (l) => {
    if (rentingId) return;
    const latestPlayer = useGame.getState().player || p;
    if ((latestPlayer.crew || []).length >= 60) {toast.error("Your crew roster is full (max 60). Dismiss or return a crew member first."); return;}
    const totalCash = big(latestPlayer.dirty) + big(latestPlayer.clean);
    if (totalCash < big(l.price)) {toast.error(`Not enough cash to rent this mercenary (requires GH₵${Number(l.price).toLocaleString()})`); return;}
    const isOtherPlayer = Boolean(l.ownerId && l.ownerId !== "system_npc");
    setRentingId(l.id);
    try {
      let serverChargeId = null;
      if (isOtherPlayer) {
        const activeUser = authUser || auth.currentUser || (guestUid ? { uid: guestUid, isAnonymous: true, displayName: "Guest Boss" } : null);
        if (!activeUser) {toast.error("Sign in to rent other players' crew"); return;}
        await savePlayerToCloud(activeUser, latestPlayer, { force: true });
        const syncedPlayer = useGame.getState().player || latestPlayer;
        if ((big(syncedPlayer.dirty) + big(syncedPlayer.clean)) < big(l.price)) {toast.error(`Not enough cash to rent this mercenary (requires GH₵${Number(l.price).toLocaleString()})`); return;}
        const cloudRes = await rentCrewListing(l, syncedPlayer.name || "Accra Syndicate").catch(() => ({ ok: false, error: "Can't reach the game server" }));
        if (!cloudRes?.ok) {toast.error(cloudRes?.error || "Could not rent this crew member"); return;}
        serverChargeId = cloudRes.rentalId || null;
      }
      const res = act("rent_mercenary", { listing_id: l.id, listing: l, server_charge_id: serverChargeId }, { confirmed: true });
      if (res.ok) {
        toast.success(`Paid GH₵${Number(l.price).toLocaleString()} to ${l.ownerName || "the renter"}! ${l.crew.name} has joined your roster for ${l.hours}h (Loadout locked).`);
        setRemoteListings((prev) => prev.filter((item) => item.id !== l.id));
        setSelectedItem(null);
      } else {toast.error(res.error || "Failed to add mercenary to roster");}
    } finally {setRentingId(null);}
  };
  const handleRent = (l) => {
    if (rentingId) return;
    const latestPlayer = useGame.getState().player || p;
    if ((latestPlayer.crew || []).length >= 60) {toast.error("Your crew roster is full (max 60). Dismiss or return a crew member first."); return;}
    const totalCash = big(latestPlayer.dirty) + big(latestPlayer.clean);
    if (totalCash < big(l.price)) {toast.error(`Not enough cash to rent this mercenary (requires GH₵${Number(l.price).toLocaleString()})`); return;}
    confirmAction("Confirm Mercenary Rental", `Rent ${l.crew?.name || "Mercenary"} for ${l.hours}h at GH₵${Number(l.price).toLocaleString()}? All rentals are final and cannot be undone.`, () => {executeRent(l);});
  };
  const handleCancel = async (l) => {
    if (l.ownerId && currentUid && l.ownerId === currentUid) {
      const removed = await cancelCrewListing(l.id);
      if (!removed) {toast.error("Could not cancel this listing right now (it may already be hired)."); return;}
      setRemoteListings((prev) => prev.filter((item) => item.id !== l.id));
    }
    const res = act("cancel_market_listing", { listing_id: l.id });
    if (res.ok) {toast.info("Listing removed. Crew returned to reserve.");} else {toast.info("Listing removed from market.");}
  };
  return (
    <div className="space-y-2.5" data-testid="mercs-panel">
      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px] font-mono tabular-nums">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-zinc-200 font-bold" title="Player Listings"><Users className="h-3.5 w-3.5 text-gold" />{otherPlayerListings.length}</span>
          <span className="inline-flex items-center gap-1 text-zinc-200 font-bold" title="Syndicate Roster"><Sparkles className="h-3.5 w-3.5 text-kgreen" />{systemListings.length}</span>
        </div>
        <span className="inline-flex items-center gap-1 text-gold font-bold" title="Rotation Timer"><Clock className="h-3.5 w-3.5" />{dur(refreshSeconds)}</span>
      </div>
      <div className="space-y-3">
        {myListingsCombined.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gold">
              <span>Your Listings</span>
              <span className="font-mono text-zinc-400">{myListingsCombined.length}</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {myListingsCombined.map((l) => (
                <Card key={l.id} accent="green" data-testid={`my-listing-${l.id}`} className="p-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Portrait crew={l.crew} player={p} config={config} gender={l.crew?.look?.gender || l.crew?.gender} size={34} className="border border-zinc-700 rounded-[5px]" />
                      <div className="min-w-0">
                        <div className="font-display text-xs uppercase text-zinc-100 flex items-center gap-1.5">
                          <span className="truncate">{l.crew?.name}</span>
                          <CrewTypeIcon role={l.crew?.arch} size="xs" inspect />
                          <span className="text-[10px] font-mono font-bold text-gold shrink-0">L{l.crew?.lvl}</span>
                        </div>
                        <div className="text-[10.5px] font-mono text-zinc-400">
                          <b className="text-gold">{cedi(l.price)}</b> · {l.hours}h · <span className={l.status === "rented" ? "text-kgreen font-bold" : "text-amber-400"}>{l.status === "rented" ? "Rented" : "Listed"}</span>
                        </div>
                      </div>
                    </div>
                    {l.status !== "rented" && (<Btn variant="ghost" onClick={() => handleCancel(l)} data-testid={`listing-cancel-btn-${l.id}`} className="text-[10.5px] py-1 px-2 min-h-[28px]">Cancel</Btn>)}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-gold">
            <span className="flex items-center gap-1.5 truncate"><Users className="h-3.5 w-3.5 shrink-0" /><span>Player Mercs ({otherPlayerListings.length})</span></span>
          </div>
          {otherPlayerListings.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {otherPlayerListings.map((l) => {
                const c = l.crew;
                return (
                  <CrewCard key={l.id} c={c}>
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] text-zinc-400">
                        <div>
                          Boss:{" "}
                          <span className="text-[#9A4B06] dark:text-amber-300 font-bold"> {l.ownerName || "Syndicate Boss"} </span>
                          <span className="ml-1 text-[8px] bg-[#E6F4EC] dark:bg-emerald-500/20 text-[#0F6B3D] dark:text-emerald-300 border border-[#16181D]/40 dark:border-emerald-500/40 px-1 rounded uppercase font-bold">
                            Real Player
                          </span>
                        </div>
                        <div>Contract: <span className="text-[#9A4B06] dark:text-gold font-bold">{l.hours}h</span></div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Btn variant="zinc" className="w-9 h-8 p-0 justify-center shrink-0" title="Inspect Mercenary" onClick={() => setSelectedItem(l)} > <Eye className="h-4 w-4" /> </Btn>
                        <Btn
                          variant="gold"
                          className="flex-1 h-8 text-[11px]"
                          disabled={rosterFull || rentingId === l.id || (big(p.dirty) + big(p.clean)) < big(l.price)}
                          onClick={() => handleRent(l)}
                          data-testid={`listing-rent-btn-${l.id}`}
                        >
                          <Coins className="h-3.5 w-3.5 shrink-0" />
                          <span>{rosterFull ? "Roster Full (60)" : rentingId === l.id ? "..." : cedi(l.price)}</span>
                        </Btn>
                      </div>
                    </div>
                  </CrewCard>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[6px] border-2 border-dashed border-[#16181D]/55 bg-surface p-4 text-center space-y-1 shadow-[2px_2px_0_#16181D]">
              <div className="text-xs font-black text-zinc-100">No other bosses have listed crew for hire right now</div>
              <div className="text-[11px] text-zinc-400 leading-relaxed">
                List your own crew member on the market from the <b className="text-zinc-200">Crew Roster</b> tab. When another boss hires them, the fee is paid directly to your account.
              </div>
            </div>
          )}
        </div>
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#16181D]/20 pb-1.5">
            <span className="font-display text-xs font-black uppercase tracking-wider text-zinc-100 flex items-center gap-1.5 min-w-0">
              <Sparkles className="h-4 w-4 text-[#9A4B06] dark:text-gold shrink-0" />
              <span className="truncate">Accra Underworld Roster ({systemListings.length})</span>
            </span>
            <span className="shrink-0 whitespace-nowrap font-mono text-[10px] font-black text-[#9A4B06] dark:text-gold">Rotates: {dur(refreshSeconds)}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {systemListings.map((l) => {
              const c = l.crew;
              return (
                <CrewCard key={l.id} c={c}>
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <div> Syndicate:{" "} <span className="text-zinc-100 font-bold"> {l.ownerName || l.owner_name || "Merchant Syndicate"} </span> </div>
                      <div>Contract: <span className="text-[#9A4B06] dark:text-gold font-bold">{l.hours}h</span></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Btn variant="zinc" className="w-9 h-8 p-0 justify-center shrink-0" title="Inspect Mercenary" onClick={() => setSelectedItem(l)} > <Eye className="h-4 w-4" /> </Btn>
                      <Btn
                        variant="gold"
                        className="flex-1 h-8 text-[11px]"
                        disabled={rosterFull || rentingId === l.id || (big(p.dirty) + big(p.clean)) < big(l.price)}
                        onClick={() => handleRent(l)}
                        data-testid={`listing-rent-btn-${l.id}`}
                      >
                        <Coins className="h-3.5 w-3.5 shrink-0" />
                        <span>{rosterFull ? "Roster Full (60)" : rentingId === l.id ? "..." : cedi(l.price)}</span>
                      </Btn>
                    </div>
                  </div>
                </CrewCard>
              );
            })}
          </div>
        </div>
      </div>
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent>
          {selectedItem && (() => {
            const l = selectedItem;
            const c = l.crew;
            const cost = l.price;
            const canAfford = (big(p.dirty) + big(p.clean)) >= big(cost);
            const traits = getCrewTraits(c, config);
            const stats = c.stats || {};
            return (
              <div className="space-y-4">
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <Portrait crew={c} player={p} config={config} gender={c.look?.gender || c.gender} size={48} className="border-2 border-[#16181D] rounded-[4px]" />
                    <div className="min-w-0">
                      <DialogTitle>{c.name}</DialogTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <CrewTypeIcon role={c.arch} size="xs" />
                        <span className="text-zinc-400 font-mono text-[11px]"> L{c.lvl} · {l.ownerName || l.owner_name || "Syndicate"} </span>
                      </div>
                    </div>
                  </div>
                  <DialogDescription className="space-y-2" asChild>
                    <div>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {Object.entries(stats).map(([k, v]) => (
                          <div key={k} className="flex items-center justify-between border-2 border-[#16181D] bg-surface px-2.5 py-1.5 rounded-[4px]" >
                            <span className="text-[10px] uppercase font-bold text-zinc-400">{k}</span>
                            <span className="text-xs font-mono font-black text-[#9A4B06] dark:text-gold">{v}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 space-y-1">
                        <div className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Traits:</div>
                        <div className="flex flex-wrap gap-1.5">
                          {traits.map((tid, idx) => {
                            const tDef = config?.crew_traits?.find((t) => t.id === tid);
                            return (
                              <div key={idx} className="flex items-center gap-1.5 bg-[#FFF4E0] dark:bg-zinc-900 border border-[#16181D] px-2 py-1 rounded-[4px]" >
                                <span className="text-[10px] font-bold text-zinc-100"> {tDef?.name || tid} </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </DialogDescription>
                </DialogHeader>
                <div className="flex items-center justify-between border-t-2 border-[#16181D]/20 pt-3">
                  <div className="text-sm font-mono text-zinc-200">
                    Rental Cost ({l.hours}h): <span className="text-[#9A4B06] dark:text-gold font-black">{cedi(cost)}</span>
                    <span className="text-[10px] text-zinc-400 block"> Fee will be deducted from your cash and transferred to {l.ownerName || "the renter"}. </span>
                  </div>
                </div>
                <DialogFooter>
                  <Btn variant="ghost" onClick={() => setSelectedItem(null)}> Cancel </Btn>
                  <Btn variant="gold" disabled={!canAfford || rentingId === l.id} onClick={() => {handleRent(l);}} >
                    <div className="flex items-center gap-1 font-bold"> <Plus className="h-4 w-4" /> <span>{rentingId === l.id ? "Renting..." : `Rent & Pay ${l.ownerName || "Renter"}`}</span> </div>
                  </Btn>
                </DialogFooter>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
