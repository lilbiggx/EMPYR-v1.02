import { useState } from "react";
import {
  Brain,
  Car,
  Crosshair,
  Flame,
  Footprints,
  Glasses,
  HardHat,
  HeartPulse,
  Layers,
  Shield,
  Shirt,
  Sparkles,
  Sword,
  Swords,
  Target,
} from "lucide-react";
import { TIER_PALETTE } from "../../data/gameData";
import type { EnemyLoadoutSlot, EnemyProfile } from "../../lib/enemyLoadout";

const STAT_META = [
  { key: "muscle", label: "MUS", icon: Swords, cls: "text-rose-300" },
  { key: "wheels", label: "WHL", icon: Car, cls: "text-amber-300" },
  { key: "brains", label: "BRN", icon: Brain, cls: "text-sky-300" },
  { key: "stealth", label: "STL", icon: Glasses, cls: "text-emerald-300" },
] as const;

const SLOT_META: Array<{ id: EnemyLoadoutSlot; label: string; icon: typeof Crosshair }> = [
  { id: "primary", label: "Primary", icon: Crosshair },
  { id: "secondary", label: "Sidearm", icon: Target },
  { id: "melee", label: "Melee", icon: Sword },
  { id: "hat", label: "Hat", icon: HardHat },
  { id: "top", label: "Top", icon: Shirt },
  { id: "bottom", label: "Bottom", icon: Layers },
  { id: "shoes", label: "Shoes", icon: Footprints },
];

const ARCH_BADGE: Record<string, { label: string; icon: typeof Swords; cls: string }> = {
  enforcer: { label: "Enforcer", icon: Swords, cls: "border-rose-500/45 bg-rose-950/35 text-rose-300" },
  driver: { label: "Driver", icon: Car, cls: "border-amber-500/45 bg-amber-950/35 text-amber-300" },
  hacker: { label: "Hacker", icon: Brain, cls: "border-sky-500/45 bg-sky-950/35 text-sky-300" },
  infiltrator: { label: "Infiltrator", icon: Glasses, cls: "border-emerald-500/45 bg-emerald-950/35 text-emerald-300" },
};

export interface EnemyCrewStripProps {
  profile: EnemyProfile;
  compact?: boolean;
  showHeader?: boolean;
  className?: string;
  testId?: string;
}

export default function EnemyCrewStrip({
  profile,
  compact = false,
  showHeader = true,
  className = "",
  testId,
}: EnemyCrewStripProps) {
  const [activeSlot, setActiveSlot] = useState<EnemyLoadoutSlot | null>(null);
  const arch = ARCH_BADGE[profile.archetype] || ARCH_BADGE.enforcer;
  const ArchIcon = arch.icon;
  const inspected = activeSlot ? profile.loadout?.[activeSlot] : null;
  const inspectedMeta = activeSlot ? SLOT_META.find((s) => s.id === activeSlot) : null;
  const equippedCount = SLOT_META.filter((s) => Boolean(profile.loadout?.[s.id])).length;

  return (
    <div
      data-testid={testId || `enemy-crew-strip-${profile.id}`}
      className={`rounded-[5px] border border-zinc-800/90 bg-zinc-950/75 ${compact ? "p-2 space-y-1.5" : "p-2.5 space-y-2"} ${className}`}
    >
      {showHeader && (
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`inline-flex items-center gap-1 h-4.5 px-1.5 rounded-[3px] border text-[9px] font-bold uppercase shrink-0 ${arch.cls}`}>
              <ArchIcon className="h-2.5 w-2.5 shrink-0" />
              <span>{arch.label}</span>
            </span>
            <span className="rounded-[3px] border border-zinc-700 bg-zinc-900 px-1 py-0.5 text-[9px] font-black text-gold shrink-0">
              L{profile.level}
            </span>
            <span className="truncate font-sans text-[10.5px] font-bold text-zinc-200">
              {profile.name}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 font-bold">
            <span className="inline-flex items-center gap-0.5 text-gold" title={`Attack ${profile.attack}`}>
              <Flame className="h-3 w-3 shrink-0" />
              <span>{profile.attack}</span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-sky-300" title={`Defense ${profile.defense}`}>
              <Shield className="h-3 w-3 shrink-0" />
              <span>{profile.defense}</span>
            </span>
            {!compact && (
              <span className="inline-flex items-center gap-0.5 text-rose-300" title={`Max HP ${profile.maxHp}`}>
                <HeartPulse className="h-3 w-3 shrink-0" />
                <span>{profile.maxHp}</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* 4-Stat Crew Grid matching Player CrewCard */}
      <div className="grid grid-cols-4 gap-1">
        {STAT_META.map(({ key, label, icon: Icon, cls }) => {
          const base = profile.baseStats?.[key] ?? profile.stats?.[key] ?? 1;
          const mod = profile.statMods?.[key] ?? 0;
          const eff = profile.stats?.[key] ?? base;
          return (
            <div
              key={key}
              title={`${label}: ${eff} effective (Base ${base}${mod > 0 ? ` +${mod}` : mod < 0 ? ` ${mod}` : ""})`}
              className="flex items-center justify-center gap-1 rounded-[4px] border border-zinc-800 bg-zinc-900/90 px-1 py-1 font-mono text-[10.5px] font-black tabular-nums"
            >
              <Icon className={`h-2.5 w-2.5 shrink-0 ${cls}`} />
              <span className="text-zinc-100">{base}</span>
              {mod !== 0 && (
                <span className={`text-[9px] ${mod > 0 ? "text-gold" : "text-rose-400"}`}>
                  {mod > 0 ? `+${mod}` : mod}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Traits + 7-Slot Interactive Loadout Row */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="grid grid-cols-7 gap-1 flex-1">
          {SLOT_META.map(({ id, label, icon: Icon }) => {
            const item = profile.loadout?.[id];
            const isSelected = activeSlot === id;
            const tierMeta = item?.tier ? (TIER_PALETTE as Record<number, { hex?: string }>)[item.tier] : null;
            const rarityBorder =
              item?.rarity === "legendary"
                ? "border-amber-400/65 bg-amber-950/30 text-amber-200"
                : item?.rarity === "rare"
                ? "border-sky-400/55 bg-sky-950/30 text-sky-200"
                : item
                ? "border-zinc-700 bg-zinc-900 text-zinc-200"
                : "border-zinc-800/70 bg-zinc-950 text-zinc-600";
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSlot((prev) => (prev === id ? null : id))}
                title={item ? `${label}: ${item.name} (T${item.tier || 1})` : `${label}: Empty`}
                className={`btn-press flex h-6 items-center justify-center rounded-[4px] border transition-colors ${
                  isSelected ? "border-gold bg-gold/15 text-gold" : rarityBorder
                }`}
                style={
                  !isSelected && tierMeta?.hex && item?.rarity === "legendary"
                    ? { borderColor: `${tierMeta.hex}99` }
                    : undefined
                }
              >
                <Icon className="h-3 w-3 shrink-0" />
              </button>
            );
          })}
        </div>
        {!compact && (
          <span className="font-mono text-[9.5px] font-bold text-zinc-400 tabular-nums shrink-0">
            {equippedCount}/7
          </span>
        )}
      </div>

      {/* Trait badges (detailed mode) */}
      {!compact && profile.combatTraits?.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {profile.combatTraits.map((tr) => (
            <span
              key={tr.id}
              title={tr.summary}
              className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                tr.kind === "strength"
                  ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300"
                  : "border-rose-500/40 bg-rose-950/30 text-rose-300"
              }`}
            >
              <Sparkles className="h-2.5 w-2.5 shrink-0" />
              <span>{tr.name}</span>
              <span className="text-zinc-400">{tr.summary}</span>
            </span>
          ))}
        </div>
      )}

      {/* Selected Gear Slot Inspector */}
      {activeSlot && inspected && (
        <div className="flex items-center justify-between gap-2 rounded-[4px] border border-gold/45 bg-zinc-900 px-2 py-1 text-[10px] font-mono tabular-nums">
          <div className="min-w-0 truncate">
            <span className="text-zinc-400 uppercase mr-1">{inspectedMeta?.label}:</span>
            <b className="text-zinc-100">{inspected.name}</b>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-[9.5px]">
            {inspected.tier && <span className="text-amber-300 font-bold">T{inspected.tier}</span>}
            {inspected.power ? <span className="text-gold font-bold">+{inspected.power} POW</span> : null}
            {inspected.stat && inspected.mod ? (
              <span className="text-emerald-300 font-bold">
                +{inspected.mod} {String(inspected.stat).slice(0, 3).toUpperCase()}
              </span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
