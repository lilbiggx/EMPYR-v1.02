import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useShallow } from "zustand/react/shallow";
import { toast } from "../../../lib/toastGate";
import { Sparkles, Dice5, CheckCircle2, XCircle } from "lucide-react";
import { useGame } from "../../../store/game";
import { cedi, big, fmt } from "../../../lib/fmt";
import { Btn, Card, SectionTitle, Chip } from "../../../components/game/ui";
import { BETTING_TIERS, BETTING_CONFIG } from "../../../data/gameData";
export default function Betting() {
  const { p, act } = useGame(useShallow((s) => ({ p: s.player, act: s.act })));
  const [currency, setCurrency] = useState("dirty");
  const [stakeInput, setStakeInput] = useState("500");
  const [selectedMultiplier, setSelectedMultiplier] = useState(2.0);
  const [lastResult, setLastResult] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [pendingBetInfo, setPendingBetInfo] = useState(null);
  const [resultModal, setResultModal] = useState(null);
  const timerRef = useRef(null);
  useEffect(() => {return () => {if (timerRef.current) clearInterval(timerRef.current);};}, []);
  const minStake = BETTING_CONFIG.min_stake;
  const maxStake = BETTING_CONFIG.max_stake_base;
  const parsedStake = /^\d+$/.test(String(stakeInput).trim()) ? parseInt(stakeInput, 10) : NaN;
  const stake = Number.isFinite(parsedStake) ? parsedStake : 0;
  const selectedTier = BETTING_TIERS.find((t) => t.multiplier === selectedMultiplier) || BETTING_TIERS[2];
  const grossWin = Math.floor(stake * selectedTier.multiplier);
  const feeAmt = Math.floor(grossWin * BETTING_CONFIG.take_rate);
  const netCleanPayout = grossWin - feeAmt;
  const currentBalance = currency === "clean" ? big(p.clean) : big(p.dirty);
  const canAfford = currentBalance >= big(stake);
  const affordMax = Number(currentBalance < big(maxStake) ? currentBalance : big(maxStake));
  const stakeError = !Number.isFinite(parsedStake)
    ? "Enter a whole number of cedis"
    : stake < minStake ? `Minimum stake is ${cedi(minStake)}` : stake > maxStake ? `Table maximum is ${cedi(maxStake)}` : !canAfford ? `You only have ${cedi(currentBalance.toString())} ${currency}` : null;
  const handleInitiateBet = () => {
    if (isRolling || timerRef.current) return;
    if (stakeError) {toast.error(stakeError); return;}
    const betInfo = {stake, currency, multiplier: selectedMultiplier, tier: selectedTier, grossWin, netCleanPayout, feeAmt,};
    setPendingBetInfo(betInfo);
    setIsRolling(true);
    setCountdown(3);
    let count = 3;
    timerRef.current = setInterval(() => {
      count -= 1;
      if (count > 0) {setCountdown(count);} else {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setCountdown(0);
        act(
          "bet_place",
          {stake: betInfo.stake, currency: betInfo.currency, multiplier: betInfo.multiplier, stake_amount: betInfo.stake, stake_currency: betInfo.currency,},
          {
            onResult: (res) => {
              setIsRolling(false);
              setCountdown(null);
              setLastResult(res);
              setResultModal(res);
              if (res.won) {toast.success(`WON +${cedi(res.payout)}`);} else {toast.error(`LOST -${cedi(betInfo.stake)}`);}
            },
          }
        );
      }
    }, 1000);
  };
  const betHistory = p.betting?.history || [];
  return (
    <div className="space-y-3 pb-8" data-testid="underground-betting-screen">
      <SectionTitle kicker="Wagers" title="Betting" />
      <Card accent="gold">
        <div className="space-y-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Stake Currency</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isRolling}
                onClick={() => setCurrency("dirty")}
                className={`py-2 px-3 text-xs font-bold uppercase border rounded text-center transition-all ${
                  currency === "dirty" ? "border-gold bg-gold text-ink" : "border-zinc-800 bg-ink text-zinc-400 hover:border-zinc-700"
                } ${isRolling ? "opacity-50 cursor-not-allowed" : ""}`}
                data-testid="stake-currency-dirty"
              >
                Dirty Cedis ({cedi(p.dirty)})
              </button>
              <button
                type="button"
                disabled={isRolling}
                onClick={() => setCurrency("clean")}
                className={`py-2 px-3 text-xs font-bold uppercase border rounded text-center transition-all ${
                  currency === "clean" ? "border-kgreen bg-kgreen text-ink" : "border-zinc-800 bg-ink text-zinc-400 hover:border-zinc-700"
                } ${isRolling ? "opacity-50 cursor-not-allowed" : ""}`}
                data-testid="stake-currency-clean"
              >
                Clean Cedis ({cedi(p.clean)})
              </button>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <span>Stake ({fmt(minStake)} – {fmt(maxStake)})</span>
              <span>Available: {cedi(currency === "clean" ? p.clean : p.dirty)}</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                step={1}
                min={minStake}
                max={maxStake}
                aria-label="Stake amount"
                aria-invalid={!!stakeError}
                disabled={isRolling}
                value={stakeInput}
                onChange={(e) => setStakeInput(e.target.value)}
                className={`w-full border ${stakeError ? "border-blood" : "border-zinc-700"} bg-ink px-3 py-2 text-base font-bold text-zinc-100 outline-none focus:border-gold rounded font-mono disabled:opacity-50`}
                data-testid="bet-stake-input"
              />
              <div className="flex gap-1">
                {[500, 2000, 10000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={isRolling}
                    onClick={() => setStakeInput(v.toString())}
                    data-testid={`bet-preset-${v}`}
                    className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300 font-bold hover:border-gold disabled:opacity-50"
                  >
                    {v >= 1000 ? `${v / 1000}k` : v}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isRolling || affordMax < minStake}
                  onClick={() => setStakeInput(String(affordMax))}
                  data-testid="bet-preset-max"
                  title="Largest stake you can afford (up to the table maximum)"
                  className="border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] text-gold font-bold hover:border-gold disabled:opacity-50"
                >
                  Max
                </button>
              </div>
            </div>
          </div>
          {stakeError && (<div className="-mt-1 text-[11px] text-blood" data-testid="bet-stake-error">{stakeError}</div>)}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1 block">Multiplier</label>
            <div className="grid grid-cols-3 gap-1.5" data-testid="bet-tiers-grid">
              {BETTING_TIERS.map((tier) => {
                const isSelected = selectedMultiplier === tier.multiplier;
                return (
                  <button
                    key={tier.multiplier}
                    type="button"
                    disabled={isRolling}
                    onClick={() => setSelectedMultiplier(tier.multiplier)}
                    className={`p-2 rounded border text-left transition-all ${
                      isSelected ? "border-gold bg-gold/15 shadow-sm shadow-gold/20" : "border-zinc-800 bg-ink hover:border-zinc-700"
                    } ${isRolling ? "opacity-50 cursor-not-allowed" : ""}`}
                    data-testid={`bet-tier-${tier.multiplier}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base text-gold font-bold tabular-nums">{tier.multiplier}x</span>
                      <span className="text-[9px] uppercase tracking-wider text-zinc-400">{tier.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="rounded border border-zinc-800 bg-ink/80 p-2.5 text-xs space-y-1 tabular-nums">
            <div className="flex justify-between text-zinc-400 text-[11px]"><span>Stake</span><span className="font-mono text-zinc-200">{cedi(stake)}</span></div>
            <div className="flex justify-between text-zinc-400 text-[11px]"><span>Fee</span><span className="font-mono text-blood">-{cedi(feeAmt)}</span></div>
            <div className="border-t border-zinc-800 pt-1 flex justify-between font-bold text-sm">
              <span className="text-kgreen">Payout</span>
              <span className="font-mono text-kgreen" data-testid="bet-net-payout">+{cedi(netCleanPayout)}</span>
            </div>
          </div>
          <Btn
            variant={canAfford && !isRolling ? "gold" : "ghost"}
            disabled={!!stakeError || isRolling}
            onClick={handleInitiateBet}
            className="w-full py-3 text-sm font-display tracking-wider"
            data-testid="place-bet-btn"
          >
            {isRolling ? (
              <span className="flex items-center justify-center gap-2"><Dice5 className="h-4 w-4 animate-spin text-gold" />Rolling Underground Wager... ({countdown}s)</span>
            ) : !stakeError ? (`Place Bet (${cedi(stake)} ${currency})`) : !canAfford && stake >= minStake ? ("Insufficient Funds") : ("Enter a valid stake")}
          </Btn>
        </div>
      </Card>
      {isRolling && countdown !== null && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[135] flex items-start sm:items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-black/85 backdrop-blur-[2px] p-4">
          <div className="my-auto max-h-[88dvh] w-full max-w-sm flex flex-col overflow-hidden rounded-[6px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D]">
            <div className="flex shrink-0 items-center justify-center gap-2 border-b-2 border-[#16181D] bg-[#1A1E26] px-4 py-2.5 text-xs font-mono font-black uppercase tracking-widest text-[#EA8C22]">
              <Dice5 className="h-4 w-4 animate-spin text-[#EA8C22]" />
              <span>Underground Syndicate Wager</span>
            </div>
            <div className="p-5 text-center space-y-4">
              <div className="relative my-2 flex items-center justify-center">
                <div className="h-24 w-24 rounded-full border-4 border-[#16181D] flex items-center justify-center bg-[#FFF4E0] dark:bg-amber-950/40 shadow-[3px_3px_0_#16181D]">
                  <span className="font-display text-5xl text-[#9A4B06] dark:text-gold tracking-tight"> {countdown === 0 ? "..." : countdown} </span>
                </div>
              </div>
              <div className="font-display text-lg uppercase text-zinc-100 tracking-wide">
                {countdown === 3 && "Shaking the Gold Dice Cup..."}
                {countdown === 2 && "Dice Rolling Across the Felt..."}
                {countdown === 1 && "Pit Boss Revealing the Roll..."}
                {countdown === 0 && "Authorizing Syndicate Payout..."}
              </div>
              <div className="rounded-[4px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] text-xs text-zinc-300 flex justify-between items-center text-left">
                <div><span className="text-[10px] text-zinc-400 font-bold uppercase block">Locked Stake</span><b className="font-mono text-zinc-100">{cedi(pendingBetInfo?.stake)} ({pendingBetInfo?.currency})</b></div>
                <div className="text-right">
                  <span className="text-[10px] text-zinc-400 font-bold uppercase block">Potential Clean Win</span>
                  <b className="font-mono text-[#0F6B3D] dark:text-kgreen font-black">+{cedi(pendingBetInfo?.netCleanPayout)} Clean</b>
                </div>
              </div>
              <div className="text-[10px] font-mono font-bold text-[#9A4B06] dark:text-gold uppercase tracking-widest animate-pulse">Live Syndicate Exchange Resolution</div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {resultModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[135] flex items-start sm:items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-black/80 backdrop-blur-[2px] p-4">
          <div className="my-auto max-h-[88dvh] w-full max-w-sm flex flex-col overflow-hidden rounded-[6px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D]" data-testid="bet-result-modal" >
            <div className="flex shrink-0 items-center gap-3 border-b-2 border-[#16181D] bg-[#1A1E26] px-4 py-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] ${resultModal.won ? "bg-[#147A46] text-[#FFFDF8]" : "bg-[#C63327] text-[#FFFDF8]"}`} >
                {resultModal.won ? <Sparkles className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
              </div>
              <div className="min-w-0 text-left">
                <div className={`font-display text-lg uppercase tracking-wide leading-tight ${resultModal.won ? "text-[#5FC48C]" : "text-[#F87171]"}`}>{resultModal.won ? "Wager Won!" : "Wager Lost!"}</div>
                <div className="text-[11px] text-[#94A3B8] truncate">{resultModal.won ? "Clean Cedis Disbursed to Syndicate Account" : "Stake Forfeited to the Syndicate House"}</div>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-4 space-y-3 text-center">
              <div className={`rounded-[4px] border-2 border-[#16181D] p-3 shadow-[2px_2px_0_#16181D] ${resultModal.won ? "bg-[#E6F4EC] dark:bg-emerald-950/35" : "bg-[#FDECEA] dark:bg-red-950/35"}`} >
                <div className="text-[10px] font-mono uppercase font-black text-zinc-400">{resultModal.won ? "Net Clean Payout Credited" : "Forfeited Stake"}</div>
                <div className={`font-display text-3xl ${resultModal.won ? "text-[#0F6B3D] dark:text-kgreen" : "text-[#B91C1C] dark:text-blood"}`} >
                  {resultModal.won ? `+${cedi(resultModal.payout)}` : `-${cedi(resultModal.stake)}`}
                </div>
                <div className="text-[11px] font-bold text-zinc-300 mt-0.5">{resultModal.won ? "Strictly Clean Cedis" : `${resultModal.currency?.toUpperCase()} Cash`}</div>
              </div>
              <div className="rounded-[4px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] text-xs space-y-1.5 text-left tabular-nums">
                <div className="flex justify-between text-zinc-400"><span>Stake</span><span className="font-mono font-bold text-zinc-100">{cedi(resultModal.stake)}</span></div>
                <div className="flex justify-between text-zinc-400"><span>Tier</span><span className="font-mono text-[#9A4B06] dark:text-gold font-black">{resultModal.multiplier}x</span></div>
                {resultModal.won ? (
                  <>
                    <div className="flex justify-between text-[#B91C1C] dark:text-blood font-bold"><span>Fee</span><span className="font-mono">-{cedi(resultModal.fee)}</span></div>
                    <div className="border-t border-[#16181D]/15 dark:border-zinc-800 pt-1.5 flex justify-between font-black text-[#0F6B3D] dark:text-kgreen">
                      <span>Payout</span>
                      <span className="font-mono">+{cedi(resultModal.payout)}</span>
                    </div>
                  </>
                ) : (
                  <div className="border-t border-[#16181D]/15 dark:border-zinc-800 pt-1.5 flex justify-between font-black text-[#B91C1C] dark:text-blood">
                    <span>Loss</span>
                    <span className="font-mono">-{cedi(resultModal.stake)}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="shrink-0 border-t-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-3 grid grid-cols-2 gap-2">
              <Btn variant="ghost" onClick={() => setResultModal(null)} className="w-full text-xs" > Close </Btn>
              <Btn variant={resultModal.won ? "green" : "gold"} onClick={() => setResultModal(null)} className="w-full text-xs font-black" data-testid="bet-modal-continue-btn" >
                {resultModal.won ? "Continue" : "Again"}
              </Btn>
            </div>
          </div>
        </div>,
        document.body
      )}
      {lastResult && (
        <div className={`p-3 rounded border flex items-center justify-between text-xs tabular-nums ${lastResult.won ? "border-kgreen bg-kgreen/10 text-kgreen" : "border-blood bg-blood/10 text-blood"}`} data-testid="bet-last-result" >
          <div className="flex items-center gap-2">
            {lastResult.won ? (<CheckCircle2 className="h-5 w-5 shrink-0" />) : (<XCircle className="h-5 w-5 shrink-0" />)}
            <div className="font-mono font-bold">
              {lastResult.won ? `+${cedi(lastResult.payout)}` : `-${cedi(lastResult.stake)}`}
            </div>
          </div>
        </div>
      )}
      <SectionTitle kicker="Exchange Transaction Ledger" title="Bet History" right={<Chip>{betHistory.length} Recorded</Chip>} />
      <div className="space-y-1.5" data-testid="bet-history-list">
        {betHistory.length === 0 ? (
          <div className="rounded border border-zinc-800 bg-surface p-4 text-center text-xs text-zinc-500">No bets placed yet. Choose your stake and multiplier tier above.</div>
        ) : (
          betHistory.map((item, idx) => {
            const dateStr = new Date((item.created_at || item.t || 0) * 1000).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit",});
            const isWon = item.won !== undefined ? item.won : item.outcome === "WIN";
            const itemStake = item.stake || item.stake_amount || 0;
            const itemCurrency = item.currency || item.stake_currency || "dirty";
            const itemPayout = item.payout || item.net_clean_payout || 0;
            const itemFee = item.fee || item.take_amount || 0;
            const itemRoll = item.roll !== undefined ? item.roll : 0.5;
            return (
              <div key={idx} className="flex items-center justify-between border border-zinc-800/80 bg-zinc-950/60 p-2 text-xs rounded" data-testid={`bet-history-item-${idx}`} >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[9px] px-1 rounded font-bold uppercase ${isWon ? "bg-kgreen/15 text-kgreen border border-kgreen/30" : "bg-blood/15 text-blood border border-blood/30"}`} >
                      {isWon ? "WON" : "LOST"}
                    </span>
                    <span className="font-bold text-zinc-200 font-mono">{item.multiplier}x</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{cedi(itemStake)}</span>
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-0.5 font-mono">{dateStr}</div>
                </div>
                <div className="text-right tabular-nums">
                  {isWon ? (
                    <div className="font-mono text-kgreen font-bold text-sm">+{cedi(itemPayout)}</div>
                  ) : (
                    <div className="font-mono text-blood font-bold text-sm">-{cedi(itemStake)}</div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
