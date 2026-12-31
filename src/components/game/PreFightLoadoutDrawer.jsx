import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { Swords, Shield, Crosshair, CheckCircle2, X, Plus, ArrowLeftRight, ChevronRight, Lock } from "lucide-react";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { calcPower, calcDefence } from "../../engine/gameEngine";
import {resolveWeaponVfxProfile, hasBallisticArmorEquipped, VFX_PROFILE_META, clampEnemyPowerToBracket,} from "../../store/slices/combatSlice";
import { Btn } from "./ui";
import CrewTypeIcon from "./CrewTypeIcon";
import { getCrewBusyReason } from "../../lib/dojoSpar";
import { buildEnemyProfile } from "../../lib/enemyLoadout";
import EnemyCrewStrip from "./EnemyCrewStrip";
const QUICK_SLOTS = [
  { id: "primary", label: "Primary" },
  { id: "secondary", label: "Sidearm" },
  { id: "melee", label: "Melee" },
  { id: "top", label: "Vest/Top" },
  { id: "hat", label: "Hat" },
  { id: "bottom", label: "Pants" },
  { id: "shoes", label: "Boots" },
];
const CLOTHING_SLOTS = new Set(["hat", "top", "bottom", "shoes"]);
export default function PreFightLoadoutDrawer() {
  const isOpen = useGame((s) => Boolean(s.preFightModal?.open && s.player));
  if (!isOpen) return null;
  return <PreFightLoadoutDrawerInner />;
}
function PreFightLoadoutDrawerInner() {
  const p = useGame((s) => s.player);
  const config = useGame((s) => s.config);
  const preFightModal = useGame((s) => s.preFightModal);
  const closePreFightLoadout = useGame((s) => s.closePreFightLoadout);
  const openTacticalArena = useGame((s) => s.openTacticalArena);
  const resetCombatOverrides = useGame((s) => s.resetCombatOverrides);
  const act = useGame((s) => s.act);
  const now = useNow(1000);
  const [selectedFighterId, setSelectedFighterId] = useState("boss");
  const [activeSlot, setActiveSlot] = useState("primary");
  const gearCatalogMap = useMemo(() => {
    const map = {};
    (config?.gear || []).forEach((g) => {if (g?.id) map[g.id] = g;});
    return map;
  }, [config?.gear]);
  if (!preFightModal?.open || !p) return null;
  const isRaidDefense = preFightModal.kind === "confront_raid";
  const myPow = isRaidDefense ? Math.max(15, calcDefence(p)) : Math.max(15, calcPower(p));
  const useExactEnemyPower = isRaidDefense || Boolean(preFightModal.enemyGeneralId) || Number(preFightModal.enemyPower) > 0;
  const bracketedEnemyPow = useExactEnemyPower
    ? Math.max(16, Math.round(Number(preFightModal.enemyPower) || myPow))
    : clampEnemyPowerToBracket(myPow, preFightModal.enemyPower || myPow, 0.85, 1.15);
  const enemyProfile = buildEnemyProfile({
    id: `${preFightModal.rivalId || preFightModal.enemyGeneralId || preFightModal.enemyName || "prefight_enemy"}`,
    name: preFightModal.enemyName || "Rival Operative",
    title: preFightModal.enemyBoss || preFightModal.enemyGeneralRank,
    category: isRaidDefense ? "raid_commander" : "rival_general",
    power: bracketedEnemyPow,
    role: preFightModal.enemyGeneralRank || preFightModal.enemyBoss,
    traits: preFightModal.enemyTraits,
    isElite: Boolean(preFightModal.isBossOfWeek),
    existingLoadout: preFightModal.enemyGear,
    existingStats: preFightModal.enemyStats,
    look: preFightModal.enemyLook,
    gender: preFightModal.enemyGender,
  });
  const winOdds = Math.min(94, Math.max(15, Math.round((myPow / Math.max(1, myPow + bracketedEnemyPow * 0.92)) * 100)));
  const readyCrew = [];
  const busyCrew = [];
  for (const c of p.crew || []) {
    if (!c) continue;
    const busyReason = getCrewBusyReason(c, p, now);
    if (busyReason === null) readyCrew.push(c);
    else busyCrew.push({ crew: c, busyReason });
  }
  const squadFighters = [
    {id: "boss", name: p.name || "Boss", role: "Syndicate Boss", lvl: p.level || 1, loadout: p.loadout || {}, isMerc: false, isListed: false, busyReason: null,},
    ...readyCrew.slice(0, 3).map((c) => ({id: c.id, name: c.name, role: c.arch || "Enforcer", lvl: c.lvl || 1, loadout: c.loadout || {}, isMerc: Boolean(c.merc), isListed: c.assign === "listed", busyReason: null,})),
    ...busyCrew.slice(0, 3).map(({ crew: c, busyReason }) => ({id: c.id, name: c.name, role: c.arch || "Enforcer", lvl: c.lvl || 1, loadout: c.loadout || {}, isMerc: Boolean(c.merc), isListed: c.assign === "listed", busyReason,})),
  ];
  const isTacticalArenaLaunch = preFightModal.actionType === "hit_rival" || preFightModal.actionType === "confront_raid";
  const canLaunchArena = !isTacticalArenaLaunch || readyCrew.length > 0;
  const activeFighter = squadFighters.find((f) => f.id === selectedFighterId && !f.busyReason) || squadFighters[0];
  const isGearLocked = Boolean(activeFighter.isMerc || activeFighter.isListed);
  const resolveEquippedItem = (loadout, slot) => {
    const uid = loadout?.[slot];
    if (!uid) return null;
    const owned = (p.gear || []).find((g) => g.uid === uid);
    const id = owned?.id || uid;
    const def = gearCatalogMap[id];
    const resolvedSlot = def?.slot || slot;
    const isClothing = CLOTHING_SLOTS.has(resolvedSlot);
    const statVal = isClothing ? (def?.defense || def?.mod || 3) + (owned?.lvl || 0) * 2 : (def?.power || def?.mod || 4) + (owned?.lvl || 0) * 2;
    return {uid, id, name: def?.name || id, power: statVal, isClothing, slot: resolvedSlot,};
  };
  const getFighterVfxMeta = (fighter) => {
    const l = fighter.loadout || {};
    const primaryItem = resolveEquippedItem(l, "primary") || resolveEquippedItem(l, "secondary") || resolveEquippedItem(l, "melee");
    const allIds = Object.keys(l) .map((s) => {const it = resolveEquippedItem(l, s); return it ? `${it.id} ${it.name}` : "";}) .filter(Boolean);
    const profileKey = resolveWeaponVfxProfile(primaryItem ? `${primaryItem.id} ${primaryItem.name}` : "");
    return {profileKey, meta: VFX_PROFILE_META[profileKey], hasArmor: hasBallisticArmorEquipped(allIds) || (fighter.id === "boss" && (p.inv?.vest || 0) > 0), weaponLabel: primaryItem?.name || "Base Power (Empty)",};
  };
  const slotGearPool = (p.gear || []).map((gi) => {
    const def = gearCatalogMap[gi.id] || {};
    const itemSlot = def.slot || "primary";
    const isClothing = CLOTHING_SLOTS.has(itemSlot);
    let holderName = null;
    let holderId = null;
    if (Object.values(p.loadout || {}).includes(gi.uid)) {holderName = "Boss"; holderId = "boss";} else {const holderCrew = (p.crew || []).find((c) => Object.values(c.loadout || {}).includes(gi.uid)); if (holderCrew) {holderName = holderCrew.name; holderId = holderCrew.id;}}
    const vfx = resolveWeaponVfxProfile(`${gi.id} ${def.name || ""}`);
    const statVal = isClothing ? (def.defense || def.mod || 3) + (gi.lvl || 0) * 2 : (def.power || def.mod || 4) + (gi.lvl || 0) * 2;
    return {uid: gi.uid, id: gi.id, name: def.name || gi.id, slot: itemSlot, isClothing, lvl: gi.lvl || 0, power: statVal, holderName, holderId, vfxMeta: VFX_PROFILE_META[vfx],};
  }).filter((item) => item.slot === activeSlot);
  const handleEquipSwap = (uid) => {
    if (isGearLocked) return;
    const currentUid = activeFighter.loadout?.[activeSlot];
    const nextUid = currentUid === uid ? null : uid;
    act("equip_gear", {target: activeFighter.id, slot: activeSlot, uid: nextUid,});
  };
  const handleDeploy = () => {
    resetCombatOverrides();
    const {actionType, actionPayload, onConfirmCallback, title, enemyName, enemyBoss, enemyPower, enemyTraits, rewardPreview,} = preFightModal;
    closePreFightLoadout();
    if (actionType === "__custom_callback__") {onConfirmCallback?.({ deployed: true }); return;}
    if (actionType === "hit_rival" || actionType === "confront_raid") {
      if (readyCrew.length === 0) return;
      const preselectedCrewId = activeFighter.id !== "boss" && !activeFighter.busyReason ? activeFighter.id : readyCrew[0]?.id;
      openTacticalArena({
        kind: actionType === "confront_raid" ? "confront_raid" : "hit_rival",
        rivalId: preFightModal.rivalId || actionPayload?.rival || actionPayload?.rid,
        isBossOfWeek: Boolean(preFightModal.isBossOfWeek),
        title: title || `Tactical Clash vs ${enemyName}`,
        enemyName,
        enemyBoss,
        enemyPower,
        enemyTraits,
        enemyLook: preFightModal.enemyLook || enemyProfile.look,
        enemyGender: preFightModal.enemyGender || enemyProfile.gender,
        enemyGear: enemyProfile.loadout,
        enemyStats: enemyProfile.stats,
        enemyGeneralId: preFightModal.enemyGeneralId,
        enemyGeneralRank: preFightModal.enemyGeneralRank,
        preselectedCrewId,
        rewardPreview,
        actionType,
        actionPayload,
        onConfirmCallback,
      });
      return;
    }
    act(actionType, actionPayload, {onResult: (res) => {onConfirmCallback?.(res);},});
  };
  const modal = (
    <div className="fixed inset-0 z-[135] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-[2px] p-2 sm:p-4" role="dialog" aria-modal="true" data-testid="pre-fight-loadout-drawer" >
      <div
        className="comic-dark flex w-full max-w-[470px] max-h-[90dvh] flex-col overflow-hidden rounded-t-[8px] sm:rounded-[6px] border-2 border-[#16181D] bg-[#0F1218] text-zinc-100 shadow-[4px_4px_0_#16181D]"
        style={{ maxHeight: "min(90vh, 90dvh)" }}
      >
        <div className="flex shrink-0 items-start justify-between gap-2 border-b-2 border-[#16181D] bg-[#1A1E26] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#EA8C22]">
              <Crosshair className="h-3.5 w-3.5 text-[#EA8C22] shrink-0" />
              <span>Pre-Fight Tactical Loadout · Tier-Bracketed</span>
            </div>
            <h3 className="font-display text-lg uppercase text-white font-black mt-0.5 truncate"> {preFightModal.title || `Assault vs ${preFightModal.enemyName}`} </h3>
          </div>
          <button
            type="button"
            onClick={closePreFightLoadout}
            className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] bg-[#252A36] text-zinc-200 hover:bg-[#C63327] hover:text-white"
            aria-label="Close Pre-Fight Drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3.5 sm:p-4 space-y-3">
          <div className="rounded-[6px] border-2 border-[#16181D] bg-[#14171E] p-2.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-bold text-amber-300"><Swords className="h-3.5 w-3.5 text-amber-400" />You: {myPow}</span>
              <span className="text-zinc-600">vs</span>
              <span className="inline-flex items-center gap-1 font-bold text-rose-400"><Shield className="h-3.5 w-3.5 text-rose-400" />{preFightModal.enemyName}: {bracketedEnemyPow}</span>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-black uppercase border ${winOdds >= 55 ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-300" : "border-amber-500/40 bg-amber-950/50 text-amber-300"}`}
            >
              {winOdds}% Win Odds
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-zinc-400 border-t border-zinc-800/80 pt-1.5">
            <span className="font-mono text-sky-300">Free Crew: {readyCrew.length}</span>
            {preFightModal.enemyBoss && (<span className="font-mono text-zinc-300"> Area Don: <b className="text-gold">{preFightModal.enemyBoss}</b> </span>)}
          </div>
          {preFightModal.enemyTraits?.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {preFightModal.enemyTraits.map((tr, i) => (<span key={i} className="rounded border border-rose-500/30 bg-rose-950/30 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-300" > {tr} </span>))}
            </div>
          )}
          <EnemyCrewStrip profile={enemyProfile} compact className="mt-1" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            <span>1. Select Squad Operative ({readyCrew.length} Free)</span>
            <span className="text-gold font-mono">Tap to Swap Gear</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {squadFighters.map((f) => {
              const active = f.id === activeFighter.id;
              const isBusy = Boolean(f.busyReason);
              const vfx = getFighterVfxMeta(f);
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => setSelectedFighterId(f.id)}
                  data-testid={isBusy ? `prefight-fighter-busy-${f.id}` : `prefight-fighter-${f.id}`}
                  className={`rounded-[4px] border-2 p-2 text-left transition ${
                    isBusy
                      ? "border-zinc-800/70 bg-zinc-950/60 opacity-45 cursor-not-allowed"
                      : active ? "border-gold bg-gold/10" : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      {f.id !== "boss" && <CrewTypeIcon role={f.role} size="xs" />}
                      <span className={`font-display text-xs font-bold uppercase truncate ${isBusy ? "text-zinc-400" : "text-white"}`}>{f.name}</span>
                    </div>
                    {isBusy ? (
                      <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold uppercase text-zinc-400 shrink-0"><Lock className="h-2.5 w-2.5" />{f.busyReason}</span>
                    ) : (
                      <span className="font-mono text-[9px] text-zinc-400 shrink-0">L{f.lvl}</span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <span className={`rounded border px-1 py-0.2 font-mono text-[8px] font-bold ${vfx.meta.badgeBg}`} >{vfx.meta.shortTag}</span>
                    {vfx.hasArmor && (<span className="rounded border border-cyan-500/40 bg-cyan-950/50 px-1 py-0.2 font-mono text-[8px] font-bold text-cyan-300"> VEST </span>)}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[9px] text-zinc-400">{vfx.weaponLabel}</div>
                </button>
              );
            })}
          </div>
        </div>
          <div className="rounded-[6px] border-2 border-[#16181D] bg-[#14171E] p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300">2. {activeFighter.name} · Gear Slots</span>
              {isGearLocked && (<span className="inline-flex items-center gap-1 text-[9px] font-mono text-amber-400"> <Lock className="h-3 w-3" /> {activeFighter.isMerc ? "Contract Locked" : "Listed Locked"} </span>)}
            </div>
            <div className="grid grid-cols-4 gap-1">
              {QUICK_SLOTS.map((s) => {
                const eq = resolveEquippedItem(activeFighter.loadout, s.id);
                const isSel = activeSlot === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlot(s.id)}
                    className={`rounded border px-1.5 py-1.5 text-center transition ${isSel ? "border-[#EA8C22] bg-[#EA8C22]/15 text-[#EA8C22]" : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"}`}
                  >
                    <div className="text-[9px] font-bold uppercase">{s.label}</div>
                    <div className="truncate font-mono text-[9px] text-zinc-200 mt-0.5">{eq ? eq.name : "Empty"}</div>
                  </button>
                );
              })}
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
              {slotGearPool.length === 0 ? (
                <div className="rounded border border-zinc-800/80 bg-zinc-950/60 p-2 text-center text-[10px] text-zinc-500">No {activeSlot} gear in syndicate locker. {CLOTHING_SLOTS.has(activeSlot) ? "Slot is unprotected." : "Default street weapon active."}</div>
              ) : (
                slotGearPool.map((item) => {
                  const isEquippedHere = activeFighter.loadout?.[activeSlot] === item.uid;
                  return (
                    <div
                      key={item.uid}
                      className={`flex items-center justify-between gap-2 rounded border px-2 py-1.5 text-[11px] ${isEquippedHere ? "border-emerald-500/50 bg-emerald-950/25" : "border-zinc-800 bg-zinc-950/80"}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-zinc-100 truncate">{item.name}</span>
                          <span className={`font-mono text-[9px] ${item.isClothing ? "text-sky-300" : "text-amber-400"}`}>+{item.power} {item.isClothing ? "DEF" : "POW"}</span>
                          {!item.isClothing && <span className={`rounded border px-1 py-0.2 font-mono text-[8px] font-bold ${item.vfxMeta.badgeBg}`} >{item.vfxMeta.shortTag}</span>}
                        </div>
                        {item.holderName && (<div className="text-[9px] font-mono text-zinc-400"> Equipped on: <b className="text-zinc-200">{item.holderName}</b> </div>)}
                      </div>
                      <Btn
                        variant={isEquippedHere ? "ghost" : "gold"}
                        disabled={isGearLocked}
                        onClick={() => handleEquipSwap(item.uid)}
                        title={isEquippedHere ? "Unequip" : item.holderName ? "Swap here" : "Equip"}
                        aria-label={isEquippedHere ? "Unequip" : item.holderName ? "Swap here" : "Equip"}
                        className="h-8 w-8 p-0 shrink-0"
                      >
                        {isEquippedHere ? (<X className="h-4 w-4" />) : item.holderName ? (<ArrowLeftRight className="h-3.5 w-3.5" />) : (<Plus className="h-4 w-4" />)}
                      </Btn>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <div className="rounded-[6px] border border-amber-500/35 bg-amber-950/20 px-2.5 py-2 text-[10px] text-zinc-300 space-y-1">
            {preFightModal.rewardPreview && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 uppercase font-bold">Victory Spoils:</span>
                <span className="font-mono font-bold text-[#EA8C22]">{preFightModal.rewardPreview}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-amber-200">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span><b>Combat Stakes:</b> Survivors keep exact post-fight HP (heal in Clinic or with Tonics). Reaching 0 HP is fatal (KIA — equipped gear returns to Armory).</span>
            </div>
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-3 gap-2 border-t-2 border-[#16181D] bg-[#14171E] px-4 py-3">
          <Btn variant="ghost" onClick={closePreFightLoadout} className="min-h-[44px] text-xs font-bold" data-testid="prefight-cancel-btn" >Stand Down</Btn>
          <Btn variant="red" disabled={!canLaunchArena} onClick={handleDeploy} className="col-span-2 min-h-[44px] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5" data-testid="prefight-deploy-btn" >
            {canLaunchArena ? <Swords className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            <span> {!canLaunchArena ? "No Free Crew" : isTacticalArenaLaunch ? "Enter Tactical PvE Arena" : "Deploy Squad"} </span>
            {canLaunchArena && <ChevronRight className="h-4 w-4" />}
          </Btn>
        </div>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
