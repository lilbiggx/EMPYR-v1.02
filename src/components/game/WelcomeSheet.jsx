import { useGame } from "../../store/game";
import { cedi, dur } from "../../lib/fmt";
import { Btn, Sheet } from "./ui";

export default function WelcomeSheet() {
  const w = useGame((s) => s.welcome);
  if (!w) return null;
  return <WelcomeSheetInner w={w} />;
}

function WelcomeSheetInner({ w }) {
  const dismissWelcome = useGame((s) => s.dismissWelcome);
  const act = useGame((s) => s.act);
  const showAd = useGame((s) => s.showAd);
  const player = useGame((s) => s.player);
  const collect = () => {
    act("collect", { hid: "all" });
    dismissWelcome();
  };

  return (
    <Sheet open onClose={dismissWelcome} testid="welcome-sheet">
      <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E5B84B]">
        Syndicate Ledger · Welcome Back
      </div>
      <h3 className="font-sovereign mt-1 text-2xl font-bold uppercase tracking-[0.06em] text-zinc-100">
        Away {dur(w.away)}
      </h3>

      <div className="mt-4 rounded-xl border border-amber-400/20 bg-white/[0.03] px-4 py-3.5">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
          Pending Turf Collections
        </div>
        <div
          className="font-display mt-1 text-4xl sm:text-5xl font-extrabold tabular-nums text-[#E5B84B]"
          data-testid="welcome-pending"
        >
          {cedi(w.pending)}
        </div>
        {w.capped && (
          <div className="mt-1 text-xs text-zinc-400">
            Capped at {w.cap_h}h. Upgrade the Safehouse for 24h storage.
          </div>
        )}
      </div>

      {(w.batches_ready > 0 || w.heists_ready > 0 || (w.raids && w.raids.length > 0)) && (
        <ul className="mt-4 space-y-1.5 text-sm text-zinc-300">
          {w.batches_ready > 0 && (
            <li data-testid="welcome-batches">{w.batches_ready} laundering batch(es) ready for pickup</li>
          )}
          {w.heists_ready > 0 && (
            <li data-testid="welcome-heists">{w.heists_ready} heist(s) ready for execution</li>
          )}
          {w.raids.map((r, i) => (
            <li key={i} className={r.won ? "text-kgreen font-semibold" : "text-blood font-semibold"}>
              {r.won ? `Defended turf against ${r.rival}` : `${r.rival} raided your vault: -${cedi(r.amount)}`}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 grid grid-cols-1 gap-2.5">
        <Btn onClick={collect} className="min-h-[46px] py-3 text-sm" data-testid="welcome-collect-btn">
          Collect {cedi(w.pending)}
        </Btn>
        {w.can_double && !player.ads.double && Number(w.pending) > 0 && (
          <Btn
            variant="ghost"
            onClick={() => {
              dismissWelcome();
              showAd("double");
            }}
            data-testid="welcome-double-ad-btn"
          >
            Watch a short ad: double it (demo)
          </Btn>
        )}
      </div>
    </Sheet>
  );
}
