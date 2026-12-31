import { Suspense, useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Receipt, ArrowUpRight, ArrowDownRight, Shield, BarChart2, Landmark } from "lucide-react";
import { useGamePick, useGame } from "../../../store/game";
import { cedi, big } from "../../../lib/fmt";
import { ledgerSummary, vaultCap, getMaxBankLoan } from "../../../engine/gameEngine";
import { lazyWithRetry } from "../../../lib/lazyWithRetry";
import { toast } from "../../../lib/toastGate";
const GrowthDashboardModal = lazyWithRetry(() => import("../../../components/game/GrowthDashboardModal"));
export default function CashStatement() {
  const { player: p, derived: d, act, storyProgress, restart } = useGamePick("player", "derived", "act", "storyProgress", "restart");
  const [filterType, setFilterType] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showGrowthModal, setShowGrowthModal] = useState(false);
  const [loanAmountInput, setLoanAmountInput] = useState(50000);
  const [loanTermDays, setLoanTermDays] = useState(7);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const lastMarkedKeyRef = useRef("");
  const storyStepKey = `${storyProgress?.currentChapterIndex ?? 0}:${JSON.stringify(storyProgress?.completedStepsByChapter || {})}`;
  useEffect(() => {if (p && lastMarkedKeyRef.current !== storyStepKey) {lastMarkedKeyRef.current = storyStepKey; act("mark_statement_viewed", {}, { silent: true });}}, [p, act, storyStepKey]);
  const transactions = useMemo(() => (p.cash_statement || []).map((t) => ({ ...t, amount: t.type === "outflow" ? -Math.abs(t.amount) : Math.abs(t.amount) })), [p.cash_statement]);
  const summary = useMemo(() => ledgerSummary(p, useGame.getState().now()), [p]);
  const [showCats, setShowCats] = useState(true);
  const netWorthVal = d?.late?.bests?.net_worth_now != null ? Math.max(0, Number(d.late.bests.net_worth_now) - Number(p?.dirty || 0)) : Number(p?.clean || 0) + Number(d?.luxury?.estate_value || 0);
  const maxLoan = getMaxBankLoan(p);
  const nowSec = useGame.getState().now();
  const loanCooldownUntil = Number(p?.bank_loan_cooldown_until || 0);
  const loanCooldownRemSec = Math.max(0, Math.floor(loanCooldownUntil - nowSec));
  const isLoanOnCooldown = loanCooldownRemSec > 0;
  const formatCooldown = (remSec) => {
    const days = Math.floor(remSec / 86400);
    const hrs = Math.floor((remSec % 86400) / 3600);
    const mins = Math.floor((remSec % 3600) / 60);
    if (days > 0) return `${days}d ${hrs}h ${String(mins).padStart(2, "0")}m`;
    return `${hrs}h ${String(mins).padStart(2, "0")}m`;
  };
  const formatCountdown = (targetSec) => {
    if (!targetSec) return "24h 00m";
    const rem = Math.max(0, Math.floor(targetSec - nowSec));
    if (rem <= 0) return "Due Now";
    const h = Math.floor(rem / 3600);
    const m = Math.floor((rem % 3600) / 60);
    return `${h}h ${String(m).padStart(2, "0")}m`;
  };
  const effectiveLoanInput = Math.min(maxLoan, Math.max(0, Number(loanAmountInput) || 0));
  const takeLoan = () => {
    if (isLoanOnCooldown) {toast.error(`Loan cooldown active (${formatCooldown(loanCooldownRemSec)} left · 3-day cooldown).`); return;}
    const amt = Math.round(effectiveLoanInput);
    const days = Math.max(1, Math.round(Number(loanTermDays) || 7));
    if (amt <= 0) {toast.error("Enter a valid loan amount"); return;}
    if (amt > maxLoan) {toast.error(`Loan maximum cannot exceed 60% of your Net Worth (${cedi(maxLoan)})`); return;}
    act("bank_loan_take", { amount: amt, term_days: days }, {onResult: () => {toast.success(`Bank Loan Approved! GH₵${amt.toLocaleString()} clean credited to your account.`);},});
  };
  const payInstallment = (currency = "clean") => {
    if (!p.bank_loan) return;
    act(
      "bank_loan_pay",
      { currency },
      {
        onResult: (res) => {
          if (res?.paidOff) {toast.success("Bank loan fully settled and paid off!");} else {toast.success(`Installment paid using ${currency} cash${currency === "dirty" ? " (+3 Heat)" : ""}. Remaining balance: ${cedi(res?.remainingBalance ?? 0)}`);}
        },
      }
    );
  };
  const missInstallment = () => {
    if (!p.bank_loan) return;
    act(
      "bank_loan_miss",
      {},
      {
        onResult: (res) => {
          if (res?.liquidated) {setShowGameOverModal(true); toast.error("3/3 Missed Payments! Commercial Bank has liquidated your syndicate.");} else {toast.error(`Loan missed (${res?.strikes || 1}/3)! +${cedi(res?.penaltyFee || 0)} penalty, +${res?.heatDelta || 0} Heat, -${res?.moraleDrop || 0} Morale.`);}
        },
      }
    );
  };
  const payOffEarly = (currency = "clean") => {
    if (!p.bank_loan) return;
    act("bank_loan_payoff", { currency }, {onResult: () => {toast.success(`Bank loan early payoff settled with ${currency} cash${currency === "dirty" ? " (+5 Heat)" : ""}!`);},});
  };
  const categories = useMemo(() => {const set = new Set(transactions.map((t) => t.category).filter(Boolean)); return ["all", ...Array.from(set)];}, [transactions]);
  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      if (filterType === "inflow" && t.amount <= 0) return false;
      if (filterType === "outflow" && t.amount >= 0) return false;
      if (filterType === "clean" && t.currency !== "clean") return false;
      if (filterType === "dirty" && t.currency !== "dirty") return false;
      return true;
    });
  }, [transactions, filterType, categoryFilter]);
  const stats = useMemo(() => {
    let inflowClean = 0, inflowDirty = 0, outflowClean = 0, outflowDirty = 0;
    summary.rows.forEach((r) => { inflowClean += r.cin; inflowDirty += r.din; outflowClean += r.cout; outflowDirty += r.dout; });
    const totalInflow = inflowClean + inflowDirty;
    const totalOutflow = outflowClean + outflowDirty;
    return { inflowClean, inflowDirty, outflowClean, outflowDirty, totalInflow, totalOutflow, netFlow: totalInflow - totalOutflow };
  }, [summary]);
  const sgn = (n) => (n > 0 ? "+" : n < 0 ? "-" : "") + cedi(Math.abs(n));
  const reconciles = big(summary.opening_dirty) + big(summary.net_dirty) === big(p.dirty) && big(summary.opening_clean) + big(summary.net_clean) === big(p.clean);
  const formatDate = (ts) => {const d = new Date(ts * 1000); return d.toLocaleString("en-GB", {month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",});};
  return (
    <div className="space-y-2.5 pb-6" data-testid="cash-statement-screen">
      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-zinc-300 tabular-nums">
          <Receipt className="h-3.5 w-3.5 text-gold" />
          <span>{transactions.length} · 30D</span>
        </div>
        <button
          type="button"
          onClick={() => setShowGrowthModal(true)}
          className="btn-press inline-flex items-center gap-1 rounded-[5px] border border-gold/50 bg-gold/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-gold hover:bg-gold hover:text-[#0E1117]"
          data-testid="statement-open-dashboard-btn"
        >
          <BarChart2 className="h-3 w-3" />
          <span>Analytics</span>
        </button>
      </div>
      {showGrowthModal && (
        <Suspense fallback={null}>
          <GrowthDashboardModal
            isOpen={showGrowthModal}
            onClose={() => setShowGrowthModal(false)}
            playerStats={{netWorth: netWorthVal, cleanCash: Number(p?.clean || 0), dirtyCash: Number(p?.dirty || 0), influence: Number(p?.level || 15),}}
          />
        </Suspense>
      )}
      <div className="grid grid-cols-3 divide-x divide-zinc-800 rounded-[6px] border border-zinc-800 bg-surface tabular-nums">
        <div className="min-w-0 px-2 py-1.5">
          <div className="text-[9px] uppercase font-bold text-zinc-500 truncate">Net 30D</div>
          <div className={`font-mono text-xs font-bold truncate leading-tight mt-0.5 ${stats.netFlow >= 0 ? "text-kgreen" : "text-blood"}`} data-testid="statement-net-flow">{sgn(stats.netFlow)}</div>
        </div>
        <div className="min-w-0 px-2 py-1.5">
          <div className="text-[9px] uppercase font-bold text-zinc-500 flex items-center gap-0.5 truncate"><ArrowUpRight className="h-2.5 w-2.5 text-kgreen shrink-0" /><span>In</span></div>
          <div className="font-mono text-xs font-bold truncate leading-tight text-kgreen mt-0.5" data-testid="statement-total-inflows">+{cedi(stats.totalInflow)}</div>
        </div>
        <div className="min-w-0 px-2 py-1.5">
          <div className="text-[9px] uppercase font-bold text-zinc-500 flex items-center gap-0.5 truncate"><ArrowDownRight className="h-2.5 w-2.5 text-blood shrink-0" /><span>Out</span></div>
          <div className="font-mono text-xs font-bold truncate leading-tight text-blood mt-0.5" data-testid="statement-total-outflows">-{cedi(stats.totalOutflow)}</div>
        </div>
      </div>
      {(() => {
        const cap = d?.vault_cap || vaultCap(p);
        const dirtyNow = Math.max(0, Number(p.dirty || 0));
        const protectedAmt = Math.min(dirtyNow, cap);
        const exposedAmt = Math.max(0, dirtyNow - cap);
        return (
          <div className="grid grid-cols-2 divide-x divide-zinc-800 rounded-[6px] border border-zinc-800 bg-surface tabular-nums" data-testid="statement-vault-exposure">
            <div className="px-2.5 py-1.5 min-w-0">
              <div className="text-[9px] uppercase font-bold text-zinc-500 flex items-center gap-1"><Shield className="h-3 w-3 text-kgreen" />Vault</div>
              <div className="font-mono text-xs font-bold text-kgreen truncate">{cedi(protectedAmt)} <span className="text-zinc-500 font-normal">/ {cedi(cap)}</span></div>
            </div>
            <div className="px-2.5 py-1.5 min-w-0">
              <div className="text-[9px] uppercase font-bold text-zinc-500">Exposed</div>
              <div className={`font-mono text-xs font-bold truncate ${exposedAmt > 0 ? "text-blood" : "text-zinc-400"}`}>{cedi(exposedAmt)}</div>
            </div>
          </div>
        );
      })()}
      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px]" data-testid="statement-payroll-bar">
        <span className="text-zinc-400 font-semibold truncate">24h Payroll</span>
        <span className="font-mono font-bold text-gold shrink-0 tabular-nums">GH₵{(d?.crew_daily_payroll || 0).toLocaleString()}</span>
      </div>
      <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5" data-testid="bank-loan-facility">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] bg-gold/15 text-gold border border-gold/35"><Landmark className="h-3.5 w-3.5" /></div>
            <div className="min-w-0">
              <div className="font-display text-xs font-bold uppercase tracking-wider text-zinc-100 truncate">Bank Credit</div>
              <div className="text-[10px] text-zinc-400 font-mono">Max <span className="font-bold text-kgreen">{cedi(maxLoan)}</span> · 3D CD</div>
            </div>
          </div>
          {p.bank_loan ? (
            <span className="whitespace-nowrap shrink-0 rounded-[4px] bg-amber-500/20 border-2 border-[#16181D] px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300"> Active Loan </span>
          ) : isLoanOnCooldown ? (
            <span className="whitespace-nowrap shrink-0 rounded-[4px] bg-sky-500/15 border border-sky-400/40 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300 tabular-nums" data-testid="loan-cooldown-badge">
              CD · {formatCooldown(loanCooldownRemSec)}
            </span>
          ) : null}
        </div>
        {p.bank_loan ? (
          <div className="space-y-3 text-xs">
            {(p.bank_loan.consecutiveMissed || 0) > 0 && (
              <div className="rounded-lg border-2 border-red-600 bg-red-950/85 p-3 text-red-200 shadow-lg animate-pulse flex items-center justify-between gap-2" data-testid="loan-warning-banner">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-600 text-white font-black text-xs">!</span>
                  <div>
                    <div className="font-display font-black uppercase text-xs text-red-100">URGENT WARNING: Loan Default Imminent</div>
                    <div className="text-[10px] text-red-300">Missed {p.bank_loan.consecutiveMissed}/3 payments. Pay immediately or syndicate will be liquidated!</div>
                  </div>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#F4EFE1] dark:bg-zinc-950/60 p-2.5 rounded-[6px] border-2 border-[#16181D]">
              <div><div className="text-[9px] uppercase font-bold text-zinc-500">Principal</div><div className="font-mono font-bold text-zinc-100">{cedi(p.bank_loan.principal)}</div></div>
              <div><div className="text-[9px] uppercase font-bold text-zinc-500">Remaining Balance</div><div className="font-mono font-bold text-gold">{cedi(p.bank_loan.remainingBalance)}</div></div>
              <div>
                <div className="text-[9px] uppercase font-bold text-zinc-500">Daily Interest (3%)</div>
                <div className="font-mono font-bold text-amber-400">{cedi(Math.round(p.bank_loan.remainingBalance * 0.03))}</div>
              </div>
              <div><div className="text-[9px] uppercase font-bold text-zinc-500">Remaining Days</div><div className="font-mono font-bold text-cyan-400">{p.bank_loan.daysRemaining} Days</div></div>
            </div>
            <div className="flex flex-col gap-2.5 bg-[#F4EFE1] dark:bg-zinc-950/60 p-3 rounded-[6px] border-2 border-[#16181D]">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold text-zinc-300">
                <span>Daily Installment Due: <b className="text-emerald-400">{cedi(Math.min(p.bank_loan.remainingBalance || 0, p.bank_loan.dailyPayment || 0) + Math.round((p.bank_loan.remainingBalance || 0) * 0.03))}</b></span>
                <span>Missed Strikes: <b className={`font-mono font-bold ${p.bank_loan.consecutiveMissed > 0 ? "text-red-400 animate-pulse" : "text-zinc-200"}`}>{p.bank_loan.consecutiveMissed || 0}/3</b></span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-zinc-400">
                <span>Next Auto-Debit: <b className="font-mono text-cyan-400">{formatCountdown(p.bank_loan.nextDueAt)}</b></span>
                {Number(p.bank_loan.totalPenaltyFees || 0) > 0 && (<span>Late Penalties Added: <b className="font-mono text-red-400">+{cedi(p.bank_loan.totalPenaltyFees)}</b></span>)}
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={missInstallment}
                  className="btn-press rounded-[4px] border-2 border-[#16181D] bg-red-950 px-2 py-1.5 font-display text-[9.5px] font-black uppercase text-red-300 hover:bg-red-900 text-center truncate"
                  title="Miss today's payment (3 misses = Game Over)"
                  data-testid="loan-miss-installment-btn"
                >
                  Miss Payment
                </button>
                <button
                  type="button"
                  onClick={() => payInstallment("clean")}
                  className="btn-press rounded-[4px] border-2 border-[#16181D] bg-emerald-600 px-2 py-1.5 font-display text-[9.5px] font-black uppercase text-white hover:bg-emerald-500 shadow text-center truncate"
                  title="Pay installment using Clean Cash"
                  data-testid="loan-pay-clean-btn"
                >
                  Pay (Clean)
                </button>
                <button
                  type="button"
                  onClick={() => payInstallment("dirty")}
                  className="btn-press rounded-[4px] border-2 border-[#16181D] bg-amber-600 px-2 py-1.5 font-display text-[9.5px] font-black uppercase text-white hover:bg-amber-500 shadow text-center truncate"
                  title="Pay installment using Dirty Cash"
                  data-testid="loan-pay-dirty-btn"
                >
                  Pay (Dirty)
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => payOffEarly("clean")}
                  className="btn-press rounded-[4px] border-2 border-[#16181D] bg-gold px-2 py-1.5 font-display text-[9.5px] font-black uppercase text-ink hover:bg-amber-400 shadow text-center truncate"
                  title="Early payoff using Clean Cash"
                  data-testid="loan-payoff-clean-btn"
                >
                  Payoff (Clean)
                </button>
                <button
                  type="button"
                  onClick={() => payOffEarly("dirty")}
                  className="btn-press rounded-[4px] border-2 border-[#16181D] bg-yellow-500 px-2 py-1.5 font-display text-[9.5px] font-black uppercase text-ink hover:bg-yellow-400 shadow text-center truncate"
                  title="Early payoff using Dirty Cash"
                  data-testid="loan-payoff-dirty-btn"
                >
                  Payoff (Dirty)
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {isLoanOnCooldown && (
              <div className="rounded-[5px] border border-sky-400/40 bg-sky-950/35 px-3 py-2 text-[11px] text-sky-200 flex items-center justify-between gap-2" data-testid="loan-cooldown-banner">
                <span>Commercial Bank 3-day credit cooldown active.</span>
                <span className="font-mono font-bold text-sky-300 tabular-nums shrink-0">{formatCooldown(loanCooldownRemSec)} left</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">Loan Amount (Max 60% NW: {cedi(maxLoan)})</label>
                <input
                  type="number"
                  min="1"
                  max={maxLoan}
                  disabled={isLoanOnCooldown || maxLoan <= 0}
                  value={effectiveLoanInput}
                  onChange={(e) => setLoanAmountInput(Math.min(maxLoan, Math.max(0, Number(e.target.value))))}
                  className="w-full rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 outline-none focus:border-gold disabled:opacity-50"
                  data-testid="loan-amount-input"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">Terms of Payment (Days: {loanTermDays}D)</label>
                <select
                  value={loanTermDays}
                  disabled={isLoanOnCooldown || maxLoan <= 0}
                  onChange={(e) => setLoanTermDays(Number(e.target.value))}
                  className="w-full rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-100 outline-none focus:border-gold disabled:opacity-50"
                  data-testid="loan-term-select"
                >
                  <option value={3}>3 Days Short-Term</option>
                  <option value={7}>7 Days Standard</option>
                  <option value={14}>14 Days Fortnight</option>
                  <option value={30}>30 Days Monthly</option>
                  <option value={60}>60 Days Long-Term</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F4EFE1] dark:bg-zinc-950/60 p-2.5 rounded-[6px] border-2 border-[#16181D] text-[11px]">
              <div>
                <span className="text-zinc-400">Est. Daily Principal: </span>
                <span className="font-mono font-bold text-zinc-200">{cedi(Math.round(effectiveLoanInput / loanTermDays))}</span>
                <span className="text-zinc-500 mx-1.5">·</span>
                <span className="text-zinc-400">Daily Interest: </span>
                <span className="font-mono font-bold text-amber-400">3% on remaining balance</span>
              </div>
              <button
                type="button"
                disabled={isLoanOnCooldown || effectiveLoanInput <= 0}
                onClick={takeLoan}
                className="btn-press rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-3.5 py-1.5 font-display text-xs font-black uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                data-testid="take-loan-btn"
              >
                {isLoanOnCooldown ? `Cooldown (${formatCooldown(loanCooldownRemSec)})` : `Take Loan (${cedi(effectiveLoanInput)})`}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 divide-x divide-zinc-800 rounded-[6px] border border-zinc-800 bg-surface tabular-nums" data-testid="statement-net">
        <div className="px-2.5 py-1.5 min-w-0">
          <div className="text-[9px] uppercase font-bold text-zinc-500">Clean 30D</div>
          <div className={`font-mono text-xs font-bold truncate ${summary.net_clean >= 0 ? "text-kgreen" : "text-blood"}`} data-testid="statement-net-clean">{sgn(summary.net_clean)}</div>
        </div>
        <div className="px-2.5 py-1.5 min-w-0">
          <div className="text-[9px] uppercase font-bold text-zinc-500">Dirty 30D</div>
          <div className={`font-mono text-xs font-bold truncate ${summary.net_dirty >= 0 ? "text-kgreen" : "text-blood"}`} data-testid="statement-net-dirty">{sgn(summary.net_dirty)}</div>
        </div>
      </div>
      <div className="rounded-[6px] border border-zinc-800 bg-zinc-950/60 px-2.5 py-1.5 text-[10px] text-zinc-400 font-mono" data-testid="statement-reconcile" data-ok={reconciles ? "1" : "0"}>
        <span className="font-bold uppercase text-zinc-300 mr-2">{reconciles ? "Balanced" : "Mismatch"}</span>
        <span>C:{cedi(p.clean)} · D:{cedi(p.dirty)}</span>
      </div>
      <div className="rounded-[6px] border border-zinc-800 bg-surface overflow-hidden" data-testid="statement-categories">
        <button className="flex w-full min-h-[34px] items-center justify-between px-2.5 text-[10.5px] font-bold uppercase tracking-wider text-zinc-200" onClick={() => setShowCats((v) => !v)}>
          <span>Categories ({summary.rows.length})</span><span className="text-zinc-500">{showCats ? "Hide" : "Show"}</span>
        </button>
        {showCats && (
          <div className="divide-y divide-zinc-800/60 border-t border-zinc-800">
            <div className="grid grid-cols-[1fr_auto_auto] gap-2 px-2.5 py-1 text-[9px] font-bold uppercase text-zinc-500 bg-zinc-950/60"><span>Category</span><span className="w-20 text-right">Clean</span><span className="w-20 text-right">Dirty</span></div>
            {summary.rows.length === 0 && <div className="px-2.5 py-2 text-[10px] text-zinc-500">No cash movements yet.</div>}
            {summary.rows.map((r) => (
              <button key={r.category} onClick={() => setCategoryFilter(r.category)} className="grid w-full grid-cols-[1fr_auto_auto] gap-2 px-2.5 py-1.5 text-left text-[11px] hover:bg-surface2 transition-colors" data-testid={`statement-cat-${r.category.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`}>
                <span className="truncate font-semibold text-zinc-200">{r.category}</span>
                <span className={`w-20 text-right font-mono font-bold tabular-nums ${r.net_clean > 0 ? "text-kgreen" : r.net_clean < 0 ? "text-blood" : "text-zinc-500"}`}>{r.net_clean ? sgn(r.net_clean) : "—"}</span>
                <span className={`w-20 text-right font-mono font-bold tabular-nums ${r.net_dirty > 0 ? "text-kgreen" : r.net_dirty < 0 ? "text-blood" : "text-zinc-500"}`}>{r.net_dirty ? sgn(r.net_dirty) : "—"}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-y border-zinc-800/80 py-1.5 text-[10px]">
        <div className="flex flex-wrap gap-1">
          {[["all", "All"], ["inflow", "+In"], ["outflow", "-Out"], ["clean", "Clean"], ["dirty", "Dirty"]].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilterType(k)}
              className={`btn-press px-2 py-1 rounded-[5px] font-bold uppercase border ${
                filterType === k ? "border-gold/70 bg-gold text-[#0E1117]" : "border-zinc-800 bg-surface text-zinc-400 hover:text-zinc-200"
              }`}
              data-testid={`filter-${k}`}
            >
              {label}
            </button>
          ))}
        </div>
        {categories.length > 2 && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-[5px] border border-zinc-800 bg-surface px-2 py-1 text-[10px] font-bold text-zinc-200 outline-none focus:border-gold"
          >
            {categories.map((c) => (<option key={c} value={c}> {c === "all" ? "All Categories" : c} </option>))}
          </select>
        )}
      </div>
      <div className="space-y-1" data-testid="statement-transactions-list">
        {filtered.length === 0 ? (
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-4 text-center text-zinc-500">
            <Receipt className="mx-auto h-6 w-6 text-zinc-600 mb-1" />
            <div className="text-xs text-zinc-400 font-semibold">No cash flow records</div>
          </div>
        ) : (
          filtered.map((tx) => {
            const isInflow = tx.amount > 0;
            const isClean = tx.currency === "clean";
            return (
              <div key={tx.id} className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800/90 bg-surface px-2.5 py-1.5 text-xs" data-testid={`statement-row-${tx.id}`}>
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[9px] font-mono px-1 rounded-[3px] uppercase font-bold ${isClean ? "bg-kgreen/15 text-kgreen" : "bg-gold/15 text-gold"}`}>{tx.currency}</span>
                    <span className="text-[10px] uppercase font-bold text-zinc-400 truncate">{tx.category}</span>
                    <span className="text-[9px] text-zinc-500 font-mono shrink-0">{formatDate(tx.t)}</span>
                  </div>
                  <div className="text-[11px] text-zinc-200 mt-0.5 truncate">{tx.description}</div>
                </div>
                <div className={`font-mono text-xs font-bold shrink-0 tabular-nums ${isInflow ? "text-kgreen" : "text-blood"}`}>{isInflow ? "+" : "-"}{cedi(Math.abs(tx.amount))}</div>
              </div>
            );
          })
        )}
      </div>
      {(showGameOverModal || p.bank_loan?.liquidated) && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[155] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md" data-testid="game-over-modal">
          <div className="w-full max-w-md rounded-xl border-4 border-[#16181D] bg-zinc-950 p-6 shadow-[8px_8px_0_#16181D] text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-950 text-red-500 border-2 border-red-700 animate-pulse"><Landmark className="h-8 w-8" /></div>
            <div>
              <div className="font-display text-xl font-black uppercase tracking-wider text-red-500">GAME OVER</div>
              <div className="font-display text-sm font-bold text-zinc-200 mt-1">Commercial Bank Liquidation</div>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              You defaulted on your bank loan 3 times in a row! The Commercial Bank seized your liquid cash, liquidated your Obuasi syndicate holdings, and handed your dossier to the authorities. Your run has ended.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {setShowGameOverModal(false); restart();}}
                className="btn-press w-full rounded-lg border-2 border-[#16181D] bg-red-600 py-3 font-display text-sm font-black uppercase tracking-wider text-white shadow-[4px_4px_0_#16181D] hover:bg-red-500"
                data-testid="game-over-restart-btn"
              >
                Restart New Empyr
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
