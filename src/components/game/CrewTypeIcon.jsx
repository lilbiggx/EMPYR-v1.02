import { Swords, Car, Brain, Glasses } from "lucide-react";
import IconInspect from "./IconInspect";
export const CREW_ROLE_META = {
  enforcer: {
    key: "enforcer",
    label: "Enforcer",
    statKey: "muscle",
    statLabel: "Muscle",
    desc: "Heavy combat, raids, compound defense, and intimidation.",
    icon: Swords,
    bg: "comic-dark bg-[#C63327]",
    text: "text-[#FFFDF8]",
    border: "border-[#16181D]",
  },
  driver: {
    key: "driver",
    label: "Driver",
    statKey: "wheels",
    statLabel: "Wheels",
    desc: "High-speed escapes, traffic weaving, and convoy pursuits.",
    icon: Car,
    bg: "bg-[#EA8C22]",
    text: "text-[#16181D]",
    border: "border-[#16181D]",
  },
  hacker: {
    key: "hacker",
    label: "Hacker",
    statKey: "brains",
    statLabel: "Brains",
    desc: "Vault security bypass, cyber wire transfers, and tech ops.",
    icon: Brain,
    bg: "comic-dark bg-[#075985]",
    text: "text-[#FFFDF8]",
    border: "border-[#16181D]",
  },
  infiltrator: {
    key: "infiltrator",
    label: "Infiltrator",
    statKey: "stealth",
    statLabel: "Stealth",
    desc: "Silent infiltration, stealth recon, and heat suppression.",
    icon: Glasses,
    bg: "comic-dark bg-[#147A46]",
    text: "text-[#FFFDF8]",
    border: "border-[#16181D]",
  },
};
export function normalizeCrewRole(raw = "") {
  const s = String(raw || "").split(" ")[0].trim().toLowerCase();
  if (s === "enforcer" || s === "muscle" || s === "gunner") return "enforcer";
  if (s === "driver" || s === "wheels" || s === "getaway") return "driver";
  if (s === "hacker" || s === "brains" || s === "tech") return "hacker";
  if (s === "infiltrator" || s === "stealth" || s === "lookout") return "infiltrator";
  return "enforcer";
}
const SIZE_CLS = {xs: { box: "h-5 w-5 rounded-[3px]", icon: "h-3 w-3" }, sm: { box: "h-6 w-6 rounded-[4px]", icon: "h-3.5 w-3.5" }, md: { box: "h-7 w-7 rounded-[4px]", icon: "h-4 w-4" },};
export function CrewTypeIcon({role, size = "sm", inspect = false, muted = false, className = "", title: titleOverride,}) {
  const key = normalizeCrewRole(role);
  const meta = CREW_ROLE_META[key];
  const Icon = meta.icon;
  const sz = SIZE_CLS[size] || SIZE_CLS.sm;
  const label = titleOverride || meta.label;
  const badge = (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex items-center justify-center shrink-0 border ${sz.box} ${muted ? "bg-zinc-800/80 text-zinc-400 border-zinc-700" : `${meta.bg} ${meta.text} ${meta.border}`} ${className}`}
    >
      <Icon className={sz.icon} strokeWidth={2.4} />
    </span>
  );
  if (!inspect) return badge;
  return (<IconInspect title={meta.label} subtitle={`Primary Stat: ${meta.statLabel}`} desc={meta.desc} > {badge} </IconInspect>);
}
export function CrewStatIcon({ stat, className = "h-3.5 w-3.5 text-gold shrink-0" }) {
  const s = String(stat || "").toLowerCase();
  if (s === "wheels" || s === "driver") return <Car className={className} />;
  if (s === "brains" || s === "hacker") return <Brain className={className} />;
  if (s === "stealth" || s === "infiltrator") return <Glasses className={className} />;
  return <Swords className={className} />;
}
export default CrewTypeIcon;
