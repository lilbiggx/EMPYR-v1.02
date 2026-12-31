import { ensureSideBusinesses, SIDE_BIZ_SPECS, type SideBizKey } from "./sideBusinesses";

export type AuditSeverity = "error" | "warn";

export interface SaveAuditIssue {
  id: string;
  path: string;
  severity: AuditSeverity;
  message: string;
  repairable: boolean;
}

export interface SaveAuditReport {
  ok: boolean;
  errorCount: number;
  warningCount: number;
  checkedAt: number;
  schemaVersion: number;
  sideBusinessKeys: number;
  workshopSiteCount: number;
  issues: SaveAuditIssue[];
}

export interface SaveRepairResult {
  repairedCount: number;
  actions: string[];
  audit: SaveAuditReport;
}

function isFiniteNonNeg(val: unknown): boolean {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0;
}

function isValidCashString(val: unknown): boolean {
  if (typeof val === "number") return Number.isFinite(val) && val >= 0;
  if (typeof val !== "string") return false;
  if (!/^\d+$/.test(val.trim())) return false;
  return true;
}

export function validateAndAuditPlayerSave(
  p: any,
  nowSec = Date.now() / 1000
): SaveAuditReport {
  const issues: SaveAuditIssue[] = [];
  if (!p || typeof p !== "object") {
    issues.push({
      id: "root_missing",
      path: "player",
      severity: "error",
      message: "Player save root object is missing or invalid",
      repairable: false,
    });
    return {
      ok: false,
      errorCount: 1,
      warningCount: 0,
      checkedAt: nowSec,
      schemaVersion: 0,
      sideBusinessKeys: 0,
      workshopSiteCount: 0,
      issues,
    };
  }

  if (!p.user_id || typeof p.user_id !== "string") {
    issues.push({ id: "missing_uid", path: "user_id", severity: "error", message: "Missing user_id identifier", repairable: true });
  }
  if (!p.name || typeof p.name !== "string") {
    issues.push({ id: "missing_name", path: "name", severity: "warn", message: "Missing boss name", repairable: true });
  }
  if (!isValidCashString(p.clean)) {
    issues.push({ id: "bad_clean_cash", path: "clean", severity: "error", message: `Invalid clean cash value: ${String(p.clean)}`, repairable: true });
  }
  if (!isValidCashString(p.dirty)) {
    issues.push({ id: "bad_dirty_cash", path: "dirty", severity: "error", message: `Invalid dirty cash value: ${String(p.dirty)}`, repairable: true });
  }
  if (!Number.isFinite(Number(p.level)) || Number(p.level) < 1) {
    issues.push({ id: "bad_level", path: "level", severity: "error", message: `Invalid boss level: ${String(p.level)}`, repairable: true });
  }
  if (!isFiniteNonNeg(p.xp)) {
    issues.push({ id: "bad_xp", path: "xp", severity: "error", message: `Invalid boss xp: ${String(p.xp)}`, repairable: true });
  }
  const heatNum = Number(p.heat);
  if (!Number.isFinite(heatNum) || heatNum < 0 || heatNum > 100) {
    issues.push({ id: "heat_oob", path: "heat", severity: "error", message: `Heat out of [0,100] bounds: ${String(p.heat)}`, repairable: true });
  }

  const crewArr = Array.isArray(p.crew) ? p.crew : null;
  if (!crewArr) {
    issues.push({ id: "crew_not_array", path: "crew", severity: "error", message: "Crew roster is not an array", repairable: true });
  } else {
    const seenCrew = new Set<string>();
    const crewIds = new Set<string>();
    crewArr.forEach((c: any, idx: number) => {
      if (!c || typeof c !== "object" || !c.id) {
        issues.push({ id: `crew_entry_${idx}`, path: `crew[${idx}]`, severity: "error", message: "Corrupt crew entry without id", repairable: true });
        return;
      }
      if (seenCrew.has(c.id)) {
        issues.push({ id: `crew_dup_${c.id}`, path: `crew[${idx}].id`, severity: "error", message: `Duplicate crew id ${c.id}`, repairable: true });
      }
      seenCrew.add(c.id);
      crewIds.add(c.id);
      if (!Number.isFinite(Number(c.lvl)) || Number(c.lvl) < 1) {
        issues.push({ id: `crew_lvl_${c.id}`, path: `crew[${idx}].lvl`, severity: "warn", message: `${c.name || c.id} invalid lvl`, repairable: true });
      }
      if (c.morale !== undefined && (!Number.isFinite(Number(c.morale)) || Number(c.morale) < 0 || Number(c.morale) > 100)) {
        issues.push({ id: `crew_morale_${c.id}`, path: `crew[${idx}].morale`, severity: "warn", message: `${c.name || c.id} morale out of [0,100]`, repairable: true });
      }
      if (c.hp !== undefined && (!Number.isFinite(Number(c.hp)) || Number(c.hp) < 0)) {
        issues.push({ id: `crew_hp_${c.id}`, path: `crew[${idx}].hp`, severity: "error", message: `${c.name || c.id} negative/NaN hp`, repairable: true });
      }
    });

    for (const [k, cid] of Object.entries(p.front_assign || {})) {
      if (cid && !crewIds.has(String(cid))) {
        issues.push({ id: `orphan_front_${k}`, path: `front_assign.${k}`, severity: "warn", message: `Orphan front assignment (${String(cid)})`, repairable: true });
      }
    }
    for (const [k, ids] of Object.entries(p.facility_assign || {})) {
      if (Array.isArray(ids) && ids.some((cid) => cid && !crewIds.has(String(cid)))) {
        issues.push({ id: `orphan_fac_${k}`, path: `facility_assign.${k}`, severity: "warn", message: `Orphan facility assignment in ${k}`, repairable: true });
      }
    }
    for (const [k, ids] of Object.entries(p.plot_hustle_managers || {})) {
      if (Array.isArray(ids) && ids.some((cid) => cid && !crewIds.has(String(cid)))) {
        issues.push({ id: `orphan_plot_${k}`, path: `plot_hustle_managers.${k}`, severity: "warn", message: `Orphan plot manager on plot ${k}`, repairable: true });
      }
    }
  }

  const sideBiz = p.side_businesses;
  const sideBusinessKeys = sideBiz && typeof sideBiz === "object" ? Object.keys(sideBiz).length : 0;
  if (!sideBiz || typeof sideBiz !== "object") {
    issues.push({ id: "side_biz_missing", path: "side_businesses", severity: "warn", message: "Side businesses container uninitialized", repairable: true });
  } else {
    (Object.keys(SIDE_BIZ_SPECS) as SideBizKey[]).forEach((k) => {
      if (!sideBiz[k] || typeof sideBiz[k] !== "object") {
        issues.push({ id: `side_biz_${k}`, path: `side_businesses.${k}`, severity: "warn", message: `Missing side business schema for ${k}`, repairable: true });
      }
    });
  }

  const workshopSites = p.facility_sites?.workshop;
  const workshopSiteCount = workshopSites && typeof workshopSites === "object" ? Object.keys(workshopSites).length : 0;

  if (p.enemy_hp && typeof p.enemy_hp === "object") {
    for (const [k, v] of Object.entries(p.enemy_hp)) {
      if (!Number.isFinite(Number(v)) || Number(v) < 0) {
        issues.push({ id: `enemy_hp_${k}`, path: `enemy_hp.${k}`, severity: "error", message: `Corrupt enemy HP entry for ${k}`, repairable: true });
      }
    }
  }

  const seenHustles = new Set<string>();
  const seenFronts = new Set<string>();
  if (Array.isArray(p.player_plots)) {
    p.player_plots.forEach((pl: any, idx: number) => {
      if (!pl || typeof pl !== "object") return;
      if (pl.hustleID) {
        if (seenHustles.has(pl.hustleID)) {
          issues.push({ id: `dup_plot_h_${pl.hustleID}`, path: `player_plots[${idx}]`, severity: "warn", message: `Duplicate plot hustle ${pl.hustleID}`, repairable: true });
        }
        seenHustles.add(pl.hustleID);
      }
      if (pl.frontID) {
        if (seenFronts.has(pl.frontID)) {
          issues.push({ id: `dup_plot_f_${pl.frontID}`, path: `player_plots[${idx}]`, severity: "warn", message: `Duplicate plot front ${pl.frontID}`, repairable: true });
        }
        seenFronts.add(pl.frontID);
      }
    });
  }

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warn").length;
  return {
    ok: errorCount === 0,
    errorCount,
    warningCount,
    checkedAt: nowSec,
    schemaVersion: Number(p.version || 0),
    sideBusinessKeys,
    workshopSiteCount,
    issues,
  };
}

export function repairPlayerSave(p: any, nowSec = Date.now() / 1000): SaveRepairResult {
  const actions: string[] = [];
  if (!p || typeof p !== "object") {
    return { repairedCount: 0, actions, audit: validateAndAuditPlayerSave(p, nowSec) };
  }

  const fixCash = (field: "clean" | "dirty" | "lifetime", fallback = "0") => {
    if (!isValidCashString(p[field])) {
      const n = Math.max(0, Math.floor(Number(p[field]) || 0));
      p[field] = Number.isFinite(n) ? String(n) : fallback;
      actions.push(`Normalized ${field} cash string`);
    } else if (typeof p[field] === "number") {
      p[field] = String(Math.max(0, Math.floor(p[field])));
      actions.push(`Converted ${field} cash to canonical string`);
    }
  };
  fixCash("clean", "0");
  fixCash("dirty", "0");
  fixCash("lifetime", "20");

  if (!p.user_id || typeof p.user_id !== "string") {
    p.user_id = "boss_offline_1";
    actions.push("Assigned fallback user_id");
  }
  if (!p.name || typeof p.name !== "string") {
    p.name = "Kofi Bullet";
    actions.push("Restored default boss name");
  }
  if (!Number.isFinite(Number(p.level)) || Number(p.level) < 1) {
    p.level = 1;
    actions.push("Clamped boss level to >= 1");
  }
  if (!isFiniteNonNeg(p.xp)) {
    p.xp = 0;
    actions.push("Reset invalid boss XP to 0");
  }
  const h = Number(p.heat);
  if (!Number.isFinite(h) || h < 0 || h > 100) {
    p.heat = Math.max(0, Math.min(100, Number.isFinite(h) ? Math.round(h * 100) / 100 : 0));
    actions.push("Clamped heat to [0, 100]");
  }

  if (!Array.isArray(p.crew)) {
    p.crew = [];
    actions.push("Initialized crew array");
  } else {
    const seen = new Set<string>();
    const cleanCrew: any[] = [];
    for (const c of p.crew) {
      if (!c || typeof c !== "object" || !c.id || seen.has(c.id)) {
        actions.push("Removed corrupt/duplicate crew entry");
        continue;
      }
      seen.add(c.id);
      if (!Number.isFinite(Number(c.lvl)) || Number(c.lvl) < 1) {
        c.lvl = 1;
        actions.push(`Fixed level for ${c.name || c.id}`);
      }
      if (c.morale !== undefined && (!Number.isFinite(Number(c.morale)) || Number(c.morale) < 0 || Number(c.morale) > 100)) {
        c.morale = Math.max(0, Math.min(100, Number.isFinite(Number(c.morale)) ? Number(c.morale) : 85));
        actions.push(`Clamped morale for ${c.name || c.id}`);
      }
      if (c.hp !== undefined && (!Number.isFinite(Number(c.hp)) || Number(c.hp) < 0)) {
        c.hp = 0;
        actions.push(`Clamped HP for ${c.name || c.id}`);
      }
      cleanCrew.push(c);
    }
    p.crew = cleanCrew;
  }

  const crewIds = new Set((p.crew || []).map((c: any) => String(c.id)));
  if (p.front_assign && typeof p.front_assign === "object") {
    for (const [k, cid] of Object.entries(p.front_assign)) {
      if (cid && !crewIds.has(String(cid))) {
        delete p.front_assign[k];
        actions.push(`Cleared orphan front_assign.${k}`);
      }
    }
  }
  if (p.facility_assign && typeof p.facility_assign === "object") {
    for (const [k, ids] of Object.entries(p.facility_assign)) {
      if (Array.isArray(ids)) {
        const filtered = ids.filter((cid) => cid && crewIds.has(String(cid)));
        if (filtered.length !== ids.length) {
          p.facility_assign[k] = filtered;
          actions.push(`Pruned orphan facility_assign.${k}`);
        }
      }
    }
  }
  if (p.plot_hustle_managers && typeof p.plot_hustle_managers === "object") {
    for (const [k, ids] of Object.entries(p.plot_hustle_managers)) {
      if (Array.isArray(ids)) {
        const filtered = ids.filter((cid) => cid && crewIds.has(String(cid)));
        if (filtered.length !== ids.length) {
          p.plot_hustle_managers[k] = filtered;
          actions.push(`Pruned orphan plot manager on plot ${k}`);
        }
      }
    }
  }

  if (p.enemy_hp && typeof p.enemy_hp === "object") {
    for (const [k, v] of Object.entries(p.enemy_hp)) {
      if (!Number.isFinite(Number(v)) || Number(v) < 0) {
        delete p.enemy_hp[k];
        actions.push(`Removed corrupt enemy_hp.${k}`);
      }
    }
  }

  if (Array.isArray(p.player_plots)) {
    const seenH = new Set<string>();
    const seenF = new Set<string>();
    p.player_plots.forEach((pl: any, idx: number) => {
      if (!pl || typeof pl !== "object") return;
      if (pl.hustleID) {
        if (seenH.has(pl.hustleID)) {
          pl.hustleID = null;
          actions.push(`Cleared duplicate hustle on plot ${idx}`);
        } else {
          seenH.add(pl.hustleID);
        }
      }
      if (pl.frontID) {
        if (seenF.has(pl.frontID)) {
          pl.frontID = null;
          actions.push(`Cleared duplicate front on plot ${idx}`);
        } else {
          seenF.add(pl.frontID);
        }
      }
    });
  }

  const prevSideBizMissing = !p.side_businesses || typeof p.side_businesses !== "object";
  ensureSideBusinesses(p, nowSec);
  if (prevSideBizMissing) actions.push("Initialized side_businesses schema");

  return {
    repairedCount: actions.length,
    actions,
    audit: validateAndAuditPlayerSave(p, nowSec),
  };
}
