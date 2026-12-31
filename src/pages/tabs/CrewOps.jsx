import React, { useState } from "react";
import { Lock, KeyRound } from "lucide-react";
import { SectionTitle, Btn } from "../../components/game/ui";
import { HustleOpsGrid } from "../../components/game/HustleOpsGrid";
import { enableTestToolsWithCode, useTestToolsEnabled } from "../../lib/devMode";
import { toast } from "../../lib/toastGate";
export default function CrewOps() {
  const testToolsOn = useTestToolsEnabled();
  const [keyInput, setKeyInput] = useState("");
  const [keyError, setKeyError] = useState("");
  const handleUnlock = (e) => {
    if (e?.preventDefault) e.preventDefault();
    const res = enableTestToolsWithCode(keyInput);
    if (res.ok) {
      setKeyInput("");
      setKeyError("");
      toast.success("Tester Kit unlocked! Hood Ops are now open.");
    } else {setKeyError(res.error || "Invalid key."); toast.error(res.error || "Invalid key.");}
  };
  if (!testToolsOn) {
    return (
      <div className="space-y-4 pb-10 pt-2" data-testid="crew-ops-locked-page">
        <SectionTitle kicker="Tester Kit Restricted" title="Hood Ops Locked" />
        <div data-testid="hood-ops-locked-gate" className="rounded-[6px] border-2 border-[#16181D] bg-surface comic-tile-grid p-4 shadow-[3px_3px_0_#16181D] space-y-3" >
          <div className="flex items-start gap-3">
            <span className="comic-dark flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#16181D] bg-[#1A1E26] text-gold shadow-[2px_2px_0_#16181D]"><Lock className="h-5 w-5" /></span>
            <div className="min-w-0 space-y-1">
              <div className="font-display text-sm font-black uppercase tracking-wider text-zinc-100">Tester Key Required</div>
              <p className="text-xs text-zinc-400 leading-relaxed">Hood Ops are locked inside the Tester Kit. Enter the tester key below to unlock.</p>
            </div>
          </div>
          <form onSubmit={handleUnlock} className="space-y-2" data-testid="hood-ops-key-form">
            <div className="flex items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={keyInput}
                onChange={(e) => {setKeyInput(e.target.value); if (keyError) setKeyError("");}}
                placeholder="Enter tester key"
                className="flex-1 min-w-0 min-h-[42px] rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-ink px-3 py-2 text-sm font-mono text-zinc-100 outline-none focus:border-gold"
                data-testid="hood-ops-key-input"
              />
              <Btn type="submit" variant="gold" className="min-h-[42px] px-4 text-xs shrink-0" data-testid="hood-ops-unlock-btn" ><KeyRound className="h-3.5 w-3.5" /><span>Unlock</span></Btn>
            </div>
            {keyError && (<div className="text-xs font-semibold text-blood" data-testid="hood-ops-key-error"> {keyError} </div>)}
          </form>
        </div>
      </div>
    );
  }
  return (<div className="space-y-4 pb-10 pt-2" data-testid="crew-ops-page"> <SectionTitle kicker="Street Hustles & Crew Ops" title="Hood Mini-Games" /> <HustleOpsGrid /> </div>);
}
