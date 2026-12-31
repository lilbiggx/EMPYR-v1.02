import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useShallow } from "zustand/react/shallow";
import {
  ArrowLeft,
  Coins,
  Layers,
  Maximize2,
  Minimize2,
  Scan,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Target,
  UserMinus,
  Users,
  Wrench,
} from "lucide-react";
import {
  CompoundCameraControls,
  CompoundDock,
  CompoundDockButton,
  CompoundIconButton,
  CompoundInspectCard,
  CompoundToolbarGroup,
  type CompoundTone,
} from "./CompoundHudKit";
import { toast } from "../../lib/toastGate";
import { useGame } from "../../store/game";
import { getTurfPlotStoryGate } from "../../store/slices/storySlice";
import { useNow } from "../../hooks/useNow";
import { cedi, dur, big } from "../../lib/fmt";
import { getRushHustleFee } from "../../lib/valueOverrides";
import { accruedPlot, activeAssignedFrontCrew, activeAssignedHustleCrew, apartmentCond, frontCond, hustleCond, hustleManagers } from "../../engine/gameEngine";
import { APARTMENT_MAP, CONDITION_THRESHOLDS, STATION_REPAIR_RATE } from "../../data/gameData";
import { voxelLook } from "../three/VoxelPerson";
import { Portrait } from "../game/v9";
import BottomSheet from "../game/BottomSheet";
import { MapPinGlyph, WorldPinAnchor } from "../three/MapPinGlyph";
import { EmpireDioramaCanvas, type SimsWallMode } from "./EmpireBuilding3DKit";
import { DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, type HQCameraState } from "./CompoundHQScene3D";
import OperationCompoundScene3D, {
  type LiveAgentTrack,
  type OperationAgentProfile,
  type OperationLabelRefs,
} from "./OperationCompoundScene3D";
import {
  buildFrontCompoundSpec,
  buildLandPlotCompoundSpec,
  getOperationCompoundSpec,
  type CompoundQuickAction,
  type OperationCompoundSpec,
} from "./operationCompoundData";
import { getActiveCompoundVisitor, type CompoundVisitorDef } from "./compoundVisitors";

export interface OperationCompoundViewProps {
  opKey?: string;
  customSpec?: OperationCompoundSpec;
  frontSpecArgs?: Parameters<typeof buildFrontCompoundSpec>[0];
  landSpecArgs?: Parameters<typeof buildLandPlotCompoundSpec>[0];
  plotId?: number;
  frontId?: string;
  apartmentId?: string;
  onClose?: () => void;
  embedded?: boolean;
  ledgerTitle?: string;
  children?: React.ReactNode;
}

function nextWallMode(cur: SimsWallMode): SimsWallMode {
  return cur === "see_through" ? "cutaway" : cur === "cutaway" ? "full" : "see_through";
}

function accentToTone(accent?: CompoundQuickAction["accent"]): CompoundTone {
  switch (accent) {
    case "emerald":
      return "emerald";
    case "rose":
      return "rose";
    case "cyan":
      return "sky";
    case "gold":
    case "amber":
    default:
      return "amber";
  }
}

export default function OperationCompoundView({
  opKey,
  customSpec,
  frontSpecArgs,
  landSpecArgs,
  plotId,
  frontId,
  apartmentId,
  onClose,
  embedded = true,
  ledgerTitle,
  children,
}: OperationCompoundViewProps) {
  const { p, d, config, mapHour, mapWeather, storyProgress, act } = useGame(
    useShallow((s: any) => ({
      p: s.player,
      d: s.derived,
      config: s.config,
      mapHour: Number(s.mapHour ?? s.player?.world_atmo?.hour ?? 14),
      mapWeather: String(s.mapWeather ?? s.player?.world_atmo?.weather ?? "clear"),
      storyProgress: s.storyProgress,
      act: s.act,
    }))
  );
  const now = useNow(1000);

  const spec = useMemo<OperationCompoundSpec>(() => {
    if (customSpec) return customSpec;
    if (frontSpecArgs) return buildFrontCompoundSpec(frontSpecArgs);
    if (landSpecArgs) return buildLandPlotCompoundSpec(landSpecArgs);
    return getOperationCompoundSpec(opKey || "market");
  }, [customSpec, frontSpecArgs, landSpecArgs, opKey]);

  const isEmptyLot = spec.lotMode === "empty_lot";
  const isConstructionLot = spec.lotMode === "construction_lot";
  const isOpenLot = isEmptyLot || isConstructionLot;

  const glyphKey = useMemo(() => {
    if (opKey) return opKey;
    if (frontId) return "statement";
    if (plotId !== undefined) return "shop";
    return spec.opKey;
  }, [opKey, frontId, plotId, spec.opKey]);

  const playerPlot = useMemo(() => {
    if (plotId === undefined || !p?.player_plots) return null;
    return (p.player_plots || []).find((x: any) => x.plotID === plotId) || null;
  }, [p?.player_plots, plotId]);

  const derivedLandPlot = useMemo(() => {
    if (plotId === undefined || !d?.land) return null;
    return (d.land || []).find((x: any) => x.plotID === plotId) || null;
  }, [d?.land, plotId]);

  // Spawn real, context-accurate player crew + compound staff (zero agents on empty plots!)
  const agents = useMemo<OperationAgentProfile[]>(() => {
    if (isEmptyLot) return [];

    const out: OperationAgentProfile[] = [];
    const crewList: any[] = Array.isArray(p?.crew) ? p.crew : [];
    const fallbackStationId = spec.stations[0]?.id || "lot_center";

    const pushCrew = (c: any, idx: number) => {
      const station = spec.stations.length ? spec.stations[idx % spec.stations.length] : null;
      let look: Record<string, any>;
      try {
        look = voxelLook(c);
      } catch {
        look = { skin: "#6e4630", top: "#f59e0b", pants: "#18181b", shoes: "#09090b" };
      }
      out.push({
        id: `crew_${c.id}`,
        crewId: c.id,
        crewRef: c,
        gender: c.gender === "female" ? "female" : "male",
        name: c.name || `Operative ${idx + 1}`,
        role: c.arch || c.role || "Crew",
        isPlayerCrew: true,
        level: Number(c.lvl || 1),
        morale: Math.round(Number(c.morale ?? 85)),
        injured: Boolean(c.injury || (c.injured_until && c.injured_until > now)),
        homeStationId: station?.id || fallbackStationId,
        accentColor: spec.accentColor,
        look,
      });
    };

    if (isConstructionLot && playerPlot?.building) {
      const builderIds: string[] = Array.isArray(playerPlot.building.crew_ids) ? playerPlot.building.crew_ids : [];
      const builders = crewList.filter((c) => c && builderIds.includes(c.id));
      builders.forEach((c, idx) => pushCrew(c, idx));
      return out;
    }

    if (plotId !== undefined && playerPlot?.hustleID) {
      // Only show crew actually assigned as managers on this plot
      const mgrIds = hustleManagers(p, playerPlot.hustleID, plotId);
      const assignedCrew = crewList.filter((c) => c && mgrIds.includes(c.id));
      assignedCrew.forEach((c, idx) => pushCrew(c, idx));
    } else if (apartmentId) {
      const caretakerId = p?.apartment_assign?.[apartmentId];
      const caretaker = caretakerId ? crewList.find((c) => c && c.id === caretakerId) : null;
      if (caretaker) pushCrew(caretaker, 0);
    } else if (frontId) {
      // Only show the actual manager assigned to this front
      const mgrId = p?.front_assign?.[frontId];
      const mgr = mgrId ? crewList.find((c) => c && c.id === mgrId) : null;
      if (mgr) pushCrew(mgr, 0);
    } else if (spec.opKey === "medical") {
      // Underground Hospital: show only injured crew currently admitted/recovering
      const injuredCrew = crewList.filter(
        (c) => c && c.status !== "kidnapped" && Boolean(c.injury || (c.injured_until && c.injured_until > now))
      );
      injuredCrew.slice(0, 6).forEach((c, idx) => pushCrew(c, idx));
    } else if (spec.opKey === "market") {
      // Underworld Market: show only crew currently listed on the market
      const listedCrew = crewList.filter((c) => c && c.assign === "listed");
      listedCrew.slice(0, 6).forEach((c, idx) => pushCrew(c, idx));
    } else if (spec.opKey === "crew" || spec.opKey === "locker") {
      // Crew Roster / Armory: show only free/unassigned player crew (not busy elsewhere)
      const freeCrew = crewList.filter(
        (c) =>
          c &&
          c.status !== "kidnapped" &&
          !c.assign &&
          !c.injury &&
          !(c.injured_until && c.injured_until > now)
      );
      freeCrew.slice(0, 6).forEach((c, idx) => pushCrew(c, idx));
    } else if (opKey) {
      // Other core operations: show ONLY crew explicitly assigned to this operation (zero random crew)
      const matchingCrew = crewList.filter(
        (c) => c && c.status !== "kidnapped" && Boolean(c.assign) && String(c.assign).includes(opKey)
      );
      matchingCrew.slice(0, 4).forEach((c, idx) => pushCrew(c, idx));
    }

    spec.staff.forEach((st) => {
      const femaleHint = /(dr\.|nurse|akua|abena|madam|maame|chantal|esi|ama)/i.test(st.name);
      out.push({
        id: st.id,
        name: st.name,
        role: st.role,
        isPlayerCrew: false,
        gender: femaleHint ? "female" : "male",
        portraitLook: st.look,
        homeStationId: st.homeStationId,
        accentColor: st.accentColor,
        look: st.look,
      });
    });

    return out;
  }, [p, isEmptyLot, isConstructionLot, playerPlot, plotId, frontId, apartmentId, opKey, spec.opKey, spec.stations, spec.staff, spec.accentColor, now]);

  const activeVisitor = useMemo<CompoundVisitorDef | null>(() => {
    if (isOpenLot || !p) return null;
    const maxGrudge = Math.max(0, ...Object.values((p.grudges || {}) as Record<string, number>).map((v) => Number(v || 0)));
    return getActiveCompoundVisitor({
      opKey: plotId !== undefined ? `${spec.opKey}_p${plotId}` : frontId ? `${spec.opKey}_${frontId}` : spec.opKey,
      nowSec: now,
      heat: Number(p.heat || 0),
      maxGrudge,
      visitCooldowns: p.compound_visit_cd,
    });
  }, [isOpenLot, p, plotId, frontId, spec.opKey, now]);

  const sceneAgents = useMemo<OperationAgentProfile[]>(() => {
    if (!activeVisitor) return agents;
    const doorStation = spec.stations[spec.stations.length - 1] || spec.stations[0];
    return [
      ...agents,
      {
        id: activeVisitor.id,
        name: `${activeVisitor.name}`,
        role: `${activeVisitor.badge} · ${activeVisitor.role}`,
        isPlayerCrew: false,
        gender: activeVisitor.gender,
        portraitLook: activeVisitor.look,
        homeStationId: doorStation?.id || "lot_center",
        accentColor: activeVisitor.accentColor,
        look: activeVisitor.look,
      },
    ];
  }, [agents, activeVisitor, spec.stations]);

  // Accurate live ready indicators for 3D stations & HUD badge (zero false positives)
  const readyStationIds = useMemo(() => {
    const ready = new Set<string>();
    if (!p || isEmptyLot) return ready;

    if (isConstructionLot && playerPlot?.building) {
      if (Number(playerPlot.building.end || 0) <= now) ready.add("build_materials");
      return ready;
    }

    const plots: any[] = Array.isArray(p.player_plots) ? p.player_plots : [];
    const hasReadyPlots = plots.some((pl) => {
      if (!pl?.isUnlocked || !pl.hustleID) return false;
      const mgrs = hustleManagers(p, pl.hustleID, pl.plotID);
      if (mgrs.length > 0) return false;
      return accruedPlot(p, pl.plotID, now) > 0;
    });

    if (plotId !== undefined && playerPlot?.hustleID) {
      const mgrs = hustleManagers(p, playerPlot.hustleID, plotId);
      if (mgrs.length === 0 && accruedPlot(p, plotId, now) > 0) ready.add("plot_register");
      if (hustleCond(p, playerPlot.hustleID, plotId) < 75 && activeAssignedHustleCrew(p, playerPlot.hustleID, now, plotId).length === 0) {
        ready.add("plot_bench");
      }
    }

    if (frontId && p.fronts?.[frontId]) {
      const batches: any[] = Array.isArray(p.batches) ? p.batches : [];
      const frontBatch = batches.find((b) => b.front === frontId);
      const frontLeft = Math.max(0, Number(d?.cooldowns?.front_until?.[frontId] || 0) - now);
      const activeWashes = batches.filter((b) => Number(b.end || 0) > now).length;
      if (frontBatch && Number(frontBatch.end || 0) <= now) ready.add("front_counter");
      else if (!frontBatch && frontLeft <= 0 && activeWashes < 2 && big(p.dirty) > 0n && frontCond(p, frontId) > 20) {
        ready.add("wash_press");
      }
    }

    if (spec.opKey === "vault") {
      if (hasReadyPlots) ready.add("counting_desk");
      if (big(p.dirty) > 0n) ready.add("vault_door");
    }

    if (spec.opKey === "medical") {
      const injured = (p.crew || []).some((c: any) => Boolean(c.injury || (c.injured_until && c.injured_until > now)));
      if (injured) ready.add("trauma_bed");
    }

    if (spec.opKey === "musicstudio") {
      const booths: any[] = Array.isArray(p.music_studio?.booths) ? p.music_studio.booths : [];
      if (booths.some((b) => b && b.trackId && Number(b.end || 0) > 0 && Number(b.end || 0) <= now)) {
        ready.add("mixing_desk");
      }
    }

    if (spec.opKey === "robbery") {
      const robs: any[] = Array.isArray(p.robberies) ? p.robberies : [];
      if (robs.some((r) => r && r.status === "active" && Number(r.end || 0) <= now)) {
        ready.add("convoy_table");
      }
    }

    return ready;
  }, [p, d?.cooldowns, isEmptyLot, isConstructionLot, playerPlot, plotId, frontId, spec.opKey, now]);

  const hasAnyReady = readyStationIds.size > 0;

  // Context-accurate HUD metrics & guaranteed-working primary/secondary actions
  const hudMetrics = useMemo(() => {
    const crewList: any[] = Array.isArray(p?.crew) ? p.crew : [];
    const freeCrewCount = crewList.filter(
      (c) => c && !c.merc && !c.assign && !c.injury && !(c.injured_until && c.injured_until > now) && c.status !== "kidnapped"
    ).length;
    const avgMorale = crewList.length
      ? Math.round(crewList.reduce((acc, c) => acc + Number(c?.morale ?? 85), 0) / crewList.length)
      : 100;

    // 1. EMPTY / LOCKED TURF LOT
    if (isEmptyLot && plotId !== undefined) {
      const unlocked = Boolean(playerPlot?.isUnlocked);
      if (!unlocked) {
        const fee = Number(derivedLandPlot?.plotUnlockFee ?? 0);
        const cleanBig = big(p?.clean);
        const canAfford = cleanBig >= big(fee);
        const claimed = Boolean(d?.first_business_claimed);
        const storyGate = getTurfPlotStoryGate(plotId, storyProgress);
        const buyable = claimed && storyGate.allowed;
        const pct = fee > 0 ? Math.min(100, Math.round((Number(p?.clean || 0) / fee) * 100)) : 100;
        return {
          stat1Label: "STATUS",
          stat1Val: "LOCKED",
          stat2Label: "FEE",
          stat2Val: cedi(fee),
          stat3Label: "CLEAN",
          stat3Val: cedi(p?.clean || 0),
          barLabel: !claimed
            ? "Claim Plot #1 First"
            : !storyGate.allowed
              ? `Finish Turf #${storyGate.requiredTurfNum}`
              : canAfford
                ? "Ready to Purchase"
                : `Clean Cash ${pct}%`,
          barRight: "Empty locked turf plot",
          barPct: pct,
          primaryAction:
            buyable && canAfford
              ? { id: "unlock_plot", label: `Unlock ${cedi(fee)}`, kind: "plot_unlock" as const, accent: "emerald" as const }
              : { id: "ledger", label: "Plot Details", kind: "open_ledger" as const, accent: "amber" as const },
          secondaryAction: null,
        };
      }
      return {
        stat1Label: "STATUS",
        stat1Val: "EMPTY LOT",
        stat2Label: "BUILDERS",
        stat2Val: `${freeCrewCount} Ready`,
        stat3Label: "CLEAN",
        stat3Val: cedi(p?.clean || 0),
        barLabel: "Vacant Turf Plot",
        barRight: "Build any Side Hustle or Laundering Front here",
        barPct: 100,
        primaryAction: { id: "build_plot", label: "Build on Plot", kind: "open_ledger" as const, accent: "gold" as const },
        secondaryAction: null,
      };
    }

    // 2. ACTIVE CONSTRUCTION LOT
    if (isConstructionLot && plotId !== undefined && playerPlot?.building) {
      const b = playerPlot.building;
      const timeLeft = Math.max(0, Number(b.end || 0) - now);
      const isDone = timeLeft <= 0;
      const totalDur = Math.max(1, Number(b.end || 0) - Number(b.start || 0));
      const pct = isDone ? 100 : Math.min(99, Math.max(2, Math.round(((now - Number(b.start || 0)) / totalDur) * 100)));
      const rushFee = getRushHustleFee();
      return {
        stat1Label: "BUILD",
        stat1Val: isDone ? "READY" : dur(timeLeft),
        stat2Label: "CREW",
        stat2Val: `${(b.crew_ids || []).length} Active`,
        stat3Label: "PROGRESS",
        stat3Val: `${pct}%`,
        barLabel: isDone ? "Construction Complete 100%" : `Building ${pct}%`,
        barRight: isDone ? "Tap Open Business to start earning" : `${dur(timeLeft)} remaining`,
        barPct: pct,
        primaryAction: isDone
          ? { id: "complete_build", label: "Open Business", kind: "plot_complete_build" as const, accent: "emerald" as const }
          : { id: "rush_build", label: `Rush ${cedi(rushFee)}`, kind: "plot_rush_build" as const, accent: "gold" as const },
        secondaryAction: null,
      };
    }

    // 3. BUILT STREET HUSTLE PLOT
    if (plotId !== undefined && playerPlot?.hustleID && p) {
      const accruedAmt = accruedPlot(p, plotId, now);
      const cond = Math.round(hustleCond(p, playerPlot.hustleID, plotId));
      const mgrs = hustleManagers(p, playerPlot.hustleID, plotId);
      const activeMgrs = activeAssignedHustleCrew(p, playerPlot.hustleID, now, plotId);
      const isAuto = mgrs.length > 0;
      const canRepair = activeMgrs.length > 0;
      return {
        stat1Label: isAuto ? "COLLECT" : "READY",
        stat1Val: isAuto ? "AUTO" : cedi(accruedAmt),
        stat2Label: "COND",
        stat2Val: `${cond}%`,
        stat3Label: "MGRS",
        stat3Val: `${mgrs.length}/3`,
        barLabel: `Plot Condition ${cond}%`,
        barRight: canRepair
          ? cond < 100
            ? "Crew slowly repairing & collecting"
            : "Crew auto-collecting & maintaining"
          : accruedAmt > 0
            ? `${cedi(accruedAmt)} dirty cash · assign crew to repair`
            : "Assign crew to auto-collect & repair",
        barPct: cond,
        primaryAction:
          !isAuto && accruedAmt > 0
            ? { id: "collect_plot", label: `Collect ${cedi(accruedAmt)}`, kind: "plot_collect" as const, accent: "emerald" as const }
            : cond < 80 && !canRepair
              ? { id: "assign_repair_plot", label: "Assign Crew", kind: "open_ledger" as const, accent: "amber" as const }
              : { id: "manage_plot", label: "Manage Plot", kind: "open_ledger" as const, accent: "gold" as const },
        secondaryAction:
          cond < 100 && !canRepair && (!isAuto && accruedAmt > 0)
            ? { id: "assign_repair_plot", label: "Assign Crew", kind: "open_ledger" as const, accent: "amber" as const }
            : null,
      };
    }

    // 4. LAUNDERING FRONT
    if (frontId && p) {
      const owned = Boolean(p.fronts?.[frontId]);
      const fd = d?.fronts?.[frontId] || {};
      const b = (p.batches || []).find((x: any) => x.front === frontId);
      const cond = Math.round(frontCond(p, frontId));
      const canRepair = Boolean(activeAssignedFrontCrew(p, frontId, now));
      const frontLeft = Math.max(0, Number(d?.cooldowns?.front_until?.[frontId] || 0) - now);
      const activeWashes = (p.batches || []).filter((x: any) => Number(x.end || 0) > now).length;
      const cap = Number(fd.cap || 0);
      const dirtyNum = Number(p.dirty || 0);
      const maxWash = Math.min(cap || dirtyNum, dirtyNum);
      const washPct = b
        ? Math.min(100, Math.max(4, Math.round(((now - Number(b.start || now)) / Math.max(1, Number(b.end || now) - Number(b.start || now))) * 100)))
        : cond;

      let primaryAction: CompoundQuickAction = { id: "ledger", label: "Front Controls", kind: "open_ledger", accent: "gold" };
      if (!owned) {
        primaryAction = { id: "ledger", label: "Buy & Deploy Front", kind: "open_ledger", accent: "gold" };
      } else if (b && Number(b.end || 0) <= now) {
        primaryAction = { id: "collect_batch", label: `Collect ${cedi(b.clean || b.out || 0)}`, kind: "front_collect_batch", accent: "emerald" };
      } else if (b) {
        primaryAction = { id: "ledger", label: `Washing ${dur(Math.max(0, Number(b.end) - now))}`, kind: "open_ledger", accent: "cyan" };
      } else if (frontLeft > 0) {
        primaryAction = { id: "ledger", label: `Resting ${dur(frontLeft)}`, kind: "open_ledger", accent: "amber" };
      } else if (cond <= 20) {
        primaryAction = canRepair
          ? { id: "ledger", label: `Repairing (${cond}%)`, kind: "open_ledger", accent: "cyan" }
          : { id: "assign_repair_front", label: "Assign Crew", kind: "open_ledger", accent: "amber" };
      } else if (maxWash > 0 && activeWashes < 2) {
        primaryAction = { id: "wash_now", label: `Wash ${cedi(maxWash)}`, kind: "front_launder", accent: "emerald" };
      }

      return {
        stat1Label: "CLEAN",
        stat1Val: cedi(p.clean || 0),
        stat2Label: "DIRTY",
        stat2Val: cedi(p.dirty || 0),
        stat3Label: "COND",
        stat3Val: `${cond}%`,
        barLabel: b
          ? Number(b.end || 0) <= now
            ? "Batch Ready 100%"
            : `Washing ${washPct}%`
          : frontLeft > 0
            ? `Resting · ${dur(frontLeft)}`
            : `Front Condition ${cond}%`,
        barRight: b
          ? `${cedi(b.clean || b.out || 0)} clean payout`
          : owned
            ? canRepair
              ? cond < 100
                ? `Cap ${cedi(cap)} · Crew slowly repairing`
                : `Cap ${cedi(cap)} · Crew maintaining`
              : `Cap ${cedi(cap)} · Assign crew to repair`
            : "Not owned yet",
        barPct: washPct,
        primaryAction,
        secondaryAction:
          owned && cond < 100 && !canRepair && primaryAction.id !== "assign_repair_front"
            ? { id: "assign_repair_front", label: "Assign Crew", kind: "open_ledger" as const, accent: "amber" as const }
            : null,
      };
    }

    // 4b. APARTMENT COMPOUND
    if (apartmentId && APARTMENT_MAP[apartmentId]) {
      const apt = APARTMENT_MAP[apartmentId];
      const owned = Boolean(p?.apartments?.[apartmentId]?.owned);
      const cond = Math.round(apartmentCond(p, apartmentId));
      const caretakerId = p?.apartment_assign?.[apartmentId];
      const caretaker = caretakerId ? crewList.find((c) => c && c.id === caretakerId && !c.injury && c.status !== "kidnapped") : null;
      const active = owned && cond >= CONDITION_THRESHOLDS.worn;
      return {
        stat1Label: "CAP",
        stat1Val: `+${active ? apt.crewBonus : 0}/${apt.crewBonus}`,
        stat2Label: "COND",
        stat2Val: owned ? `${cond}%` : `₵${Math.round(apt.cost / 1000)}K`,
        stat3Label: "CREW",
        stat3Val: caretaker ? "1" : "0",
        barLabel: !owned
          ? `T${apt.tier}`
          : caretaker
            ? `▲ +${STATION_REPAIR_RATE}%/m`
            : cond < CONDITION_THRESHOLDS.worn
              ? `OFF`
              : `▼ -0.2%/m`,
        barRight: !owned ? (apt.currency === "clean" ? "CLN" : "DRT") : caretaker ? caretaker.name : "—",
        barPct: owned ? cond : 100,
        primaryAction: { id: "open_apt_mgr", label: owned ? "Manage" : "Buy", kind: "open_ledger" as const, accent: (owned && !caretaker ? "rose" : "gold") as "rose" | "gold" },
        secondaryAction: null,
      };
    }

    // 5. CORE OPERATION COMPOUNDS
    let primaryAction: CompoundQuickAction =
      spec.stations[0]?.quickActions[0] || { id: "ledger", label: spec.defaultLedgerLabel, kind: "open_ledger", accent: "gold" };
    let secondaryAction: CompoundQuickAction | null =
      spec.stations[0]?.quickActions[1] && spec.stations[0].quickActions[1].kind !== "open_ledger"
        ? spec.stations[0].quickActions[1]
        : spec.stations[1]?.quickActions[0] && spec.stations[1].quickActions[0].kind !== "open_ledger"
          ? spec.stations[1].quickActions[0]
          : null;

    // Prevent dead primary CTA when nothing is ready to claim in Music Studio or Robbery
    if (primaryAction.kind === "music_claim_ready" && !readyStationIds.has("mixing_desk")) {
      primaryAction = { id: "ledger", label: spec.defaultLedgerLabel, kind: "open_ledger", accent: "gold" };
    }
    if (primaryAction.kind === "robbery_claim_ready" && !readyStationIds.has("convoy_table")) {
      primaryAction = { id: "ledger", label: spec.defaultLedgerLabel, kind: "open_ledger", accent: "rose" };
    }

    return {
      stat1Label: "CLEAN",
      stat1Val: cedi(p?.clean || 0),
      stat2Label: "DIRTY",
      stat2Val: cedi(p?.dirty || 0),
      stat3Label: "CREW",
      stat3Val: `${freeCrewCount}/${crewList.length}`,
      barLabel: `Crew Morale ${avgMorale}%`,
      barRight: `${spec.stations.length} Stations · Tap crew or props`,
      barPct: avgMorale,
      primaryAction,
      secondaryAction,
    };
  }, [p, d, isEmptyLot, isConstructionLot, plotId, playerPlot, derivedLandPlot, storyProgress, frontId, apartmentId, now, spec, readyStationIds]);

  // Unified HUD State (matching RivalBaseView & ConfidanteSuiteView)
  const [wallMode, setWallMode] = useState<SimsWallMode>("see_through");
  const [showLabels, setShowLabels] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<null | "ledger" | "roster">(null);
  const [isFS, setIsFS] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const camRef = useRef<HQCameraState>({
    x: (spec.bounds.minX + spec.bounds.maxX) * 0.5,
    y: (spec.bounds.minZ + spec.bounds.maxZ) * 0.5,
    zoom: 1.05,
    yaw: DEFAULT_ISO_YAW,
    pitch: DEFAULT_ISO_PITCH,
  });
  const clampCameraRef = useRef(
    (x: number, y: number, zoom: number, yaw = DEFAULT_ISO_YAW, pitch = DEFAULT_ISO_PITCH): HQCameraState => ({
      x: Math.max(spec.bounds.minX - 2, Math.min(spec.bounds.maxX + 2, x)),
      y: Math.max(spec.bounds.minZ - 2, Math.min(spec.bounds.maxZ + 2, y)),
      zoom: Math.max(0.65, Math.min(2.6, zoom)),
      yaw,
      pitch: Math.max(0.32, Math.min(1.08, pitch)),
    })
  );
  useEffect(() => {
    clampCameraRef.current = (x, y, zoom, yaw = DEFAULT_ISO_YAW, pitch = DEFAULT_ISO_PITCH) => ({
      x: Math.max(spec.bounds.minX - 2, Math.min(spec.bounds.maxX + 2, x)),
      y: Math.max(spec.bounds.minZ - 2, Math.min(spec.bounds.maxZ + 2, y)),
      zoom: Math.max(0.65, Math.min(2.6, zoom)),
      yaw,
      pitch: Math.max(0.32, Math.min(1.08, pitch)),
    });
  }, [spec.bounds]);

  const wasDragRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    mode: "pan" | "orbit";
    lastX: number;
    lastY: number;
    moved: number;
  }>({ active: false, mode: "pan", lastX: 0, lastY: 0, moved: 0 });
  const pinchDistRef = useRef<number | null>(null);

  const labelRefs = useRef<OperationLabelRefs>({ agents: {}, stations: {} });
  const livePosMapRef = useRef<Map<string, LiveAgentTrack>>(new Map());

  const selectedAgent = useMemo(
    () => (selectedAgentId ? sceneAgents.find((a) => a.id === selectedAgentId) || null : null),
    [sceneAgents, selectedAgentId]
  );
  const selectedVisitor = useMemo(
    () => (selectedAgentId && activeVisitor && selectedAgentId === activeVisitor.id ? activeVisitor : null),
    [selectedAgentId, activeVisitor]
  );
  const selectedStation = useMemo(
    () => (selectedStationId ? spec.stations.find((s) => s.id === selectedStationId) || null : null),
    [spec.stations, selectedStationId]
  );

  const handleSelectAgent = useCallback((id: string) => {
    setSelectedAgentId(id);
    setSelectedStationId(null);
    setSelectedRoomId(null);
  }, []);

  const handleSelectStation = useCallback(
    (stationId: string) => {
      const st = spec.stations.find((s) => s.id === stationId);
      if (!st) return;
      setSelectedAgentId(null);
      setSelectedStationId(stationId);
      setSelectedRoomId(st.roomId);
      camRef.current = clampCameraRef.current(st.x, st.z, Math.max(1.22, camRef.current.zoom), camRef.current.yaw, camRef.current.pitch);
    },
    [spec.stations]
  );

  const handleFloorClick = useCallback(
    (roomId: string) => {
      if (isEmptyLot) {
        setActiveDrawer("ledger");
        return;
      }
      setSelectedAgentId(null);
      setSelectedRoomId(roomId);
      const roomStation = spec.stations.find((s) => s.roomId === roomId);
      setSelectedStationId(roomStation ? roomStation.id : null);
    },
    [isEmptyLot, spec.stations]
  );

  const handleQuickAction = useCallback(
    (action: CompoundQuickAction) => {
      if (action.kind === "open_ledger") {
        setActiveDrawer("ledger");
        return;
      }
      if (action.kind === "vault_verify") {
        act("vault_deposit_verify", {}, { onResult: () => toast.success("Vault stash locked and verified.") });
        return;
      }
      if (action.kind === "vault_upgrade") {
        act("upgrade", { key: "vault" }, { onResult: () => toast.success("Safehouse Vault capacity expanded.") });
        return;
      }
      if (action.kind === "collect_all_plots") {
        act("collect", { hid: "all" }, {
          onResult: (r: any) => {
            const amt = Number(r?.collected || 0);
            if (amt > 0) toast.success(`Collected ${cedi(amt)} dirty cash into your stash.`);
            else toast.info("No unmanaged street cash ready right now.");
          },
        });
        return;
      }
      if (action.kind === "plot_unlock" && plotId !== undefined) {
        act("land_buy", { plot: plotId }, { onResult: () => toast.success(`Unlocked Plot #${plotId + 1}!`) });
        return;
      }
      if (action.kind === "plot_complete_build" && plotId !== undefined) {
        act("complete_hustle_build", { plot: plotId }, { onResult: () => toast.success("Business opened on this plot!") });
        return;
      }
      if (action.kind === "plot_rush_build" && plotId !== undefined) {
        act("rush_hustle_build", { plot: plotId }, { onResult: () => toast.success("Construction rushed and completed!") });
        return;
      }
      if (action.kind === "plot_collect" && plotId !== undefined) {
        if (!playerPlot?.hustleID) {
          setActiveDrawer("ledger");
          return;
        }
        act("collect", { hid: playerPlot.hustleID, plot: plotId }, {
          onResult: (r: any) => {
            const amt = Number(r?.collected || 0);
            if (amt > 0) toast.success(`Collected ${cedi(amt)} dirty cash.`);
            else toast.info("No cash accrued yet on this plot.");
          },
        });
        return;
      }
      if (action.kind === "plot_repair" && plotId !== undefined) {
        if (playerPlot?.hustleID && p && activeAssignedHustleCrew(p, playerPlot.hustleID, now, plotId).length > 0) {
          toast.info("Assigned crew is slowly repairing this hustle automatically.");
        } else {
          toast.info("Assign an active crew member so this hustle slowly repairs over time.");
          setActiveDrawer("ledger");
        }
        return;
      }
      if (action.kind === "front_launder" && frontId) {
        const fd = d?.fronts?.[frontId] || {};
        const cap = big(fd.cap || "0");
        const dirtyAmt = big(p?.dirty || "0");
        const washAmt = cap > 0n && dirtyAmt > cap ? cap : dirtyAmt;
        if (washAmt <= 0n) {
          toast.info("No dirty cash available to wash.");
          setActiveDrawer("ledger");
          return;
        }
        act("launder", { fid: frontId, amount: washAmt.toString() }, {
          onResult: (r: any) => toast.success(`Washing batch started (~${cedi(r?.clean || 0)} clean).`),
        });
        return;
      }
      if (action.kind === "front_collect_batch" && frontId) {
        const b = (p?.batches || []).find((x: any) => x.front === frontId);
        if (b && Number(b.end || 0) <= now) {
          act("collect_batch", { bid: b.id }, {
            onResult: (r: any) => toast.success(`Collected ${cedi(r?.clean || b.clean || 0)} clean cash!`),
          });
        } else {
          toast.info("No completed batch ready at this front yet.");
        }
        return;
      }
      if (action.kind === "front_repair" && frontId) {
        if (p && activeAssignedFrontCrew(p, frontId, now)) {
          toast.info("Assigned crew is slowly repairing this front business automatically.");
        } else {
          toast.info("Assign an active crew member so this front business slowly repairs over time.");
          setActiveDrawer("ledger");
        }
        return;
      }
      if (action.kind === "medical_checkup") {
        act("heal_crew", { checkup: true }, { onResult: () => toast.success("Crew medical check-up complete.") });
        return;
      }
      if (action.kind === "medical_bail_all") {
        act("heal_crew", { all: true }, { onResult: (r: any) => toast.success(`Bail cleared ${r?.healed?.length || 1} operative(s).`) });
        return;
      }
      if (action.kind === "medical_stim") {
        if ((p?.inv?.energy || 0) <= 0) {
          toast.info("No Malt & Energy in inventory — buy tonics in Shop or open Clinic.");
          setActiveDrawer("ledger");
          return;
        }
        act("use_item", { item: "energy" }, { onResult: () => toast.success("Malt & Energy stimulant administered.") });
        return;
      }
      if (action.kind === "music_claim_ready") {
        const booths: any[] = Array.isArray(p?.music_studio?.booths) ? p.music_studio.booths : [];
        const readyIdx = booths.findIndex((b) => b && b.trackId && Number(b.end || 0) > 0 && Number(b.end || 0) <= now);
        if (readyIdx !== -1) {
          act("music_claim", { booth: readyIdx }, { onResult: () => toast.success("Track royalties claimed.") });
        } else {
          setActiveDrawer("ledger");
        }
        return;
      }
      if (action.kind === "robbery_claim_ready") {
        const readyRob = (p?.robberies || []).find((r: any) => r && r.status === "active" && Number(r.end || 0) <= now);
        if (readyRob) {
          act("robbery_claim", { robbery_id: readyRob.id }, { onResult: () => toast.success("Convoy raid loot claimed.") });
        } else {
          setActiveDrawer("ledger");
        }
        return;
      }
      setActiveDrawer("ledger");
    },
    [act, plotId, playerPlot, frontId, p, d?.fronts, now]
  );

  const canRemoveAssignedCrew = useCallback((crewRef: any) => {
    const assign = String(crewRef?.assign || "");
    if (!assign) return false;
    if (
      assign.startsWith("heist") ||
      assign.startsWith("listed") ||
      assign.startsWith("build:") ||
      assign.startsWith("trafficking:") ||
      assign.startsWith("project:")
    ) {
      return false;
    }
    return true;
  }, []);

  const handleCrewQuickAction = useCallback(
    (crewId: string, kind: "train" | "bonus_dirty" | "unassign", crewName?: string) => {
      if (kind === "train") {
        act("crew_train", { crew_id: crewId, mode: "cash" }, { onResult: () => toast.success("Street Drill complete (+25 XP, +5% Morale).") });
      } else if (kind === "bonus_dirty") {
        act("crew_bonus", { crew_id: crewId, currency: "dirty" }, { onResult: () => toast.success("Spot morale bonus paid.") });
      } else {
        act(
          "unassign_crew",
          { crew_id: crewId },
          {
            onResult: () => {
              setSelectedAgentId(null);
              toast.success(`Removed ${crewName || "operative"} from operation.`);
            },
          }
        );
      }
    },
    [act]
  );

  // Camera gesture handlers
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement)?.closest("button, input, select, [data-compound-ui]")) return;
    wasDragRef.current = false;
    const isOrbit = e.button === 2 || e.shiftKey;
    dragStateRef.current = {
      active: true,
      mode: isOrbit ? "orbit" : "pan",
      lastX: e.clientX,
      lastY: e.clientY,
      moved: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    const dx = e.clientX - ds.lastX;
    const dy = e.clientY - ds.lastY;
    ds.lastX = e.clientX;
    ds.lastY = e.clientY;
    ds.moved += Math.hypot(dx, dy);
    if (ds.moved > 6) {
      wasDragRef.current = true;
    }
    const cam = camRef.current;
    if (ds.mode === "orbit") {
      camRef.current = clampCameraRef.current(cam.x, cam.y, cam.zoom, cam.yaw - dx * 0.007, cam.pitch + dy * 0.005);
    } else {
      const scale = 0.022 / Math.max(0.6, cam.zoom);
      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const wx = (-dx * cosY - dy * sinY) * scale;
      const wz = (dx * sinY - dy * cosY) * scale;
      camRef.current = clampCameraRef.current(cam.x + wx, cam.y + wz, cam.zoom, cam.yaw, cam.pitch);
    }
  };

  const onPointerUp = () => {
    dragStateRef.current.active = false;
    setTimeout(() => {
      wasDragRef.current = false;
    }, 30);
  };

  const onWheel = (e: React.WheelEvent) => {
    const cam = camRef.current;
    camRef.current = clampCameraRef.current(cam.x, cam.y, cam.zoom * (e.deltaY < 0 ? 1.1 : 0.91), cam.yaw, cam.pitch);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (pinchDistRef.current !== null) {
        const cam = camRef.current;
        camRef.current = clampCameraRef.current(cam.x, cam.y, cam.zoom * (dist / Math.max(1, pinchDistRef.current)), cam.yaw, cam.pitch);
      }
      pinchDistRef.current = dist;
    }
  };

  const onTouchEnd = () => {
    pinchDistRef.current = null;
  };

  const fitCompound = () => {
    camRef.current = clampCameraRef.current(
      (spec.bounds.minX + spec.bounds.maxX) * 0.5,
      (spec.bounds.minZ + spec.bounds.maxZ) * 0.5,
      1.05,
      DEFAULT_ISO_YAW,
      DEFAULT_ISO_PITCH
    );
  };

  const zoomBy = (factor: number) => {
    const cam = camRef.current;
    camRef.current = clampCameraRef.current(cam.x, cam.y, cam.zoom * factor, cam.yaw, cam.pitch);
  };

  const rotateIso = (delta: number) => {
    const cam = camRef.current;
    camRef.current = clampCameraRef.current(cam.x, cam.y, cam.zoom, cam.yaw + delta, cam.pitch);
  };

  const isFullscreenOverlay = embedded && isFS;
  const activeTrack = selectedAgent ? livePosMapRef.current.get(selectedAgent.id) : null;

  const viewportNode = (
    <div
      className={
        isFullscreenOverlay
          ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#0B0F17] text-zinc-100 select-none"
          : "relative flex h-[76dvh] min-h-[480px] flex-1 flex-col overflow-hidden bg-[#0B0F17] text-zinc-100 select-none"
      }
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onWheel={onWheel}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onContextMenu={(e) => e.preventDefault()}
      data-testid={`operation-compound-${spec.opKey}`}
    >
      {/* 3D Isometric World */}
      <div className="absolute inset-0">
        <EmpireDioramaCanvas camera={{ fov: 24, near: 0.4, far: 260, position: [18, 16, 18] }}>
          <OperationCompoundScene3D
            spec={spec}
            agents={sceneAgents}
            readyStationIds={readyStationIds}
            mapHour={mapHour}
            mapWeather={mapWeather}
            camRef={camRef}
            wasDragRef={wasDragRef}
            labelRefs={labelRefs}
            livePosMapRef={livePosMapRef}
            wallMode={wallMode}
            showLabels={showLabels}
            selectedAgentId={selectedAgentId}
            selectedStationId={selectedStationId}
            selectedRoomId={selectedRoomId}
            onSelectAgent={handleSelectAgent}
            onSelectStation={handleSelectStation}
            onFloorClick={handleFloorClick}
          />
        </EmpireDioramaCanvas>
      </div>

      {/* Floating 3D Portrait Pins (Exact RivalBaseView & ConfidanteSuiteView Style) */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
        {sceneAgents.map((ag) => {
          const isSel = selectedAgentId === ag.id;
          const borderCol = isSel ? "#FACC15" : ag.accentColor;
          return (
            <button
              key={ag.id}
              ref={(el) => {
                labelRefs.current.agents[ag.id] = el;
              }}
              type="button"
              title={`${ag.name} · ${ag.role}`}
              aria-label={`${ag.name} (${ag.role})`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                handleSelectAgent(ag.id);
              }}
              style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
              className="group absolute left-0 top-0 z-10 flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div
                className={`comic-dark relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ${
                  showLabels || isSel ? "gap-1.5 p-[2.5px] pr-2.5" : "p-[2.5px]"
                } ${isSel ? "scale-105" : "group-hover:scale-110 group-active:scale-95"}`}
                style={{
                  background: `linear-gradient(180deg, ${ag.accentColor}48 0%, rgba(14, 16, 24, 0.92) 100%)`,
                  borderWidth: "2.5px",
                  borderColor: borderCol,
                  boxShadow: isSel
                    ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.55)"
                    : `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 12px ${ag.accentColor}55, 0 4px 11px rgba(0,0,0,0.52)`,
                }}
              >
                <Portrait
                  crew={ag.crewRef || null}
                  player={p || null}
                  config={config || null}
                  look={ag.crewRef ? null : ag.portraitLook || null}
                  gender={ag.gender || "male"}
                  size={showLabels || isSel ? 22 : 28}
                  className="!rounded-[7px] !border-0 !shadow-none !bg-[#141821]"
                />
                {(showLabels || isSel) && (
                  <span className="font-display text-[9.5px] font-bold tracking-[0.02em] text-zinc-100 whitespace-nowrap leading-none">
                    {ag.name}
                  </span>
                )}
              </div>
              <WorldPinAnchor accent={ag.accentColor} isSelected={isSel} />
            </button>
          );
        })}

        {spec.stations.map((st) => {
          const isSel = selectedStationId === st.id;
          const isReady = readyStationIds.has(st.id);
          return (
            <button
              key={st.id}
              ref={(el) => {
                labelRefs.current.stations[st.id] = el;
              }}
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                handleSelectStation(st.id);
              }}
              style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
              className="absolute left-0 top-0 z-[9] flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div
                className={`rounded-lg border px-2 py-0.5 text-[10px] font-display font-bold uppercase tracking-wide whitespace-nowrap shadow ${
                  isSel
                    ? "border-amber-300 bg-amber-400 text-zinc-950"
                    : isReady
                      ? "border-emerald-400 bg-emerald-950/95 text-emerald-200"
                      : "border-white/20 bg-[#0B0F17]/95 text-zinc-100"
                }`}
              >
                {st.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* Unified Top Floating Toolbars */}
      <div
        data-compound-ui
        className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-2"
        style={
          isFullscreenOverlay
            ? {
                top: "calc(0.625rem + env(safe-area-inset-top, 0px))",
                left: "calc(0.625rem + env(safe-area-inset-left, 0px))",
                right: "calc(0.625rem + env(safe-area-inset-right, 0px))",
              }
            : undefined
        }
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div>
          {!embedded && onClose && (
            <CompoundToolbarGroup>
              <CompoundIconButton onClick={onClose} title="Back" ariaLabel="Close Compound" tone="neutral">
                <ArrowLeft className="h-3.5 w-3.5" />
              </CompoundIconButton>
            </CompoundToolbarGroup>
          )}
        </div>

        <CompoundToolbarGroup>
          {!isOpenLot && (
            <CompoundIconButton
              onClick={() => setWallMode((prev) => nextWallMode(prev))}
              title={`Wall View: ${wallMode === "see_through" ? "See-Through" : wallMode === "cutaway" ? "Cutaway" : "Full Walls"}`}
              ariaLabel="Toggle Wall Mode"
              active={wallMode !== "full"}
              tone={wallMode === "see_through" ? "teal" : "amber"}
            >
              <Layers className="h-3.5 w-3.5" />
            </CompoundIconButton>
          )}
          {(agents.length > 0 || spec.stations.length > 0) && (
            <CompoundIconButton
              onClick={() => setShowLabels((v) => !v)}
              title={showLabels ? "Hide Pin Labels" : "Show Pin Labels"}
              active={showLabels}
              tone="amber"
            >
              <Tag className="h-3.5 w-3.5" />
            </CompoundIconButton>
          )}
          <CompoundIconButton onClick={fitCompound} title="Reset Camera" tone="amber">
            <Scan className="h-3.5 w-3.5" />
          </CompoundIconButton>
          {embedded && (
            <CompoundIconButton
              onClick={() => setIsFS((f) => !f)}
              title={isFS ? "Exit Fullscreen" : "Fullscreen"}
              active={isFS}
              tone="amber"
            >
              {isFS ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </CompoundIconButton>
          )}
        </CompoundToolbarGroup>
      </div>

      {/* Bottom-Right Minimal Camera Controls */}
      <CompoundCameraControls
        onZoomIn={() => zoomBy(1.16)}
        onZoomOut={() => zoomBy(0.86)}
        onRotate={() => rotateIso(Math.PI / 4)}
        tone="amber"
        className={`absolute right-2.5 z-20 ${selectedAgent || selectedStation ? "bottom-[122px]" : "bottom-[66px]"}`}
        style={
          isFullscreenOverlay
            ? {
                bottom:
                  selectedAgent || selectedStation
                    ? "calc(7.6rem + env(safe-area-inset-bottom, 0px))"
                    : "calc(4.15rem + env(safe-area-inset-bottom, 0px))",
                right: "calc(0.625rem + env(safe-area-inset-right, 0px))",
              }
            : undefined
        }
      />

      {/* Unified Bottom Command Dock & Inspect Cards */}
      <div
        data-compound-ui
        className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col items-center gap-1.5"
        style={isFullscreenOverlay ? { bottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))" } : undefined}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {selectedAgent && (
          <CompoundInspectCard
            borderClass="border-amber-400/50"
            onClose={() => setSelectedAgentId(null)}
            header={
              <div className="flex items-center gap-2.5 min-w-0">
                <Portrait
                  crew={selectedAgent.crewRef || null}
                  player={p || null}
                  config={config || null}
                  look={selectedAgent.crewRef ? null : selectedAgent.portraitLook || null}
                  gender={selectedAgent.gender || "male"}
                  size={40}
                  className="!rounded-[8px] !border-amber-400/70 !bg-[#151923] shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-display text-[13px] font-bold uppercase text-amber-200 truncate">
                    {selectedAgent.name}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-300 truncate mt-0.5 tabular-nums">
                    {selectedVisitor
                      ? `${selectedVisitor.badge.toUpperCase()} · ${selectedVisitor.role}`
                      : selectedAgent.isPlayerCrew
                        ? `${selectedAgent.role} · LV ${selectedAgent.level} · MORALE ${selectedAgent.morale}%`
                        : `${selectedAgent.role} · SPECIALIST`}
                  </div>
                  <div className="text-[10px] font-mono text-amber-300/90 mt-0.5 leading-snug">
                    {selectedVisitor
                      ? selectedVisitor.message
                      : `${activeTrack?.activity || "On Duty"}${selectedAgent.isPlayerCrew && selectedAgent.crewRef?.assign ? " · Assigned here" : ""}`}
                  </div>
                </div>
              </div>
            }
            actions={
              selectedVisitor ? (
                <>
                  <CompoundDockButton
                    onClick={() => {
                      act(
                        "compound_visitor_action",
                        {
                          slotKey: selectedVisitor.slotKey,
                          opKey: spec.title,
                          actionId: selectedVisitor.actionId,
                          plotId,
                          frontId,
                        },
                        {
                          onResult: (res: any) => {
                            if (selectedVisitor.actionId === "serve_customer") {
                              toast.success(`${selectedVisitor.name} tipped ${cedi(res?.reward || 0)} clean!`);
                            } else if (selectedVisitor.actionId === "accept_delivery") {
                              toast.success(res?.boosted ? "Delivery unpacked (+8% condition)!" : `Surplus flipped (+${cedi(res?.reward || 0)} dirty)!`);
                            } else if (selectedVisitor.actionId === "chase_scout") {
                              toast.success(`Chased off scout! +${cedi(res?.reward || 0)} dirty & +Respect.`);
                            } else {
                              toast.info(res?.heatDrop ? `Patrol cooled off (−${res.heatDrop} Heat).` : "Patrol waved on cleanly.");
                            }
                            setSelectedAgentId(null);
                          },
                        }
                      );
                    }}
                    testId="compound-visitor-action-btn"
                    variant="primary"
                    tone="emerald"
                    className="flex-1"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{selectedVisitor.actionLabel}</span>
                  </CompoundDockButton>
                  <CompoundDockButton onClick={() => setSelectedAgentId(null)} variant="ghost">
                    <span>Ignore</span>
                  </CompoundDockButton>
                </>
              ) : selectedAgent.isPlayerCrew && selectedAgent.crewId ? (
                <>
                  {canRemoveAssignedCrew(selectedAgent.crewRef) && (
                    <CompoundDockButton
                      onClick={() => handleCrewQuickAction(selectedAgent.crewId!, "unassign", selectedAgent.name)}
                      variant="primary"
                      tone="rose"
                      className="flex-1"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </CompoundDockButton>
                  )}
                  <CompoundDockButton
                    onClick={() => handleCrewQuickAction(selectedAgent.crewId!, "train")}
                    title="Drill"
                    ariaLabel="Drill"
                    variant="subtle"
                    tone="amber"
                    iconOnly
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                  <CompoundDockButton
                    onClick={() => handleCrewQuickAction(selectedAgent.crewId!, "bonus_dirty")}
                    title="Bonus"
                    ariaLabel="Bonus"
                    variant="primary"
                    tone="emerald"
                    iconOnly
                  >
                    <Coins className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                </>
              ) : (
                <>
                  <CompoundDockButton onClick={() => setActiveDrawer("roster")} title="Roster" ariaLabel="Roster" variant="subtle" tone="amber" iconOnly>
                    <Users className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                  <CompoundDockButton onClick={() => setActiveDrawer("ledger")} title="Manage" ariaLabel="Manage" variant="primary" tone="emerald" iconOnly>
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                </>
              )
            }
          />
        )}

        {selectedStation && !selectedAgent && (
          <CompoundInspectCard
            onClose={() => {
              setSelectedStationId(null);
              setSelectedRoomId(null);
            }}
            closeLabel="Close Station Card"
            header={
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <MapPinGlyph glyphId={glyphKey} accent={spec.accentColor} size={15} />
                  <span className="font-display text-[13px] font-bold uppercase text-white truncate">
                    {selectedStation.label}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] font-mono text-zinc-400 truncate">
                  {selectedStation.subtitle}
                </div>
              </div>
            }
            actions={
              <div className="flex flex-1 flex-wrap items-center gap-1.5">
                {selectedStation.quickActions.map((qa, idx) => (
                  <CompoundDockButton
                    key={qa.id}
                    onClick={() => handleQuickAction(qa)}
                    variant={idx === 0 ? "primary" : "subtle"}
                    tone={accentToTone(qa.accent)}
                    className="flex-1 min-w-[100px]"
                  >
                    <span className="truncate">{qa.label}</span>
                  </CompoundDockButton>
                ))}
              </div>
            }
          />
        )}

        {!selectedAgent && !selectedStation && (
          <CompoundDock accentColor={spec.accentColor} testId="operation-compound-dock">
            <button
              type="button"
              onClick={() => setActiveDrawer("ledger")}
              className="min-w-0 flex-1 text-left space-y-1"
            >
              <div className="flex items-center gap-2 text-[10.5px] font-mono tabular-nums truncate">
                <span className={`inline-flex items-center gap-0.5 font-bold ${hasAnyReady ? "text-emerald-300" : "text-emerald-400"}`}>
                  {apartmentId ? <Users className="h-3 w-3 shrink-0" /> : null}
                  {hudMetrics.stat1Val}
                </span>
                <span className="inline-flex items-center gap-0.5 text-zinc-200 font-bold">
                  {apartmentId ? <ShieldCheck className="h-3 w-3 shrink-0 text-sky-300" /> : null}
                  {hudMetrics.stat2Val}
                </span>
                <span className="inline-flex items-center gap-0.5 text-zinc-400">
                  {apartmentId ? <Wrench className="h-3 w-3 shrink-0 text-amber-300" /> : null}
                  {hudMetrics.stat3Val}
                </span>
              </div>
              <div className="h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(4, hudMetrics.barPct))}%`,
                    backgroundColor: spec.accentColor,
                  }}
                />
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {activeVisitor && (
                <CompoundDockButton
                  onClick={() => handleSelectAgent(activeVisitor.id)}
                  testId="compound-visitor-alert-btn"
                  variant="subtle"
                  tone="amber"
                  style={{
                    borderColor: `${activeVisitor.accentColor}88`,
                    backgroundColor: `${activeVisitor.accentColor}22`,
                    color: "#FFFFFF",
                  }}
                  title={activeVisitor.message}
                  ariaLabel={activeVisitor.badge}
                  iconOnly
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: activeVisitor.accentColor }} />
                </CompoundDockButton>
              )}
              {agents.length > 0 && (
                <CompoundDockButton
                  onClick={() => setActiveDrawer("roster")}
                  title="Crew & Stations"
                  ariaLabel="Crew & Stations"
                  variant="ghost"
                >
                  <Users className="h-3.5 w-3.5 text-amber-300" />
                  <span className="font-mono tabular-nums">{agents.length}</span>
                </CompoundDockButton>
              )}
              <CompoundDockButton
                onClick={() => handleQuickAction(hudMetrics.primaryAction)}
                title={hudMetrics.primaryAction.label}
                ariaLabel={hudMetrics.primaryAction.label}
                variant="primary"
                tone={accentToTone(hudMetrics.primaryAction.accent)}
                iconOnly={hudMetrics.primaryAction.id === "open_apt_mgr" || hudMetrics.primaryAction.kind === "open_ledger"}
              >
                {hudMetrics.primaryAction.id === "open_apt_mgr" ? (
                  hudMetrics.primaryAction.label === "Buy" ? <ShoppingCart className="h-3.5 w-3.5" /> : <Wrench className="h-3.5 w-3.5" />
                ) : hudMetrics.primaryAction.kind === "open_ledger" ? (
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                ) : (
                  <span>{hudMetrics.primaryAction.label}</span>
                )}
              </CompoundDockButton>
            </div>
          </CompoundDock>
        )}
      </div>

      {/* Native BottomSheet Drawer: Crew & Stations Roster */}
      {activeDrawer === "roster" && (
        <BottomSheet
          title={`${spec.title} · Roster`}
          kicker="Tap any operative to inspect or remove · Tap any station to focus"
          onClose={() => setActiveDrawer(null)}
          maxH="72dvh"
        >
          <div className="space-y-3 p-1">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Personnel On Site ({agents.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {agents.map((ag) => {
                  const removable = ag.isPlayerCrew && ag.crewId && canRemoveAssignedCrew(ag.crewRef);
                  return (
                    <div
                      key={ag.id}
                      className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#121621] p-2 hover:border-amber-400/60"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectAgent(ag.id);
                          setActiveDrawer(null);
                        }}
                        className="btn-press flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <Portrait
                          crew={ag.crewRef || null}
                          player={p || null}
                          config={config || null}
                          look={ag.crewRef ? null : ag.portraitLook || null}
                          gender={ag.gender || "male"}
                          size={36}
                          className="!rounded-[7px] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-xs font-bold uppercase text-zinc-100 truncate">
                            {ag.name}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 truncate">
                            {ag.role}
                            {ag.isPlayerCrew ? ` · Lv.${ag.level} · ${ag.morale}% Morale` : " · Compound Staff"}
                          </div>
                        </div>
                      </button>
                      {removable ? (
                        <button
                          type="button"
                          title="Remove"
                          aria-label="Remove"
                          onClick={() => handleCrewQuickAction(ag.crewId!, "unassign", ag.name)}
                          className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/70 bg-rose-600/85 text-white hover:bg-rose-500"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="shrink-0 font-mono text-[9px] font-bold uppercase text-zinc-500">
                          {ag.isPlayerCrew ? "●" : "○"}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {spec.stations.length > 0 && (
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Interactive 3D Workstations ({spec.stations.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {spec.stations.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setSelectedAgentId(null);
                        setSelectedStationId(st.id);
                        setSelectedRoomId(st.roomId);
                        camRef.current = clampCameraRef.current(st.x, st.z, 1.32, camRef.current.yaw, camRef.current.pitch);
                        setActiveDrawer(null);
                      }}
                      className="btn-press flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#121621] p-2.5 text-left hover:border-amber-400/60"
                    >
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold uppercase text-amber-200 truncate">
                          {st.label}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400 truncate">{st.subtitle}</div>
                      </div>
                      <Target className="h-4 w-4 text-amber-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </BottomSheet>
      )}

      {/* Native BottomSheet Drawer: Deep Management Ledger */}
      {activeDrawer === "ledger" && children && (
        <BottomSheet
          title={ledgerTitle || spec.defaultLedgerLabel}
          kicker={spec.title}
          onClose={() => setActiveDrawer(null)}
          maxH="84dvh"
        >
          {children}
        </BottomSheet>
      )}
    </div>
  );

  if (isFullscreenOverlay && typeof document !== "undefined") {
    return createPortal(viewportNode, document.body);
  }
  return viewportNode;
}
