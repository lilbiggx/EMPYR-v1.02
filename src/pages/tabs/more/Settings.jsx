import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Download,
  Upload,
  RotateCcw,
  Smartphone,
  Bell,
  BellRing,
  BellOff,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Wrench,
  Lock,
  Layers,
  User,
  MapPin,
  Sliders,
  Vibrate,
  LogOut,
  BookOpen,
  AlertTriangle,
  Crosshair,
  FlaskConical,
  Flame,
  Gift,
  Coins,
  Cloud,
  Check,
  Radio,
  Music,
  Mail,
  KeyRound,
  Monitor,
} from "lucide-react";
import { toast } from "../../../lib/toastGate";
import { useGamePick, useGame, storage, SAVE_KEY, SAVE_BACKUP_KEY } from "../../../store/game";
import { useGraphicsStore } from "../../../store/graphics";
import { isTesterUser } from "../../../lib/firebase";
import { useConfirm } from "../../../components/game/ConfirmContext";
import { Btn } from "../../../components/game/ui";
import AAAGraphicsSettingsPanel from "../../../components/game/AAAGraphicsSettingsPanel";
import { Portrait } from "../../../components/game/v9";
import { useTheme } from "../../../components/ThemeProvider";
import { getMapQualityMode, setMapQualityMode } from "../../../components/three/pixel";
import {enableTestToolsWithCode, disableTestTools, useTestToolsEnabled,} from "../../../lib/devMode";
import {getSoundPrefs, playTonalSfx, setSoundPrefs, subscribeSoundPrefs,} from "../../../lib/sound";
import { isHapticsEnabled, setHapticsEnabled, triggerHaptic } from "../../../lib/haptics";
import {getNotificationStatus, requestNotificationPermission, scheduleOfflineNotifications, getNotificationPrefs, saveNotificationPrefs, testOfflineNotification,} from "../../../lib/notifications";
const MAX_SAVE_BYTES = 5 * 1024 * 1024;
const CATEGORIES = [
  { id: "all", label: "All", icon: Sliders },
  { id: "profile", label: "Boss", icon: User },
  { id: "display", label: "Map", icon: Layers },
  { id: "audio", label: "Audio", icon: Volume2 },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "account", label: "Sync", icon: Cloud },
];
const ALERT_TRIGGERS = [
  { key: "rival_raids", label: "Rival Raids & Crises", desc: "Rivals invading your turf", icon: AlertTriangle },
  { key: "laundering", label: "Laundering Finished", desc: "Clean cash ready to collect", icon: Coins },
  { key: "heists", label: "Heists & Contracts", desc: "Heists, mid-heist calls & assassin cells", icon: Crosshair },
  { key: "production", label: "Production & Builds", desc: "Farm, lab, studio, workshop, mining & builds", icon: FlaskConical },
  { key: "city_events", label: "Global City Events", desc: "Obuasi crackdowns, booms & festivals", icon: Radio },
  { key: "heat", label: "Police Heat Warnings", desc: "Critical heat & custody release", icon: Flame },
  { key: "daily", label: "Daily Syndicate Bonus", desc: "Daily login cash & pass XP", icon: Gift },
];
function SettingSection({ icon: Icon, title, right, children, testid, accent = "default" }) {
  const iconCls = accent === "green" ? "text-kgreen" : accent === "danger" ? "text-blood" : "text-gold";
  return (
    <section data-testid={testid} className="rounded-[6px] border border-zinc-800 bg-surface overflow-hidden transition-colors">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-zinc-800/80 bg-ink/40">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {Icon && <Icon className={`h-3.5 w-3.5 shrink-0 ${iconCls}`} />}
          <h3 className="font-display text-xs tracking-wider uppercase text-zinc-100 leading-tight truncate">{title}</h3>
        </div>
        {right && <div className="shrink-0 flex items-center">{right}</div>}
      </div>
      <div className="p-2.5 sm:p-3">{children}</div>
    </section>
  );
}
function ToggleSwitch({checked, onChange, label, description, icon: Icon, disabled = false, testid, soundAttr = "toggle",}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      data-sound={soundAttr}
      data-testid={testid}
      onClick={onChange}
      className={`btn-press w-full min-h-[42px] flex items-center justify-between gap-2.5 rounded-[5px] border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold ${
        checked ? "border-gold/35 bg-surface2 text-zinc-100" : "border-zinc-800 bg-ink/50 text-zinc-400 hover:border-zinc-700"
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {Icon && <Icon className={`h-3.5 w-3.5 shrink-0 ${checked ? "text-gold" : "text-zinc-500"}`} />}
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-zinc-100 leading-tight truncate">{label}</div>
          {description && (<div className="text-[10px] text-zinc-500 leading-tight mt-0.5 truncate">{description}</div>)}
        </div>
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${checked ? "bg-kgreen" : "bg-zinc-700"}`}
      >
        <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${checked ? "translate-x-4" : "translate-x-0"}`} />
      </span>
    </button>
  );
}
function VolumeRow({ label, value, onChange, disabled, testid }) {
  const pct = Math.round((value ?? 0) * 100);
  return (
    <label className={`flex items-center justify-between gap-2.5 min-h-[34px] rounded-[5px] border border-zinc-800 bg-ink/50 px-2.5 py-1 ${disabled ? "opacity-45" : ""}`}>
      <span className="w-24 sm:w-28 shrink-0 text-[11px] font-semibold text-zinc-300 truncate">{label}</span>
      <input type="range" min={0} max={100} value={pct} disabled={disabled} onChange={(e) => onChange(Number(e.target.value) / 100)} className="flex-1 h-1.5 cursor-pointer accent-[#EA8C22]" data-testid={testid} />
      <span className="w-9 text-right font-mono text-[11px] font-bold tabular-nums text-gold">{pct}%</span>
    </label>
  );
}
export default function Settings() {
  const navigate = useNavigate();
  const {
    player: p,
    config,
    act,
    logout,
    authUser,
    cloudSyncing,
    lastCloudSyncAt,
    googleLogin,
    googleLogout,
    emailSignIn,
    emailSignUp,
    passwordReset,
    linkEmail,
    saveCloudNow,
    restart,
    resetTutorial,
    openMore,
    turfOverlayMode,
    setTurfOverlayMode,
  } = useGamePick("player", "config", "act", "logout", "authUser", "cloudSyncing", "lastCloudSyncAt", "googleLogin", "googleLogout", "emailSignIn", "emailSignUp", "passwordReset", "linkEmail", "saveCloudNow", "restart", "resetTutorial", "openMore", "turfOverlayMode", "setTurfOverlayMode");
  const testToolsOn = useTestToolsEnabled();
  const isTester = testToolsOn || isTesterUser(authUser);
  const { confirmAction } = useConfirm();
  const { theme, setTheme } = useTheme();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const toggleLowGraphics = useGraphicsStore((s) => s.toggleLowGraphics);
  const [activeCategory, setActiveCategory] = useState("all");
  const [installEvt, setInstallEvt] = useState(() => window.__uwInstall || null);
  const [notifStatus, setNotifStatus] = useState(getNotificationStatus());
  const [prefs, setPrefs] = useState(getNotificationPrefs());
  const [soundPrefs, setLocalSoundPrefs] = useState(() => getSoundPrefs());
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [emailSyncMode, setEmailSyncMode] = useState("signup");
  const [syncEmailInput, setSyncEmailInput] = useState("");
  const [syncPassInput, setSyncPassInput] = useState("");
  const [emailAuthBusy, setEmailAuthBusy] = useState(false);
  const [showTestCodePrompt, setShowTestCodePrompt] = useState(false);
  const [testCodeInput, setTestCodeInput] = useState("");
  const [testCodeError, setTestCodeError] = useState("");
  const [bossNameInput, setBossNameInput] = useState(() => p?.name || "");
  const [bossDistrictInput, setBossDistrictInput] = useState(() => p?.district || "dockside");
  const [hapticsOn, setHapticsOn] = useState(() => isHapticsEnabled());
  const [mapQualityMode, setLocalMapQualityMode] = useState(() => getMapQualityMode());
  useEffect(() => {if (p?.name) setBossNameInput(p.name); if (p?.district) setBossDistrictInput(p.district);}, [p?.name, p?.district]);
  useEffect(() => subscribeSoundPrefs(setLocalSoundPrefs), []);
  useEffect(() => {
    const syncQuality = () => setLocalMapQualityMode(getMapQualityMode());
    window.addEventListener("uw:map-quality-change", syncQuality);
    return () => window.removeEventListener("uw:map-quality-change", syncQuality);
  }, []);
  useEffect(() => {
    const refreshPerm = () => setNotifStatus(getNotificationStatus());
    window.addEventListener("focus", refreshPerm);
    document.addEventListener("visibilitychange", refreshPerm);
    let permObj = null;
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {navigator.permissions .query({ name: "notifications" }) .then((res) => {permObj = res; permObj.onchange = refreshPerm;}) .catch(() => {});}
    return () => {
      window.removeEventListener("focus", refreshPerm);
      document.removeEventListener("visibilitychange", refreshPerm);
      if (permObj) permObj.onchange = null;
    };
  }, []);
  useEffect(() => {
    const onBeforeInstall = (evt) => {
      evt.preventDefault();
      window.__uwInstall = evt;
      setInstallEvt(evt);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);
  const showSection = (cat) => activeCategory === "all" || activeCategory === cat;
  const activeDistrictObj = (config?.districts || []).find((d) => d.id === p?.district);
  const handleSaveBossProfile = (e) => {
    if (e?.preventDefault) e.preventDefault();
    const trimmed = String(bossNameInput || "").trim();
    if (trimmed.length < 2) {toast.error("Boss name must be at least 2 characters."); return;}
    const res = act("update_boss_profile", {name: trimmed.slice(0, 24), district: bossDistrictInput,});
    if (res?.ok) {toast.success(`Saved! Boss ${res.result?.name} now operates from ${res.result?.district_name || bossDistrictInput}.`);}
  };
  const handleEnableTestTools = (e) => {
    if (e?.preventDefault) e.preventDefault();
    const res = enableTestToolsWithCode(testCodeInput);
    if (res.ok) {
      setTestCodeInput("");
      setTestCodeError("");
      setShowTestCodePrompt(false);
      toast.success("Test Tools turned ON and added to the More menu.");
    } else {setTestCodeError(res.error || "Incorrect code."); toast.error(res.error || "Incorrect code.");}
  };
  const handleDisableTestTools = () => {
    disableTestTools();
    setTestCodeInput("");
    setTestCodeError("");
    setShowTestCodePrompt(false);
    toast.info("Test Tools turned OFF and removed from the More menu.");
  };
  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifStatus(res);
    setPrefs(getNotificationPrefs());
    if (res === "granted") {toast.success("Push notifications enabled! Your syndicate is now wired to your phone."); scheduleOfflineNotifications(p, { force: true });} else if (res === "denied") {toast.error("Notifications blocked by browser. Please allow them in your site permission settings.");}
  };
  const handleTogglePref = (key) => {
    const next = saveNotificationPrefs({ [key]: !prefs[key] });
    setPrefs(next);
    toast.info("Updated notification preferences");
    scheduleOfflineNotifications(p, { force: true });
  };
  const handleTestPush = () => {
    const armed = testOfflineNotification(5);
    if (armed) {toast.success("Test push armed! Ping will arrive in 5 seconds.");} else {toast.error("Enable browser push permissions and the Push Alerts Master Switch first.");}
  };
  const handleInstallPwa = async () => {
    if (!installEvt) return;
    try {
      await installEvt.prompt();
      setInstallEvt(null);
      window.__uwInstall = null;
    } catch {toast.info("Use your browser menu to add this app to your Home Screen.");}
  };
  const exportSave = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(p, null, 2));
      const dlAnchor = document.createElement("a");
      dlAnchor.setAttribute("href", dataStr);
      dlAnchor.setAttribute("download", `underworld_${String(p.name).replace(/[^\w-]+/g, "_")}_save.json`);
      dlAnchor.click();
      toast.success("Save exported successfully!");
    } catch {toast.error("Export failed");}
  };
  const importSave = (e) => {
    if (!isTester) {toast.error("Save importing is restricted to authorized Tester accounts."); return;}
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_SAVE_BYTES) {toast.error("Save file is too large (max 5 MB)"); return;}
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const imported = JSON.parse(evt.target.result);
        const valid =
          imported && typeof imported === "object" && !Array.isArray(imported) && typeof imported.name === "string" && imported.name.length > 0 && imported.name.length <= 40 && typeof imported.user_id === "string" &&
          Array.isArray(imported.crew);
        if (!valid) {toast.error("Invalid save file structure"); return;}
        const current = storage.get(SAVE_KEY);
        if (current) storage.set(SAVE_BACKUP_KEY, current);
        storage.set(SAVE_KEY, JSON.stringify(imported));
        useGame.getState().load().then(() => {if (useGame.getState().player) toast.success(`Imported save: Boss ${imported.name}!`);});
      } catch {toast.error("Failed to parse save file");}
    };
    reader.readAsText(file);
  };
  const hasBossChanges = String(bossNameInput || "").trim().length >= 2 && (String(bossNameInput || "").trim() !== p?.name || bossDistrictInput !== p?.district);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-2.5 pb-6">
      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0 rounded-[5px] border border-zinc-800 bg-ink p-0.5"><Portrait boss player={p} config={config} size={36} /></div>
          <div className="min-w-0">
            <h2 className="font-display text-sm uppercase tracking-wide text-zinc-100 truncate leading-tight">{p?.name || "Boss"}</h2>
            <div className="text-[10px] font-mono text-zinc-400 truncate">
              {activeDistrictObj?.name || p?.district || "Obuasi"} · {authUser ? "Cloud" : "Local"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            data-testid="settings-theme-toggle"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label={theme === "dark" ? "Light Mode" : "Dark Mode"}
            className="btn-press inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-[5px] border border-zinc-800 bg-ink text-[10px] font-bold uppercase text-zinc-200 hover:border-gold/60"
          >
            {theme === "dark" ? (<Sun className="h-3.5 w-3.5 text-gold shrink-0" />) : (<Moon className="h-3.5 w-3.5 text-gold shrink-0" />)}
            <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            type="button"
            data-sound="toggle"
            onClick={() => setSoundPrefs({ enabled: !soundPrefs.enabled })}
            data-testid="settings-sound-master-toggle"
            title={soundPrefs.enabled ? "Mute Audio" : "Enable Audio"}
            aria-label={soundPrefs.enabled ? "Sound On" : "Muted"}
            className={`btn-press inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-[5px] border text-[10px] font-bold uppercase transition-colors ${
              soundPrefs.enabled ? "border-kgreen/45 bg-kgreen/15 text-kgreen" : "border-zinc-800 bg-ink text-zinc-500"
            }`}
          >
            {soundPrefs.enabled ? (<Volume2 className="h-3.5 w-3.5 shrink-0" />) : (<VolumeX className="h-3.5 w-3.5 text-blood shrink-0" />)}
            <span className="hidden sm:inline">{soundPrefs.enabled ? "On" : "Muted"}</span>
          </button>
        </div>
      </div>

      <div role="tablist" aria-label="Settings sections" className="grid grid-cols-6 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              title={cat.label}
              aria-label={cat.label}
              onClick={() => setActiveCategory(cat.id)}
              className={`btn-press flex h-8 items-center justify-center gap-1 rounded-[5px] px-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                active ? "bg-gold text-ink" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline truncate">{cat.label}</span>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-1 gap-2.5">
        {showSection("profile") && (
          <SettingSection
            icon={User}
            title="Boss Identity & Home District"
            subtitle="Rename your boss or relocate your headquarters across Obuasi."
            right={<span className="text-[11px] font-mono text-zinc-400 tabular-nums"> 18+ Verified: <strong className="text-zinc-100">{p?.age_confirmed ? "Yes" : "No"}</strong> </span>}
            testid="settings-sync-status"
          >
            <form onSubmit={handleSaveBossProfile} className="space-y-3.5">
              <div>
                <label htmlFor="settings-boss-name" className="block text-xs font-extrabold uppercase tracking-wider text-zinc-200 mb-1.5" >Boss Name</label>
                <input
                  id="settings-boss-name"
                  type="text"
                  maxLength={24}
                  value={bossNameInput}
                  onChange={(e) => setBossNameInput(e.target.value)}
                  placeholder="Enter Boss Name"
                  className="w-full min-h-[44px] rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-[#14171E] px-3.5 py-2 text-sm font-bold text-zinc-100 shadow-[2px_2px_0_#16181D] outline-none focus:border-[#EA8C22]"
                  data-testid="settings-boss-name-input"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-200">Home District</span>
                  <span className="text-xs text-zinc-400"> Current: <strong className="text-[#9A4B06] dark:text-[#EA8C22]">{activeDistrictObj?.name || p?.district}</strong> </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" data-testid="settings-district-grid">
                  {(config?.districts || []).map((d) => {
                    const active = bossDistrictInput === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setBossDistrictInput(d.id)}
                        data-testid={`settings-district-${d.id}`}
                        className={`btn-press min-h-[60px] flex flex-col justify-between rounded-[5px] border-2 border-[#16181D] p-2.5 text-left shadow-[2px_2px_0_#16181D] transition-colors ${
                          active ? "bg-[#FFF4E0] dark:bg-[#1E2430] text-zinc-100" : "bg-[#F4EFE1] dark:bg-[#14171E] text-zinc-300 hover:border-[#EA8C22]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span className={`text-xs font-extrabold leading-tight ${active ? "text-[#9A4B06] dark:text-[#EA8C22]" : "text-zinc-100"}`} >{d.name}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#9A4B06] dark:text-[#EA8C22]" />}
                        </div>
                        <span className="mt-1 text-[11px] text-zinc-400 leading-snug line-clamp-2">{d.vibe}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t-2 border-[#16181D]/15 dark:border-zinc-800">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 min-w-0">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9A4B06] dark:text-[#EA8C22]" />
                  <span className="truncate"> Active: <strong className="text-zinc-100">{p?.name}</strong> ·{" "} <span>{activeDistrictObj?.name || p?.district}</span> </span>
                </div>
                <Btn type="submit" variant="gold" disabled={!hasBossChanges} className="w-full sm:w-auto min-h-[42px] px-4 text-xs shrink-0" data-testid="settings-save-boss-btn" >Save Profile</Btn>
              </div>
            </form>
          </SettingSection>
        )}
        {showSection("profile") && (
          <SettingSection
            icon={Flame}
            title="Difficulty & Nsawam Stakes"
            subtitle="Opt-in Hardcore Mode grants +25% Heist Payouts and +35% Legacy Points with Nsawam Prison & Lethal Boss KIA."
            accent={p?.difficulty === "hardcore" ? "danger" : "default"}
            testid="settings-difficulty-card"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  id: "standard",
                  label: "Standard Mode",
                  desc: "Default EMPYR stakes. Crew recover safely in the Medical Clinic without permanent KIA.",
                },
                {
                  id: "hardcore",
                  label: "Hardcore · Nsawam Stakes",
                  desc: "+25% Heist Payouts & +35% Legacy Points. Failed escapes arrest crew to Nsawam Prison (Bail, 5-Node Breakout, or 30% Informant Risk) and lethal boss losses risk KIA + 24h Vengeance (+15% Atk).",
                },
              ].map((opt) => {
                const active = (p?.difficulty || "standard") === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`settings-difficulty-${opt.id}`}
                    onClick={() =>
                      act("set_difficulty", { difficulty: opt.id }, {
                        onResult: () =>
                          toast.success(
                            opt.id === "hardcore"
                              ? "Hardcore Nsawam Stakes enabled (+25% Heists, +35% Legacy)!"
                              : "Standard Mode enabled."
                          ),
                      })
                    }
                    className={`btn-press flex flex-col items-start gap-1 rounded-[5px] border-2 border-[#16181D] p-3 text-left shadow-[2px_2px_0_#16181D] transition-colors ${
                      active
                        ? opt.id === "hardcore"
                          ? "bg-red-950/60 text-red-100 border-red-500"
                          : "bg-[#FFF4E0] dark:bg-[#1E2430] text-zinc-100"
                        : "bg-[#F4EFE1] dark:bg-[#14171E] text-zinc-300 hover:border-[#EA8C22]"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="text-xs font-black uppercase">{opt.label}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                    </div>
                    <span className="text-[11px] text-zinc-400 leading-snug">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </SettingSection>
        )}
        {showSection("display") && (
          <SettingSection
            icon={Layers}
            title="Display & 3D Map"
            subtitle="Adjust theme contrast and district territory borders on the 3D Obuasi map."
            accent={turfOverlayMode !== "off" ? "green" : "default"}
            testid="turf-overlay-settings-card"
          >
            <div className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div><div className="text-xs font-extrabold text-zinc-100">Color Theme</div><div className="text-[11px] text-zinc-400">Saved on this device. Also available in the top bar.</div></div>
                <div className="grid grid-cols-2 gap-1.5 rounded-[5px] border-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-1 shadow-[2px_2px_0_#16181D] sm:w-56">
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-[4px] px-3 text-xs font-black uppercase transition-colors ${
                      theme === "dark" ? "bg-[#EA8C22] text-[#16181D] border-2 border-[#16181D] shadow-[1.5px_1.5px_0_#16181D]" : "text-zinc-200 hover:text-zinc-100"
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" /> Dark
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-[4px] px-3 text-xs font-black uppercase transition-colors ${
                      theme === "light" ? "bg-[#EA8C22] text-[#16181D] border-2 border-[#16181D] shadow-[1.5px_1.5px_0_#16181D]" : "text-zinc-200 hover:text-zinc-100"
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" /> Light
                  </button>
                </div>
              </div>
              <div className="border-t-2 border-[#16181D]/15 dark:border-zinc-800 pt-3.5 space-y-3">
                <ToggleSwitch
                  checked={turfOverlayMode !== "off"}
                  onChange={() => {
                    const next = turfOverlayMode === "off" ? "borders" : "off";
                    setTurfOverlayMode(next);
                    toast.info(next === "off" ? "3D Turf Overlay hidden on map." : "3D Turf Overlay shown on map.");
                  }}
                  icon={Layers}
                  label="3D Turf Map Overlay"
                  description="Show Obuasi turf borders, shaded zones, and hood markers on the 3D map"
                  testid="settings-turf-overlay-toggle"
                />
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-300 mb-1.5">Overlay Style</div>
                  <div className="grid grid-cols-3 gap-1.5 rounded-[5px] border-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-1 shadow-[2px_2px_0_#16181D]">
                    {[
                      { id: "borders", label: "Borders", toastMsg: "3D Turf Overlay set to Borders.", testid: "settings-turf-overlay-borders" },
                      { id: "full", label: "Full Fill", toastMsg: "3D Turf Overlay set to Full Fill.", testid: "settings-turf-overlay-full" },
                      { id: "off", label: "Hidden", toastMsg: "3D Turf Overlay hidden.", testid: "settings-turf-overlay-off" },
                    ].map((opt) => {
                      const active = turfOverlayMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {setTurfOverlayMode(opt.id); toast.info(opt.toastMsg);}}
                          data-testid={opt.testid}
                          className={`min-h-[38px] rounded-[4px] px-2 py-1 text-xs font-black uppercase transition-colors whitespace-nowrap ${
                            active ? "bg-[#EA8C22] text-[#16181D] border-2 border-[#16181D] shadow-[1.5px_1.5px_0_#16181D]" : "text-zinc-200 hover:text-zinc-100"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-300 mb-1.5">3D Map Render Quality</div>
                  <div className="grid grid-cols-3 gap-1.5 rounded-[5px] border-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-1 shadow-[2px_2px_0_#16181D]">
                    {[
                      { id: "auto", label: "Auto", toastMsg: "3D Map quality set to Auto." },
                      { id: "smooth", label: "Smooth FPS", toastMsg: "3D Map quality set to Smooth FPS." },
                      { id: "high", label: "High Detail", toastMsg: "3D Map quality set to High Detail." },
                    ].map((opt) => {
                      const active = mapQualityMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const next = setMapQualityMode(opt.id);
                            setLocalMapQualityMode(next);
                            toast.info(opt.toastMsg);
                          }}
                          data-testid={`settings-map-quality-${opt.id}`}
                          className={`min-h-[38px] rounded-[4px] px-2 py-1 text-xs font-black uppercase transition-colors whitespace-nowrap ${
                            active ? "bg-[#EA8C22] text-[#16181D] border-2 border-[#16181D] shadow-[1.5px_1.5px_0_#16181D]" : "text-zinc-200 hover:text-zinc-100"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="border-t-2 border-[#16181D]/15 dark:border-zinc-800 pt-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={lowGraphics}
                    data-sound="toggle"
                    data-testid="settings-low-graphics-toggle"
                    onClick={() => {
                      const next = !lowGraphics;
                      toggleLowGraphics();
                      toast.info(next ? "Low Graphics Mode ON. Shadows, extra lights, and antialiasing disabled." : "Low Graphics Mode OFF. Full 3D lighting and shadows restored.");
                    }}
                    className={`btn-press w-full min-h-[56px] flex items-center justify-between gap-3 rounded-[5px] border-2 px-3.5 py-2.5 text-left shadow-[2px_2px_0_#16181D] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA8C22] ${
                      lowGraphics ? "border-[#EA8C22] bg-[#14171E] text-slate-100" : "border-[#16181D] bg-[#0F131A] text-slate-200 hover:border-[#EA8C22]/70"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#16181D] transition-colors ${
                          lowGraphics ? "bg-[#EA8C22] text-[#16181D]" : "bg-slate-800 text-[#EA8C22]"
                        }`}
                      >
                        <Monitor className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-black tracking-wider uppercase text-slate-100 leading-snug">LOW GRAPHICS MODE</div>
                        <div className="text-[11px] text-slate-400 leading-snug mt-0.5">Cuts shadows, point lights, DPR scaling & antialiasing for stability</div>
                      </div>
                    </div>
                    <span
                      data-testid="settings-low-graphics-badge"
                      className={`shrink-0 rounded-[4px] border-2 border-[#16181D] px-2.5 py-1 font-mono text-[11px] font-black uppercase tracking-wider shadow-[1.5px_1.5px_0_#16181D] ${
                        lowGraphics ? "bg-[#EA8C22] text-[#16181D]" : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {lowGraphics ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>
                <AAAGraphicsSettingsPanel />
              </div>
            </div>
          </SettingSection>
        )}
        {showSection("audio") && (
          <SettingSection
            icon={soundPrefs.enabled ? Volume2 : VolumeX}
            title="Audio & Haptics"
            subtitle="Dynamic time-of-day city soundscapes, UI feedback, Afrobeats lo-fi, and mobile haptics."
            accent={soundPrefs.enabled ? "green" : "default"}
            right={<span className={`text-xs font-extrabold uppercase tracking-wider ${soundPrefs.enabled ? "text-[#0F6B3D] dark:text-[#22C55E]" : "text-zinc-500"}`} > {soundPrefs.enabled ? "Active" : "Muted"} </span>}
            testid="sound-settings-card"
          >
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <ToggleSwitch
                  checked={Boolean(soundPrefs.ambient && soundPrefs.enabled)}
                  onChange={() => setSoundPrefs(soundPrefs.enabled && soundPrefs.ambient ? { ambient: false } : { enabled: true, ambient: true })}
                  icon={Volume2}
                  label="Ambient City Noise"
                  description="Day bustle, coastal wind, night crickets & sirens"
                  soundAttr="toggle"
                  testid="settings-sound-ambient-toggle"
                />
                <ToggleSwitch
                  checked={Boolean(soundPrefs.lofi && soundPrefs.enabled)}
                  onChange={() => setSoundPrefs(soundPrefs.enabled && soundPrefs.lofi ? { lofi: false } : { enabled: true, lofi: true })}
                  icon={Music}
                  label="Afrobeats Lo-Fi Music"
                  description="Warm instrumental Afrobeats soundtrack loop"
                  soundAttr="toggle"
                  testid="settings-sound-lofi-toggle"
                />
                <ToggleSwitch
                  checked={Boolean(soundPrefs.sfx && soundPrefs.enabled)}
                  onChange={() => setSoundPrefs(soundPrefs.enabled && soundPrefs.sfx ? { sfx: false } : { enabled: true, sfx: true })}
                  icon={Sliders}
                  label="UI & Arcade SFX"
                  description="Tactile audio on taps, cash, mini-games & combat"
                  soundAttr="toggle"
                  testid="settings-sound-sfx-toggle"
                />
                <ToggleSwitch
                  checked={Boolean(soundPrefs.tonalSfx !== false && soundPrefs.sfx && soundPrefs.enabled)}
                  onChange={() => {
                    const nextOn = !(soundPrefs.enabled && soundPrefs.sfx && soundPrefs.tonalSfx !== false);
                    setSoundPrefs(nextOn ? { enabled: true, sfx: true, tonalSfx: true } : { tonalSfx: false });
                    if (nextOn) playTonalSfx("confirm");
                  }}
                  icon={Music}
                  label="Tonal SFX Chimes"
                  description="Musical synth tones for clicks, pins, cash & alerts"
                  soundAttr="none"
                  testid="settings-sound-tonal-toggle"
                />
                <ToggleSwitch
                  checked={hapticsOn}
                  onChange={() => {
                    const next = !hapticsOn;
                    setHapticsEnabled(next);
                    setHapticsOn(next);
                    if (next) triggerHaptic("success");
                  }}
                  icon={Vibrate}
                  label="Mobile Haptic Vibration"
                  description="Tactile pulses on heists, turf captures & presses"
                  soundAttr="toggle"
                  testid="settings-haptics-toggle"
                />
              </div>
              <div className="border-t-2 border-[#16181D]/15 dark:border-zinc-800 pt-3.5 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-300 mb-1">Volume Levels</div>
                <VolumeRow label="Master Volume" value={soundPrefs.masterVolume} disabled={!soundPrefs.enabled} onChange={(v) => setSoundPrefs({ masterVolume: v })} testid="settings-master-volume" />
                <VolumeRow
                  label="City Ambience"
                  value={soundPrefs.ambientVolume}
                  disabled={!soundPrefs.enabled || !soundPrefs.ambient}
                  onChange={(v) => setSoundPrefs({ ambientVolume: v })}
                  testid="settings-ambient-volume"
                />
                <VolumeRow label="Afrobeats Lo-Fi" value={soundPrefs.lofiVolume} disabled={!soundPrefs.enabled || !soundPrefs.lofi} onChange={(v) => setSoundPrefs({ lofiVolume: v })} testid="settings-lofi-volume" />
                <VolumeRow label="UI & Arcade SFX" value={soundPrefs.sfxVolume} disabled={!soundPrefs.enabled || !soundPrefs.sfx} onChange={(v) => setSoundPrefs({ sfxVolume: v })} testid="settings-sfx-volume" />
              </div>
            </div>
          </SettingSection>
        )}
        {showSection("alerts") && (
          <SettingSection
            icon={notifStatus === "granted" ? BellRing : notifStatus === "denied" ? BellOff : Bell}
            title="Push & Offline Alerts"
            subtitle="Receive alerts when rivals raid turf, laundering completes, or heists finish."
            accent={notifStatus === "granted" ? "green" : "default"}
            right={
              <span
                className={`text-xs font-extrabold uppercase tracking-wider ${
                  notifStatus === "granted" ? "text-[#0F6B3D] dark:text-[#22C55E]" : notifStatus === "denied" ? "text-[#C63327]" : "text-[#9A4B06] dark:text-[#EA8C22]"
                }`}
              >
                {notifStatus === "granted" ? "Enabled" : notifStatus === "denied" ? "Blocked" : "Permission Needed"}
              </span>
            }
            testid="push-notifications-card"
          >
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                {notifStatus !== "granted" && (
                  <Btn variant="gold" onClick={handleEnableNotifications} className="w-full sm:w-auto min-h-[42px] px-4 text-xs" data-testid="enable-push-notifications-btn" >
                    <BellRing className="h-4 w-4" />
                    <span> {notifStatus === "denied" ? "Permissions Blocked (Retry)" : "Allow Push Notifications"} </span>
                  </Btn>
                )}
                {notifStatus === "granted" && (
                  <Btn variant="ghost" disabled={!prefs.enabled} onClick={handleTestPush} className="w-full sm:w-auto min-h-[42px] px-4 text-xs" data-testid="test-push-notifications-btn" >
                    <BellRing className="h-4 w-4 text-[#9A4B06] dark:text-[#EA8C22]" />
                    <span>Send Test Push (5s)</span>
                  </Btn>
                )}
              </div>
              <ToggleSwitch
                checked={Boolean(prefs.enabled)}
                onChange={() => handleTogglePref("enabled")}
                icon={prefs.enabled ? BellRing : BellOff}
                label="Push Alerts Master Switch"
                description="Pause or resume all device & background alerts"
                testid="toggle-pref-enabled"
              />
              <div className="border-t-2 border-[#16181D]/15 dark:border-zinc-800 pt-3.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-300 mb-2">Alert Categories</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALERT_TRIGGERS.map(({ key, label, desc, icon }) => (
                    <ToggleSwitch key={key} checked={Boolean(prefs[key])} disabled={!prefs.enabled} onChange={() => handleTogglePref(key)} icon={icon} label={label} description={desc} testid={`toggle-pref-${key}`} />
                  ))}
                </div>
              </div>
              <div className="border-t-2 border-[#16181D]/15 dark:border-zinc-800 pt-3 flex items-start gap-2.5 text-xs text-zinc-400 leading-relaxed">
                <Smartphone className="h-4 w-4 shrink-0 text-[#9A4B06] dark:text-[#EA8C22] mt-0.5" />
                <div>
                  <strong className="text-zinc-100">Mobile Tip:</strong> On Android, alerts deliver to your lock screen automatically. On iPhone/iPad, tap <strong className="text-zinc-100">Share → Add to Home Screen</strong> first to enable web push.
                </div>
              </div>
            </div>
          </SettingSection>
        )}
        {showSection("account") && (
          <SettingSection
            icon={Cloud}
            title="Account & Cloud Sync"
            subtitle="Connect your email to sync your savegame to the cloud and play across devices."
            accent={authUser && !authUser.isAnonymous ? "green" : "default"}
            right={
              <span className={`text-xs font-extrabold uppercase tracking-wider ${authUser && !authUser.isAnonymous ? "text-[#0F6B3D] dark:text-[#22C55E]" : "text-zinc-400"}`} >
                {authUser && !authUser.isAnonymous ? "Email Synced" : "Local Save"}
              </span>
            }
            testid="google-account-settings-card"
          >
            {authUser && !authUser.isAnonymous ? (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  {(() => {
                    let safePhotoUrl = null;
                    if (typeof authUser.photoURL === "string") {
                      try {
                        const parsed = new URL(authUser.photoURL);
                        if (parsed.protocol === "https:") safePhotoUrl = parsed.href;
                      } catch {}
                    }
                    return safePhotoUrl ? (
                      <img
                        src={safePhotoUrl}
                        alt={authUser.displayName || "Account Avatar"}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-full border-2 border-[#16181D] object-cover shadow-[1.5px_1.5px_0_#16181D]"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full border-2 border-[#16181D] bg-[#EA8C22] text-[#16181D] font-black flex items-center justify-center text-sm shrink-0 shadow-[1.5px_1.5px_0_#16181D]">
                        {(authUser.displayName || authUser.email || "B")[0].toUpperCase()}
                      </div>
                    );
                  })()}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-extrabold text-zinc-100 truncate"> {authUser.displayName || p?.name || "Boss Account"} </div>
                    <div className="text-xs text-zinc-400 truncate"> {authUser.email || authUser.uid} </div>
                  </div>
                </div>
                <div className="text-xs text-zinc-400 font-mono tabular-nums" data-testid="cloud-sync-timestamp">
                  {lastCloudSyncAt ? `Last cloud save: ${new Date(lastCloudSyncAt).toLocaleTimeString()}` : "Auto-syncs on actions, tab switch, and sign out."}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Btn
                    variant="gold"
                    disabled={syncingCloud || cloudSyncing}
                    onClick={async () => {
                      setSyncingCloud(true);
                      try {const ok = await saveCloudNow(); if (ok) {toast.success("Game progress synced to Cloud & Server!");} else {toast.error("Saved on this device, but cloud sync could not complete right now.");}} finally {setSyncingCloud(false);}
                    }}
                    className="min-h-[40px] text-xs"
                    data-testid="sync-cloud-btn"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    <span>{syncingCloud ? "Syncing..." : "Sync Savegame Now"}</span>
                  </Btn>
                  <Btn
                    variant="ghost"
                    onClick={async () => {
                      const localSnapshot = p ? JSON.stringify(p) : null;
                      await googleLogout();
                      if (localSnapshot) {
                        storage.set(SAVE_KEY, localSnapshot);
                        storage.set(SAVE_BACKUP_KEY, localSnapshot);
                        await useGame.getState().load();
                      }
                    }}
                    className="min-h-[40px] text-xs text-[#C63327] hover:border-[#C63327]"
                    data-testid="google-logout-btn"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Disconnect Cloud</span>
                  </Btn>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Your character <strong className="text-zinc-100">{p?.name || "Boss"}</strong> is currently saved on this device. Connect an email below to sync your savegame to the cloud and load it on any device.
                </p>
                <div className="grid grid-cols-2 gap-1.5 rounded-[5px] border-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-1 shadow-[2px_2px_0_#16181D]">
                  <button
                    type="button"
                    onClick={() => setEmailSyncMode("signup")}
                    data-testid="settings-email-mode-signup"
                    className={`min-h-[36px] rounded-[4px] px-2.5 py-1 text-xs font-black uppercase transition-colors ${
                      emailSyncMode === "signup" ? "bg-[#EA8C22] text-[#16181D] border-2 border-[#16181D] shadow-[1.5px_1.5px_0_#16181D]" : "text-zinc-300 hover:text-zinc-100"
                    }`}
                  >
                    Connect New Email
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailSyncMode("signin")}
                    data-testid="settings-email-mode-signin"
                    className={`min-h-[36px] rounded-[4px] px-2.5 py-1 text-xs font-black uppercase transition-colors ${
                      emailSyncMode === "signin" || emailSyncMode === "reset" ? "bg-[#EA8C22] text-[#16181D] border-2 border-[#16181D] shadow-[1.5px_1.5px_0_#16181D]" : "text-zinc-300 hover:text-zinc-100"
                    }`}
                  >
                    Sign In Existing Email
                  </button>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const cleanEmail = String(syncEmailInput || "").trim();
                    if (!cleanEmail) {toast.error("Please enter your email address."); return;}
                    setEmailAuthBusy(true);
                    try {
                      if (emailSyncMode === "reset") {
                        await passwordReset(cleanEmail);
                        setEmailSyncMode("signin");
                        return;
                      }
                      const localSnapshot = p ? JSON.parse(JSON.stringify(p)) : null;
                      let connectedUser = null;
                      if (authUser?.isAnonymous && emailSyncMode === "signup") {connectedUser = await linkEmail(cleanEmail, syncPassInput);} else if (emailSyncMode === "signup") {connectedUser = await emailSignUp(cleanEmail, syncPassInput, p?.name || undefined);} else {connectedUser = await emailSignIn(cleanEmail, syncPassInput);}
                      if (localSnapshot && (!useGame.getState().player || emailSyncMode === "signup")) {
                        localSnapshot.user_id = connectedUser?.uid || localSnapshot.user_id;
                        const serialized = JSON.stringify(localSnapshot);
                        storage.set(SAVE_KEY, serialized);
                        storage.set(SAVE_BACKUP_KEY, serialized);
                        await useGame.getState().load();
                        await saveCloudNow();
                        toast.success(`Email connected! Savegame for ${localSnapshot.name} synced to the cloud.`);
                      }
                      setSyncPassInput("");
                    } catch (err) {toast.error(err?.message || "Could not connect email. Please check your credentials.");} finally {setEmailAuthBusy(false);}
                  }}
                  className="space-y-2.5"
                  data-testid="settings-email-sync-form"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={syncEmailInput}
                        onChange={(e) => setSyncEmailInput(e.target.value)}
                        placeholder="boss@example.com"
                        className="w-full min-h-[42px] rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-[#14171E] px-3 py-2 text-sm font-bold text-zinc-100 shadow-[2px_2px_0_#16181D] outline-none focus:border-[#EA8C22]"
                        data-testid="settings-email-input"
                      />
                    </div>
                    {emailSyncMode !== "reset" && (
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300 mb-1"> {emailSyncMode === "signup" ? "Password (8+ chars)" : "Password"} </label>
                        <input
                          type="password"
                          required
                          minLength={emailSyncMode === "signup" ? 8 : 1}
                          autoComplete={emailSyncMode === "signup" ? "new-password" : "current-password"}
                          value={syncPassInput}
                          onChange={(e) => setSyncPassInput(e.target.value)}
                          placeholder={emailSyncMode === "signup" ? "Create password" : "Enter password"}
                          className="w-full min-h-[42px] rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-[#14171E] px-3 py-2 text-sm font-bold text-zinc-100 shadow-[2px_2px_0_#16181D] outline-none focus:border-[#EA8C22]"
                          data-testid="settings-password-input"
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Btn type="submit" variant="gold" disabled={emailAuthBusy || cloudSyncing} className="w-full sm:w-auto min-h-[42px] px-5 text-xs" data-testid="settings-email-submit-btn" >
                      <Mail className="h-3.5 w-3.5" />
                      <span> {emailAuthBusy ? "Connecting..." : emailSyncMode === "reset" ? "Send Password Reset Link" : emailSyncMode === "signup" ? "Connect Email & Sync Savegame" : "Sign In & Sync Savegame"} </span>
                    </Btn>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setEmailSyncMode(emailSyncMode === "reset" ? "signin" : "reset")}
                        className="inline-flex items-center gap-1 font-bold text-zinc-400 underline hover:text-[#EA8C22]"
                      >
                        <KeyRound className="h-3 w-3" />
                        <span>{emailSyncMode === "reset" ? "Back to Sign In" : "Forgot password?"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const localSnapshot = p ? JSON.parse(JSON.stringify(p)) : null;
                          try {
                            const u = await googleLogin();
                            if (localSnapshot && !useGame.getState().player) {
                              localSnapshot.user_id = u?.uid || localSnapshot.user_id;
                              const serialized = JSON.stringify(localSnapshot);
                              storage.set(SAVE_KEY, serialized);
                              storage.set(SAVE_BACKUP_KEY, serialized);
                              await useGame.getState().load();
                              await saveCloudNow();
                            }
                          } catch {}
                        }}
                        className="font-bold text-zinc-400 underline hover:text-[#EA8C22]"
                        data-testid="google-login-settings-btn"
                      >
                        Or connect Google
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </SettingSection>
        )}
        {showSection("account") && (
          <SettingSection icon={ShieldCheck} title="Offline Save & Backup" subtitle="All gameplay runs smoothly on this device. Export a JSON backup anytime." >
            <div className="flex flex-wrap items-center gap-2.5">
              <Btn variant="gold" onClick={exportSave} className="min-h-[42px] text-xs"><Download className="h-3.5 w-3.5" /><span>Export Save</span></Btn>
              {isTester && (
                <label className="btn-press inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-[#EFE9DA] dark:bg-zinc-800 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-100 shadow-[2px_2px_0_#16181D] hover:bg-[#FFFDF8] dark:hover:bg-zinc-700 hover:border-[#D97712] transition-colors">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import Save (Tester)</span>
                  <input type="file" accept=".json" onChange={importSave} className="hidden" />
                </label>
              )}
              {installEvt && (<Btn variant="ghost" onClick={handleInstallPwa} className="min-h-[42px] text-xs"> <Smartphone className="h-3.5 w-3.5 text-[#9A4B06] dark:text-[#EA8C22]" /> <span>Install App</span> </Btn>)}
            </div>
          </SettingSection>
        )}
        {showSection("account") && (
          <SettingSection
            icon={Wrench}
            title="Tester Kit & Test Tools"
            subtitle={testToolsOn ? "Tester Kit unlocked: Test Tools and Hood Ops are available." : "Restricted Tester Kit & Hood Ops. Enter your access key to enable."}
            accent={testToolsOn ? "green" : "default"}
            right={
              testToolsOn ? (
                <Btn variant="red" onClick={handleDisableTestTools} className="min-h-[36px] px-3 py-1 text-xs" data-testid="settings-test-tools-toggle" >Turn Off</Btn>
              ) : (
                <Btn variant="ghost" onClick={() => {setShowTestCodePrompt((prev) => !prev); setTestCodeError("");}} className="min-h-[36px] px-3 py-1 text-xs" data-testid="settings-test-tools-toggle" >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{showTestCodePrompt ? "Cancel" : "Unlock"}</span>
                </Btn>
              )
            }
            testid="test-tools-settings-card"
          >
            {testToolsOn ? (
              <Btn variant="gold" onClick={() => openMore("testtools")} className="min-h-[42px] text-xs" data-testid="settings-open-test-tools-btn" > <Wrench className="h-3.5 w-3.5" /> <span>Open Tester Kit</span> </Btn>
            ) : showTestCodePrompt ? (
              <form onSubmit={handleEnableTestTools} className="space-y-2" data-testid="test-tools-code-form">
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    value={testCodeInput}
                    onChange={(e) => {setTestCodeInput(e.target.value); if (testCodeError) setTestCodeError("");}}
                    placeholder="Enter tester key"
                    className="flex-1 min-w-0 min-h-[44px] rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-[#14171E] px-3.5 py-2 text-sm font-mono font-bold text-zinc-100 shadow-[2px_2px_0_#16181D] outline-none focus:border-[#EA8C22]"
                    data-testid="settings-test-tools-code-input"
                  />
                  <Btn type="submit" variant="gold" className="min-h-[44px] px-4 text-xs shrink-0" data-testid="settings-test-tools-unlock-btn" >Unlock</Btn>
                </div>
                {testCodeError && (<div className="text-xs font-bold text-[#C63327]" data-testid="settings-test-tools-error"> {testCodeError} </div>)}
              </form>
            ) : (
              <div className="text-xs text-zinc-400">Currently locked. Tap Unlock above if you have a tester key.</div>
            )}
          </SettingSection>
        )}
        {showSection("account") && (
          <SettingSection icon={AlertTriangle} title="Session & Reset" subtitle="Replay the onboarding guide, switch accounts, or wipe local progress." accent="danger" >
            <div className="divide-y-2 divide-[#16181D]/15 dark:divide-zinc-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5">
                <div><div className="text-xs font-extrabold text-zinc-100">Reset Tutorial</div><div className="text-[11px] text-zinc-400">Replay guided tips without losing any cash or crew.</div></div>
                <Btn
                  variant="ghost"
                  className="w-full sm:w-auto min-h-[40px] text-xs shrink-0"
                  onClick={() => confirmAction("Reset Tutorial", "Are you sure you want to reset the tutorial? This will reset tutorial progress.", resetTutorial)}
                  data-testid="settings-reset-tutorial-btn"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#9A4B06] dark:text-[#EA8C22]" />
                  <span>Reset Tutorial</span>
                </Btn>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3.5">
                <div><div className="text-xs font-extrabold text-zinc-100">Sign Out</div><div className="text-[11px] text-zinc-400">Return to the login screen while keeping cloud saves intact.</div></div>
                <Btn
                  variant="ghost"
                  className="w-full sm:w-auto min-h-[40px] text-xs shrink-0"
                  onClick={async () => {
                    if (authUser) await googleLogout();
                    logout();
                    navigate("/");
                  }}
                  data-testid="settings-signout-btn"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </Btn>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3.5">
                <div><div className="text-xs font-extrabold text-[#C63327]">Restart Game</div><div className="text-[11px] text-zinc-400">Permanently erase current progress and start a brand-new boss.</div></div>
                <Btn
                  variant="red"
                  className="w-full sm:w-auto min-h-[40px] text-xs shrink-0"
                  onClick={() => confirmAction("Restart Game", "Are you sure you want to restart? This will delete all your progress and start a new game.", () => {restart(); navigate("/onboarding");})}
                  data-testid="settings-restart-btn"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart Game</span>
                </Btn>
              </div>
            </div>
          </SettingSection>
        )}
      </div>
    </div>
  );
}
