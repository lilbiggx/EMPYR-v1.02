import { Suspense } from "react";
import { useGame } from "../../store/game";
import { lazyWithRetry } from "../../lib/lazyWithRetry";

const RaidBannerSheet = lazyWithRetry(() => import("./RaidBannerSheet"));

export default function RaidBanner() {
  const hasRaid = useGame((s) => Boolean(s.player?.raid));
  if (!hasRaid) return null;
  return (
    <Suspense fallback={null}>
      <RaidBannerSheet />
    </Suspense>
  );
}
