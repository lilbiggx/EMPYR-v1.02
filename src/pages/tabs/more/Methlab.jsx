import { useMemo } from "react";
import { METHLAB } from "../../../data/gameData";
import { getMethlabSiteConfig } from "../../../engine/gameEngine";
import {
  FARM_WEED_COLOR_CLASSES,
  FARM_WEED_KEYS,
  FARM_WEED_SHORT_LABELS,
  getAvailableFarmWeed,
  getMethSynthesisProducts,
} from "../../../engine/methSynthesis";
import SynthesisLabScene3D, { LAB_CENTER, LAB_STATION_SLOTS, LAB_VAULT_POS } from "../../../components/facility3d/SynthesisLabScene3D";
import ProductionFacility3DPage from "../../../components/facility3d/ProductionFacility3DPage";

export default function Methlab({
  siteKey = null,
  maxBenches,
  benchCost,
  benchGrowth,
  hubTitle,
  hubSubtitle,
  indoorRoom = false,
} = {}) {
  const siteCfg = useMemo(() => getMethlabSiteConfig(siteKey), [siteKey]);
  const resolvedMaxSlots = maxBenches ?? siteCfg.maxBenches ?? METHLAB.max_benches;
  const resolvedSlotCostBase = benchCost ?? siteCfg.benchCost ?? METHLAB.bench_cost;
  const resolvedSlotGrowth = benchGrowth ?? siteCfg.benchGrowth ?? METHLAB.bench_growth;
  const isHqLab = siteKey === "hq_syndicate_lab";

  const spec = useMemo(
    () => ({
      SceneComponent: SynthesisLabScene3D,
      facilityKey: "methlab",
      defaultSiteKey: "methlab",
      slotsStateKey: "benches",
      slotItemKey: "productId",
      slotIdxParam: "benchIdx",
      itemIdParam: "productId",
      slotCoords: LAB_STATION_SLOTS.slice(0, resolvedMaxSlots),
      maxSlots: resolvedMaxSlots,
      slotCostBase: resolvedSlotCostBase,
      slotGrowth: resolvedSlotGrowth,
      purityUpgradeKeys: ["purity", "purity_bonus"],
      upgradesConfig: METHLAB.upgrades,
      speedUpgradeKey: "filters",
      lockoutKey: "methlab_until",
      lockoutLabel: isHqLab ? "HQ Lab Lockout" : "Lab Lockout",
      camCenter: LAB_CENTER,
      camDist: indoorRoom ? 16.5 : 21.0,
      hubPos: LAB_VAULT_POS,
      hubFocusOffsetY: 1.0,
      focusDistDefault: indoorRoom ? 12.6 : 15.0,
      focusSlotDist: indoorRoom ? 11.4 : 13.4,
      focusHubDist: indoorRoom ? 12.2 : 14.2,
      indoorRoom,
      tabTestId: isHqLab ? "hq-syndicate-lab-tab" : "methlab-tab",
      testIdPrefix: isHqLab ? "hq-lab" : "lab",
      buyFirstBtnTestId: isHqLab ? "buy-first-hq-lab-bench-btn" : "buy-first-bench-btn",
      badgeKeyPrefix: isHqLab ? "hqlab" : "lab",
      glyphId: "methlab",
      slotSingular: "Station",
      slotPlural: "Stations",
      slotPluralUpper: "LABS",
      hubTitle: hubTitle || (isHqLab ? "HQ Syndicate Lab Vault" : "Chem Lab Vault"),
      hubSubtitle: hubSubtitle || "Farm-Fed Blends · Chem Smuggling · Lab Upgrades",
      hubShortLabel: "Vault",
      hubPinTitle: isHqLab ? "HQ Lab Vault · Claim & Smuggle" : "Chem Vault · Claim & Smuggle",
      actionVerb: "Cook",
      actionVerbGerund: "Cooking",
      unitLabel: "units",
      batchPopupUnit: "Units",
      batchSlotPlural: "stations",
      defaultProductLabel: "batch",
      smuggleCategory: "methlab",
      readyPinSuffix: "Batch Ready!",
      workingPinLabel: "Synthesizing",
      workingProgressColor: "#38BDF8",
      countBadgeCls: "border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#7DD3FC]",
      hubBtnActiveCls: "border-[#38BDF8] bg-[#38BDF8]/18 text-[#7DD3FC]",
      hubBtnIdleCls: "border-[#252D3A] bg-[#151A22] text-zinc-200 hover:border-[#38BDF8]/60",
      pausedTitle: isHqLab ? "HQ Syndicate Lab 3D Paused" : "Synthesis Lab 3D Paused",
      pausedTitleCls: "text-[#38BDF8]",
      pausedBtnCls: "border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#7DD3FC]",
      reloadBtnLabel: "Reload 3D Lab",
      buySlotToast: isHqLab ? "Installed HQ Syndicate Lab station!" : "Installed clandestine synthesis station!",
      upgradeToast: isHqLab ? "HQ Syndicate Lab upgraded!" : "Synthesis Lab upgraded!",
      pinAy: { default: "1.6", ready: "2.35", working: "1.85", idle: "1.5" },
      actions: {
        buySlot: "methlab_buy_bench",
        start: "methlab_start",
        claim: "methlab_claim",
        sell: "methlab_sell",
        upgrade: "methlab_upgrade",
      },
      mapProducts: (purityLvl, forexMult, player) => getMethSynthesisProducts(player, purityLvl, forexMult),
      getSupplyBanner: (player, openTab) => {
        const supply = getAvailableFarmWeed(player);
        return {
          title: "Farm Weed Supply",
          actionLabel: "Grow Crops",
          missingHint: "Missing Farm Crops or Dirty Cash",
          total: supply.total,
          stockByKey: supply.byCrop,
          items: FARM_WEED_KEYS.map((key) => ({
            key,
            label: FARM_WEED_SHORT_LABELS[key],
            qty: supply.byCrop[key] || 0,
            colorClass: FARM_WEED_COLOR_CLASSES[key],
          })),
          onAction: () => openTab("farm"),
        };
      },
      formatSlotClaimSub: (qty, name) => `${qty} units · ${name || "Synthesized"}`,
      formatClaimAllToast: (total) => `Collected ${total} synthesized units into lab vault!`,
      formatSmuggleSub: (sold, title) => `Smuggled ${sold}x ${title}`,
    }),
    [resolvedMaxSlots, resolvedSlotCostBase, resolvedSlotGrowth, isHqLab, indoorRoom, hubTitle, hubSubtitle]
  );

  return <ProductionFacility3DPage spec={spec} siteKey={siteKey} />;
}
