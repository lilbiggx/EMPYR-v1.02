import { useState, useEffect, useMemo } from "react";
import { toast } from "../../lib/toastGate";
import { Package, Timer, CheckCircle2, Zap, Tv, Crosshair, Coins, Swords, Sparkles, Shirt, HardHat, Layers, Footprints, Sword, Target, Lock, Search, LayoutGrid } from "lucide-react";
import { useGame } from "../../store/game";
import { getSystemUnlockChapter, isSystemUnlocked } from "../../store/slices/storySlice";
import { getBuildingFogLockInfo } from "../../engine/fogLock";
import { BM_MAP, TIER_PALETTE } from "../../data/gameData";
import { useNow } from "../../hooks/useNow";
import { dur, cedi, big, fmt } from "../../lib/fmt";
import { Btn } from "../../components/game/ui";
import { Badge } from "../../components/game/v9";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
const SUBS = [["boutique", "Boutique", Shirt], ["black_market", "Black Market", Package], ["gun_shop", "Gun Shop", Crosshair]];
function Restock() {
  const p = useGame(s => s.player);
  const d = useGame(s => s.derived);
  const showAd = useGame(s => s.showAd);
  const now = useNow();
  const restocked = Boolean(p.ads?.restock);
  return (
    <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px]" data-testid="store-restock-bar">
      <div className="flex items-center gap-1.5 min-w-0">
        <Timer className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
        <b className="font-mono text-zinc-100 tabular-nums" data-testid="store-restock-timer">{dur(d.store_next - now)}</b>
        <span className="hidden sm:inline text-[10px] text-zinc-500 truncate">· Restock</span>
      </div>
      <Btn
        variant={restocked ? "ghost" : "gold"}
        disabled={restocked}
        onClick={() => showAd("restock")}
        data-testid="store-ad-restock-btn"
        title={restocked ? "Already restocked" : "Free Ad Restock"}
        className="flex items-center gap-1 px-2 py-1 text-[10px] font-black uppercase tracking-wider min-h-[28px]"
      >
        <Tv className="h-3 w-3" />
        <span>{restocked ? "Done" : "Restock"}</span>
      </Btn>
    </div>
  );
}
const SubIcon = ({ subcategory, className = "h-5 w-5 text-white", style }) => {
  const map = { all: LayoutGrid, hat: HardHat, top: Shirt, bottom: Layers, shoes: Footprints, melee: Sword, secondary: Target, primary: Crosshair };
  const C = map[subcategory] || Sparkles;
  return <C className={className} style={style} />;
};
function BoutiqueShop() {
  const p = useGame(s => s.player);
  const d = useGame(s => s.derived);
  const act = useGame(s => s.act);
  const openLocker = useGame(s => s.openLocker);
  const openMore = useGame(s => s.openMore);
  const [subcat, setSubcat] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [limit, setLimit] = useState(25);
  const boutiqueItems = d.store?.boutique || [];
  const subcats = d.store?.boutique_subcategories || [];
  const availableBoutique = useMemo(() => boutiqueItems.filter((o) => o.left > 0), [boutiqueItems]);
  const filtered = useMemo(() => {
    return availableBoutique.filter((o) => {
      if (subcat !== "all" && o.subcategory !== subcat) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const matchName = o.name?.toLowerCase().includes(q);
        const matchT2 = o.tier2_cat?.name?.toLowerCase().includes(q) || o.tier2_cat?.trait_name?.toLowerCase().includes(q);
        const matchDesc = o.desc?.toLowerCase().includes(q);
        if (!matchName && !matchT2 && !matchDesc) return false;
      }
      return true;
    });
  }, [availableBoutique, subcat, query]);
  const visible = filtered.slice(0, limit);
  const hasMore = filtered.length > limit;
  const isLuxOwned = (id) => {
    const lux = p.luxury || {};
    const inGear = (p.gear || []).some((g) => g.id === id);
    const inCos = (p.cosmetics || []).includes(id);
    return Boolean((lux[id] && lux[id] > 0) || inGear || inCos);
  };
  return (
    <div className="space-y-2" data-testid="boutique-shop">
      <div className="hide-scrollbar flex w-full max-w-full gap-1 overflow-x-auto">
        {subcats.map((sc) => {
          const count = sc.id === "all" ? availableBoutique.length : availableBoutique.filter((b) => b.subcategory === sc.id).length;
          const active = subcat === sc.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSubcat(sc.id)}
              title={`${sc.name} (${count})`}
              className={`btn-press shrink-0 inline-flex items-center gap-1 rounded-[5px] border px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                active ? "border-gold/70 bg-gold text-[#0E1117]" : "border-zinc-800 bg-surface text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
            >
              <SubIcon subcategory={sc.id} className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">{sc.name}</span>
              <span className={`font-mono text-[9.5px] tabular-nums ${active ? "text-[#0E1117]/80" : "text-zinc-500"}`}>{count}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            data-testid="boutique-search-input"
            className="h-8 w-full rounded-[6px] border border-zinc-800 bg-zinc-950/70 pl-8 pr-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-gold/60 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => openMore("inventory")}
          title="Inventory"
          aria-label="Inventory"
          className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-zinc-800 bg-surface text-kgreen hover:border-kgreen/50"
        >
          <Package className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => openLocker("boss")}
          title="Boss Locker"
          aria-label="Boss Locker"
          className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-zinc-800 bg-surface text-gold hover:border-gold/50"
        >
          <Shirt className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-1.5">
        {visible.map((o) => {
          const owned = isLuxOwned(o.id);
          const tierColor = TIER_PALETTE[o.tier] || "#a1a1aa";
          return (
            <button
              key={o.id}
              onClick={() => setSelectedItem(o)}
              className={`btn-press relative flex min-h-[88px] flex-col justify-between overflow-hidden rounded-[6px] border p-2 text-left transition-colors ${
                owned ? "border-kgreen/45 bg-emerald-950/20" : "border-zinc-800 bg-surface hover:border-gold/50"
              }`}
              data-testid={`boutique-item-${o.id}`}
            >
              <div className="flex items-start justify-between gap-1 w-full">
                <span className="text-[10.5px] font-bold text-zinc-100 line-clamp-2 leading-tight">{o.name}</span>
                {owned && <CheckCircle2 className="h-3 w-3 text-kgreen shrink-0" />}
              </div>
              <div className="my-1 flex items-center justify-center">
                <SubIcon subcategory={o.slot || o.subcategory} className="h-5 w-5" style={{ color: tierColor }} />
              </div>
              <div className="w-full border-t border-zinc-800/70 pt-1 text-center font-mono text-[11px] font-bold text-kgreen tabular-nums">{fmt(o.clean || o.price)}</div>
            </button>
          );
        })}
      </div>
      {hasMore && (<Btn variant="ghost" onClick={() => setLimit(l => l + 24)} className="w-full text-xs">+{Math.min(24, filtered.length - limit)} More ({filtered.length - limit})</Btn>)}
      <Dialog open={!!selectedItem} onOpenChange={() => { setSelectedItem(null); setIsConfirming(false); }}>
        <DialogContent>
          {selectedItem && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{isConfirming ? "Confirm Purchase?" : selectedItem.name}</DialogTitle>
                <DialogDescription className="space-y-1" asChild>
                  <div>
                    <div>Brand: {selectedItem.brand} · Tier {selectedItem.tier}</div>
                    {isConfirming && <div>Buy {selectedItem.name} for {cedi(selectedItem.clean)} clean?</div>}
                    {!isConfirming && selectedItem.effects && (<div className="text-[10px] text-kgreen font-mono mt-1"> Perks: {Object.entries(selectedItem.effects).map(([k, v]) => `${k} +${v}`).join(", ")} </div>)}
                  </div>
                </DialogDescription>
              </DialogHeader>
              {!isConfirming && <div className="text-sm font-mono text-zinc-300">Price: <span className="text-kgreen">{cedi(selectedItem.clean)} clean</span></div>}
              <DialogFooter>
                <Btn variant="ghost" onClick={() => isConfirming ? setIsConfirming(false) : setSelectedItem(null)}> {isConfirming ? "Back" : "Decline"} </Btn>
                <Btn variant="green" disabled={isLuxOwned(selectedItem.id) || big(p.clean) < big(selectedItem.clean)} onClick={() => {
                    if (isConfirming) {
                        act("store_buy", { store: "boutique", id: selectedItem.id }, { confirmed: true });
                        setSelectedItem(null);
                        setIsConfirming(false);
                    } else {setIsConfirming(true);}
                }}>
                  <div className="flex items-center gap-1"><Coins className="h-4 w-4" /><span>{isConfirming ? "Confirm Buy" : "Buy"}</span></div>
                </Btn>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
function GunShop() {
  const p = useGame(s => s.player);
  const d = useGame(s => s.derived);
  const act = useGame(s => s.act);
  const openLocker = useGame(s => s.openLocker);
  const [subcat, setSubcat] = useState("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(25);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const weapons = d.store?.gun_shop || [];
  const subcats = d.store?.gun_shop_subcategories || [];
  const availableWeapons = useMemo(() => weapons.filter((o) => o.left > 0), [weapons]);
  const filtered = useMemo(() => {
    return availableWeapons.filter((o) => {
      if (subcat !== "all" && o.slot !== subcat && o.subcategory !== subcat) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const matchName = o.name?.toLowerCase().includes(q);
        const matchSlot = o.slot?.toLowerCase().includes(q);
        const matchRarity = o.rarity?.toLowerCase().includes(q);
        if (!matchName && !matchSlot && !matchRarity) return false;
      }
      return true;
    });
  }, [availableWeapons, subcat, query]);
  const visible = filtered.slice(0, limit);
  const hasMore = filtered.length > limit;
  const isGearOwned = (id) => {return p.gear?.some(g => g.id === id);};
  return (
    <div className="space-y-2" data-testid="gun-shop">
      <div className="hide-scrollbar flex w-full max-w-full gap-1 overflow-x-auto">
        {subcats.map((sc) => {
          const count = sc.id === "all" ? availableWeapons.length : availableWeapons.filter((w) => w.slot === sc.id || w.subcategory === sc.id).length;
          const active = subcat === sc.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSubcat(sc.id)}
              title={`${sc.name} (${count})`}
              className={`btn-press shrink-0 inline-flex items-center gap-1 rounded-[5px] border px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                active ? "border-blood/70 bg-blood text-white" : "border-zinc-800 bg-surface text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
              data-testid={`gun-subcat-${sc.id}`}
            >
              <SubIcon subcategory={sc.id} className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">{sc.name}</span>
              <span className={`font-mono text-[9.5px] tabular-nums ${active ? "text-white/80" : "text-zinc-500"}`}>{count}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            className="h-8 w-full rounded-[6px] border border-zinc-800 bg-zinc-950/70 pl-8 pr-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-blood/60 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => useGame.getState().openMore("inventory")}
          title="Inventory"
          aria-label="Inventory"
          className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-zinc-800 bg-surface text-kgreen hover:border-kgreen/50"
        >
          <Package className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => openLocker("boss")}
          title="Boss Locker"
          aria-label="Boss Locker"
          className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-zinc-800 bg-surface text-gold hover:border-gold/50"
        >
          <Shirt className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-1.5">
        {visible.map((o) => {
          const owned = isGearOwned(o.id);
          const tierColor = TIER_PALETTE[o.tier || 1] || "#a1a1aa";
          return (
            <button
              key={o.id}
              onClick={() => setSelectedItem(o)}
              className={`btn-press relative flex min-h-[88px] flex-col justify-between overflow-hidden rounded-[6px] border p-2 text-left transition-colors ${
                owned ? "border-kgreen/45 bg-emerald-950/20" : "border-zinc-800 bg-surface hover:border-blood/50"
              }`}
              data-testid={`gun-item-${o.id}`}
            >
              <div className="flex items-start justify-between gap-1 w-full">
                <span className="text-[10.5px] font-bold text-zinc-100 line-clamp-2 leading-tight">{o.name}</span>
                {owned && <CheckCircle2 className="h-3 w-3 text-kgreen shrink-0" />}
              </div>
              <div className="my-1 flex items-center justify-center">
                <SubIcon subcategory={o.slot || o.subcategory} className="h-5 w-5" style={{ color: tierColor }} />
              </div>
              <div className="w-full border-t border-zinc-800/70 pt-1 text-center font-mono text-[11px] font-bold text-gold tabular-nums">{fmt(o.price)}</div>
            </button>
          );
        })}
      </div>
      {hasMore && (<Btn variant="ghost" onClick={() => setLimit(l => l + 25)} className="w-full text-xs">+{Math.min(25, filtered.length - limit)} More ({filtered.length - limit})</Btn>)}
      <Dialog open={!!selectedItem} onOpenChange={() => { setSelectedItem(null); setIsConfirming(false); }}>
        <DialogContent>
          {selectedItem && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{isConfirming ? "Confirm Purchase?" : selectedItem.name}</DialogTitle>
                <DialogDescription className="space-y-1" asChild>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase px-1 py-0.5 border border-zinc-800 bg-black/40 rounded-[1px]">{selectedItem.rarity}</span>
                      <span className="text-zinc-400">Tier {selectedItem.tier || 1} · {selectedItem.slot}</span>
                    </div>
                    {isConfirming && <div className="text-zinc-300">Buy {selectedItem.name} for {cedi(selectedItem.price)} dirty?</div>}
                    {!isConfirming && (
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        {selectedItem.power && (<div className="flex items-center gap-1.5 text-blood"> <Swords className="h-4 w-4" /> <span className="text-xs font-black">+{selectedItem.power} Power</span> </div>)}
                        {selectedItem.stat && (
                          <div className="flex items-center gap-1.5 text-gold"><Sparkles className="h-4 w-4" /><span className="text-xs font-black">+{selectedItem.mod} {selectedItem.stat}</span></div>
                        )}
                      </div>
                    )}
                  </div>
                </DialogDescription>
              </DialogHeader>
              {!isConfirming && <div className="text-sm font-mono text-zinc-300">Price: {cedi(selectedItem.price)} dirty</div>}
              <DialogFooter>
                <Btn variant="ghost" onClick={() => isConfirming ? setIsConfirming(false) : setSelectedItem(null)}> {isConfirming ? "Back" : "Decline"} </Btn>
                <Btn variant="red" disabled={big(p.dirty) < big(selectedItem.price)} onClick={() => {
                    if (isConfirming) {
                        act("store_buy", { store: "gun_shop", id: selectedItem.id }, { confirmed: true });
                        setSelectedItem(null);
                        setIsConfirming(false);
                    } else {setIsConfirming(true);}
                }}>
                  <div className="flex items-center gap-1"><Coins className="h-4 w-4" /><span>{isConfirming ? "Confirm Buy" : "Buy"}</span></div>
                </Btn>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default function Market() {
  const [sub, setSub] = useState(() => {
    const saved = sessionStorage.getItem("uw_market_sub");
    if (saved) {
      sessionStorage.removeItem("uw_market_sub");
      if (["boutique", "black_market", "gun_shop"].includes(saved)) return saved;
    }
    return "boutique";
  });
  const p = useGame(s => s.player);
  const d = useGame(s => s.derived);
  const act = useGame(s => s.act);
  const storyProgress = useGame(s => s.storyProgress);
  const openMore = useGame(s => s.openMore);
  const seenViews = useGame(s => s.seenViews);
  const markViewSeen = useGame(s => s.markViewSeen);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const s = d.store;
  const usableOwnedSupplies = useMemo(() => {
    const usable = new Set(["burner", "receipt", "envelope", "donation", "timeskip", "lawyer", "energy", "feast", "radio", "goggles", "scanner", "blueprints", "lockpick", "plates", "okada_key", "spikes", "dog"]);
    return Object.entries(p?.inv || {}).filter(([id, count]) => Number(count) > 0 && usable.has(id))
      .map(([id, count]) => ({
        id,
        count: Number(count),
        name: BM_MAP[id]?.name || (id === "timeskip" ? "1-Hour Time Skip" : id === "lawyer" ? "Syndicate Lawyer" : id),
        desc: BM_MAP[id]?.desc || "Consumable boost",
        raidOnly: id === "spikes" || id === "dog",
      }));
  }, [p?.inv]);
  useEffect(() => {if (markViewSeen) markViewSeen("market_" + sub); if (sub === "boutique") {act("lux_seen");}}, [sub, markViewSeen, act]);
  return (
    <div className="w-full max-w-full space-y-2">
      <div className="grid grid-cols-3 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5">
        {SUBS.map(([id, l, Icon]) => {
          const active = sub === id;
          const isSeen = Boolean(seenViews?.["market_" + id]);
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSub(id)}
              title={l}
              aria-label={l}
              data-testid={`market-sub-${id}`}
              className={`btn-press relative flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-[10.5px] font-bold uppercase tracking-wider transition-colors ${
                active ? "bg-gold text-[#0E1117]" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{id === "black_market" ? "Market" : id === "gun_shop" ? "Guns" : l}</span>
              {id === "boutique" && !active && !isSeen && <Badge n={d.badges?.boutique || 0} testid="badge-market-boutique" />}
            </button>
          );
        })}
      </div>
      {["black_market", "gun_shop", "boutique"].includes(sub) && <Restock />}
      {sub === "black_market" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
            <span>{s.black_market.length < 5 ? `${s.black_market.length} Slots · Blockade` : "5 Daily Contraband"}</span>
            <button type="button" onClick={() => openMore("inventory")} className="inline-flex items-center gap-1 font-bold uppercase text-kgreen hover:underline">
              <Package className="h-3 w-3" />
              <span>Supplies</span>
            </button>
          </div>
          {usableOwnedSupplies.length > 0 && (
            <div className="rounded-[6px] border border-gold/35 bg-gold/8 p-2 space-y-1.5" data-testid="bm-owned-quick-use">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gold">
                <span className="flex items-center gap-1"><Zap className="h-3 w-3" />Ready</span>
                <span className="font-mono text-zinc-400 tabular-nums">{usableOwnedSupplies.length}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {usableOwnedSupplies.map((it) => {
                  const blocked = it.raidOnly && !p?.raid;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      disabled={blocked}
                      title={blocked ? "Use while a rival raid is incoming" : it.desc}
                      onClick={() => act("use_item", { item: it.id }, {onResult: () => toast.success(`Activated ${it.name}!`),})}
                      className={`btn-press flex items-center gap-1 rounded-[5px] border px-2 py-0.5 text-[10.5px] font-bold transition-colors ${
                        blocked ? "border-zinc-800 bg-surface/60 text-zinc-500 cursor-not-allowed opacity-60" : "border-zinc-700 bg-surface text-zinc-100 hover:border-gold hover:text-gold"
                      }`}
                    >
                      <span>{it.name}</span>
                      <span className="font-mono text-[9.5px] font-bold text-gold tabular-nums">×{it.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">
            {s.black_market.filter(o => o.left > 0).map((o) => {
              const own = p.inv[o.id] || 0;
              const maxed = o.max && own >= o.max;
              const kindColorMap = {
                defence: TIER_PALETTE[1],
                heat: TIER_PALETTE[7],
                heist_boost: TIER_PALETTE[5],
                heist_heat: TIER_PALETTE[2],
                heist_speed: TIER_PALETTE[3],
                crew_xp: TIER_PALETTE[4],
                fortify: TIER_PALETTE[6],
              };
              const tierColor = kindColorMap[o.kind] || TIER_PALETTE[1];
              const perkText = o.desc || BM_MAP[o.id]?.desc || "Tactical perk";
              return (
                <button
                  key={o.id}
                  onClick={() => setSelectedItem(o)}
                  className="btn-press relative flex min-h-[104px] flex-col justify-between overflow-hidden rounded-[6px] border border-zinc-800 bg-surface p-2 text-left hover:border-gold/50 transition-colors"
                  data-testid={`bm-item-${o.id}`}
                >
                  <div className="flex items-start justify-between gap-1 w-full">
                    <span className="text-[10.5px] font-bold text-zinc-100 line-clamp-2 leading-tight">{o.name}</span>
                    {maxed && <CheckCircle2 className="h-3 w-3 text-kgreen shrink-0" />}
                  </div>
                  <div className="my-1 flex flex-col items-center justify-center gap-0.5 w-full text-center">
                    <Package className="h-4 w-4" style={{ color: tierColor }} />
                    <span className="text-[9.5px] font-semibold leading-tight text-kgreen line-clamp-2">{perkText}</span>
                  </div>
                  <div className="w-full border-t border-zinc-800/70 pt-1 text-center font-mono text-[11px] font-bold text-gold tabular-nums">{fmt(o.price)}</div>
                </button>
              );
            })}
          </div>
          <Dialog open={!!selectedItem && sub === "black_market"} onOpenChange={() => { setSelectedItem(null); setIsConfirming(false); }}>
            <DialogContent>
              {selectedItem && (
                <div className="space-y-4">
                  <DialogHeader>
                    <DialogTitle>{isConfirming ? "Confirm Purchase?" : selectedItem.name}</DialogTitle>
                    <DialogDescription className="space-y-2" asChild>
                      <div>
                        <div className="text-zinc-400 uppercase text-[10.5px] font-bold tracking-widest">{selectedItem.kind.replace("_", " ")} · {selectedItem.left} LEFT</div>
                        <div className="mt-2 rounded-[5px] border border-emerald-700/60 bg-emerald-950/30 px-2.5 py-2 text-xs">
                          <div className="text-[10px] font-mono font-black uppercase tracking-wider text-emerald-400">Perk Benefit</div>
                          <div className="mt-0.5 font-bold text-zinc-100"> {selectedItem.desc || BM_MAP[selectedItem.id]?.desc || "Syndicate tactical perk"} </div>
                          <div className="mt-1 text-[10.5px] text-zinc-400">
                            {selectedItem.kind === "defence"
                              ? "Active passively while stored in your inventory."
                              : selectedItem.kind === "fortify" ? "Activate from Supplies & Buffs during an incoming rival raid." : "Activate anytime from Tactical Supplies or Inventory."}
                          </div>
                        </div>
                        {isConfirming && (<div className="mt-2 text-zinc-200"> Buy {selectedItem.name} for {cedi(selectedItem.price)} dirty? </div>)}
                        {!isConfirming && (
                          <div className="mt-2 text-xs font-mono flex flex-col gap-0.5"> <div className="text-kgreen"> Owned: {p.inv[selectedItem.id] || 0}{selectedItem.max ? ` / ${selectedItem.max}` : ""} </div> </div>
                        )}
                      </div>
                    </DialogDescription>
                  </DialogHeader>
                  {!isConfirming && <div className="text-sm font-mono text-zinc-300">Price: <span className="text-gold">{cedi(selectedItem.price)} dirty</span></div>}
                  <DialogFooter>
                    <Btn variant="ghost" onClick={() => isConfirming ? setIsConfirming(false) : setSelectedItem(null)}> {isConfirming ? "Back" : "Decline"} </Btn>
                    <Btn variant="gold" disabled={(selectedItem.max && (p.inv[selectedItem.id] || 0) >= selectedItem.max) || big(p.dirty) < big(selectedItem.price)} onClick={() => {
                        if (isConfirming) {
                            act("store_buy", { store: "black_market", id: selectedItem.id }, { confirmed: true });
                            setSelectedItem(null);
                            setIsConfirming(false);
                        } else {setIsConfirming(true);}
                    }}>
                      <div className="flex items-center gap-1"><Coins className="h-4 w-4" /><span>{isConfirming ? "Confirm Buy" : "Buy"}</span></div>
                    </Btn>
                  </DialogFooter>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      )}
      {sub === "gun_shop" && <GunShop />}
      {sub === "boutique" && <BoutiqueShop />}
      <div className="grid grid-cols-2 gap-1.5 border-t border-zinc-800/80 pt-2">
        {(() => {
          const skillsUnlocked = isSystemUnlocked("skills", storyProgress);
          const bettingFog = getBuildingFogLockInfo("betting", p?.player_plots);
          const bettingFogLocked = Boolean(bettingFog?.locked);
          const bettingUnlocked = !bettingFogLocked && isSystemUnlocked("betting", storyProgress);
          return (
            <>
              <button
                onClick={() => openMore("skills")}
                className={`btn-press flex items-center justify-between gap-2 rounded-[6px] border px-2.5 py-2 text-left transition-colors ${
                  skillsUnlocked ? "border-gold/35 bg-gold/8 text-gold hover:border-gold/70" : "border-zinc-800 bg-surface/60 text-zinc-400 opacity-60"
                }`}
                data-testid="market-to-mansion-btn"
              >
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider truncate">
                  {skillsUnlocked ? <Zap className="h-3.5 w-3.5 shrink-0" /> : <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                  <span className="truncate">Mastery</span>
                </span>
                {!skillsUnlocked && <span className="font-mono text-[9px] text-amber-400 shrink-0">Ch.{getSystemUnlockChapter("skills")}</span>}
              </button>
              <button
                onClick={() => openMore("betting")}
                className={`btn-press flex items-center justify-between gap-2 rounded-[6px] border px-2.5 py-2 text-left transition-colors ${
                  bettingUnlocked ? "border-kgreen/35 bg-kgreen/8 text-kgreen hover:border-kgreen/70" : "border-zinc-800 bg-surface/60 text-zinc-400 opacity-60"
                }`}
                data-testid="market-to-betting-btn"
              >
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider truncate">
                  {bettingUnlocked ? <Coins className="h-3.5 w-3.5 shrink-0" /> : <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                  <span className="truncate">Betting</span>
                </span>
                {!bettingUnlocked && <span className="font-mono text-[9px] text-amber-400 shrink-0">{bettingFogLocked && bettingFog ? `P#${bettingFog.plotNumber}` : `Ch.${getSystemUnlockChapter("betting")}`}</span>}
              </button>
            </>
          );
        })()}
      </div>
    </div>
  );
}
