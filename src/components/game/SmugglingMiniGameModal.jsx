import { useState, useEffect, useMemo, lazy, Suspense } from "react";
const CarChaseModal = lazy(() => import("./CarChaseModal"));
export function computeSmuggleRoute(cashoutAmount) {
  const val = Math.max(0, Number(cashoutAmount || 0));
  let distanceM = 600;
  let worldDist = 200;
  let routeName = "Obuasi Alley Drop";
  let riskLabel = "Low Heat";
  if (val <= 10000) {
    const t = val / 10000;
    distanceM = 600 + t * 350;
    worldDist = 190 + t * 70;
    routeName = "Obuasi Alley Drop";
    riskLabel = "Low Heat";
  } else if (val <= 100000) {
    const t = (val - 10000) / 90000;
    distanceM = 950 + t * 1250;
    worldDist = 260 + t * 180;
    routeName = "Ring Road Bypass";
    riskLabel = "Patrol Alert";
  } else if (val <= 1000000) {
    const t = (val - 100000) / 900000;
    distanceM = 2200 + t * 2300;
    worldDist = 440 + t * 280;
    routeName = "Kumasi–Accra Highway";
    riskLabel = "Highway Checkpoints";
  } else if (val <= 10000000) {
    const t = (val - 1000000) / 9000000;
    distanceM = 4500 + t * 3000;
    worldDist = 720 + t * 340;
    routeName = "Tema Port Smuggler Corridor";
    riskLabel = "Heavy Interceptor";
  } else {
    const extraRatio = Math.min(1, Math.log10(val / 10000000) / 1.8);
    distanceM = 7500 + extraRatio * 2500;
    worldDist = 1060 + extraRatio * 380;
    routeName = "Cross-Border Convoy Run";
    riskLabel = "Maximum Lockdown";
  }
  distanceM = Math.round(distanceM / 50) * 50;
  worldDist = Math.round(worldDist);
  const distanceKm = (distanceM / 1000).toFixed(2);
  const estSeconds = Math.max(8, Math.round(worldDist / 24));
  return {distanceM, worldDist, distanceLabel: distanceM >= 1000 ? `${distanceKm} km` : `${distanceM} m`, routeName, riskLabel, estSeconds,};
}
export default function SmugglingMiniGameModal({open, cargo, onComplete, onFail, onClose,}) {
  const maxQty = Math.max(1, Number(cargo?.maxQty || 1));
  const unitPrice = Math.max(1, Number(cargo?.unitPrice || 1));
  const allowPartial = Boolean(cargo?.allowPartial && maxQty > 1);
  const [selectedQty, setSelectedQty] = useState(maxQty);
  useEffect(() => {if (open && cargo) {setSelectedQty(Math.max(1, Number(cargo.maxQty || 1)));}}, [open, cargo?.id, cargo?.maxQty]);
  const effectiveCashout = Math.max(0, Math.round(selectedQty * unitPrice));
  const route = useMemo(() => computeSmuggleRoute(effectiveCashout), [effectiveCashout]);
  const smugglingConfig = useMemo(
    () => cargo ? {cargo, maxQty, allowPartial, selectedQty, setSelectedQty, effectiveCashout, route, onComplete, onFail,} : null,
    [cargo, maxQty, allowPartial, selectedQty, effectiveCashout, route, onComplete, onFail]
  );
  if (!open || !cargo) return null;
  return (<Suspense fallback={null}> <CarChaseModal onClose={onClose} smuggling={smugglingConfig} /> </Suspense>);
}
