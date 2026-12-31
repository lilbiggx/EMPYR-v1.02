import React, { Suspense, useMemo, useState } from "react";
import { RotateCw, Shuffle, ZoomIn, ZoomOut, Check, MapPin, Shield } from "lucide-react";
import { useTestToolsEnabled } from "../lib/devMode";
import { useNavigate } from "react-router-dom";
import { toast } from "../lib/toastGate";
import { useGame } from "../store/game";
import { isTesterUser } from "../lib/firebase";
import { AVATAR_OPTIONS } from "../data/gameData";
import { Btn } from "../components/game/ui";
import { Portrait } from "../components/game/v9";
import { webglOk } from "../components/three/pixel";
import BlockyCharacter from "../components/three/BlockyCharacter";
import heroKeyArt from "../assets/images/empyr_hero_keyart_1798649759964.jpg";
import emblemCrest from "../assets/images/empyr_emblem_crest_1798649760920.jpg";

const DEFAULT_AVATAR = {
  gender: "male",
  skin: "#7a4b2f",
  hair: "fade",
  hair_color: "#111111",
  build: "muscular",
  height: "tall",
  face: "square",
  nose: "broad",
  brows: "thick",
  ears: "normal",
  marks: "none",
  glasses: "none",
  beard: "goatee",
  hat: "none",
  chain: true,
};

const COLOR_NAMES = {
  "#3b2219": "Deep Espresso",
  "#5a3825": "Dark Cocoa",
  "#7a4b2f": "Chestnut",
  "#9a6440": "Warm Umber",
  "#c18a5e": "Golden Honey",
  "#8d5524": "Bronze",
  "#6b3e26": "Mahogany",
  "#4a2511": "Roast",
  "#2d1508": "Ebony",
  "#111111": "Jet Black",
  "#2b1a10": "Dark Roast",
  "#5a3a1a": "Chestnut",
  "#d4af37": "Gold",
  "#b22222": "Crimson",
};

const FIELD_LABELS = {
  gender: "Gender",
  skin: "Skin Tone",
  hair: "Hairstyle",
  hair_color: "Hair Color",
  glasses: "Eyewear",
  beard: "Facial Hair",
  face: "Face Shape",
  brows: "Eyebrows",
  nose: "Nose",
  ears: "Ears",
  marks: "Face Marks",
  build: "Body Type",
  height: "Height",
};

const LOOK_TABS = [
  { id: "core", label: "Core Look" },
  { id: "face", label: "Face Details" },
  { id: "body", label: "Body & Size" },
];

function formatVal(val) {
  if (!val) return "None";
  if (COLOR_NAMES[val]) return COLOR_NAMES[val];
  return String(val).replace(/_/g, " ");
}

function SwatchRow({ label, field, options, value, onSelect }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{label}</span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B84B]">{formatVal(value)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((hex) => {
          const active = value === hex;
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onSelect(field, hex)}
              aria-label={`${label} ${formatVal(hex)}`}
              title={formatVal(hex)}
              className={`btn-press relative flex h-11 w-11 items-center justify-center rounded-lg border-2 transition-all ${
                active
                  ? "scale-105 border-[#E5B84B] ring-2 ring-[#E5B84B]/30 shadow-lg"
                  : "border-white/15 hover:border-white/40"
              }`}
              style={{ backgroundColor: hex }}
            >
              {active && <Check className="h-4 w-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function OptionRow({ label, field, options, value, onSelect, testIdPrefix }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{label}</span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B84B]">{formatVal(value)}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onSelect(field, opt)}
              data-testid={testIdPrefix ? `${testIdPrefix}-${opt}` : undefined}
              className={`btn-press min-h-[42px] rounded-lg border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] whitespace-nowrap transition-all ${
                active
                  ? "border-amber-300/60 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10] shadow-sm"
                  : "border-white/10 bg-[#0A0E16] text-zinc-200 hover:border-amber-400/40 hover:text-white"
              }`}
            >
              {formatVal(opt)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Onboarding() {
  const navigate = useNavigate();
  const config = useGame((s) => s.config);
  const createOfflineBoss = useGame((s) => s.createOfflineBoss);
  const authUser = useGame((s) => s.authUser);
  const testToolsOn = useTestToolsEnabled();
  const isTester = testToolsOn && isTesterUser(authUser);
  const [name, setName] = useState(() => authUser?.displayName || "Kojo Bullet");
  const [district, setDistrict] = useState("dockside");
  const [preset, setPreset] = useState("newbie");
  const [avatar, setAvatar] = useState(DEFAULT_AVATAR);
  const [age, setAge] = useState(true);
  const [busy, setBusy] = useState(false);
  const [lookTab, setLookTab] = useState("core");
  const [camZoom, setCamZoom] = useState("full");
  const [turnTick, setTurnTick] = useState(0);
  const [lastChange, setLastChange] = useState(null);
  const hasWebgl = useMemo(() => webglOk(), []);
  const avOpts = useMemo(
    () => ({ ...AVATAR_OPTIONS, ...(config?.avatar_options || {}) }),
    [config?.avatar_options]
  );

  const updateAvatar = (key, val) => {
    setAvatar((prev) => {
      const next = { ...prev, [key]: val };
      if (key === "gender" && val === "female") {
        next.beard = "none";
      }
      return next;
    });
    setLastChange(`${FIELD_LABELS[key] || key}: ${formatVal(val)}`);
  };

  const handleTabChange = (nextTab) => {
    setLookTab(nextTab);
    if (nextTab === "face") {
      setCamZoom("face");
    } else if (nextTab === "body") {
      setCamZoom("full");
    }
  };

  const randomizeBoss = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const g = pick(avOpts.gender || ["male", "female"]);
    setAvatar((prev) => ({
      ...prev,
      gender: g,
      skin: pick(avOpts.skin || AVATAR_OPTIONS.skin),
      hair: pick(avOpts.hair || AVATAR_OPTIONS.hair),
      hair_color: pick(avOpts.hair_color || AVATAR_OPTIONS.hair_color),
      build: pick(avOpts.build || AVATAR_OPTIONS.build),
      height: pick(avOpts.height || AVATAR_OPTIONS.height),
      face: pick(avOpts.face || AVATAR_OPTIONS.face),
      nose: pick(avOpts.nose || AVATAR_OPTIONS.nose),
      brows: pick(avOpts.brows || AVATAR_OPTIONS.brows),
      ears: pick(avOpts.ears || AVATAR_OPTIONS.ears),
      marks: pick(avOpts.marks || AVATAR_OPTIONS.marks),
      glasses: pick(avOpts.glasses || AVATAR_OPTIONS.glasses),
      beard: g === "female" ? "none" : pick(avOpts.beard || AVATAR_OPTIONS.beard),
    }));
    setLastChange("Randomized full Boss look");
  };

  const selectedDistrict = (config?.districts || []).find((d) => d.id === district);

  const create = () => {
    if (!name.trim() || name.trim().length < 2) {
      toast.error("Please enter a street name (at least 2 characters)");
      return;
    }
    setBusy(true);
    createOfflineBoss(name.trim(), district, isTester ? preset : "newbie", avatar);
    toast.success("Akwaaba! Your Boss is ready and your empyr starts now.");
    navigate("/");
  };

  return (
    <div
      className="flex h-viewport-full w-full flex-col overflow-hidden bg-[#080B10] text-zinc-100"
      style={{
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
      data-testid="onboarding-page"
    >
      <div className="kente h-[3px] w-full shrink-0" />
      <main className="w-full flex-1 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-y-contain pb-28">
        <div className="relative overflow-hidden border-b border-white/10">
          <img
            src={heroKeyArt}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-40"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(8,11,16,0.72) 0%, rgba(8,11,16,0.88) 65%, rgba(8,11,16,1) 100%)",
            }}
          />
          <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center gap-4 px-4 py-6 sm:px-6 sm:py-8">
            <img
              src={emblemCrest}
              alt="EMPYR Crest"
              referrerPolicy="no-referrer"
              className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-2xl border border-amber-300/35 bg-[#0C1018] object-cover shadow-[0_14px_34px_rgba(0,0,0,0.7)]"
            />
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-[#E5B84B]">
                EMPYR · Syndicate Registration
              </div>
              <h1 className="font-sovereign mt-1 text-2xl sm:text-4xl font-extrabold uppercase tracking-[0.08em] leading-none text-[#F8F3E6]">
                Forge Your Boss
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-zinc-300/90 leading-relaxed">
                Shape your syndicate leader and claim your opening turf in Obuasi. Link your email anytime in Settings for cloud sync.
              </p>
            </div>
          </header>
        </div>

        <div className="mx-auto w-full max-w-5xl px-3 pt-5 sm:px-6 sm:pt-7">
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[350px_minmax(0,1fr)] lg:gap-7">
            <aside className="sticky top-2 z-30 rounded-2xl border border-amber-400/25 bg-[#0F1520] p-3 shadow-[0_24px_60px_rgba(0,0,0,0.7)] lg:top-5 lg:p-4">
              <div className="flex flex-row items-stretch gap-3 lg:flex-col">
                <div className="relative h-[160px] w-[134px] shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#080B11] lg:h-[300px] lg:w-full">
                  {hasWebgl ? (
                    <Suspense
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-[#080B11]">
                          <Portrait look={avatar} gender={avatar.gender} config={config} size={104} />
                        </div>
                      }
                    >
                      <BlockyCharacter
                        look={avatar}
                        height="100%"
                        zoom={camZoom}
                        turnTick={turnTick}
                        compact
                        testid="onboarding-character-3d"
                      />
                    </Suspense>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#080B11]">
                      <Portrait look={avatar} gender={avatar.gender} config={config} size={112} />
                    </div>
                  )}
                  <div className="pointer-events-none absolute left-2 top-2 rounded-md border border-white/10 bg-[#080B11]/85 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E5B84B]">
                    {camZoom === "face" ? "Face Studio" : "Full Frame"}
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <Portrait
                      look={avatar}
                      gender={avatar.gender}
                      config={config}
                      size={52}
                      className="rounded-xl border-amber-400/40"
                      testid="onboarding-boss-portrait"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-xl font-extrabold uppercase tracking-[0.06em] leading-tight text-[#F8F3E6]">
                        {name.trim() || "Unnamed Boss"}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-zinc-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5B84B]" />
                        <span className="truncate">{selectedDistrict?.name || "Dockside"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/8 bg-[#090D14] px-3 py-2">
                    <div className="truncate text-xs font-semibold text-[#E5B84B]">
                      {lastChange || "Live 3D preview updates as you customize"}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                      {formatVal(avatar.gender)} · {formatVal(avatar.hair)} · {formatVal(avatar.build)} · {formatVal(avatar.glasses)}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCamZoom((z) => (z === "face" ? "full" : "face"))}
                      className="btn-press flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 bg-[#0A0E16] px-2 text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:border-amber-400/45 hover:text-[#E5B84B]"
                    >
                      {camZoom === "face" ? (
                        <ZoomOut className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <ZoomIn className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{camZoom === "face" ? "Full" : "Face"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTurnTick((t) => t + 1)}
                      className="btn-press flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 bg-[#0A0E16] px-2 text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:border-amber-400/45 hover:text-[#E5B84B]"
                    >
                      <RotateCw className="h-3.5 w-3.5 shrink-0" />
                      <span>Turn</span>
                    </button>
                    <button
                      type="button"
                      onClick={randomizeBoss}
                      className="btn-press flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/35 bg-amber-400/10 px-2 text-[11px] font-bold uppercase tracking-wider text-[#E5B84B] hover:bg-[#E5B84B] hover:text-[#090B10]"
                    >
                      <Shuffle className="h-3.5 w-3.5 shrink-0" />
                      <span>Random</span>
                    </button>
                  </div>
                </div>
              </div>
            </aside>

            <div className="min-w-0 space-y-5">
              <section className="rounded-2xl border border-white/10 bg-[#101622] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                <label
                  htmlFor="boss-street-name"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E5B84B]"
                >
                  01 · Boss Street Name
                </label>
                <input
                  id="boss-street-name"
                  data-testid="onboarding-name-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={24}
                  placeholder="e.g. Kojo Bullet"
                  className="mt-2.5 min-h-[46px] w-full rounded-xl border border-white/12 bg-[#080B11] px-4 py-2.5 text-base font-bold text-[#F8F3E6] outline-none transition-colors focus:border-[#E5B84B]"
                />
              </section>

              <section
                className="space-y-4 rounded-2xl border border-white/10 bg-[#101622] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
                data-testid="onboarding-avatar-customizer"
              >
                <div>
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E5B84B]">
                    02 · Boss Appearance
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    Switch tabs to inspect close-up facial detail or full-body silhouette.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#080B11] p-1">
                  {LOOK_TABS.map((t) => {
                    const active = lookTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleTabChange(t.id)}
                        className={`btn-press min-h-[42px] rounded-lg px-2 py-2 text-xs font-bold uppercase tracking-[0.08em] whitespace-nowrap transition-all ${
                          active
                            ? "bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10] shadow-sm"
                            : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {lookTab === "core" && (
                  <div className="space-y-4 pt-1">
                    <OptionRow
                      label="Gender"
                      field="gender"
                      options={avOpts.gender || ["male", "female"]}
                      value={avatar.gender}
                      onSelect={updateAvatar}
                      testIdPrefix="onboarding-gender"
                    />
                    <SwatchRow
                      label="Skin Tone"
                      field="skin"
                      options={avOpts.skin || []}
                      value={avatar.skin}
                      onSelect={updateAvatar}
                    />
                    <OptionRow
                      label="Hairstyle"
                      field="hair"
                      options={avOpts.hair || []}
                      value={avatar.hair}
                      onSelect={updateAvatar}
                    />
                    <SwatchRow
                      label="Hair Color"
                      field="hair_color"
                      options={avOpts.hair_color || []}
                      value={avatar.hair_color}
                      onSelect={updateAvatar}
                    />
                    <OptionRow
                      label="Eyewear"
                      field="glasses"
                      options={avOpts.glasses || []}
                      value={avatar.glasses}
                      onSelect={updateAvatar}
                    />
                    {avatar.gender !== "female" && (
                      <OptionRow
                        label="Facial Hair"
                        field="beard"
                        options={avOpts.beard || []}
                        value={avatar.beard}
                        onSelect={updateAvatar}
                      />
                    )}
                  </div>
                )}

                {lookTab === "face" && (
                  <div className="space-y-4 pt-1">
                    <OptionRow label="Face Shape" field="face" options={avOpts.face || []} value={avatar.face} onSelect={updateAvatar} />
                    <OptionRow label="Eyebrows" field="brows" options={avOpts.brows || []} value={avatar.brows} onSelect={updateAvatar} />
                    <OptionRow label="Nose" field="nose" options={avOpts.nose || []} value={avatar.nose} onSelect={updateAvatar} />
                    <OptionRow label="Ears" field="ears" options={avOpts.ears || []} value={avatar.ears} onSelect={updateAvatar} />
                    <OptionRow label="Face Marks" field="marks" options={avOpts.marks || []} value={avatar.marks} onSelect={updateAvatar} />
                  </div>
                )}

                {lookTab === "body" && (
                  <div className="space-y-4 pt-1">
                    <OptionRow label="Body Type" field="build" options={avOpts.build || []} value={avatar.build} onSelect={updateAvatar} />
                    <OptionRow label="Height" field="height" options={avOpts.height || []} value={avatar.height} onSelect={updateAvatar} />
                  </div>
                )}
              </section>

              {testToolsOn && isTester && (
                <section className="rounded-2xl border border-white/10 bg-[#101622] p-5">
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                    Testing Start Level
                  </h2>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {[
                      { id: "newbie", label: "Rookie", sub: "Lv 1 · GH₵4K Clean · 1 Driver" },
                      { id: "mid", label: "Street General", sub: "Lv 12 · 500k" },
                      { id: "kingpin", label: "Kingpin", sub: "Lv 25 · 20M" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPreset(p.id)}
                        className={`min-h-[54px] rounded-xl border p-2.5 text-left transition-colors ${
                          preset === p.id
                            ? "border-[#E5B84B] bg-amber-400/10 text-[#E5B84B]"
                            : "border-white/10 bg-[#080B11] text-zinc-300 hover:border-white/25"
                        }`}
                      >
                        <div className="font-display text-xs font-extrabold uppercase tracking-wider">{p.label}</div>
                        <div className="mt-0.5 text-[10px] text-zinc-400">{p.sub}</div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-2xl border border-white/10 bg-[#101622] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E5B84B]">
                  03 · Starting Home District
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(config?.districts || []).map((d) => {
                    const active = district === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        data-testid={`onboarding-district-${d.id}`}
                        onClick={() => setDistrict(d.id)}
                        className={`btn-press flex min-h-[64px] items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                          active
                            ? "border-[#E5B84B] bg-amber-400/[0.08] shadow-[0_8px_24px_rgba(229,184,75,0.12)]"
                            : "border-white/10 bg-[#080B11] hover:border-white/25"
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`font-display text-base font-extrabold uppercase tracking-[0.06em] ${
                              active ? "text-[#E5B84B]" : "text-zinc-100"
                            }`}
                          >
                            {d.name}
                          </div>
                          <div className="mt-0.5 text-xs text-zinc-400">{d.vibe}</div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-[#E5B84B]" />}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-amber-400/20 bg-[#101622] p-5 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
                <label
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 text-xs text-zinc-300"
                  data-testid="onboarding-age-label"
                >
                  <input
                    type="checkbox"
                    checked={age}
                    onChange={(e) => setAge(e.target.checked)}
                    className="h-5 w-5 shrink-0 accent-[#E5B84B]"
                    data-testid="onboarding-age-checkbox"
                  />
                  <span>I confirm I am 18 or older. Fictional strategy game; no real crime, pure entertainment.</span>
                </label>
                <Btn
                  className="mt-4 min-h-[54px] w-full rounded-xl py-4 text-sm tracking-[0.14em]"
                  disabled={!age || name.trim().length < 2 || busy}
                  onClick={create}
                  data-testid="onboarding-start-btn"
                >
                  {busy ? "Creating Boss..." : "Create Boss & Start Empyr"}
                </Btn>
                <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-zinc-400">
                  <Shield className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>72 hours of newbie raid protection · Optional cloud sync in Settings</span>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
