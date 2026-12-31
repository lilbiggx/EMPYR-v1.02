import { useMemo, useState } from "react";
import { toast } from "../../../lib/toastGate";
import { SAVE_KEY, useGame, useGamePick } from "../../../store/game";
import { B, Box, Label, Row, fmtN, inputCls, runTT } from "./ttShared";

const PROFILES_KEY = "ge_test_profiles";

export function AuditLogTab() {
  const p = useGame((s) => s.player);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const logs = useMemo(() => {
    const list = [];
    (p.log || []).forEach((l, idx) => {
      list.push({ id: `log_${l.t}_${idx}`, t: l.t, type: "log", kind: l.kind || "info", desc: l.msg });
    });
    (p.cash_statement || []).forEach((s) => {
      list.push({
        id: s.id || `cash_${s.t}`,
        t: s.t,
        type: "cash",
        category: s.category,
        desc: s.description,
        amount: s.amount,
        flow: s.type,
        cur: s.currency,
        balD: s.balance_dirty,
        balC: s.balance_clean,
      });
    });
    (p.heat_log || []).forEach((h, idx) => {
      list.push({
        id: h.id || `heat_${h.t}_${idx}`,
        t: h.t,
        type: "heat",
        category: h.category || "Crime History",
        desc: `${h.charge || h.category} (${h.heatBefore ?? "?"}% -> ${h.heatAfter ?? "?"}%)`,
        delta: h.delta,
        action: h.action,
      });
    });
    list.sort((a, b) => b.t - a.t);
    return list;
  }, [p.log, p.cash_statement, p.heat_log]);

  const filtered = logs.filter((item) => {
    if (filter === "cash" && item.type !== "cash") return false;
    if (filter === "heat" && item.type !== "heat") return false;
    if (filter === "log" && item.type !== "log") return false;
    if (filter === "warn" && item.kind !== "warn" && item.kind !== "bad") return false;
    if (filter === "event" && !item.desc?.toUpperCase().includes("EVENT") && !item.desc?.toUpperCase().includes("RAID") && !item.desc?.toUpperCase().includes("CRISIS")) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const matchDesc = item.desc?.toLowerCase().includes(q);
      const matchCat = item.category?.toLowerCase().includes(q);
      if (!matchDesc && !matchCat) return false;
    }
    return true;
  });

  const exportAudit = () => {
    const blob = new Blob([JSON.stringify({ player: p.name, exported_at: new Date().toISOString(), audit_records: logs }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit_log_${p.name}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Audit log exported as JSON!");
  };

  return (
    <div data-testid="tt-tab-audit" className="space-y-3">
      <Box title="System, Financial & Crime History Audit">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 tabular-nums">
          <span>
            Tracking <b>{logs.length}</b> records ({p.cash_statement?.length || 0} ledger, {p.heat_log?.length || 0} crime history, {p.log?.length || 0} system)
          </span>
          <div className="flex flex-wrap gap-1.5">
            <B className="!min-h-[32px] !px-2.5 text-[10px]" onClick={() => runTT("heat_log", { action: "seed", delta: 12 }, "Added Crime History entry")} data-testid="tt-heatlog-seed">
              +Crime History
            </B>
            <B variant="red" className="!min-h-[32px] !px-2.5 text-[10px]" onClick={() => runTT("heat_log", { action: "clear" }, "Cleared Crime History")} data-testid="tt-heatlog-clear">
              Clear Crime Log
            </B>
            <B variant="gold" className="!min-h-[32px] !px-3 text-[10px]" onClick={exportAudit}>Export JSON</B>
          </div>
        </div>
        <div className="mt-2">
          <input type="text" placeholder="Search audit records..." value={query} onChange={(e) => setQuery(e.target.value)} className={inputCls} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {[
            ["all", "All Records"],
            ["heat", "Crime History"],
            ["cash", "Financial Ledger"],
            ["log", "System Logs"],
            ["event", "Events & Raids"],
            ["warn", "Warnings & Errors"],
          ].map(([k, label]) => (
            <B key={k} variant={filter === k ? "gold" : "ghost"} className="!min-h-[30px] !px-2.5 !py-1 text-[10px]" onClick={() => setFilter(k)} data-testid={`tt-audit-filter-${k}`}>
              {label}
            </B>
          ))}
        </div>
      </Box>
      <Box title={`Filtered Entries (${filtered.length})`}>
        <div className="max-h-[55dvh] space-y-1.5 overflow-y-auto font-mono text-[11px] tabular-nums">
          {filtered.slice(0, 150).map((it) => (
            <div key={it.id} className="flex flex-col gap-0.5 border-b border-zinc-800/80 bg-black/40 p-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">{new Date(it.t * 1000).toLocaleTimeString()}</span>
                {it.type === "cash" ? (
                  <span className={`text-[10px] font-bold ${it.flow === "inflow" ? "text-kgreen" : "text-blood"}`}>
                    {it.flow === "inflow" ? "+" : "-"}GH₵{fmtN(it.amount)} {it.cur}
                  </span>
                ) : it.type === "heat" ? (
                  <span className={`text-[10px] font-bold ${Number(it.delta) > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                    {Number(it.delta) > 0 ? `+${it.delta}%` : `${it.delta}%`} HEAT
                  </span>
                ) : (
                  <span className={`px-1 text-[9px] uppercase ${it.kind === "good" ? "bg-kgreen/20 text-kgreen" : it.kind === "warn" || it.kind === "bad" ? "bg-blood/20 text-blood" : "bg-zinc-800 text-zinc-300"}`}>
                    {it.kind}
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-200">
                {it.category && <b className="mr-1 text-gold">[{it.category}]</b>}
                {it.desc}
              </div>
              {it.type === "cash" && (it.balD !== undefined || it.balC !== undefined) && (
                <div className="text-[10px] text-zinc-500">Post-balance: GH₵{fmtN(it.balC)} clean · GH₵{fmtN(it.balD)} dirty</div>
              )}
            </div>
          ))}
          {filtered.length === 0 && <div className="py-4 text-center text-zinc-500">No audit records match filter.</div>}
        </div>
      </Box>
    </div>
  );
}

export function SaveTab() {
  const { player, createOfflineBoss } = useGamePick("player", "createOfflineBoss");
  const [txt, setTxt] = useState("");
  const [name, setName] = useState("");
  const [profiles, setProfiles] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(PROFILES_KEY) || "{}");
    } catch {
      return {};
    }
  });
  const saveProfiles = (o) => {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(o));
    setProfiles(o);
  };
  const loadSave = (obj, migrate) => {
    if (!obj || typeof obj !== "object" || obj.dirty === undefined || obj.clean === undefined) {
      return toast.error("Not a Gangster Empyr save (needs dirty and clean)");
    }
    useGame.getState().save();
    localStorage.setItem(SAVE_KEY, JSON.stringify(obj));
    useGame.getState().load();
    if (migrate) runTT("migrate", {}, "Migration run on the loaded save");
    else toast.success("Save loaded");
  };
  const exportJson = () => {
    const s = JSON.stringify(player, null, 1);
    setTxt(s);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([s], { type: "application/json" }));
      a.download = `ge-save-${player.name}-${Date.now()}.json`;
      a.click();
    } catch {
      // ignore download errors
    }
    navigator.clipboard?.writeText(s).catch(() => {});
    toast.success("Save exported (downloaded, copied and shown below)");
  };
  const parse = () => {
    try {
      return JSON.parse(txt);
    } catch {
      toast.error("That is not valid JSON");
      return null;
    }
  };

  return (
    <div data-testid="tt-tab-save">
      <Box title="Export / import JSON">
        <Row>
          <B variant="gold" onClick={exportJson} data-testid="tt-export">Export JSON</B>
          <label className="btn-press inline-flex min-h-[40px] cursor-pointer items-center border border-zinc-700 px-3 text-xs font-extrabold uppercase tracking-wider text-zinc-200 hover:border-gold">
            Import file
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              data-testid="tt-import-file"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setTxt(await f.text());
              }}
            />
          </label>
        </Row>
        <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={5} placeholder="Paste a save JSON here" className={`${inputCls} mt-2 font-mono text-[10px]`} data-testid="tt-json" />
        <Row className="mt-2">
          <B onClick={() => { const o = parse(); if (o) loadSave(o, false); }} data-testid="tt-import">Import</B>
          <B onClick={() => { const o = parse(); if (o) loadSave(o, true); }} data-testid="tt-import-migrate">Import &amp; run migration</B>
        </Row>
      </Box>

      <Box title="Quick Engine Profiles Switcher" testid="tt-profiles">
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4 tabular-nums">
          {[
            { id: "newbie", name: "Rookie Boss", desc: "Lv 1 · 1 Plot · 5K clean" },
            { id: "mid", name: "Mid Syndicate", desc: "Lv 12 · 4 Plots · 50K clean" },
            { id: "kingpin", name: "Kingpin Shaka", desc: "Lv 25 · 8 Plots · 800K clean" },
          ].map((prof) => (
            <button
              key={prof.id}
              onClick={() => {
                createOfflineBoss(prof.id === "newbie" ? player.name : prof.name, player.district || "dockside", prof.id);
                toast.success(`Loaded quick profile: ${prof.name}`);
              }}
              className="border border-zinc-700 bg-black/60 p-2 text-left transition-colors hover:border-gold"
              data-testid={`tt-quick-prof-${prof.id}`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-zinc-100">
                <span>{prof.name}</span>
                <span className="bg-zinc-800 px-1 text-[9px] uppercase text-zinc-400">Load</span>
              </div>
              <div className="mt-0.5 text-[10px] text-zinc-400">{prof.desc}</div>
            </button>
          ))}
          <button
            onClick={async () => {
              createOfflineBoss("Godfather Nana", player.district || "dockside", "kingpin");
              await runTT("economy", { mode: "set", clean: 15000000, dirty: 8000000, level: 45, points: 25 }, "Loaded Cartel Godfather!");
            }}
            className="border border-gold/60 bg-gold/10 p-2 text-left transition-colors hover:border-gold"
            data-testid="tt-quick-prof-godfather"
          >
            <div className="flex items-center justify-between text-xs font-bold text-gold">
              <span>Cartel Mogul</span>
              <span className="bg-gold/20 px-1 text-[9px] uppercase text-gold">Maxed</span>
            </div>
            <div className="mt-0.5 text-[10px] text-zinc-400">Lv 45 · 15M clean · 8M dirty</div>
          </button>
        </div>
        <Label>Saved Custom Profiles</Label>
        <div className="mt-1 grid grid-cols-[1fr_auto] gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Save snapshot name" className={inputCls} data-testid="tt-profile-name" />
          <B
            variant="gold"
            onClick={() => {
              const k = name.trim();
              if (!k) return toast.error("Name it first");
              saveProfiles({ ...profiles, [k]: { at: Date.now(), player } });
              setName("");
              toast.success(`Saved profile "${k}"`);
            }}
            data-testid="tt-profile-save"
          >
            Snapshot
          </B>
        </div>
        {Object.entries(profiles).map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-2 border-b border-zinc-800 py-1.5 text-xs last:border-0 tabular-nums" data-testid={`tt-profile-${k}`}>
            <div className="min-w-0 truncate text-zinc-300">
              {k} <span className="text-zinc-500">· Lv {v.player?.level} · {new Date(v.at).toLocaleString()}</span>
            </div>
            <div className="flex shrink-0 gap-1">
              <B className="!px-2" onClick={() => loadSave(v.player, false)} data-testid={`tt-profile-load-${k}`}>Load</B>
              <B className="!px-2" onClick={() => { const o = { ...profiles }; delete o[k]; saveProfiles(o); }} data-testid={`tt-profile-del-${k}`}>Delete</B>
            </div>
          </div>
        ))}
      </Box>

      <Box title="Engine Migration & Save Schema Repair">
        <Row>
          <B onClick={() => runTT("migrate", {}, "Migration run on the current save")} data-testid="tt-migrate">Run migration on this save</B>
          <B variant="gold" onClick={() => runTT("repair_save", {}, (r) => `Save audit repaired ${r?.repairedCount || 0} issue(s)`)} data-testid="tt-save-repair">Audit &amp; Repair Save</B>
        </Row>
      </Box>
    </div>
  );
}
