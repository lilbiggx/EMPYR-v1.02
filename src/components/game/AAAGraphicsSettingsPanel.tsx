import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronUp,
  Cpu,
  Eye,
  Gauge,
  Layers,
  Search,
  Sliders,
  Sparkles,
} from "lucide-react";
import {
  AAA_SECTIONS,
  AAA_TECH_CATALOG,
  LIVE_AAA_PERF,
  QUALITY_LEVEL_PARAMS,
  type DebugOverlayMode,
  type QualityLevel,
  type QualityTierParams,
  useAAAQualityStore,
} from "../../engine/aaa";

const PRESET_LEVELS: QualityLevel[] = ["low", "medium", "high", "ultra"];

const PARAM_LABELS: Array<{ key: keyof QualityTierParams; label: string; unit: string }> = [
  { key: "ddgiRaysPerProbe", label: "DDGI Rays / Probe", unit: "rays" },
  { key: "ssgiExtraRays", label: "SSGI Extra Rays", unit: "rays" },
  { key: "csmAtlasSize", label: "CSM Shadow Atlas", unit: "px" },
  { key: "pcssFilterTaps", label: "PCSS Filter Taps", unit: "taps" },
  { key: "aoQualityStep", label: "GTAO Quality Step", unit: "step" },
  { key: "ssrSteps", label: "SSR Ray Steps", unit: "steps" },
  { key: "pomLayers", label: "POM Parallax Layers", unit: "layers" },
  { key: "tessellationFactor", label: "Tessellation Factor", unit: "x" },
  { key: "grassDistanceStep", label: "Grass Cull Distance", unit: "step" },
  { key: "droppedTextureMips", label: "Dropped Texture Mips", unit: "mips" },
  { key: "volumetricFogSteps", label: "Volumetric Fog Steps", unit: "steps" },
  { key: "volumetricCloudSteps", label: "Volumetric Cloud Steps", unit: "steps" },
  { key: "fftOceanSize", label: "FFT Ocean Grid", unit: "px" },
  { key: "grassDensity", label: "Grass Density", unit: "x" },
  { key: "dofSamples", label: "Depth of Field Samples", unit: "taps" },
];

const DEBUG_MODES: Array<{ id: DebugOverlayMode; label: string }> = [
  { id: "none", label: "Final AgX" },
  { id: "greyscale_value", label: "Value Hierarchy" },
  { id: "silhouette_black", label: "Silhouette" },
  { id: "gtao_only", label: "GTAO Pass" },
  { id: "normals", label: "Edge Normals" },
];

export default function AAAGraphicsSettingsPanel() {
  const preset = useAAAQualityStore((s) => s.preset);
  const switches = useAAAQualityStore((s) => s.switches);
  const paramLevels = useAAAQualityStore((s) => s.paramLevels);
  const screenShakeIntensity = useAAAQualityStore((s) => s.screenShakeIntensity);
  const cameraApertureFStop = useAAAQualityStore((s) => s.cameraApertureFStop);
  const cameraFocalLengthMm = useAAAQualityStore((s) => s.cameraFocalLengthMm);
  const whiteBalanceKelvin = useAAAQualityStore((s) => s.whiteBalanceKelvin);
  const debugOverlayMode = useAAAQualityStore((s) => s.debugOverlayMode);
  const autoBudgetScale = useAAAQualityStore((s) => s.autoBudgetScale);
  const lastDowngradedParam = useAAAQualityStore((s) => s.lastDowngradedParam);

  const setPreset = useAAAQualityStore((s) => s.setPreset);
  const toggleTech = useAAAQualityStore((s) => s.toggleTech);
  const setParamLevel = useAAAQualityStore((s) => s.setParamLevel);
  const setCameraTuning = useAAAQualityStore((s) => s.setCameraTuning);
  const setDebugOverlayMode = useAAAQualityStore((s) => s.setDebugOverlayMode);
  const setAutoBudgetScale = useAAAQualityStore((s) => s.setAutoBudgetScale);

  const [activeSection, setActiveSection] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [showAll281, setShowAll281] = useState(false);
  const [showParamMatrix, setShowParamMatrix] = useState(false);
  const [perfSnap, setPerfSnap] = useState(() => ({
    fps: LIVE_AAA_PERF.fps,
    cpuMs: LIVE_AAA_PERF.cpuMs,
    gpuMs: LIVE_AAA_PERF.gpuMs,
    drawCalls: LIVE_AAA_PERF.drawCalls,
    triangles: LIVE_AAA_PERF.triangles,
  }));

  useEffect(() => {
    const id = window.setInterval(() => {
      setPerfSnap({
        fps: LIVE_AAA_PERF.fps,
        cpuMs: LIVE_AAA_PERF.cpuMs,
        gpuMs: LIVE_AAA_PERF.gpuMs,
        drawCalls: LIVE_AAA_PERF.drawCalls,
        triangles: LIVE_AAA_PERF.triangles,
      });
    }, 650);
    return () => window.clearInterval(id);
  }, []);

  const enabledCount = useMemo(
    () => AAA_TECH_CATALOG.reduce((acc, spec) => acc + (switches[spec.id] ? 1 : 0), 0),
    [switches]
  );

  const filteredTechs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AAA_TECH_CATALOG.filter((spec) => {
      if (activeSection !== "all" && spec.sectionId !== activeSection) return false;
      if (q && !spec.name.toLowerCase().includes(q) && !spec.sectionLabel.toLowerCase().includes(q) && !spec.id.includes(q)) {
        return false;
      }
      return true;
    });
  }, [activeSection, search]);

  return (
    <div
      data-testid="aaa-graphics-settings-panel"
      className="border-t border-white/10 pt-4 mt-3 space-y-3"
    >
      {/* Header & Global Quality Preset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-500/15 text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-100">
              AAA Engine Suite ({enabledCount}/{AAA_TECH_CATALOG.length})
            </div>
            <div className="text-[11px] text-zinc-400">
              WebGL2 · AgX · DDGI/SSGI · PCSS · GTAO · Wet PBR · TAA
            </div>
          </div>
        </div>
        <span className="rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
          60 FPS · 16.7ms
        </span>
      </div>

      {/* Low / Medium / High / Ultra Presets */}
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
          Master Quality Preset
        </div>
        <div className="grid grid-cols-4 gap-1 rounded-lg border border-white/10 bg-[#0D1017] p-1">
          {PRESET_LEVELS.map((lvl) => {
            const active = preset === lvl;
            return (
              <button
                key={lvl}
                type="button"
                data-testid={`aaa-preset-${lvl}`}
                onClick={() => setPreset(lvl)}
                className={`min-h-[36px] rounded-md px-2 py-1 text-xs font-bold uppercase transition-colors ${
                  active
                    ? "bg-[#F5A623] text-[#0B0E14]"
                    : "text-zinc-300 hover:bg-white/5 hover:text-zinc-100"
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Frame Budget & Auto-Downgrade Telemetry (inside Settings only) */}
      <div className="rounded-lg border border-white/10 bg-[#0F131C] p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Gauge className="h-3.5 w-3.5" /> Frame Budget
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoBudgetScale}
              onChange={(e) => setAutoBudgetScale(e.target.checked)}
              className="accent-[#F5A623]"
            />
            Auto-scale &gt; 16.7ms
          </label>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-center">
          <div className="rounded-md border border-white/10 bg-[#141925] px-2 py-1.5">
            <div className="text-[10px] uppercase text-zinc-400">FPS</div>
            <div className="font-mono text-xs font-bold text-emerald-400">{Math.round(perfSnap.fps)}</div>
          </div>
          <div className="rounded-md border border-white/10 bg-[#141925] px-2 py-1.5">
            <div className="text-[10px] uppercase text-zinc-400">CPU</div>
            <div className={`font-mono text-xs font-bold ${perfSnap.cpuMs > 16.7 ? "text-rose-400" : "text-zinc-100"}`}>
              {perfSnap.cpuMs.toFixed(1)} ms
            </div>
          </div>
          <div className="rounded-md border border-white/10 bg-[#141925] px-2 py-1.5">
            <div className="text-[10px] uppercase text-zinc-400">GPU</div>
            <div className="font-mono text-xs font-bold text-sky-400">{perfSnap.gpuMs.toFixed(1)} ms</div>
          </div>
          <div className="rounded-md border border-white/10 bg-[#141925] px-2 py-1.5">
            <div className="text-[10px] uppercase text-zinc-400">Draws</div>
            <div className="font-mono text-xs font-bold text-amber-300">{perfSnap.drawCalls}</div>
          </div>
          <div className="rounded-md border border-white/10 bg-[#141925] px-2 py-1.5 col-span-2 sm:col-span-1">
            <div className="text-[10px] uppercase text-zinc-400">Tris</div>
            <div className="font-mono text-xs font-bold text-zinc-200">
              {perfSnap.triangles >= 1000 ? `${(perfSnap.triangles / 1000).toFixed(1)}k` : perfSnap.triangles}
            </div>
          </div>
        </div>
        {lastDowngradedParam && (
          <div className="text-[11px] text-amber-300">
            Budget guard lowered <span className="font-mono font-bold">{lastDowngradedParam}</span> by 1 tier.
          </div>
        )}
      </div>

      {/* Physical Camera, White Balance, Screen Shake & Inspection Overlays */}
      <div className="rounded-lg border border-white/10 bg-[#12161F] p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-200">
          <Camera className="h-3.5 w-3.5 text-[#F5A623]" /> Physical Camera &amp; Inspection
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300">
            <span>Aperture (f/{cameraApertureFStop.toFixed(1)})</span>
            <input
              type="range"
              min={1.4}
              max={11}
              step={0.2}
              value={cameraApertureFStop}
              onChange={(e) => setCameraTuning({ cameraApertureFStop: Number(e.target.value) })}
              className="w-28 accent-[#F5A623]"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300">
            <span>Focal ({cameraFocalLengthMm}mm)</span>
            <input
              type="range"
              min={20}
              max={85}
              step={1}
              value={cameraFocalLengthMm}
              onChange={(e) => setCameraTuning({ cameraFocalLengthMm: Number(e.target.value) })}
              className="w-28 accent-[#F5A623]"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300">
            <span>Kelvin ({whiteBalanceKelvin}K)</span>
            <input
              type="range"
              min={3200}
              max={8500}
              step={100}
              value={whiteBalanceKelvin}
              onChange={(e) => setCameraTuning({ whiteBalanceKelvin: Number(e.target.value) })}
              className="w-28 accent-[#F5A623]"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-300">
            <span>Shake ({Math.round(screenShakeIntensity * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={screenShakeIntensity}
              onChange={(e) => setCameraTuning({ screenShakeIntensity: Number(e.target.value) })}
              className="w-28 accent-[#F5A623]"
            />
          </label>
        </div>

        <div className="pt-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-zinc-400 mb-1">
            <Eye className="h-3 w-3" /> Render Pass View
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEBUG_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDebugOverlayMode(m.id)}
                className={`rounded-md border px-2 py-1 text-[10px] font-bold uppercase transition-colors ${
                  debugOverlayMode === m.id
                    ? "border-amber-400/50 bg-[#F5A623] text-[#0B0E14]"
                    : "border-white/10 bg-[#0D1017] text-zinc-300 hover:border-white/25"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible 15 Parameterized Tier Matrix */}
      <div className="rounded-lg border border-white/10 bg-[#12161F] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowParamMatrix((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-2.5 text-left text-xs font-bold uppercase text-zinc-100 hover:bg-white/5"
        >
          <span className="flex items-center gap-2">
            <Sliders className="h-3.5 w-3.5 text-[#F5A623]" />
            Per-System Tier Scales (15 Systems)
          </span>
          {showParamMatrix ? <ChevronUp className="h-4 w-4 text-zinc-400" /> : <ChevronDown className="h-4 w-4 text-zinc-400" />}
        </button>
        {showParamMatrix && (
          <div className="p-3 pt-2 border-t border-white/10 space-y-2">
            {PARAM_LABELS.map(({ key, label, unit }) => {
              const curLvl = paramLevels[key] || preset;
              const curVal = QUALITY_LEVEL_PARAMS[curLvl][key];
              return (
                <div key={key} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-zinc-200">{label}</span>{" "}
                    <span className="font-mono text-[11px] text-amber-300">
                      ({curVal} {unit})
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {PRESET_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setParamLevel(key, lvl)}
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          curLvl === lvl
                            ? "border-amber-400/50 bg-[#F5A623] text-[#0B0E14]"
                            : "border-white/10 bg-[#0D1017] text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {lvl[0].toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Collapsible Full 281 Technology Switches Browser */}
      <div className="rounded-lg border border-white/10 bg-[#12161F] overflow-hidden">
        <button
          type="button"
          data-testid="aaa-expand-281-switches"
          onClick={() => setShowAll281((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-2.5 text-left text-xs font-bold uppercase text-zinc-100 hover:bg-white/5"
        >
          <span className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-[#F5A623]" />
            Engine Switches ({AAA_TECH_CATALOG.length} Live Toggles)
          </span>
          {showAll281 ? <ChevronUp className="h-4 w-4 text-zinc-400" /> : <ChevronDown className="h-4 w-4 text-zinc-400" />}
        </button>

        {showAll281 && (
          <div className="p-3 border-t border-white/10 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter 281 technologies (AgX, PCSS, FFT, GTAO...)"
                  className="w-full rounded-md border border-white/10 bg-[#0D1017] pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500"
                />
              </div>
              <select
                value={activeSection}
                onChange={(e) => setActiveSection(e.target.value)}
                className="rounded-md border border-white/10 bg-[#0D1017] px-2.5 py-1.5 text-xs text-zinc-100"
              >
                <option value="all">All 17 Sections ({AAA_TECH_CATALOG.length})</option>
                {AAA_SECTIONS.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label} ({sec.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-80 overflow-y-auto pr-1 space-y-1.5">
              {filteredTechs.map((spec) => {
                const on = Boolean(switches[spec.id]);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    data-testid={`aaa-switch-${spec.id}`}
                    onClick={() => toggleTech(spec.id)}
                    className={`w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                      on
                        ? "border-amber-400/30 bg-[#161B26] text-zinc-100"
                        : "border-white/5 bg-[#0D1017]/80 text-zinc-500"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold truncate">{spec.name}</span>
                        <span className="rounded bg-white/5 px-1 py-0.5 font-mono text-[9px] uppercase text-zinc-400">
                          {spec.minLevel}
                        </span>
                        <span className="font-mono text-[9px] text-amber-300">{spec.budgetMs.toFixed(2)}ms</span>
                        {spec.implementation === "web_equivalent" && (
                          <span className="rounded bg-sky-500/15 border border-sky-400/30 px-1 py-0.5 font-mono text-[9px] text-sky-300">
                            WebGL2
                          </span>
                        )}
                      </div>
                      {spec.replacementNote && (
                        <div className="text-[10px] text-zinc-400 truncate mt-0.5">{spec.replacementNote}</div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        on ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-white/5 text-zinc-400"
                      }`}
                    >
                      {on ? "ON" : "OFF"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
