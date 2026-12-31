import { useEffect, useMemo, useState } from "react";
import {
  Anchor,
  ArrowUpRight,
  Award,
  Bike,
  Brush,
  Building,
  Building2,
  Car,
  CarFront,
  CheckCircle2,
  Coins,
  Cpu,
  Crosshair,
  Crown,
  Droplets,
  Flame,
  Frame,
  Gauge,
  Gem,
  Heart,
  Hotel,
  Hourglass,
  Landmark,
  Laptop,
  LayoutGrid,
  Palette,
  Plane,
  Radar,
  Rocket,
  Sailboat,
  Satellite,
  Server,
  Shield,
  ShieldCheck,
  Ship,
  Shirt,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Watch,
  Zap,
} from "lucide-react";
import { toast } from "../../lib/toastGate";
import { useGamePick } from "../../store/game";
import { TIER_PALETTE } from "../../data/gameData";
import { useNow } from "../../hooks/useNow";
import { cedi, dur, fmt } from "../../lib/fmt";
import { Card, SectionTitle, Btn } from "./ui";
import { Badge } from "./v9";
import { LUXURY_EFFECT_META, LUXURY_TIER_NAMES } from "../../data/luxury";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";

const L = {
  Anchor,
  ArrowUpRight,
  Award,
  Bike,
  Brush,
  Building,
  Building2,
  Car,
  CarFront,
  CheckCircle2,
  Coins,
  Cpu,
  Crosshair,
  Crown,
  Droplets,
  Flame,
  Frame,
  Gauge,
  Gem,
  Heart,
  Hotel,
  Hourglass,
  Landmark,
  Laptop,
  LayoutGrid,
  Palette,
  Plane,
  Radar,
  Rocket,
  Sailboat,
  Satellite,
  Server,
  Shield,
  ShieldCheck,
  Ship,
  Shirt,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Watch,
  Zap,
};
const Icon = ({ name, className = "h-4 w-4", style }) => {const C = L[name] || Sparkles; return <C className={className} style={style} aria-hidden="true" />;};
export function EffectChips({ effects, testid }) {
  return (
    <span className="flex flex-wrap gap-1.5" data-testid={testid}>
      {Object.entries(effects || {}).filter(([, v]) => v).map(([k, v]) => {
        const m = LUXURY_EFFECT_META[k];
        if (!m) return null;
        return (
          <span key={k} title={`${m.label}: ${m.fmt(v)}`} className="inline-flex items-center gap-1 rounded-md border border-zinc-700/80 bg-zinc-900/60 px-1.5 py-0.5 text-[11px] font-bold text-zinc-200">
            <Icon name={m.icon} className="h-3 w-3 text-gold" />{m.fmt(v)}
          </span>
        );
      })}
    </span>
  );
}
function LuxTile({ it, onClick, isNext, isNew }) {
  const tierColor = TIER_PALETTE[it.tier] || "#a1a1aa";
  const owned = it.owned_qty > 0;
  return (
    <button
      onClick={() => onClick(it)}
      className={`btn-press relative flex min-h-[112px] flex-col justify-between overflow-hidden rounded-lg border bg-surface p-2.5 text-left transition-colors ${
        it.owned ? "border-kgreen/50 hover:border-kgreen" : isNext ? "border-gold/70 hover:border-gold" : "border-zinc-800/90 hover:border-gold/50"
      }`}
      data-testid={`lux-item-${it.id}`}
    >
      {isNew && <div className="absolute top-1.5 right-1.5 z-20"><Badge dot /></div>}
      <div className="flex items-start justify-between gap-1 w-full">
        <span className="text-[11px] font-bold text-zinc-100 line-clamp-2 leading-tight">{it.name}</span>
        {owned && (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-kgreen shrink-0"> <L.CheckCircle2 className="h-3.5 w-3.5" /> {it.owned_qty > 1 ? `x${fmt(it.owned_qty)}` : ""} </span>
        )}
      </div>
      <div className="my-1.5 flex items-center justify-center w-full"><Icon name={it.icon} className="h-6 w-6" style={{ color: tierColor }} /></div>
      <div className="w-full border-t border-zinc-800/80 pt-1 text-center font-mono text-xs font-bold text-kgreen">{fmt(it.price)}</div>
    </button>
  );
}
export default function LuxuryShop() {
  const { player: p, derived: d, act } = useGamePick("player", "derived", "act");
  const now = useNow();
  const lx = d.luxury;
  const [cat, setCat] = useState("all");
  const [showOwned, setShowOwned] = useState(true);
  const [newIds] = useState(() => new Set(lx?.affordable_new || []));
  const [selectedItem, setSelectedItem] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  useEffect(() => {if (lx && lx.badge > 0) { const t = setTimeout(() => act("lux_seen"), 1200); return () => clearTimeout(t); }}, [lx?.badge]); // eslint-disable-line
  const items = useMemo(() => {if (!lx) return []; return lx.items .filter((i) => !i.limited) .filter((i) => cat === "all" || i.category === cat) .filter((i) => showOwned || !i.owned) .sort((a, b) => a.price - b.price);}, [lx, cat, showOwned]);
  if (!lx) return null;
  const rot = lx.items.filter((i) => lx.rotation.ids.includes(i.id));
  const next = lx.items.find((i) => i.id === lx.next_id);
  const e = lx.effects;
  const handleBuy = () => {
    if (!selectedItem) return;
    act("lux_buy", { id: selectedItem.id }, {
      confirmed: true,
      onResult: (r) => {
        toast.success(`${selectedItem.name} acquired`, { duration: 4000, description: r?.sets?.length ? "Collection set bonus unlocked!" : undefined });
        setSelectedItem(null);
        setIsConfirming(false);
      },
    });
  };
  return (
    <div className="space-y-3" data-testid="luxury-shop">
      <SectionTitle kicker="Clean Cash · Permanent Perks" title="Luxury Assets" />
      <Card accent="gold" className="!p-3" data-testid="lux-summary">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-black uppercase text-gold"><L.Gem className="h-4 w-4" />{lx.owned_count}/{lx.total} Owned</span>
          <span className="text-zinc-300 font-mono">Estate <b className="text-zinc-100">{cedi(lx.estate_value)}</b></span>
        </div>
        <div className="mt-2"><EffectChips effects={e} testid="lux-total-effects" /></div>
        {next && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-200" data-testid="lux-next">
            <L.ArrowUpRight className="h-3.5 w-3.5 text-gold shrink-0" />Next: <b className="truncate text-zinc-100">{next.name}</b> · <span className="text-kgreen font-mono font-bold">{cedi(next.price)}</span>
          </div>
        )}
      </Card>
      <div data-testid="lux-rotation">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
          <span className="flex items-center gap-1.5 text-rose-300"><L.Hourglass className="h-3.5 w-3.5" />Limited Drop</span>
          <span className="font-mono text-zinc-300" data-testid="lux-rotation-timer">{dur(lx.rotation.ends - now)}</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2"> {rot.map((it) => (<LuxTile key={it.id} it={it} onClick={setSelectedItem} isNew={false} />))} </div>
      </div>
      <div className="hide-scrollbar flex w-full max-w-full gap-1.5 overflow-x-auto pb-1" role="tablist">
        {[{ id: "all", name: "All", icon: "LayoutGrid" }, ...lx.categories].map((c) => {
          const n = lx.items.filter((i) => (c.id === "all" || i.category === c.id) && newIds.has(i.id) && i.affordable).length;
          const active = cat === c.id;
          return (
            <button key={c.id} onClick={() => setCat(c.id)} title={c.desc || "All categories"} aria-label={c.name} data-testid={`lux-cat-${c.id}`}
              className={`btn-press relative flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-[11px] font-extrabold uppercase ${active ? "border-gold bg-gold text-ink" : "border-zinc-800 text-zinc-300 bg-surface"}`}>
              <Icon name={c.icon} className="h-3.5 w-3.5" />{active || c.id === "all" ? c.name : ""}
              {n > 0 && <Badge n={n} />}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between px-1">
        <label className="flex items-center gap-1.5 text-[11px] uppercase text-zinc-300 font-semibold cursor-pointer">
          <input type="checkbox" checked={showOwned} onChange={(e) => setShowOwned(e.target.checked)} data-testid="lux-show-owned" />
          Show owned
        </label>
        <span className="text-[11px] text-zinc-400 uppercase font-mono font-bold">{items.length} items</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2" data-testid="lux-list">
        {items.map((it) => (<LuxTile key={it.id} it={it} onClick={setSelectedItem} isNext={it.id === lx.next_id} isNew={newIds.has(it.id) && it.affordable} />))}
      </div>
      <SectionTitle kicker="Own pieces from a set for bonuses" title="Collections" />
      <div className="grid grid-cols-1 gap-2" data-testid="lux-sets">
        {lx.sets.map((st) => (
          <div key={st.id} className="rounded-lg border border-zinc-800/90 bg-surface/60 p-2.5" data-testid={`lux-set-${st.id}`}>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-black uppercase text-zinc-100"><Icon name={st.icon} className="h-4 w-4 text-gold" />{st.name}</span>
              <span className="font-mono text-zinc-300">{st.count}/{st.total}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {st.tiers.map((t) => (
                <span key={t.need} title={t.label} className={`rounded-md border px-1.5 py-0.5 text-[10.5px] font-bold ${st.count >= t.need ? "border-gold/50 bg-gold/10 text-gold" : "border-zinc-700 text-zinc-400"}`}>
                  {t.need}: {t.label}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Dialog open={!!selectedItem} onOpenChange={() => { setSelectedItem(null); setIsConfirming(false); }}>
        <DialogContent>
          {selectedItem && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{isConfirming ? "Confirm Purchase?" : selectedItem.name}</DialogTitle>
                <DialogDescription className="space-y-1" asChild>
                  <div>
                    <div className="flex items-center gap-2">
                       <span className="text-[10px] font-black uppercase px-1 py-0.5 border border-zinc-800 bg-black/40 rounded-[1px] text-gold">{selectedItem.brand || "Syndicate"}</span>
                       <span className="text-zinc-400">Tier {selectedItem.tier} · {LUXURY_TIER_NAMES[selectedItem.tier]}</span>
                    </div>
                    {isConfirming && <div className="text-zinc-300">Buy {selectedItem.name} for {cedi(selectedItem.price)} clean?</div>}
                    {!isConfirming && (<div className="mt-2"> <EffectChips effects={selectedItem.effects} /> </div>)}
                  </div>
                </DialogDescription>
              </DialogHeader>
              {!isConfirming && (
                <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
                  <div className="text-sm font-mono text-zinc-300">Price: <span className="text-kgreen">{cedi(selectedItem.price)} clean</span></div>
                  {selectedItem.owned_qty > 0 && <div className="text-[10px] font-bold text-gold uppercase">Owned: {selectedItem.owned_qty}</div>}
                </div>
              )}
              <DialogFooter>
                <Btn variant="ghost" onClick={() => isConfirming ? setIsConfirming(false) : setSelectedItem(null)}> {isConfirming ? "Back" : "Cancel"} </Btn>
                <Btn variant="green" disabled={!selectedItem.affordable || (selectedItem.owned_qty >= 999999)} onClick={() => isConfirming ? handleBuy() : setIsConfirming(true)} >
                  <div className="flex items-center gap-1"> <L.ShoppingBag className="h-4 w-4" /> <span>{isConfirming ? "Confirm Buy" : selectedItem.owned_qty > 0 ? "Buy Another" : "Buy"}</span> </div>
                </Btn>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
