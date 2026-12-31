import React, { useState } from "react";
import { toast } from "../../../lib/toastGate";
import { useGamePick } from "../../../store/game";
import { isTesterUser } from "../../../lib/firebase";
import { PRODUCTS } from "../../../data/gameData";
import { cedi, big } from "../../../lib/fmt";
import { Btn, Card, SectionTitle, Chip } from "../../../components/game/ui";
import { CheckCircle } from "lucide-react";
const CLEAN_PRICES = {street_pass: 250000, timeskip_pack: 50000, lawyer: 75000, build_slot: 180000, drip_crate: 45000, car_v8: 90000, drip_gold: 80000, decor_stool: 80000,};
export default function Shop() {
  const { player: p, authUser, act } = useGamePick("player", "authUser", "act");
  const isTester = isTesterUser(authUser);
  const [provider, setProvider] = useState("sandbox");
  const [busy, setBusy] = useState(null);
  if (p.raid) {return (<div className="mt-6 border border-blood p-6 text-center text-sm text-zinc-300" data-testid="shop-closed-raid"> Shop closed during raid. </div>);}
  const owned = (id) => (id === "street_pass" && p.pass?.premium) || p.cosmetics?.includes(id) || (id === "build_slot" && (p.build_slots || 0) >= 3);
  const testBuy = (id) => {
    const cleanCost = isTester ? 0 : (CLEAN_PRICES[id] ?? 80000);
    if (!isTester && big(p.clean) < big(cleanCost)) {toast.error(`Insufficient clean cash! Requires ${cedi(cleanCost)} clean cedis.`); return;}
    setBusy(id);
    setTimeout(() => {
      act(
        "shop_buy",
        { id, provider, tester_free: isTester },
        {
          onResult: (res) => {
            if (id === "street_pass") {toast.success("Street Pass (Season) unlocked! Claim all premium tier rewards.", { duration: 4000 });} else if (id === "timeskip_pack") {toast.success("+3 Time Skips added to your inventory!", { duration: 4000 });} else if (id === "lawyer") {toast.success("Lawyer Shield retained! Ready when heat gets too hot.", { duration: 4000 });} else if (id === "build_slot") {toast.success("Extra Laundering Build Slot added! (+1 parallel batch)", { duration: 4000 });} else if (id === "drip_crate") {const won = res?.unlockedCosmetic || "cosmetic"; toast.success(`Crate opened! Unlocked cosmetic: ${String(won).replace(/_/g, " ").toUpperCase()}`, { duration: 4000 });} else {toast.success(`Unlocked cosmetic: ${PRODUCTS[id]?.name || id}!`, { duration: 4000 });}
          },
        }
      );
      setBusy(null);
    }, 250);
  };
  return (
    <div>
      <SectionTitle kicker="Syndicate Store & Season Upgrades" title="Black Market Syndicate Shop" />
      <div className="mb-3 grid grid-cols-2 gap-1.5" data-testid="shop-provider-picker">
        {["Offline Testing Sandbox", "MoMo Test Gateway"].map((pv) => (
          <button
            key={pv}
            type="button"
            onClick={() => setProvider(pv)}
            className={`border py-2 text-[10px] font-extrabold uppercase tracking-wider ${provider === pv ? "border-gold bg-gold text-ink" : "border-zinc-800 bg-surface text-zinc-400"}`}
          >
            {pv}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-2">
        {Object.entries(PRODUCTS).map(([id, pr]) => {
          const isOwned = owned(id);
          const cleanPrice = CLEAN_PRICES[id] ?? 80000;
          return (
            <Card key={id} accent="gold" data-testid={`shop-product-${id}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display uppercase text-zinc-100 flex items-center gap-1.5"> {pr.name} {isOwned && <CheckCircle className="h-3.5 w-3.5 text-kgreen" />} </div>
                  {pr.odds && (
                    <div className="mt-1 flex gap-1" data-testid="shop-crate-odds"> {Object.entries(pr.odds).map(([r, o]) => (<Chip key={r} className="text-zinc-300"> {r} {Math.round(o * 100)}% </Chip>))} </div>
                  )}
                </div>
                <Btn disabled={isOwned || busy === id} onClick={() => testBuy(id)} data-testid={`shop-buy-btn-${id}`} className="shrink-0" >
                  {isOwned ? "Owned" : busy === id ? "..." : isTester ? "Free (Tester)" : `${cedi(cleanPrice)} Clean`}
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
