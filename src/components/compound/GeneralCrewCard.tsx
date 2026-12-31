import { useState } from "react";
import {
  Brain,
  Car,
  Crosshair,
  Crown,
  Flame,
  Footprints,
  Glasses,
  HardHat,
  HeartPulse,
  Layers,
  Lock,
  Scan,
  Shield,
  Shirt,
  Sword,
  Swords,
  Target,
  TrendingUp,
} from "lucide-react";
import { TIER_PALETTE } from "../../data/gameData";
import { dur } from "../../lib/fmt";
import { Portrait } from "../game/v9";
import type { SyncedRivalGeneralProfile } from "./rivalBaseData";

const STAT_SLOTS = [
  { key: "muscle", label: "MUS", name: "Muscle", icon: Swords },
  { key: "wheels", label: "WHL", name: "Wheels", icon: Car },
  { key: "brains", label: "BRN", name: "Brains", icon: Brain },
  { key: "stealth", label: "STL", name: "Stealth", icon: Glasses },
] as const;

const GEAR_SLOTS = [
  { id: "primary", name: "Primary", icon: Crosshair },
  { id: "secondary", name: "Secondary", icon: Target },
  { id: "melee", name: "Melee", icon: Sword },
  { id: "hat", name: "Hat", icon: HardHat },
  { id: "top", name: "Top", icon: Shirt },
  { id: "bottom", name: "Bottom", icon: Layers },
  { id: "shoes", name: "Shoes", icon: Footprints },
] as const;

export interface GeneralCrewCardProps {
  gen: SyncedRivalGeneralProfile;
  accentColor: string;
  locLabel: string;
  isWalking: boolean;
  isSelected: boolean;
  currentHp: number;
  maxHp?: number;
  cd: number;
  disabled?: boolean;
  remainingStrikes: number;
  maxStrikes: number;
  bossLocked?: boolean;
  bossLockLabel?: string;
  onLocate: () => void;
  onFollow: () => void;
  onPrepStrike: () => void;
}

export default function GeneralCrewCard({
  gen,
  accentColor,
  locLabel,
  isWalking,
  isSelected,
  currentHp,
  maxHp = 330,
  cd,
  disabled,
  remainingStrikes,
  maxStrikes,
  bossLocked = false,
  bossLockLabel,
  onLocate,
  onFollow,
  onPrepStrike,
}: GeneralCrewCardProps) {
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const stats = gen.stats;
  const inspectedItem = selectedSlot && gen.loadout ? (gen.loadout as Record<string, any>)[selectedSlot] : null;
  const inspectedMeta = selectedSlot ? GEAR_SLOTS.find((s) => s.id === selectedSlot) : null;
  const equippedCount = gen.loadout ? Object.values(gen.loadout).filter(Boolean).length : 0;

  return (
    <div
      data-testid={`rival-general-card-${gen.id}`}
      className={`rounded-[6px] border p-3 transition-colors ${
        isSelected
          ? "border-[#C5A059] bg-[#181E2B]"
          : "border-[#2A3240] bg-[#121620] hover:border-[#3A4558]"
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <div className="relative shrink-0">
            <Portrait
              look={gen.look}
              gender={gen.gender}
              size={44}
              className="!rounded-[4px] !border-rose-500/75 !bg-[#0E131B]"
            />
            {gen.isBoss ? (
              <span
                className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-[3px] border border-[#0B0F17] bg-[#F5A623] text-[#11141B]"
                title="Syndicate Boss"
              >
                <Crown className="h-2.5 w-2.5" strokeWidth={2.75} />
              </span>
            ) : (
              <span className="absolute -bottom-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-[3px] border border-[#0B0F17] bg-rose-500 px-0.5 font-mono text-[8.5px] font-black text-white tabular-nums">
                T{stats.tierNumber}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-display text-[13px] font-black uppercase tracking-tight text-white truncate">
                {gen.name}
              </span>
              <span className="font-mono text-[10px] font-bold uppercase text-zinc-400 tabular-nums">
                #{gen.rankNumber}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span
                className="rounded-[3px] px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase"
                style={{
                  backgroundColor: `${accentColor}26`,
                  color: gen.isBoss ? "#FDE047" : "#FDA4AF",
                  border: `1px solid ${accentColor}66`,
                }}
              >
                {gen.rank}
              </span>
              {(gen.combatPowerBonus || 0) > 0 && (
                <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-bold text-rose-300 tabular-nums">
                  <TrendingUp className="h-2.5 w-2.5 shrink-0" />+{gen.combatPowerBonus}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 h-5 px-2 rounded-[3px] border font-mono text-[9px] font-bold uppercase ${
              isWalking
                ? "border-amber-500/50 bg-amber-950/35 text-amber-300"
                : "border-zinc-700 bg-zinc-900 text-zinc-300"
            }`}
            title={locLabel}
          >
            <span className="truncate max-w-[82px]">{locLabel}</span>
          </span>
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tabular-nums">
            <span className="inline-flex items-center gap-0.5 text-[#F5A623]" title={`ATK ${stats.atk}`}>
              <Flame className="h-3 w-3 shrink-0" />
              <span>{stats.atk}</span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-sky-300" title={`DEF ${stats.def}`}>
              <Shield className="h-3 w-3 shrink-0" />
              <span>{stats.def}</span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-zinc-300" title={`${equippedCount}/7`}>
              <Crosshair className="h-3 w-3 shrink-0 text-zinc-500" />
              <span>{equippedCount}/7</span>
            </span>
          </div>
        </div>
      </div>

      {currentHp <= 0 && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-[4px] border border-rose-500/60 bg-rose-950/35 px-2.5 py-1 font-mono text-[9.5px] text-rose-200 tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase">
            <HeartPulse className="h-3 w-3 text-rose-400 shrink-0" />
            <span>DEAD</span>
          </span>
          <span className="font-black text-rose-300 shrink-0">0/{maxHp}</span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-1.5 mt-2 pt-2 border-t border-zinc-800/80">
        {STAT_SLOTS.map(({ key, label, name, icon: Icon }) => {
          const val = stats[key];
          return (
            <div
              key={key}
              title={`${name} (${label}): ${val}`}
              className="w-full flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-[4px] border border-zinc-800 bg-zinc-900"
            >
              <Icon className="h-3 w-3 text-[#C5A059]/90 shrink-0" />
              <span className="font-mono text-xs font-black tabular-nums text-zinc-100">{val}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-2 pt-2 border-t border-zinc-800/80 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setSelectedSlot((prev) => (prev ? null : "primary"))}
          title="Inspect Equipped Gear"
          className="btn-press flex items-center justify-center h-8 w-8 rounded-[4px] border border-[#C5A059]/45 bg-[#1F1B13] text-[#C5A059] shrink-0"
        >
          <Crosshair className="h-3.5 w-3.5" />
        </button>
        <div className="grid grid-cols-7 gap-1 flex-1">
          {GEAR_SLOTS.map((slot) => {
            const item = gen.loadout ? (gen.loadout as Record<string, any>)[slot.id] : null;
            const tierColor = item ? TIER_PALETTE[Number(item.tier) || 1] || TIER_PALETTE[1] : "#71717a";
            const isSlotActive = selectedSlot === slot.id;
            const SlotIcon = slot.icon;
            return (
              <button
                key={slot.id}
                type="button"
                title={item ? `${slot.name}: ${item.name}` : `${slot.name}: Empty`}
                onClick={() => setSelectedSlot((prev) => (prev === slot.id ? null : slot.id))}
                className={`btn-press flex items-center justify-center h-8 rounded-[4px] border transition-colors cursor-pointer ${
                  isSlotActive
                    ? "border-[#F5A623] bg-[#211C13]"
                    : item
                      ? "border-zinc-700 bg-[#171C28] hover:border-[#C5A059]"
                      : "border-dashed border-zinc-800 bg-[#0D1018] text-zinc-600"
                }`}
              >
                <SlotIcon className="h-3.5 w-3.5 shrink-0" style={item ? { color: tierColor } : undefined} />
              </button>
            );
          })}
        </div>
      </div>

      {selectedSlot && inspectedMeta && (
        <div className="mt-1.5 flex items-center justify-between gap-2 rounded-[4px] border border-zinc-800 bg-[#0C1018] px-2.5 py-1.5 font-mono text-[10px]">
          <span className="text-zinc-300 truncate">
            <b className="uppercase text-zinc-500 mr-1.5">{inspectedMeta.name}</b>
            <span className="text-white font-bold">{inspectedItem ? inspectedItem.name : "Empty"}</span>
          </span>
          {inspectedItem && (
            <span className="flex items-center gap-2 shrink-0 tabular-nums">
              {inspectedItem.power ? (
                <span className="text-[#F5A623] font-bold">+{inspectedItem.power} PWR</span>
              ) : null}
              {inspectedItem.stat && inspectedItem.mod ? (
                <span className="text-emerald-300 font-bold uppercase">
                  +{inspectedItem.mod} {String(inspectedItem.stat).slice(0, 3)}
                </span>
              ) : null}
            </span>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center gap-1.5 border-t border-zinc-800/80 pt-2">
        <button
          type="button"
          onClick={onLocate}
          title="Locate"
          aria-label="Locate"
          className="btn-press flex h-7 w-9 shrink-0 items-center justify-center rounded-[4px] border border-zinc-700 bg-[#1A2233] text-zinc-200 hover:border-[#C5A059] hover:text-amber-200"
        >
          <Scan className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onFollow}
          title="Follow"
          aria-label="Follow"
          className="btn-press flex h-7 w-9 shrink-0 items-center justify-center rounded-[4px] border border-rose-500/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
        >
          <Crosshair className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={disabled || currentHp <= 0 || (Boolean(gen.isBoss) && bossLocked)}
          onClick={onPrepStrike}
          title={gen.isBoss && bossLocked ? bossLockLabel || "Defeat required officers to unlock Boss" : "Strike"}
          data-testid={`rival-general-prep-strike-${gen.id}`}
          className="btn-press flex-1 flex h-7 items-center justify-center gap-1 rounded-[4px] border border-[#F5A623]/55 bg-[#F5A623]/15 font-mono text-[10px] font-bold uppercase text-amber-200 hover:bg-[#F5A623]/25 disabled:opacity-45"
        >
          {gen.isBoss && bossLocked ? <Lock className="h-3 w-3" /> : <Swords className="h-3 w-3" />}
          <span className="tabular-nums">{currentHp <= 0 ? "0 HP" : gen.isBoss && bossLocked ? "LOCK" : cd > 0 ? dur(cd) : `${remainingStrikes}/${maxStrikes}`}</span>
        </button>
      </div>
    </div>
  );
}
