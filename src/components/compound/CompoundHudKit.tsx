import React, { type ReactNode } from "react";
import { RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";

export type CompoundTone = "neutral" | "amber" | "emerald" | "rose" | "sky" | "pink" | "teal";

const ICON_ACTIVE_TONE: Record<CompoundTone, string> = {
  neutral: "bg-white/15 text-white",
  amber: "bg-[#EA8C22] text-[#11141B]",
  emerald: "bg-emerald-500/25 text-emerald-200",
  rose: "bg-rose-500/25 text-rose-200",
  sky: "bg-sky-500/25 text-sky-200",
  pink: "bg-pink-500/25 text-pink-200",
  teal: "bg-teal-400/22 text-teal-200",
};

const ICON_HOVER_TONE: Record<CompoundTone, string> = {
  neutral: "text-zinc-300 hover:bg-white/10 hover:text-white",
  amber: "text-zinc-300 hover:bg-white/10 hover:text-amber-300",
  emerald: "text-zinc-300 hover:bg-white/10 hover:text-emerald-300",
  rose: "text-zinc-300 hover:bg-white/10 hover:text-rose-300",
  sky: "text-zinc-300 hover:bg-white/10 hover:text-sky-300",
  pink: "text-zinc-300 hover:bg-white/10 hover:text-pink-300",
  teal: "text-zinc-300 hover:bg-white/10 hover:text-teal-300",
};

const ICON_BADGE_TONE: Record<CompoundTone, string> = {
  neutral: "bg-zinc-200 text-[#0B0F17]",
  amber: "bg-amber-400 text-[#11141B]",
  emerald: "bg-emerald-400 text-[#07130d]",
  rose: "bg-red-500 text-white",
  sky: "bg-sky-400 text-[#09101A]",
  pink: "bg-pink-400 text-[#180710]",
  teal: "bg-teal-300 text-[#071514]",
};

export function CompoundToolbarGroup({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-xl border border-white/[0.11] bg-[#0B0F17]/84 p-1 shadow-[0_6px_18px_rgba(0,0,0,0.48)] backdrop-blur-md ${className}`}
    >
      {children}
    </div>
  );
}

export function CompoundToolbarDivider() {
  return <div className="mx-0.5 h-4 w-px bg-white/[0.12] shrink-0" aria-hidden="true" />;
}

export interface CompoundIconButtonProps {
  onClick?: () => void;
  title: string;
  ariaLabel?: string;
  active?: boolean;
  tone?: CompoundTone;
  badge?: number | string | null;
  badgeTone?: CompoundTone;
  disabled?: boolean;
  testId?: string;
  className?: string;
  children: ReactNode;
}

export function CompoundIconButton({
  onClick,
  title,
  ariaLabel,
  active = false,
  tone = "amber",
  badge = null,
  badgeTone,
  disabled = false,
  testId,
  className = "",
  children,
}: CompoundIconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel || title}
      data-testid={testId}
      className={`btn-press relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:opacity-40 ${
        active ? ICON_ACTIVE_TONE[tone] : ICON_HOVER_TONE[tone]
      } ${className}`}
    >
      {children}
      {badge !== null && badge !== undefined && badge !== 0 && badge !== "" && (
        <span
          className={`pointer-events-none absolute -right-0.5 -top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 font-mono text-[8.5px] font-black leading-none tabular-nums ring-1 ring-[#0B0F17] ${
            ICON_BADGE_TONE[badgeTone || tone]
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

export function CompoundCameraControls({
  onZoomIn,
  onZoomOut,
  onRotate,
  tone = "amber",
  className = "",
  style,
}: {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotate: () => void;
  tone?: CompoundTone;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-compound-ui
      className={`pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-xl border border-white/[0.11] bg-[#0B0F17]/84 p-1 shadow-[0_6px_18px_rgba(0,0,0,0.48)] backdrop-blur-md transition-all duration-150 ${className}`}
      style={style}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <CompoundIconButton onClick={onZoomIn} title="Zoom In" tone={tone}>
        <ZoomIn className="h-3.5 w-3.5" />
      </CompoundIconButton>
      <CompoundIconButton onClick={onZoomOut} title="Zoom Out" tone={tone}>
        <ZoomOut className="h-3.5 w-3.5" />
      </CompoundIconButton>
      <CompoundToolbarDivider />
      <CompoundIconButton onClick={onRotate} title="Rotate View" tone={tone}>
        <RotateCw className="h-3.5 w-3.5" />
      </CompoundIconButton>
    </div>
  );
}

const DOCK_PRIMARY_TONE: Record<CompoundTone, string> = {
  neutral: "border-white/20 bg-white/15 text-white hover:bg-white/25",
  amber: "border-amber-400/80 bg-[#EA8C22] text-[#11141B] hover:bg-amber-400",
  emerald: "border-emerald-400/80 bg-emerald-600 text-white hover:bg-emerald-500",
  rose: "border-rose-500/80 bg-rose-600 text-white hover:bg-rose-500",
  sky: "border-sky-400/80 bg-sky-600 text-white hover:bg-sky-500",
  pink: "border-pink-400/80 bg-pink-600 text-white hover:bg-pink-500",
  teal: "border-teal-400/80 bg-teal-500 text-[#071514] hover:bg-teal-400",
};

const DOCK_SUBTLE_TONE: Record<CompoundTone, string> = {
  neutral: "border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:bg-white/10 hover:text-white",
  amber: "border-amber-400/45 bg-amber-500/12 text-amber-200 hover:bg-amber-500/22",
  emerald: "border-emerald-400/45 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/22",
  rose: "border-rose-400/45 bg-rose-500/12 text-rose-200 hover:bg-rose-500/22",
  sky: "border-sky-400/45 bg-sky-500/12 text-sky-200 hover:bg-sky-500/22",
  pink: "border-pink-400/45 bg-pink-500/12 text-pink-200 hover:bg-pink-500/22",
  teal: "border-teal-400/45 bg-teal-500/12 text-teal-200 hover:bg-teal-500/22",
};

export interface CompoundDockButtonProps {
  onClick?: () => void;
  variant?: "primary" | "subtle" | "ghost";
  tone?: CompoundTone;
  iconOnly?: boolean;
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
  testId?: string;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}

export function CompoundDockButton({
  onClick,
  variant = "subtle",
  tone = "neutral",
  iconOnly = false,
  disabled = false,
  title,
  ariaLabel,
  testId,
  className = "",
  style,
  children,
}: CompoundDockButtonProps) {
  const toneCls =
    variant === "primary"
      ? DOCK_PRIMARY_TONE[tone]
      : variant === "ghost"
        ? DOCK_SUBTLE_TONE.neutral
        : DOCK_SUBTLE_TONE[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel || title}
      data-testid={testId}
      style={style}
      className={`btn-press inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border font-display text-[11px] font-bold uppercase tracking-wide whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:opacity-40 disabled:cursor-not-allowed ${
        iconOnly ? "w-8 px-0" : "px-2.5"
      } ${toneCls} ${className}`}
    >
      {children}
    </button>
  );
}

export function CompoundDock({
  accentColor = "#EA8C22",
  accentGradient,
  testId,
  className = "",
  children,
}: {
  accentColor?: string;
  accentGradient?: string;
  testId?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-testid={testId}
      className={`pointer-events-auto w-full max-w-lg overflow-hidden rounded-xl border border-white/[0.12] bg-[#0B0F17]/92 shadow-[0_10px_28px_rgba(0,0,0,0.68)] backdrop-blur-md ${className}`}
    >
      <div
        className={`h-[2px] w-full ${accentGradient || ""}`}
        style={accentGradient ? undefined : { backgroundColor: accentColor }}
      />
      <div className="flex items-center justify-between gap-2 px-3 py-2">{children}</div>
    </div>
  );
}

export function CompoundInspectCard({
  borderClass = "border-white/[0.16]",
  onClose,
  closeLabel = "Dismiss",
  header,
  actions,
}: {
  borderClass?: string;
  onClose: () => void;
  closeLabel?: string;
  header: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div
      className={`pointer-events-auto w-full max-w-lg rounded-xl border ${borderClass} bg-[#0B0F17]/95 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.78)] backdrop-blur-md`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">{header}</div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="btn-press flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {actions && (
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-white/[0.08] pt-2.5">
          {actions}
        </div>
      )}
    </div>
  );
}
