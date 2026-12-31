import { createPortal } from "react-dom";
import { X } from "lucide-react";

export const Btn = ({ variant = "gold", className = "", children, ...props }) => {
  const greenCls =
    "bg-[#0D824E] dark:bg-[#10925B] text-white border-[#0A643B] dark:border-emerald-400/45 hover:bg-[#11995C] dark:hover:bg-[#15A869] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]";
  const redCls =
    "bg-[#BE222D] dark:bg-[#C82338] text-white border-[#951922] dark:border-rose-400/45 hover:bg-[#D12834] dark:hover:bg-[#DD2B42] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]";
  const v =
    {
      gold: "bg-gradient-to-b from-[#CF8A14] to-[#B0740E] dark:from-[#F2C75C] dark:to-[#D49C24] text-white dark:text-[#0A0D12] border-[#965F0A] dark:border-[#FDE68A]/55 hover:brightness-105 shadow-[0_4px_14px_rgba(212,156,36,0.22),inset_0_1px_0_rgba(255,255,255,0.32)]",
      red: redCls,
      blood: redCls,
      green: greenCls,
      good: greenCls,
      ghost:
        "bg-surface2 text-zinc-100 border-zinc-700/80 dark:border-white/10 hover:bg-zinc-900/90 hover:border-gold/55 hover:text-gold",
      zinc: "bg-surface text-zinc-100 border-zinc-700/80 dark:border-white/10 hover:bg-surface2 hover:border-zinc-500/70",
    }[variant] ||
    "bg-surface text-zinc-100 border-zinc-700/80 dark:border-white/10 hover:bg-surface2";
  return (
    <button
      className={`btn-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.06em] whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const Card = ({ accent = "gold", className = "", children, ...props }) => {
  const normAccent =
    accent === "good" ? "green" : accent === "blood" ? "red" : accent === "zinc" ? "none" : accent;
  return (
    <div
      className={`min-w-0 w-full rounded-[8px] border border-zinc-800/90 dark:border-white/[0.08] bg-surface p-2.5 accent-${normAccent} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const Bar = ({ pct, current, max, color = "gold", className = "", testid }) => {
  const rawPct =
    pct !== undefined && pct !== null
      ? Number(pct)
      : max && Number(max) > 0
      ? (Number(current || 0) / Number(max)) * 100
      : 0;
  const safePct = Number.isFinite(rawPct) ? Math.max(0, Math.min(100, rawPct)) : 0;
  const barCls =
    color === "red" || color === "blood" || color === "bg-blood"
      ? "bg-gradient-to-r from-[#C82338] to-[#F43F5E]"
      : color === "green" || color === "good" || color === "bg-kgreen"
      ? "bg-gradient-to-r from-[#0D824E] to-[#34D399]"
      : color === "zinc"
      ? "bg-zinc-500"
      : "bg-gradient-to-r from-[#C78F1C] to-[#F5C542]";
  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full border border-zinc-800/60 dark:border-white/[0.06] bg-ink ${className}`}
      data-testid={testid}
    >
      <div
        className={`h-full rounded-full ${barCls} transition-[width] duration-300 ease-out`}
        style={{ width: `${safePct}%` }}
      />
    </div>
  );
};

export const SectionTitle = ({ title, kicker, right }) => (
  <div className="mb-1.5 mt-2 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/70 dark:border-white/[0.07] pb-1.5">
    <div className="min-w-0 flex items-baseline gap-2">
      <h2 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.05em] text-zinc-100 leading-tight truncate">
        {title}
      </h2>
      {kicker && (
        <span className="hidden sm:inline font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-zinc-500 leading-none truncate">
          {kicker}
        </span>
      )}
    </div>
    {right}
  </div>
);

export const Chip = ({ children, className = "", ...props }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-[4px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap tabular-nums text-zinc-200 ${className}`}
    {...props}
  >
    {children}
  </span>
);

export const Sheet = ({ open, onClose, title = "Syndicate Operations", kicker, children, testid }) => {
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[125] flex items-end lg:items-center justify-center bg-[#05070B]/84 lg:p-4"
      onClick={onClose}
      data-testid={`${testid}-backdrop`}
    >
      <div
        className="sheet-up mx-auto flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[16px] lg:rounded-[12px] border-x border-t lg:border-b border-zinc-700/80 dark:border-amber-400/20 bg-ink text-zinc-100 shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
        data-testid={testid}
      >
        <div className="kente-trim shrink-0" aria-hidden="true" />
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 dark:border-white/[0.08] bg-surface py-1.5 pl-3 pr-2">
          <div className="min-w-0 flex flex-col">
            <h2
              className="truncate font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.05em] leading-tight text-gold"
              data-testid={`${testid}-title`}
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            title="Close"
            data-testid={`${testid}-close`}
            className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 text-zinc-200 hover:border-gold hover:text-gold"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 sm:px-4 pt-2.5"
          style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export const ConfirmModal = ({ open, title, message, onConfirm, onCancel }) => {
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[165] pointer-events-auto flex items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-[#05070B]/86 p-4"
      onClick={onCancel}
    >
      <div
        className="mx-auto my-auto max-h-[90dvh] w-full max-w-sm overflow-y-auto overflow-x-hidden overscroll-contain rounded-[10px] border border-zinc-700/80 dark:border-amber-400/25 bg-ink text-zinc-100 shadow-[0_24px_64px_rgba(0,0,0,0.72)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kente-trim" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 dark:border-white/[0.08] bg-surface py-2 pl-3.5 pr-2">
          <div className="truncate font-display text-sm font-extrabold uppercase tracking-[0.06em] text-gold leading-tight">
            {title}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 text-zinc-200 hover:border-gold hover:text-gold"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="p-3.5 space-y-3">
          <div className="text-xs leading-relaxed text-zinc-200">{message}</div>
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={onCancel} className="flex-1">
              Cancel
            </Btn>
            <Btn variant="gold" onClick={onConfirm} className="flex-1">
              Confirm
            </Btn>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const Stat = ({ label, value, sub, color = "text-zinc-100", className = "" }) => (
  <div
    className={`rounded-[6px] border border-zinc-800/80 dark:border-white/[0.07] bg-surface px-2.5 py-1.5 ${className}`}
  >
    <div className="text-[9px] font-mono font-bold uppercase tracking-[0.12em] text-zinc-500 truncate">
      {label}
    </div>
    <div className={`mt-0.5 font-mono text-xs sm:text-sm font-black tabular-nums truncate ${color}`}>
      {value}
    </div>
    {sub && <div className="text-[9.5px] text-zinc-400 tabular-nums truncate">{sub}</div>}
  </div>
);
