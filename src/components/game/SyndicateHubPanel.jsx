import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  Shield,
  Swords,
  Users,
  Coins,
  Plus,
  LogOut,
  ArrowLeftRight,
  Crown,
  Clock,
  CheckCircle2,
  XCircle,
  Package,
  RefreshCw,
} from "lucide-react";
import { toast } from "../../lib/toastGate";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { cedi, dur, big } from "../../lib/fmt";
import { Btn, Card, Chip } from "./ui";
import { calcPower } from "../../engine/gameEngine";
import {
  subscribeSyndicates,
  createSyndicateClan,
  joinSyndicateClan,
  leaveSyndicateClan,
  donateToSyndicateClan,
  launchSyndicateWarStrike,
  subscribeTradeOffers,
  postPlayerTradeOffer,
  acceptPlayerTradeOffer,
  cancelPlayerTradeOffer,
  claimPlayerTradeEarnings,
  fetchSyndicatesSnapshot,
  fetchTradeOffersSnapshot,
} from "../../lib/multiplayer";

export const TRADE_CATALOG = [
  { id: "gold_ore", label: "Obuasi Gold Ore", source: "mining" },
  { id: "raw_herbs", label: "Ashanti Raw Herbs", source: "farm" },
  { id: "synth_pack", label: "Blue Lab Pack", source: "methlab" },
  { id: "timeskip", label: "Time Skip Token", source: "inv" },
  { id: "medkit", label: "Trauma Medkit", source: "inv" },
  { id: "tonic_vigor", label: "Vigor Tonic", source: "inv" },
  { id: "armor_plate", label: "Kevlar Armor Plate", source: "inv" },
  { id: "ammo_crate", label: "Tactical Ammo Crate", source: "inv" },
  { id: "bribe_dossier", label: "Police Bribe Dossier", source: "inv" },
  { id: "intel_drive", label: "Encrypted Intel Drive", source: "inv" },
];

function getOwnedQty(p, item) {
  if (!p || !item) return 0;
  if (item.source === "mining") return Math.max(0, Math.floor(Number(p.mining?.stash?.[item.id] || p.inv?.[item.id] || 0)));
  if (item.source === "farm") return Math.max(0, Math.floor(Number(p.farm?.stash?.[item.id] || p.inv?.[item.id] || 0)));
  if (item.source === "methlab") return Math.max(0, Math.floor(Number(p.methlab?.stash?.[item.id] || p.inv?.[item.id] || 0)));
  return Math.max(0, Math.floor(Number(p.inv?.[item.id] || 0)));
}

export default function SyndicateHubPanel() {
  const { player: p, act, authUser, saveCloudNow } = useGame(
    useShallow((s) => ({
      player: s.player,
      act: s.act,
      authUser: s.authUser,
      saveCloudNow: s.saveCloudNow,
    }))
  );
  const nowSec = useNow(2000);
  const nowMs = nowSec * 1000;
  const myUid = authUser?.uid || (typeof window !== "undefined" ? localStorage.getItem("ge_guest_uid") : "") || "";
  const bossName = p?.name || "Obuasi Boss";
  const myPower = calcPower(p, nowSec);

  const [subTab, setSubTab] = useState("clans");
  const [synSnap, setSynSnap] = useState({ syndicates: [], mySyndicateId: null, warCooldownUntil: 0 });
  const [tradeSnap, setTradeSnap] = useState({ offers: [], pendingTradeDirty: 0, pendingTradeClean: 0 });
  const [busy, setBusy] = useState(false);

  const [clanName, setClanName] = useState("");
  const [clanTag, setClanTag] = useState("");
  const [clanMotto, setClanMotto] = useState("");
  const [donateAmt, setDonateAmt] = useState(10000);

  const [postItemId, setPostItemId] = useState("gold_ore");
  const [postQty, setPostQty] = useState(1);
  const [postPrice, setPostPrice] = useState(5000);
  const [postCurrency, setPostCurrency] = useState("dirty");
  const [filterCurrency, setFilterCurrency] = useState("all");

  useEffect(() => {
    const unsubSyn = subscribeSyndicates(setSynSnap);
    const unsubTr = subscribeTradeOffers(setTradeSnap);
    return () => {
      unsubSyn();
      unsubTr();
    };
  }, []);

  const mySyndicate = useMemo(
    () => synSnap.syndicates.find((s) => s.id === synSnap.mySyndicateId) || null,
    [synSnap.syndicates, synSnap.mySyndicateId]
  );

  const rivalSyndicates = useMemo(
    () => synSnap.syndicates.filter((s) => s.id !== synSnap.mySyndicateId),
    [synSnap.syndicates, synSnap.mySyndicateId]
  );

  const warCdSec = Math.max(0, Math.ceil((synSnap.warCooldownUntil - nowMs) / 1000));

  const selectedTradeItem = useMemo(
    () => TRADE_CATALOG.find((x) => x.id === postItemId) || TRADE_CATALOG[0],
    [postItemId]
  );
  const ownedSelectedQty = getOwnedQty(p, selectedTradeItem);

  const filteredOffers = useMemo(() => {
    return tradeSnap.offers.filter((o) => filterCurrency === "all" || o.currency === filterCurrency);
  }, [tradeSnap.offers, filterCurrency]);

  const handleRefresh = async () => {
    setBusy(true);
    try {
      const [s, t] = await Promise.all([fetchSyndicatesSnapshot(), fetchTradeOffersSnapshot()]);
      setSynSnap(s);
      setTradeSnap(t);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateClan = async () => {
    if (clanName.trim().length < 3 || clanTag.trim().length < 2) {
      toast.error("Enter a syndicate name (3+ chars) and tag (2-5 chars)");
      return;
    }
    setBusy(true);
    try {
      const res = await createSyndicateClan(clanName.trim(), clanTag.trim().toUpperCase(), clanMotto.trim(), bossName);
      if (!res.ok) {
        toast.error(res.error || "Could not found syndicate");
        return;
      }
      toast.success(`Founded [${res.syndicate.tag}] ${res.syndicate.name}`);
      setClanName("");
      setClanTag("");
      setClanMotto("");
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleJoinClan = async (id) => {
    setBusy(true);
    try {
      const res = await joinSyndicateClan(id, bossName);
      if (!res.ok) {
        toast.error(res.error || "Could not join syndicate");
        return;
      }
      toast.success(`Joined [${res.syndicate.tag}] ${res.syndicate.name}`);
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveClan = async () => {
    setBusy(true);
    try {
      const res = await leaveSyndicateClan();
      if (!res.ok) {
        toast.error(res.error || "Could not leave syndicate");
        return;
      }
      toast.info("Left your syndicate");
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDonate = async () => {
    const amt = Math.max(1000, Math.floor(Number(donateAmt) || 0));
    if (big(p.dirty) < big(amt)) {
      toast.error(`Need ${cedi(amt)} dirty cash to fund the war treasury`);
      return;
    }
    setBusy(true);
    try {
      const res = await donateToSyndicateClan(amt, bossName);
      if (!res.ok) {
        toast.error(res.error || "Donation failed");
        return;
      }
      act("syndicate_donate_settle", { amount: res.amount || amt, syndicate_name: mySyndicate?.name || "Syndicate", donationId: res.donationId });
      saveCloudNow?.().catch(() => {});
      toast.success(`Contributed ${cedi(amt)} to [${mySyndicate?.tag}] treasury`);
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleWarStrike = async (targetId) => {
    if (warCdSec > 0) {
      toast.error(`War strike cooldown active (${dur(warCdSec)})`);
      return;
    }
    setBusy(true);
    try {
      const res = await launchSyndicateWarStrike(targetId, bossName, myPower);
      if (!res.ok) {
        toast.error(res.error || "War strike failed");
        return;
      }
      act("syndicate_war_reward", {
        won: Boolean(res.won),
        bounty: res.bounty || 0,
        points: res.points || 0,
        target_name: res.targetName || "Rival Syndicate",
      });
      saveCloudNow?.().catch(() => {});
      if (res.won) {
        toast.success(`War Strike Victory vs ${res.targetName}! +${cedi(res.bounty)} Dirty · +${res.points} War Pts`);
      } else {
        toast.error(`War Strike Repelled by ${res.targetName}. Earned +${res.points} Skirmish Pts.`);
      }
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handlePostOffer = async () => {
    const qty = Math.max(1, Math.min(999, Math.floor(Number(postQty) || 1)));
    const price = Math.max(500, Math.min(25_000_000, Math.floor(Number(postPrice) || 500)));
    if (ownedSelectedQty < qty) {
      toast.error(`You only own ${ownedSelectedQty}x ${selectedTradeItem.label}`);
      return;
    }
    setBusy(true);
    try {
      const res = await postPlayerTradeOffer({
        itemId: selectedTradeItem.id,
        itemLabel: selectedTradeItem.label,
        qty,
        price,
        currency: postCurrency,
        sellerName: bossName,
      });
      if (!res.ok) {
        toast.error(res.error || "Could not post offer");
        return;
      }
      act("p2p_trade_post", {
        itemId: selectedTradeItem.id,
        itemLabel: selectedTradeItem.label,
        qty,
        price,
        currency: postCurrency,
      });
      saveCloudNow?.().catch(() => {});
      toast.success(`Listed ${qty}x ${selectedTradeItem.label} for ${cedi(price)} (${postCurrency})`);
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleBuyOffer = async (offer) => {
    const balance = offer.currency === "clean" ? big(p.clean) : big(p.dirty);
    if (balance < big(offer.price)) {
      toast.error(`Need ${cedi(offer.price)} ${offer.currency} cash`);
      return;
    }
    setBusy(true);
    try {
      const res = await acceptPlayerTradeOffer(offer.id, bossName);
      if (!res.ok) {
        toast.error(res.error || "Trade unavailable");
        return;
      }
      act("p2p_trade_buy", {
        itemId: offer.itemId,
        itemLabel: offer.itemLabel,
        qty: offer.qty,
        price: offer.price,
        currency: offer.currency,
        sellerName: offer.sellerName,
        tradeId: res.tradeId,
      });
      saveCloudNow?.().catch(() => {});
      toast.success(`Bought ${offer.qty}x ${offer.itemLabel} from ${offer.sellerName}`);
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOffer = async (offer) => {
    setBusy(true);
    try {
      const res = await cancelPlayerTradeOffer(offer.id);
      if (!res.ok) {
        toast.error(res.error || "Could not cancel listing");
        return;
      }
      act("p2p_trade_cancel", { itemId: offer.itemId, itemLabel: offer.itemLabel, qty: offer.qty });
      saveCloudNow?.().catch(() => {});
      toast.info(`Cancelled listing and returned ${offer.qty}x ${offer.itemLabel}`);
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleClaimSales = async () => {
    setBusy(true);
    try {
      const res = await claimPlayerTradeEarnings();
      if (!res.ok) {
        toast.error(res.error || "Could not claim sales");
        return;
      }
      if (res.dirty <= 0 && res.clean <= 0) {
        toast.info("No pending exchange proceeds");
        return;
      }
      act("p2p_trade_claim", { dirty: res.dirty, clean: res.clean });
      saveCloudNow?.().catch(() => {});
      toast.success(`Claimed exchange proceeds: ${res.dirty > 0 ? `+${cedi(res.dirty)} dirty ` : ""}${res.clean > 0 ? `+${cedi(res.clean)} clean` : ""}`);
      await handleRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3" data-testid="syndicate-hub-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab("clans")}
            className={`btn-press px-3 py-1.5 text-xs font-black uppercase rounded-[4px] border flex items-center gap-1.5 transition-colors ${
              subTab === "clans"
                ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]"
                : "border-zinc-700 bg-surface text-zinc-400 hover:text-zinc-200"
            }`}
            data-testid="syndicate-subtab-clans"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Syndicate Wars</span>
            <span className="font-mono text-[10px] opacity-80">({synSnap.syndicates.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("exchange")}
            className={`btn-press px-3 py-1.5 text-xs font-black uppercase rounded-[4px] border flex items-center gap-1.5 transition-colors ${
              subTab === "exchange"
                ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]"
                : "border-zinc-700 bg-surface text-zinc-400 hover:text-zinc-200"
            }`}
            data-testid="syndicate-subtab-exchange"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>P2P Exchange</span>
            <span className="font-mono text-[10px] opacity-80">({tradeSnap.offers.length})</span>
          </button>
        </div>
        <Btn variant="ghost" onClick={handleRefresh} disabled={busy} className="py-1 px-2 text-[10px]">
          <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} />
        </Btn>
      </div>

      {subTab === "clans" && (
        <div className="space-y-3">
          {mySyndicate ? (
            <Card accent="gold" className="p-3.5 space-y-3" data-testid="my-syndicate-card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-[3px] border border-gold/50 bg-gold/15 px-1.5 py-0.5 font-mono text-[10px] font-black text-gold">
                      [{mySyndicate.tag}]
                    </span>
                    <span className="font-display text-lg uppercase font-black text-zinc-100">{mySyndicate.name}</span>
                    <Chip className="border-amber-500/45 bg-amber-950/40 text-amber-300 font-bold">
                      LVL {mySyndicate.level}
                    </Chip>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{mySyndicate.motto}</div>
                </div>
                <Btn variant="ghost" onClick={handleLeaveClan} disabled={busy} className="py-1 px-2 text-[10px] border-red-900/60 text-red-300">
                  <LogOut className="h-3 w-3 mr-1" />
                  <span>Leave</span>
                </Btn>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
                <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
                  <div className="text-[9px] uppercase text-zinc-500 font-bold">War Points</div>
                  <div className="font-mono text-sm font-black text-gold">{Number(mySyndicate.warPoints || 0).toLocaleString()}</div>
                </div>
                <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
                  <div className="text-[9px] uppercase text-zinc-500 font-bold">Treasury</div>
                  <div className="font-mono text-sm font-black text-kgreen">{cedi(mySyndicate.treasury || 0)}</div>
                </div>
                <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
                  <div className="text-[9px] uppercase text-zinc-500 font-bold">Record</div>
                  <div className="font-mono text-sm font-black text-zinc-100">{mySyndicate.wins || 0}W - {mySyndicate.losses || 0}L</div>
                </div>
                <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
                  <div className="text-[9px] uppercase text-zinc-500 font-bold">Members</div>
                  <div className="font-mono text-sm font-black text-sky-300">{(mySyndicate.members || []).length}/20</div>
                </div>
              </div>

              <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/60 p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-zinc-300">
                  <span className="font-bold text-gold uppercase">War Chest Funding</span>
                  <div className="text-[10px] text-zinc-500">Each Syndicate level grants +5% war strike combat edge</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1000}
                    step={5000}
                    value={donateAmt}
                    onChange={(e) => setDonateAmt(Math.max(1000, Number(e.target.value) || 1000))}
                    className="w-28 rounded-[4px] border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs font-mono text-zinc-100"
                  />
                  <Btn variant="gold" disabled={busy || big(p.dirty) < big(donateAmt)} onClick={handleDonate} className="py-1 px-2.5 text-[11px] font-black uppercase">
                    <Coins className="h-3.5 w-3.5 mr-1" />
                    Donate
                  </Btn>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">War Strike Targets</span>
                  {warCdSec > 0 ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-gold font-bold">
                      <Clock className="h-3 w-3" /> {dur(warCdSec)}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-kgreen font-bold">STRIKE READY · PWR {myPower}</span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-[4px] border border-zinc-800 bg-zinc-900/90 p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-100 truncate">Ashanti Cartel Supply Column</div>
                      <div className="text-[10px] font-mono text-zinc-400">NPC Front · Scales to LVL {mySyndicate.level}</div>
                    </div>
                    <Btn variant="red" disabled={busy || warCdSec > 0} onClick={() => handleWarStrike("npc_front")} className="py-1 px-2.5 text-[10px] font-black uppercase shrink-0">
                      <Swords className="h-3 w-3 mr-1" /> Strike
                    </Btn>
                  </div>
                  {rivalSyndicates.slice(0, 5).map((rs) => (
                    <div key={rs.id} className="rounded-[4px] border border-zinc-800 bg-zinc-900/90 p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-zinc-100 truncate">[{rs.tag}] {rs.name}</div>
                        <div className="text-[10px] font-mono text-zinc-400">LVL {rs.level} · {rs.warPoints} WP · {(rs.members || []).length} bosses</div>
                      </div>
                      <Btn variant="red" disabled={busy || warCdSec > 0} onClick={() => handleWarStrike(rs.id)} className="py-1 px-2.5 text-[10px] font-black uppercase shrink-0">
                        <Swords className="h-3 w-3 mr-1" /> War
                      </Btn>
                    </div>
                  ))}
                </div>
              </div>

              {Array.isArray(mySyndicate.warLog) && mySyndicate.warLog.length > 0 && (
                <div className="space-y-1 border-t border-zinc-800 pt-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Syndicate War Feed</div>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {mySyndicate.warLog.slice(0, 6).map((w, idx) => (
                      <div key={idx} className="text-[10.5px] font-mono text-zinc-300 bg-zinc-950/60 rounded-[3px] px-2 py-1 border border-zinc-800/80">
                        {w.msg}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card accent="gold" className="p-3.5 space-y-2.5" data-testid="create-syndicate-card">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-gold" />
                <span className="font-display text-sm uppercase font-black text-zinc-100">Found a Multiplayer Syndicate</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Syndicate Name (e.g. Obuasi Lions)"
                  maxLength={32}
                  value={clanName}
                  onChange={(e) => setClanName(e.target.value)}
                  className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                />
                <input
                  type="text"
                  placeholder="Tag (e.g. OBU)"
                  maxLength={5}
                  value={clanTag}
                  onChange={(e) => setClanTag(e.target.value.toUpperCase())}
                  className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-mono uppercase text-zinc-100"
                />
                <input
                  type="text"
                  placeholder="Motto (optional)"
                  maxLength={80}
                  value={clanMotto}
                  onChange={(e) => setClanMotto(e.target.value)}
                  className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                />
              </div>
              <Btn variant="gold" disabled={busy} onClick={handleCreateClan} className="w-full py-2 text-xs font-black uppercase" data-testid="create-syndicate-btn">
                <Plus className="h-3.5 w-3.5 mr-1" /> Establish Syndicate
              </Btn>
            </Card>
          )}

          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-gold">Active Syndicates Ladder</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {synSnap.syndicates.map((s, idx) => {
                const isMine = s.id === synSnap.mySyndicateId;
                return (
                  <Card key={s.id} accent={isMine ? "gold" : "none"} className="p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-zinc-500">#{idx + 1}</span>
                        <span className="font-mono text-[10px] font-black text-gold">[{s.tag}]</span>
                        <span className="font-display text-xs uppercase font-bold text-zinc-100 truncate">{s.name}</span>
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400 mt-0.5 tabular-nums">
                        LVL {s.level} · {Number(s.warPoints || 0).toLocaleString()} WP · {(s.members || []).length}/20 · Boss {s.bossName}
                      </div>
                    </div>
                    {!mySyndicate && (
                      <Btn variant="ghost" disabled={busy || (s.members || []).length >= 20} onClick={() => handleJoinClan(s.id)} className="py-1 px-2 text-[10px] font-bold shrink-0">
                        <Users className="h-3 w-3 mr-1" /> Join
                      </Btn>
                    )}
                    {isMine && <Chip className="border-gold/50 bg-gold/15 text-gold font-bold shrink-0">Yours</Chip>}
                  </Card>
                );
              })}
              {synSnap.syndicates.length === 0 && (
                <div className="col-span-2 rounded-[4px] border border-zinc-800 bg-surface p-5 text-center text-xs text-zinc-400">
                  No player syndicates founded yet. Establish the first clan above to kick off live wars.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === "exchange" && (
        <div className="space-y-3">
          {(tradeSnap.pendingTradeDirty > 0 || tradeSnap.pendingTradeClean > 0) && (
            <Card accent="green" className="p-2.5 flex flex-wrap items-center justify-between gap-2" data-testid="claim-trade-proceeds-banner">
              <div className="text-xs text-emerald-200 font-semibold tabular-nums">
                Pending Exchange Proceeds:{" "}
                {tradeSnap.pendingTradeDirty > 0 && <b className="font-mono text-gold mr-2">+{cedi(tradeSnap.pendingTradeDirty)} Dirty</b>}
                {tradeSnap.pendingTradeClean > 0 && <b className="font-mono text-kgreen">+{cedi(tradeSnap.pendingTradeClean)} Clean</b>}
              </div>
              <Btn variant="green" disabled={busy} onClick={handleClaimSales} className="py-1 px-3 text-[11px] font-black uppercase">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Claim Cash
              </Btn>
            </Card>
          )}

          <Card accent="none" className="p-3 space-y-2.5" data-testid="post-trade-offer-card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-gold" />
                <span className="font-display text-xs uppercase font-black text-zinc-100">Post Black-Market P2P Offer (5% Broker Cut)</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-400 tabular-nums">Owned: <b className="text-gold">{ownedSelectedQty}</b></span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={postItemId}
                onChange={(e) => setPostItemId(e.target.value)}
                className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
              >
                {TRADE_CATALOG.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label} ({getOwnedQty(p, item)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={999}
                value={postQty}
                onChange={(e) => setPostQty(Math.max(1, Number(e.target.value) || 1))}
                placeholder="Qty"
                className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs font-mono text-zinc-100"
              />
              <input
                type="number"
                min={500}
                step={500}
                value={postPrice}
                onChange={(e) => setPostPrice(Math.max(500, Number(e.target.value) || 500))}
                placeholder="Total Price"
                className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs font-mono text-zinc-100"
              />
              <select
                value={postCurrency}
                onChange={(e) => setPostCurrency(e.target.value === "clean" ? "clean" : "dirty")}
                className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100"
              >
                <option value="dirty">Dirty Cash</option>
                <option value="clean">Clean Cash</option>
              </select>
            </div>
            <Btn variant="gold" disabled={busy || ownedSelectedQty < postQty} onClick={handlePostOffer} className="w-full py-1.5 text-xs font-black uppercase" data-testid="post-trade-offer-btn">
              List {postQty}x {selectedTradeItem.label} for {cedi(postPrice)} {postCurrency}
            </Btn>
          </Card>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gold">Live Exchange Board</span>
            <div className="flex items-center gap-1">
              {["all", "dirty", "clean"].map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setFilterCurrency(cur)}
                  className={`px-2 py-0.5 rounded-[3px] text-[10px] font-mono uppercase border ${
                    filterCurrency === cur ? "border-gold text-gold bg-gold/10" : "border-zinc-800 text-zinc-500"
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {filteredOffers.map((offer) => {
              const isMine = offer.sellerId === myUid;
              return (
                <Card key={offer.id} accent={isMine ? "gold" : "none"} className="p-2.5 flex items-center justify-between gap-2 tabular-nums">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-100 truncate">
                      {offer.qty}x {offer.itemLabel}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400 truncate">
                      Seller: {offer.sellerName} · <b className={offer.currency === "clean" ? "text-kgreen" : "text-gold"}>{cedi(offer.price)} {offer.currency}</b>
                    </div>
                  </div>
                  {isMine ? (
                    <Btn variant="ghost" disabled={busy} onClick={() => handleCancelOffer(offer)} className="py-1 px-2 text-[10px] text-red-300 border-red-900/60 shrink-0">
                      <XCircle className="h-3 w-3 mr-1" /> Cancel
                    </Btn>
                  ) : (
                    <Btn variant="green" disabled={busy} onClick={() => handleBuyOffer(offer)} className="py-1 px-2.5 text-[10px] font-black uppercase shrink-0">
                      Buy
                    </Btn>
                  )}
                </Card>
              );
            })}
            {filteredOffers.length === 0 && (
              <div className="col-span-2 rounded-[4px] border border-zinc-800 bg-surface p-5 text-center text-xs text-zinc-400">
                No open P2P trade listings yet. List surplus ore, herbs, packs, or tactical supplies above.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
