import React, { useState, useMemo } from "react";
import { toast } from "../../../lib/toastGate";
import CrewTypeIcon from "../../../components/game/CrewTypeIcon";
import { Package, Sparkles, Shirt, HardHat, Layers, Footprints, Crosshair, Target, Sword, Search, CheckCircle2, ArrowRightLeft, X, Store, Shield, Zap, Timer } from "lucide-react";
import { useGamePick } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { dur } from "../../../lib/fmt";
import { Btn, Card, Sheet } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import { holderOf, holderIdOf } from "../../../lib/gear";
import { BM_MAP, TIER_PALETTE } from "../../../data/gameData";
import { STREET_VENDOR_OFFERING_MAP } from "../../../data/streetVendors";
import { RECOVERY_TONIC_RECIPES } from "../../../engine/recoveryTonics";
import { WEAPON_UPGRADE_RECIPES } from "../../../engine/weaponUpgrades";
import { gearItemDefense, gearItemPower } from "../../../engine/gameEngine";
const USABLE_INV_IDS = new Set(["burner", "receipt", "envelope", "donation", "timeskip", "lawyer", "energy", "feast", "radio", "goggles", "scanner", "blueprints", "lockpick", "plates", "okada_key", "spikes", "dog",]);
const SPECIAL_INV_META = {
  timeskip: { name: "1-Hour Time Skip", desc: "Advance active laundering, heist & farm timers by 1 hour", kind: "boost" },
  lawyer: { name: "Syndicate Lawyer", desc: "Cancel active raid, drop 20 Heat & raise 4h Shield", kind: "defence" },
};
const VENDOR_UNIQUE_BY_ID = Object.values(STREET_VENDOR_OFFERING_MAP || {}).reduce((acc, item) => {if (item?.uniqueItemId) acc[item.uniqueItemId] = item; return acc;}, {});
const SLOT_CONFIG = {
  hat: { name: "Hat / Headwear", icon: HardHat, category: "headwear" },
  top: { name: "Top / Outfit", icon: Shirt, category: "outfit" },
  bottom: { name: "Bottom / Pants", icon: Layers, category: "pants" },
  shoes: { name: "Shoes / Boots", icon: Footprints, category: "footwear" },
  primary: { name: "Primary Firearm", icon: Crosshair, category: "weapon" },
  secondary: { name: "Secondary Sidearm", icon: Target, category: "weapon" },
  melee: { name: "Melee Weapon", icon: Sword, category: "weapon" },
};
const CATEGORY_TABS = [
  { id: "all", label: "All Items", icon: Package },
  { id: "supplies", label: "Supplies & Buffs", icon: Zap, highlight: true },
  { id: "design_wear", label: "Design Wear", icon: Sparkles },
  { id: "hat", label: "Hats", icon: HardHat },
  { id: "top", label: "Tops", icon: Shirt },
  { id: "bottom", label: "Bottoms", icon: Layers },
  { id: "shoes", label: "Shoes", icon: Footprints },
  { id: "weapons", label: "Weapons", icon: Crosshair },
];
export default function Inventory({ onClose, onOpenShop, onOpenLocker }) {
  const { player: p, config, act, setTab } = useGamePick("player", "config", "act", "setTab");
  const now = useNow(1000);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [equipModalItem, setEquipModalItem] = useState(null);
  const allInventoryItems = useMemo(() => {
    return (p.gear || [])
      .map((gi) => {
        const def = config?.gear?.find((g) => g.id === gi.id);
        if (!def) return null;
        const isBoutique = gi.source === "boutique" || gi.id.startsWith("b_item_") || Boolean(def.brand);
        const holder = holderOf(p, gi.uid);
        const holderId = holderIdOf(p, gi.uid);
        let equippedSlot = null;
        if (holderId === "boss") {equippedSlot = Object.entries(p.loadout || {}).find(([_, uid]) => uid === gi.uid)?.[0] || null;} else if (holderId) {const crewMember = p.crew.find((c) => c.id === holderId); if (crewMember) {equippedSlot = Object.entries(crewMember.loadout || {}).find(([_, uid]) => uid === gi.uid)?.[0] || null;}}
        return {
          uid: gi.uid,
          id: gi.id,
          lvl: gi.lvl || 0,
          source: gi.source,
          name: def.name,
          slot: def.slot,
          brand: def.brand || null,
          tier: def.tier || 1,
          rarity: def.rarity || "common",
          effects: def.effects || null,
          stat: def.stat || null,
          mod: def.mod || 0,
          power: gearItemPower(def, gi),
          defense: gearItemDefense(def, gi),
          desc: def.desc || "",
          color: def.color || "#d4af37",
          isBoutique,
          holder,
          holderId,
          equippedSlot,
          isEquipped: Boolean(holder),
          forgeMod: gi.forge_mod || null,
        };
      })
      .filter(Boolean);
  }, [p.gear, p.loadout, p.crew, config?.gear]);
  const filteredItems = useMemo(() => {
    return allInventoryItems.filter((item) => {
      if (activeTab === "design_wear") {if (!item.isBoutique) return false;} else if (activeTab === "weapons") {if (!["primary", "secondary", "melee"].includes(item.slot)) return false;} else if (activeTab !== "all") {if (item.slot !== activeTab) return false;}
      if (statusFilter === "equipped" && !item.isEquipped) return false;
      if (statusFilter === "stash" && item.isEquipped) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesBrand = item.brand && item.brand.toLowerCase().includes(q);
        const matchesSlot = item.slot.toLowerCase().includes(q);
        const matchesHolder = item.holder && item.holder.toLowerCase().includes(q);
        if (!matchesName && !matchesBrand && !matchesSlot && !matchesHolder) return false;
      }
      return true;
    });
  }, [allInventoryItems, activeTab, statusFilter, searchQuery]);
  const designWearCount = allInventoryItems.filter((i) => i.isBoutique).length;
  const weaponsCount = allInventoryItems.filter((i) => ["primary", "secondary", "melee"].includes(i.slot)).length;
  const equippedCount = allInventoryItems.filter((i) => i.isEquipped).length;
  const supplyEntries = useMemo(() => {
    const inv = p?.inv || {};
    return Object.entries(inv) .filter(([, count]) => Number(count) > 0)
      .map(([id, count]) => {
        const bm = BM_MAP[id];
        const special = SPECIAL_INV_META[id];
        const vendor = VENDOR_UNIQUE_BY_ID[id];
        const tonic = RECOVERY_TONIC_RECIPES[id];
        const upgradeKit = WEAPON_UPGRADE_RECIPES[id];
        const name = bm?.name || special?.name || vendor?.name || tonic?.name || upgradeKit?.name || id.replace(/_/g, " ");
        const desc = bm?.desc || special?.desc || vendor?.shortDesc || tonic?.effectLabel || upgradeKit?.effectLabel || "Syndicate item in stash";
        const kind = bm?.kind || special?.kind || (vendor ? "keepsake" : tonic ? "tonic" : upgradeKit ? "weapon_kit" : "item");
        const usable = USABLE_INV_IDS.has(id);
        const raidOnly = id === "spikes" || id === "dog";
        const passiveDef = (id === "vest" || id === "cctv") ? (bm?.value || 0) * Number(count) : 0;
        return { id, count: Number(count), name, desc, kind, usable, raidOnly, passiveDef };
      })
      .filter((entry) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (entry.name.toLowerCase().includes(q) || entry.desc.toLowerCase().includes(q) || entry.kind.toLowerCase().includes(q));
      });
  }, [p?.inv, searchQuery]);
  const totalSuppliesCount = useMemo(() => Object.values(p?.inv || {}).reduce((s, n) => s + (Number(n) || 0), 0), [p?.inv]);
  const activeTimedBuffs = useMemo(() => {
    const list = (p?.active_consumable_buffs || []) .filter((b) => Number(b?.expires_at || 0) > now)
      .map((b, i) => ({
        key: `${b.id || "buff"}_${i}`,
        name: b.name || b.item_name || "Active Buff",
        statLabel: b.stat_label || b.category || "Active Boost",
        expiresAt: Number(b.expires_at),
        isNextHeist: b.category === "heist_boost" || b.category === "heist_heat" || b.category === "heist_speed",
      }));
    if (Number(p?.medical_boost_until || 0) > now) {
      list.unshift({key: "medical_boost", name: "Recovery Boost", statLabel: "2x Clinic Recovery & Protection", expiresAt: Number(p.medical_boost_until), isNextHeist: false,});
    }
    if (Number(p?.shield_until || 0) > now) {list.unshift({key: "raid_shield", name: "Compound Shield", statLabel: "Raid Protection Active", expiresAt: Number(p.shield_until), isNextHeist: false,});}
    return list;
  }, [p?.active_consumable_buffs, p?.medical_boost_until, p?.shield_until, now]);
  const handleUseSupply = (entry) => {
    if (entry.raidOnly && !p?.raid) {toast.info("Use Spike Strips or Guard Dog while a rival raid is incoming."); return;}
    act("use_item", { item: entry.id }, {onResult: () => toast.success(`Activated ${entry.name}!`),});
  };
  const handleUnequipItem = (item) => {
    if (!item.holderId) return;
    if (item.holderId === "boss") {act("equip_gear", { target: "boss", slot: item.slot, uid: null }); toast.info(`Unequipped ${item.name} from Boss`);} else {
      const crewMember = p.crew.find((c) => c.id === item.holderId);
      if (crewMember) {
        if (crewMember.merc) {toast.error("Rented mercenary loadout is locked by contract!"); return;}
        act("equip_gear", { target: crewMember.id, slot: item.slot, uid: null });
        toast.info(`Unequipped ${item.name} from ${crewMember.name}`);
      }
    }
  };
  const handleEquipToTarget = (targetId, targetName, item) => {
    const crewMember = p.crew.find((c) => c.id === targetId);
    if (crewMember?.merc) {toast.error("Rented mercenary loadout is locked by contract!"); return;}
    act("equip_gear", { target: targetId, slot: item.slot, uid: item.uid });
    toast.success(`Equipped ${item.name} to ${targetName} (${item.slot.toUpperCase()})`);
    setEquipModalItem(null);
  };
  return (
    <div className="space-y-2.5 pb-6" data-testid="inventory-panel">
      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px] font-mono tabular-nums">
        <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto hide-scrollbar">
          <span className="inline-flex items-center gap-1 text-zinc-200 font-bold shrink-0" title="Total Gear"><Package className="h-3.5 w-3.5 text-zinc-400" />{allInventoryItems.length}</span>
          <span className="inline-flex items-center gap-1 text-gold font-bold shrink-0" title="Design Wear"><Sparkles className="h-3.5 w-3.5" />{designWearCount}</span>
          <span className="inline-flex items-center gap-1 text-rose-300 font-bold shrink-0" title="Weapons"><Crosshair className="h-3.5 w-3.5" />{weaponsCount}</span>
          <span className="inline-flex items-center gap-1 text-kgreen font-bold shrink-0" title="Equipped"><CheckCircle2 className="h-3.5 w-3.5" />{equippedCount}</span>
          <span className="inline-flex items-center gap-1 text-sky-300 font-bold shrink-0" title="Supplies"><Zap className="h-3.5 w-3.5" />{totalSuppliesCount}</span>
        </div>
        <button
          type="button"
          onClick={() => (onOpenShop ? onOpenShop() : setTab("market"))}
          title="Boutique & Shop"
          aria-label="Boutique & Shop"
          className="btn-press inline-flex h-7 shrink-0 items-center gap-1 rounded-[5px] border border-gold/50 bg-gold/15 px-2 text-[10px] font-bold uppercase text-gold hover:bg-gold hover:text-[#0E1117]"
        >
          <Store className="h-3 w-3" />
          <span className="hidden sm:inline">Shop</span>
        </button>
      </div>
      {activeTimedBuffs.length > 0 && (
        <div className="rounded-[6px] border border-sky-500/35 bg-sky-950/20 px-2.5 py-1.5 space-y-1" data-testid="inventory-active-buffs">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeTimedBuffs.map((b) => (
              <span key={b.key} title={`${b.name}: ${b.statLabel}`} className="inline-flex items-center gap-1 rounded-[5px] border border-sky-500/30 bg-surface px-2 py-0.5 text-[10px] font-mono text-zinc-200 tabular-nums">
                <Timer className="h-2.5 w-2.5 text-sky-400" />
                <b className="truncate max-w-[110px]">{b.name}</b>
                <span className="text-gold">{b.isNextHeist ? "Next" : dur(Math.max(0, b.expiresAt - now))}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
        {CATEGORY_TABS.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              title={tab.label}
              aria-label={tab.label}
              className={`btn-press inline-flex items-center gap-1 px-2 py-1.5 rounded-[5px] text-[10px] font-bold uppercase tracking-wider shrink-0 border transition-colors ${
                active
                  ? "border-gold/70 bg-gold text-[#0E1117]"
                  : tab.highlight
                    ? "border-gold/30 bg-gold/10 text-gold hover:border-gold/60"
                    : "border-zinc-800 bg-surface text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
              data-testid={`inventory-tab-${tab.id}`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 w-full bg-zinc-950/70 border border-zinc-800 rounded-[6px] pl-8 pr-7 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-gold/60"
          />
          {searchQuery && (<button type="button" onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-100"><X className="h-3 w-3" /></button>)}
        </div>
        <div className="inline-flex h-8 items-center rounded-[6px] border border-zinc-800 bg-zinc-950/80 p-0.5 shrink-0">
          {[["all", "All"], ["stash", "Free"], ["equipped", "On"]].map(([st, lbl]) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn-press h-full px-2 rounded-[4px] text-[10px] font-bold uppercase transition-colors ${
                statusFilter === st ? "bg-gold text-[#0E1117]" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>
      {(activeTab === "supplies" || (activeTab === "all" && supplyEntries.length > 0)) && (
        <div className="space-y-1.5" data-testid="inventory-supplies-section">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-gold">
            <span className="flex items-center gap-1"><Zap className="h-3 w-3" />Supplies ({supplyEntries.length})</span>
            <button
              type="button"
              onClick={() => {sessionStorage.setItem("uw_market_sub", "black_market"); setTab("market");}}
              className="text-gold hover:underline"
            >
              Market →
            </button>
          </div>
          {supplyEntries.length === 0 ? (
            <div className="p-4 text-center border border-dashed border-zinc-800 rounded-[6px] bg-surface text-xs text-zinc-500">
              No tactical supplies
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
              {supplyEntries.map((entry) => {
                const blockedByNoRaid = entry.raidOnly && !p?.raid;
                return (
                  <div key={entry.id} className="rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-2 flex items-center justify-between gap-2" data-testid={`supply-card-${entry.id}`}>
                    <div className="min-w-0 flex-1 flex items-center gap-1.5">
                      <span className="text-xs font-bold text-zinc-100 truncate">{entry.name}</span>
                      <span className="font-mono text-[10px] font-bold text-gold shrink-0">×{entry.count}</span>
                    </div>
                    <div className="shrink-0">
                      {entry.usable ? (
                        <button
                          type="button"
                          disabled={blockedByNoRaid}
                          onClick={() => handleUseSupply(entry)}
                          data-testid={`use-supply-btn-${entry.id}`}
                          className={`btn-press px-2.5 py-1 rounded-[5px] border text-[10px] font-bold uppercase ${
                            blockedByNoRaid ? "border-zinc-800 bg-zinc-900 text-zinc-500 cursor-not-allowed opacity-60" : "border-gold/60 bg-gold text-[#0E1117]"
                          }`}
                        >
                          {blockedByNoRaid ? "Raid" : "Use"}
                        </button>
                      ) : entry.passiveDef > 0 ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-kgreen"><Shield className="h-3 w-3" />+{entry.passiveDef}</span>
                      ) : (
                        <span className="font-mono text-[10px] text-zinc-500">Owned</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {activeTab !== "supplies" && (filteredItems.length === 0 ? (
        <div className="p-6 text-center border-2 border-dashed border-[#16181D]/55 rounded-[6px] bg-surface shadow-[2px_2px_0_#16181D]">
          <Package className="h-7 w-7 text-zinc-400 mx-auto mb-2" />
          <h4 className="font-display text-sm font-black uppercase text-zinc-200">No items found</h4>
          <p className="mt-1 text-[11px] text-zinc-400">Visit the Market or Boutique to acquire weapons, armor, and designer fits.</p>
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab("all");
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className="btn-press rounded-[4px] border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-gold/15 px-3 py-1 text-xs font-black uppercase text-[#9A4B06] dark:text-gold shadow-[2px_2px_0_#16181D]"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5" data-testid="inventory-grid">
          {filteredItems.map((item) => {
            const slotMeta = SLOT_CONFIG[item.slot] || { name: item.slot, icon: Package };
            const SlotIcon = slotMeta.icon;
            const tierColor = TIER_PALETTE[item.tier] || TIER_PALETTE[1];
            return (
              <Card key={item.uid} accent={item.isBoutique ? "gold" : item.isEquipped ? "green" : "none"} className="p-3 relative flex flex-col justify-between" data-testid={`inventory-card-${item.uid}`} >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-zinc-700 bg-surface2 relative" style={{ borderColor: tierColor }} >
                        <SlotIcon className="h-5 w-5" style={{ color: tierColor }} />
                        {item.lvl > 0 && (<span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-gold text-black text-[9px] font-black flex items-center justify-center"> +{item.lvl} </span>)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display text-sm font-bold text-zinc-100 truncate">{item.name}</span>
                          {item.isBoutique && (
                            <span className="flex items-center gap-0.5 text-[8px] font-black uppercase text-gold bg-gold/15 border border-gold/40 px-1 py-0.2 rounded leading-tight">
                              <Sparkles className="h-2.5 w-2.5" /> Design Wear
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-0.5 font-mono">
                          {item.brand && <span className="text-gold font-bold">{item.brand}</span>}
                          <span className="uppercase text-zinc-500 font-bold">Tier {item.tier}</span>
                          <span className="text-zinc-600">·</span>
                          <span className="uppercase text-zinc-400 font-semibold">{slotMeta.name}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums">
                    {item.power > 0 && (<span className="rounded bg-rose-950/40 border border-rose-900/60 px-1.5 py-0.5 text-rose-300 font-bold"> +{item.power} Power </span>)}
                    {item.defense > 0 && (<span className="rounded bg-sky-950/45 border border-sky-800/60 px-1.5 py-0.5 text-sky-300 font-bold"> +{item.defense} Defense </span>)}
                    {item.effects &&
                      Object.entries(item.effects).map(([k, v]) => (
                        <span key={k} className="rounded bg-emerald-950/40 border border-emerald-800/60 px-1.5 py-0.5 text-emerald-300 font-bold">+{v} {k.toUpperCase()}</span>
                      ))}
                    {item.stat && item.mod > 0 && (<span className="rounded bg-emerald-950/40 border border-emerald-800/60 px-1.5 py-0.5 text-emerald-300 font-bold"> +{item.mod} {item.stat.toUpperCase()} </span>)}
                    {item.forgeMod && (
                      <span className="rounded bg-amber-950/45 border border-amber-600/60 px-1.5 py-0.5 text-amber-300 font-bold">
                        Forge: {item.forgeMod.shortName} (+{item.forgeMod.bonusPower} PWR)
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between gap-2">
                  <div className="text-[10px] font-mono">
                    {item.holder ? (
                      <div className="flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        <span>Equipped on: <strong className="text-zinc-200">{item.holder}</strong> ({item.slot.toUpperCase()})</span>
                      </div>
                    ) : (
                      <span className="text-zinc-500 italic">Unassigned in stash</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.holder && (
                      <button
                        type="button"
                        onClick={() => handleUnequipItem(item)}
                        className="btn-press px-2 py-1 rounded text-[10px] font-bold text-rose-400 hover:text-rose-300 border border-rose-900/60 bg-rose-950/30"
                      >
                        Unequip
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEquipModalItem(item)}
                      className={`btn-press flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                        item.isBoutique ? "bg-gold text-black hover:bg-amber-300 font-black shadow-sm" : "bg-zinc-800 text-zinc-100 border border-zinc-700 hover:border-gold hover:text-gold"
                      }`}
                      data-testid={`inventory-equip-btn-${item.uid}`}
                    >
                      <ArrowRightLeft className="h-3 w-3" />
                      <span>{item.holder ? "Swap Crew" : "Equip to Crew"}</span>
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ))}
      {equipModalItem && (
        <Sheet open onClose={() => setEquipModalItem(null)} testid="equip-to-crew-sheet" >
          <div className="space-y-4">
            <div className="border-b border-zinc-800 pb-3">
              <div className="text-[10px] font-black uppercase tracking-wider text-gold flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /><span>Equip Item to Loadout</span></div>
              <h3 className="font-display text-xl uppercase font-bold text-zinc-100 mt-1">{equipModalItem.name}</h3>
              <div className="flex items-center gap-2 mt-1 text-xs text-zinc-400 font-mono">
                <span className="text-gold font-bold">Category: {SLOT_CONFIG[equipModalItem.slot]?.name || equipModalItem.slot}</span>
                <span>·</span>
                <span className="text-zinc-500 uppercase">Loadout Slot: [{equipModalItem.slot}]</span>
              </div>
            </div>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {(() => {
                const currentEquippedUid = p.loadout?.[equipModalItem.slot];
                const currentEquippedDef = currentEquippedUid ? config?.gear?.find((g) => g.id === p.gear.find((gi) => gi.uid === currentEquippedUid)?.id) : null;
                const isCurrentlyEquipped = currentEquippedUid === equipModalItem.uid;
                return (
                  <div className={`flex items-center justify-between p-2.5 rounded border transition-all ${isCurrentlyEquipped ? "border-gold bg-gold/10" : "border-zinc-800 bg-surface/70 hover:border-zinc-700"}`} >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Portrait boss player={p} config={config} gender={p.avatar?.gender} size={36} className="rounded border border-zinc-700" />
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-zinc-100 flex items-center gap-1.5">
                          <span>{p.name}</span>
                          <span className="text-[9px] font-black uppercase text-gold bg-gold/15 px-1 py-0.2 rounded">Boss</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono">
                          Current {equipModalItem.slot}:{" "}
                          <span className={currentEquippedDef ? "text-zinc-200" : "text-zinc-600 italic"}>{currentEquippedDef ? currentEquippedDef.name : "Empty"}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      {isCurrentlyEquipped ? (
                        <span className="text-[10px] font-bold text-gold flex items-center gap-1 font-mono uppercase"><CheckCircle2 className="h-3.5 w-3.5" /> Equipped</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEquipToTarget("boss", "Boss", equipModalItem)}
                          className="btn-press px-3 py-1.5 rounded text-xs font-bold uppercase bg-gold text-black hover:bg-amber-300 transition-colors"
                        >
                          Equip
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
              {p.crew .filter((c) => !c.merc)
                .map((crew) => {
                  const currentEquippedUid = crew.loadout?.[equipModalItem.slot];
                  const currentEquippedDef = currentEquippedUid ? config?.gear?.find((g) => g.id === p.gear.find((gi) => gi.uid === currentEquippedUid)?.id) : null;
                  const isCurrentlyEquipped = currentEquippedUid === equipModalItem.uid;
                  return (
                    <div
                      key={crew.id}
                      className={`flex items-center justify-between p-2.5 rounded border transition-all ${isCurrentlyEquipped ? "border-gold bg-gold/10" : "border-zinc-800 bg-surface/70 hover:border-zinc-700"}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Portrait crew={crew} player={p} config={config} gender={crew.look?.gender || crew.gender} size={36} className="rounded border border-zinc-700" />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-zinc-100 flex items-center gap-1.5">
                            <span className="truncate">{crew.name}</span>
                            <CrewTypeIcon role={crew.arch} size="xs" />
                            <span className="text-[9px] font-mono text-zinc-500 uppercase font-semibold">L{crew.lvl}</span>
                          </div>
                          <div className="text-[10px] text-zinc-400 font-mono">
                            Current {equipModalItem.slot}:{" "}
                            <span className={currentEquippedDef ? "text-zinc-200" : "text-zinc-600 italic"}>{currentEquippedDef ? currentEquippedDef.name : "Empty"}</span>
                          </div>
                        </div>
                      </div>
                      <div>
                        {isCurrentlyEquipped ? (
                          <span className="text-[10px] font-bold text-gold flex items-center gap-1 font-mono uppercase"><CheckCircle2 className="h-3.5 w-3.5" /> Equipped</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEquipToTarget(crew.id, crew.name, equipModalItem)}
                            className="btn-press px-3 py-1.5 rounded text-xs font-bold uppercase bg-zinc-100 text-zinc-950 hover:bg-gold hover:text-black transition-colors"
                          >
                            Equip
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </Sheet>
      )}
    </div>
  );
}
