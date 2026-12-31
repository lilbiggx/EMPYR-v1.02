import { Suspense, useState } from "react";
import { toast } from "../../../lib/toastGate";
import { HardHat, Shirt, Layers, Footprints, Sword, Crosshair, Target, Plus, Coins, Package, ZoomIn, ZoomOut, RotateCw } from "lucide-react";
import { useGamePick, useGame } from "../../../store/game";
import { useWorldStore } from "../../../stores/useWorldStore";
import { TIER_PALETTE } from "../../../data/gameData";
import { cedi } from "../../../lib/fmt";
import { resolveGear, holderOf, moodOf, MOOD_LABEL } from "../../../lib/gear";
import { gearItemDefense, gearItemPower, loadoutDefense, loadoutPower } from "../../../engine/gameEngine";
import { Btn, Card, SectionTitle, Chip, Sheet } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import CrewTypeIcon from "../../../components/game/CrewTypeIcon";
import Inventory from "./Inventory";
import Character3D from "../../../components/three/BlockyCharacter";
const RARITY = { common: "text-zinc-300", rare: "text-sky-300", legendary: "text-gold" };
const SLOT_LABEL = { hat: "Hat", top: "Top", bottom: "Bottom", shoes: "Shoes", melee: "Melee", primary: "Primary", secondary: "Secondary" };
const AV_LABEL = { gender: "Gender", skin: "Skin", hair: "Hair", hair_color: "Hair colour", build: "Body type", height: "Height", face: "Face shape", nose: "Nose", brows: "Eyebrows", ears: "Ears", marks: "Face marks", glasses: "Glasses", beard: "Beard" };
const SLOT_ICON = { hat: HardHat, top: Shirt, bottom: Layers, shoes: Footprints, melee: Sword, primary: Crosshair, secondary: Target };
const RARITY_BORDER = { common: "border-zinc-600", rare: "border-sky-400", legendary: "border-gold" };
function Builder({ onFieldChange }) {
  const { player: p, config, act } = useGamePick("player", "config", "act");
  const [group, setGroup] = useState("all");
  const GROUP_KEYS = {all: null, look: ["gender", "skin", "hair", "hair_color", "glasses", "beard"], face: ["face", "brows", "nose", "ears", "marks"], body: ["build", "height"],};
  const set = (k, v) => {act("set_avatar", { ...p.avatar, [k]: v }, { optimistic: (pl) => { pl.avatar = { ...pl.avatar, [k]: v }; } }); onFieldChange?.(k, v);};
  const allowed = GROUP_KEYS[group];
  return (
    <div className="grid grid-cols-1 gap-3.5" data-testid="character-builder">
      <div className="grid grid-cols-4 gap-1 rounded-lg border border-zinc-800 bg-ink p-1">
        {[["all", "All"], ["look", "Look"], ["face", "Face"], ["body", "Body"]].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {setGroup(id); if (id === "face") onFieldChange?.("_zoom", "face"); else if (id === "body") onFieldChange?.("_zoom", "full");}}
            className={`btn-press min-h-[40px] rounded-md text-[11px] font-extrabold uppercase ${group === id ? "bg-gold text-ink" : "text-zinc-400 hover:text-zinc-200"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {Object.entries(config.avatar_options) .filter(([k]) => !(k === "beard" && p.avatar.gender === "female")) .filter(([k]) => !allowed || allowed.includes(k))
        .map(([k, opts]) => (
        <div key={k} className="rounded-lg border border-zinc-800/80 bg-surface p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gold">{AV_LABEL[k]}</span>
            {!String(p.avatar[k] || "").startsWith("#") && (<span className="text-[10px] font-bold uppercase text-zinc-400"> {String(p.avatar[k] || "").replace(/_/g, " ")} </span>)}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {opts.map((o) => {
              const on = p.avatar[k] === o;
              const color = o.startsWith("#");
              return (
                <button key={o} onClick={() => set(k, o)} data-testid={`builder-${k}-${o.replace("#", "")}`}
                  className={`btn-press rounded-lg border text-[11px] font-bold uppercase ${on ? "border-gold" : "border-zinc-700"} ${color ? "h-10 w-10" : "min-h-[44px] px-3 py-2"} ${!color && on ? "bg-gold text-ink" : "bg-ink text-zinc-200 hover:border-zinc-500"}`}
                  style={color ? { background: o, outline: on ? "2px solid #FFD700" : "none", outlineOffset: 2 } : undefined}>
                  {!color && o.replace(/_/g, " ")}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
function SlotPicker({ slot, target, onClose }) {
  const { player: p, config, act } = useGamePick("player", "config", "act");
  const targetCrew = target === "boss" ? null : p.crew.find(c => c.id === target);
  if (targetCrew?.merc) {
    return (
      <Sheet open onClose={onClose} testid="slot-picker-sheet">
        <h3 className="font-display text-2xl uppercase text-zinc-100">{SLOT_LABEL[slot]}</h3>
        <div className="mt-4 p-4 border border-amber-800 bg-amber-950/40 text-amber-300 text-xs rounded">Rented mercenary loadout is locked by contract and cannot be edited.</div>
      </Sheet>
    );
  }
  const currentLoadout = target === "boss" ? p.loadout : (targetCrew?.loadout || {});
  const currentUid = currentLoadout[slot];
  const items = p.gear.filter((g) => {const d = config.gear.find((x) => x.id === g.id); return d && d.slot === slot;});
  const equip = (uid) => {
    const holder = uid ? holderOf(p, uid) : null;
    act("equip_gear", { target, slot, uid });
    if (holder && holder !== (target === "boss" ? "Boss" : p.crew.find(c => c.id === target)?.name)) {toast.success(`Transferred from ${holder}`);} else if (uid) {toast.success("Equipped item");}
    onClose();
  };
  return (
    <Sheet open onClose={onClose} testid="slot-picker-sheet">
      <h3 className="font-display text-2xl uppercase text-zinc-100">{SLOT_LABEL[slot]}</h3>
      <div className="mt-3 grid grid-cols-1 gap-2">
        <Btn variant="ghost" onClick={() => equip(null)} data-testid="slot-picker-remove-btn">Take off</Btn>
        {items.map((g) => {
          const d = config.gear.find((x) => x.id === g.id);
          const holder = holderOf(p, g.uid);
          const tierColor = TIER_PALETTE[d.tier] || TIER_PALETTE[1];
          const Icon = SLOT_ICON[d.slot] || Package;
          return (
            <button key={g.uid} onClick={() => equip(g.uid)} data-testid={`slot-picker-item-${g.uid}`}
              className="btn-press flex items-center justify-between border border-zinc-800 bg-ink p-2.5 text-left hover:border-gold">
              <div className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0" style={{ color: tierColor }} />
                <div>
                  <div className="text-sm font-bold text-zinc-100">{d.name}</div>
                  {(() => {
                    const pwr = gearItemPower(d, g);
                    const def = gearItemDefense(d, g);
                    return (
                      <div className={`text-[10px] uppercase tabular-nums ${RARITY[d.rarity]}`}>
                        {d.rarity}
                        {pwr > 0 ? ` · +${pwr} power` : ""}
                        {def > 0 ? ` · +${def} defense` : ""}
                        {d.stat && d.mod ? ` · +${d.mod} ${d.stat}` : ""}
                      </div>
                    );
                  })()}
                </div>
              </div>
              {holder && <Chip className="text-zinc-400">on {holder}</Chip>}
            </button>
          );
        })}
        {!items.length && <div className="stripes border p-4 text-center text-xs">You no get any {SLOT_LABEL[slot].toLowerCase()} yet. Try the Gun Shop or Boutique.</div>}
      </div>
    </Sheet>
  );
}
function SlotTile({ s, g, lvl, onClick }) {
  const tierColor = g ? (TIER_PALETTE[g.tier] || TIER_PALETTE[1]) : "#71717a";
  const SlotIcon = SLOT_ICON[s];
  return (
    <button onClick={onClick} data-testid={`loadout-slot-${s}`} className="btn-press group flex w-full flex-col items-center gap-0.5">
      <div className={`relative flex h-[60px] w-[60px] items-center justify-center border-2 ${g ? `${RARITY_BORDER[g.rarity]} bg-surface` : "border-dashed border-zinc-700 bg-ink"} transition-colors group-hover:border-gold`}>
        {SlotIcon && <SlotIcon className="h-7 w-7" style={{ color: tierColor }} />}
        {lvl > 0 && <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-zinc-600 bg-ink text-[9px] font-extrabold text-gold">+{lvl}</span>}
        <Plus className="absolute -bottom-1.5 -right-1.5 h-4 w-4 bg-ink text-zinc-300" />
      </div>
      <span className={`w-full truncate text-center text-[9px] font-bold uppercase ${g ? RARITY[g.rarity] : "text-zinc-600"}`}>{g ? g.name : SLOT_LABEL[s]}</span>
    </button>
  );
}
function CharView({ look, gear, height = 340, zoom = "full", turnTick = 0, compact = false, testid }) {
  const p = useGame((s) => s.player);
  return (
    <div className="relative" data-testid={testid}>
      <Suspense fallback={<div style={{ height }} className="rounded-lg border border-zinc-800" />}>
        <Character3D look={look} gear={gear} height={height} zoom={zoom} turnTick={turnTick} compact={compact} mood={moodOf(p)} testid="builder-character-3d" />
      </Suspense>
    </div>
  );
}
function Loadout({ target = "boss", setTarget }) {
  const { player: p, config, derived: d } = useGamePick("player", "config", "derived");
  const [slot, setSlot] = useState(null);
  const own = p.crew.filter((c) => !c.merc);
  const who = target === "boss" ? null : own.find((c) => c.id === target);
  const loadout = who ? who.loadout : p.loadout;
  const gear = resolveGear(p, config, loadout);
  const look = who ? who.look : { ...p.avatar, outfit: {} };
  const lvlOf = (s) => p.gear.find((g) => g.uid === (loadout || {})[s])?.lvl || 0;
  const wpow = loadoutPower(p, loadout, who || undefined);
  const cdef = loadoutDefense(p, loadout, who || undefined);
  const col = (slots) => <div className="flex flex-col justify-around gap-2">{slots.map((s) => <SlotTile key={s} s={s} g={gear[s]} lvl={lvlOf(s)} onClick={() => setSlot(s)} />)}</div>;
  return (
    <div className="w-full max-w-full">
      <div className="hide-scrollbar mb-3 flex w-full max-w-full gap-1.5 overflow-x-auto" data-testid="loadout-target-picker">
        <button onClick={() => setTarget?.("boss")} data-testid="loadout-target-boss" className={`btn-press flex shrink-0 items-center gap-1.5 border p-1 pr-2 ${target === "boss" ? "border-gold" : "border-zinc-800"}`}>
          <Portrait boss player={p} config={config} gender={p.avatar?.gender} size={32} testid="loadout-portrait-boss" /><span className="text-[11px] font-bold uppercase text-zinc-200">Boss</span>
        </button>
        {own.map((c) => (
          <button key={c.id} onClick={() => setTarget?.(c.id)} data-testid={`loadout-target-${c.id}`}
            className={`btn-press flex shrink-0 items-center gap-1.5 border p-1 pr-2 ${target === c.id ? "border-gold" : "border-zinc-800"}`}>
            <Portrait crew={c} player={p} config={config} gender={c.look?.gender || c.gender} size={32} testid={`loadout-portrait-${c.id}`} /><span className="text-[11px] font-bold uppercase text-zinc-200">{c.name.split(" ")[0]}</span>
          </button>
        ))}
      </div>
      <div className="text-center">
        <div className="font-display text-xl uppercase leading-none text-zinc-100" data-testid="loadout-name">{who ? who.name : p.name}</div>
        <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          {who ? (<> <CrewTypeIcon role={who.arch} size="xs" inspect /> <span>L{who.lvl}</span> </>) : (<span>Boss · L{p.level}</span>)}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-[64px_minmax(0,1fr)_64px] gap-2" data-testid="gear-screen">
        {col(["hat", "top", "bottom", "shoes"])}
        <CharView look={look} gear={gear} height={340} />
        {col(["melee", "primary", "secondary"])}
      </div>
      <div className="mx-auto mt-3 grid max-w-[360px] grid-cols-2 gap-2" data-testid="loadout-power">
        <div className="border-t-2 border-gold bg-surface px-3 py-2 text-center">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-zinc-500">{who ? "Weapon power" : "Boss power"}</div>
          <div className="font-display text-2xl sm:text-3xl leading-tight text-gold tabular-nums" data-testid="loadout-power-value">{(who ? wpow : (d?.boss_power ?? wpow)).toLocaleString()}</div>
        </div>
        <div className="border-t-2 border-sky-400 bg-surface px-3 py-2 text-center" data-testid="loadout-defense">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-zinc-500">{who ? "Clothing defense" : "Boss defense"}</div>
          <div className="font-display text-2xl sm:text-3xl leading-tight text-sky-300 tabular-nums" data-testid="loadout-defense-value">{(who ? cdef : (d?.boss_defense ?? cdef)).toLocaleString()}</div>
        </div>
      </div>
      {slot && <SlotPicker slot={slot} target={target} onClose={() => setSlot(null)} />}
    </div>
  );
}
function Armoury() {
  const { player: p, config, act } = useGamePick("player", "config", "act");
  const sell = (type, payload) => act(type, payload, { onResult: (r) => toast.success(`Sold for ${cedi(r.value)} ${r.currency}`) });
  return (
    <div className="grid grid-cols-1 gap-2" data-testid="armoury-list">
      {p.gear.map((g) => {
        const d = config.gear.find((x) => x.id === g.id);
        const holder = holderOf(p, g.uid);
        const tierColor = TIER_PALETTE[d.tier] || TIER_PALETTE[1];
        const Icon = SLOT_ICON[d.slot] || Package;
        return (
          <Card key={g.uid} accent={config.weapon_slots.includes(d.slot) ? "red" : "gold"} data-testid={`armoury-item-${g.uid}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0" style={{ color: tierColor }} />
                <div>
                  <div className="text-sm font-bold text-zinc-100">{d.name}{g.lvl ? <span className="text-gold"> +{g.lvl}</span> : ""}</div>
                  {(() => {
                    const pwr = gearItemPower(d, g);
                    const def = gearItemDefense(d, g);
                    return (
                      <div className={`text-[10px] uppercase tabular-nums ${RARITY[d.rarity]}`}>
                        {SLOT_LABEL[d.slot]} · {d.rarity}
                        {pwr > 0 ? ` · +${pwr} pwr` : ""}
                        {def > 0 ? ` · +${def} def` : ""}
                        {d.stat ? ` · +${d.mod} ${d.stat}` : ""} · {g.src === "reward" ? "reward" : "bought"}
                        {holder ? ` · on ${holder}` : ""}
                      </div>
                    );
                  })()}
                </div>
              </div>
              {config.weapon_slots.includes(d.slot) && (g.lvl || 0) < config.weapon_max_lvl && (
                <Btn variant="gold" disabled={Number(p.dirty) < Math.floor(d.price * 0.6 * ((g.lvl || 0) + 1))} onClick={() => act("gear_upgrade", { uid: g.uid })} data-testid={`armoury-upgrade-btn-${g.uid}`}>
                  <div className="flex items-center gap-1"> <Coins className="h-3 w-3" /> <span>+1 {cedi(Math.floor(d.price * 0.6 * ((g.lvl || 0) + 1)))}</span> </div>
                </Btn>
              )}
              {g.src === "reward" && (
                <Btn variant="ghost" disabled={!!holder} onClick={() => sell("sell_gear", { uid: g.uid })} data-testid={`armoury-sell-btn-${g.uid}`}>
                  {`Sell ${cedi(Math.floor(d.price * config.sell_rate * (1 + 0.3 * (g.lvl || 0))))}`}
                </Btn>
              )}
            </div>
          </Card>
        );
      })}
      {p.reward_cosmetics.map((id) => {
        const c = config.cosmetics.find((x) => x.id === id);
        const Icon = SLOT_ICON[c?.slot] || Shirt;
        return (
          <Card key={id} accent="green" data-testid={`armoury-cosmetic-${id}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0" style={{ color: TIER_PALETTE[c?.tier || 1] || "#71717a" }} />
                <div><div className="text-sm font-bold text-zinc-100">{c?.name}</div><div className={`text-[10px] uppercase ${RARITY[c?.rarity]}`}>{c?.slot} · reward cosmetic</div></div>
              </div>
              <Btn variant="ghost" disabled={Object.values(p.equipped).includes(id)} onClick={() => sell("sell_cosmetic", { id })} data-testid={`armoury-sell-cosmetic-btn-${id}`}>Sell</Btn>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
export default function Locker() {
  const { lockerTarget, setLockerTarget } = useGamePick("lockerTarget", "setLockerTarget");
  const avatarRenderMode = useWorldStore((s) => s.avatarRenderMode);
  const setAvatarRenderMode = useWorldStore((s) => s.setAvatarRenderMode);
  const [target, setTarget] = useState(lockerTarget || "boss");
  const [sub, setSub] = useState(lockerTarget && lockerTarget !== "boss" ? "loadout" : "inventory");
  const handleSetTarget = (newTarget) => {setTarget(newTarget); if (typeof setLockerTarget === "function") {setLockerTarget(newTarget);}};
  return (
    <div>
      <SectionTitle
        kicker="Look the part"
        title="Boss & Locker"
        right={
          <div className="inline-flex items-center rounded-[5px] border border-zinc-700 bg-ink p-0.5 gap-0.5" data-testid="avatar-render-mode-toggle">
            {[["cel-ink", "Cel-Ink"], ["pbr-real", "PBR Real"]].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAvatarRenderMode(mode)}
                className={`rounded-[3px] px-2 py-1 font-mono text-[10px] font-black uppercase whitespace-nowrap ${
                  avatarRenderMode === mode ? "bg-[#F5A623] text-[#111]" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />
      <div className="mb-3 grid grid-cols-4 gap-1.5">
        {[["inventory", "Inventory"], ["loadout", "Loadout"], ["builder", "Builder"], ["armoury", "Armoury"]].map(([id, l]) => (
          <button
            key={id}
            onClick={() => setSub(id)}
            data-testid={`locker-sub-${id}`}
            className={`btn-press rounded-[4px] border-2 border-[#16181D] py-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-all ${
              sub === id ? "bg-[#EA8C22] text-[#16181D] shadow-[2px_2px_0_#16181D]" : "bg-surface text-zinc-200 hover:border-[#EA8C22] shadow-[1.5px_1.5px_0_#16181D]"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      {sub === "inventory" && <Inventory />}
      {sub === "builder" && <BuilderView />}
      {sub === "loadout" && <Loadout target={target} setTarget={handleSetTarget} />}
      {sub === "armoury" && <Armoury />}
    </div>
  );
}
function BuilderView() {
  const { player: p, config } = useGamePick("player", "config");
  const gear = resolveGear(p, config, p.loadout);
  const [zoom, setZoom] = useState("full");
  const [turnTick, setTurnTick] = useState(0);
  const [lastChanged, setLastChanged] = useState(null);
  const handleFieldChange = (k, v) => {
    if (k === "_zoom") {setZoom(v); return;}
    const label = AV_LABEL[k] || k;
    const valStr = String(v).startsWith("#") ? "Updated" : String(v).replace(/_/g, " ");
    setLastChanged(`${label}: ${valStr}`);
  };
  return (
    <div>
      <div className="sticky top-1 z-20 rounded-xl border border-gold/40 bg-surface/95 p-2 shadow-2xl backdrop-blur-xl">
        <div className="flex items-stretch gap-2.5">
          <div className="w-[156px] shrink-0 sm:w-[210px]"><CharView look={{ ...p.avatar, outfit: {} }} gear={gear} height={190} zoom={zoom} turnTick={turnTick} compact /></div>
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-0.5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400" data-testid="builder-mood">Mood: {MOOD_LABEL[moodOf(p)]}</div>
              <div className="mt-1 truncate text-xs font-bold text-gold"> {lastChanged || "Tap any option below"} </div>
              <div className="mt-0.5 text-[10px] text-zinc-400">Drag 3D view or use buttons to inspect.</div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => (z === "face" ? "full" : "face"))}
                className="btn-press flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-zinc-700 bg-ink px-2 text-[10px] font-bold uppercase text-zinc-200 hover:border-gold hover:text-gold"
              >
                {zoom === "face" ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                <span>{zoom === "face" ? "Full" : "Face"}</span>
              </button>
              <button
                type="button"
                onClick={() => setTurnTick((t) => t + 1)}
                className="btn-press flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-zinc-700 bg-ink px-2 text-[10px] font-bold uppercase text-zinc-200 hover:border-gold hover:text-gold"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Turn</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4"><Builder onFieldChange={handleFieldChange} /></div>
    </div>
  );
}
