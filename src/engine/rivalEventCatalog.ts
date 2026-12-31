export type RivalSeverityId = "low" | "standard" | "high" | "critical";

export interface RivalSeverityInfo {
  id: RivalSeverityId;
  label: string;
  mult: number;
  condMin: number;
  condMax: number;
  heatMin: number;
  heatMax: number;
  grudgeMin: number;
  grudgeMax: number;
  respectBase: number;
}

export const RIVAL_SEVERITIES: Record<RivalSeverityId, RivalSeverityInfo> = {
  low: { id: "low", label: "Minor Probe", mult: 0.72, condMin: 12, condMax: 20, heatMin: 4, heatMax: 8, grudgeMin: 5, grudgeMax: 9, respectBase: 0.08 },
  standard: { id: "standard", label: "Street Flashpoint", mult: 1.0, condMin: 20, condMax: 30, heatMin: 7, heatMax: 12, grudgeMin: 8, grudgeMax: 13, respectBase: 0.14 },
  high: { id: "high", label: "Major Escalation", mult: 1.38, condMin: 28, condMax: 40, heatMin: 10, heatMax: 16, grudgeMin: 12, grudgeMax: 18, respectBase: 0.22 },
  critical: { id: "critical", label: "Full Siege", mult: 1.85, condMin: 36, condMax: 50, heatMin: 14, heatMax: 22, grudgeMin: 16, grudgeMax: 24, respectBase: 0.32 },
};

export function rollSeverity(level: number, grudge: number, bloodDebt: number, rnd: () => number): RivalSeverityInfo {
  const score = rnd() * 100 + Math.min(24, level * 1.4) + Math.min(22, grudge * 0.22) + (bloodDebt > 0 ? 18 : 0);
  if (score >= 102) return RIVAL_SEVERITIES.critical;
  if (score >= 76) return RIVAL_SEVERITIES.high;
  if (score >= 40) return RIVAL_SEVERITIES.standard;
  return RIVAL_SEVERITIES.low;
}

export function rollMoney(base: number, jitterMin: number, jitterMax: number, rnd: () => number, step = 50): number {
  const factor = jitterMin + rnd() * Math.max(0.01, jitterMax - jitterMin);
  const raw = Math.max(step, base * factor);
  return Math.max(step, Math.round(raw / step) * step);
}

export function rollInt(min: number, max: number, rnd: () => number): number {
  if (max <= min) return min;
  return min + Math.floor(rnd() * (max - min + 1));
}

export interface ScenarioCtx {
  rival: string;
  boss: string;
  target: string;
  loc: string;
  dirtyFee: number;
  cleanFee: number;
  loot: number;
  condLoss: number;
  heatDelta: number;
  grudgeDelta: number;
  rival2?: string;
  boss2?: string;
}

export interface RivalScenarioVariant {
  id: string;
  title: (c: ScenarioCtx) => string;
  desc: (c: ScenarioCtx) => string;
  chatter: (c: ScenarioCtx) => string;
  stakes: (c: ScenarioCtx) => string;
}

export interface RivalEventChoiceDef {
  id: string;
  title: string;
  hint: string;
  badge: string;
  tone?: "action" | "default" | "danger";
  costCurrency?: "dirty" | "clean";
  costAmount?: number;
  icon: "swords" | "coins" | "crosshair" | "wind" | "eye" | "siren" | "ban" | "wrench" | "shield" | "handshake" | "userplus";
}

export const RIVAL_EVENT_SCENARIOS: Record<string, RivalScenarioVariant[]> = {
  hustle_attack: [
    {
      id: "crowbar_shakedown",
      title: (c) => `${c.rival.toUpperCase()} SHAKEDOWN`,
      desc: (c) => `${c.rival} muscle rolled up to your ${c.target} in ${c.loc} with iron bars, demanding the morning till and scaring off paying customers.`,
      chatter: (c) => `Runner on radio: "Boss! ${c.boss}'s boys just kicked the counter open at ${c.target}! Need orders fast!"`,
      stakes: (c) => `−${c.condLoss}% condition & up to GH₵${c.dirtyFee.toLocaleString()} till cash at risk`,
    },
    {
      id: "fake_taskforce",
      title: (c) => `BOGUS INSPECTORS AT ${c.target.toUpperCase()}`,
      desc: (c) => `${c.rival} sent lookalikes in borrowed hi-vis vests to padlock ${c.target} in ${c.loc} and extort an instant "compliance fine" from your clerk.`,
      chatter: (c) => `Shop clerk (whispering): "They don't have a real badge — it's ${c.boss}'s crew trying to clear the drawer!"`,
      stakes: (c) => `−${c.condLoss}% condition & fake-fine shakedown`,
    },
    {
      id: "night_lockin",
      title: (c) => `NIGHT-SHIFT RAID: ${c.rival.toUpperCase()}`,
      desc: (c) => `Masked bikers from ${c.rival} trapped your night attendant inside ${c.target} (${c.loc}) and started hauling stock out the back shutter.`,
      chatter: (c) => `Lookout on burner: "Two vans idling behind ${c.target}! ${c.boss} wants everything off the shelves!"`,
      stakes: (c) => `Stock loss, −${c.condLoss}% condition & street face`,
    },
  ],
  turf_raid: [
    {
      id: "okada_sweep",
      title: (c) => `${c.rival.toUpperCase()} BIKE SWEEP`,
      desc: (c) => `A pack of okada riders from ${c.rival} roared down ${c.loc}, tearing down your corner tags and chasing lookouts off the main junction.`,
      chatter: (c) => `Corner lookout: "${c.boss} sent a whole bike pack through ${c.loc}! We can't hold the lane alone!"`,
      stakes: (c) => `Corner cash, crew injury risk & ${c.loc} control`,
    },
    {
      id: "stall_barricade",
      title: (c) => `CHECKPOINT GRAB: ${c.loc.toUpperCase()}`,
      desc: (c) => `${c.rival} dragged burnt drums across the entrance to ${c.loc}, taxing every vendor and courier working under your name.`,
      chatter: (c) => `Market auntie calling: "They're telling everyone ${c.boss} owns ${c.loc} starting tonight!"`,
      stakes: (c) => `Street tax loss, grudge +${c.grudgeDelta} & turf reputation`,
    },
    {
      id: "tag_war",
      title: (c) => `MIDNIGHT CORNER CLAIM`,
      desc: (c) => `${c.rival} enforcers painted over your murals across ${c.loc} and planted armed scouts on the rooftop facing your stash drop.`,
      chatter: (c) => `Scout: "${c.boss} is daring us to step out in ${c.loc}. Street cameras are watching who blinks."`,
      stakes: (c) => `Territory face & crew clash risk`,
    },
  ],
  robbery: [
    {
      id: "culvert_box",
      title: (c) => `COURIER BOXED IN: ${c.rival.toUpperCase()}`,
      desc: (c) => `Two tinted sedans from ${c.rival} pinned your cash runner near the ${c.loc} culvert while transferring the day's dirty bundle.`,
      chatter: (c) => `Courier screaming: "They clipped my rear bumper in ${c.loc}! ${c.boss}'s men are grabbing the bag!"`,
      stakes: (c) => `Courier bundle (~GH₵${c.dirtyFee.toLocaleString()}) & street respect`,
    },
    {
      id: "fake_roadblock",
      title: (c) => `STAGED ROADBLOCK ROBBERY`,
      desc: (c) => `${c.rival} dropped spike strips beside a stalled tipper outside ${c.loc}, flagging down your evening collection rider at gunpoint.`,
      chatter: (c) => `Dispatcher: "Rider missed check-in at ${c.loc} — someone tipped ${c.boss} on the route!"`,
      stakes: (c) => `Evening collection & route security`,
    },
    {
      id: "moto_snatch",
      title: (c) => `HIGH-SPEED BAG SNATCH`,
      desc: (c) => `Twin sport bikes wearing ${c.rival} colours swiped a sealed ledger pouch right off your runner's pillion in ${c.loc} traffic.`,
      chatter: (c) => `Runner out of breath: "They're weaving toward the bypass — I can still hear the exhaust!"`,
      stakes: (c) => `Dirty cash loss & street credibility`,
    },
  ],
  sabotage: [
    {
      id: "breaker_cut",
      title: (c) => `POWER CUT AT ${c.target.toUpperCase()}`,
      desc: (c) => `${c.rival} techies slipped behind ${c.target} in ${c.loc}, pried open the meter cage, and threw chains across the breaker bus.`,
      chatter: (c) => `Site foreman: "Sparks blew the main switch at ${c.target}! ${c.boss}'s crew killed our lights!"`,
      stakes: (c) => `−${c.condLoss}% operation condition & output stall`,
    },
    {
      id: "contaminated_stock",
      title: (c) => `TAMPERED SUPPLY: ${c.target.toUpperCase()}`,
      desc: (c) => `Someone paid by ${c.rival} poured water and grit into your stored supplies at ${c.target} (${c.loc}), spoiling hours of revenue.`,
      chatter: (c) => `Supervisor: "Half the batch smells like kerosene — we caught a runner in ${c.rival} colours!"`,
      stakes: (c) => `GH₵${c.cleanFee.toLocaleString()} repair bill or −${c.condLoss}% condition`,
    },
    {
      id: "welded_locks",
      title: (c) => `SHUTTERS JAMMED: ${c.rival.toUpperCase()}`,
      desc: (c) => `${c.rival} spot-welded the rolling shutters at ${c.target} (${c.loc}) before dawn and glued warning stickers across the locks.`,
      chatter: (c) => `Caretaker: "Even the angle grinder isn't moving these doors — ${c.boss} wants us shut down!"`,
      stakes: (c) => `Downtime, −${c.condLoss}% condition & repair fee`,
    },
  ],
  threat: [
    {
      id: "brass_casing",
      title: (c) => `BLOOD NOTE FROM ${c.rival.toUpperCase()}`,
      desc: (c) => `${c.rival} nailed a spent brass casing to your gate in ${c.loc} with one line: pay street tribute or expect gunfire before midnight.`,
      chatter: (c) => `Uncle Boadi: "${c.boss} is testing whether your backbone matches your wallet in ${c.loc}."`,
      stakes: (c) => `Grudge +${c.grudgeDelta} or GH₵${c.dirtyFee.toLocaleString()} tribute`,
    },
    {
      id: "voice_threat",
      title: (c) => `BURNER ULTIMATUM: ${c.boss.toUpperCase()}`,
      desc: (c) => `An anonymous voice clip dropped on your crew's phones: ${c.boss} knows your morning routes through ${c.loc} and wants a cut.`,
      chatter: (c) => `Abena (Scout): "The clip had fresh photos of our compound gate. ${c.rival} isn't bluffing lightly."`,
      stakes: (c) => `Street standing & rival grudge escalation`,
    },
    {
      id: "chalk_warning",
      title: (c) => `RED CHALK ON ${c.loc.toUpperCase()}`,
      desc: (c) => `${c.rival} marked three red crosses across your storefronts in ${c.loc} — the old street sign that they're ready to burn the block.`,
      chatter: (c) => `Gate guard: "Happened in ten seconds flat. Half the market is watching how you reply to ${c.boss}."`,
      stakes: (c) => `Territory fear & extortion pressure`,
    },
  ],
  poach: [
    {
      id: "chopbar_envelope",
      title: (c) => `${c.rival.toUpperCase()} POACHING ${c.target.toUpperCase()}`,
      desc: (c) => `${c.rival} recruiters met ${c.target} outside a chop bar near ${c.loc} with thick envelopes and promises of a quieter shift.`,
      chatter: (c) => `Abena (Scout): "${c.boss} just slid cash across the table to ${c.target} in ${c.loc}. Move now!"`,
      stakes: (c) => `${c.target}'s morale (−10% to −18%) & crew loyalty`,
    },
    {
      id: "double_cut_pitch",
      title: (c) => `RIVAL OFFER FOR ${c.target.toUpperCase()}`,
      desc: (c) => `${c.rival} slid a double-wage offer into ${c.target}'s locker after work in ${c.loc}, claiming your syndicate can't match their backing.`,
      chatter: (c) => `Quartermaster: "${c.target} hasn't signed anything yet — a quick bonus keeps them solidly ours."`,
      stakes: (c) => `Crew retention & morale swing`,
    },
    {
      id: "vip_club_trap",
      title: (c) => `LOUNGE LURE: ${c.target.toUpperCase()}`,
      desc: (c) => `${c.boss} invited ${c.target} into a private booth in ${c.loc}, buying bottles and whispering that loyalty doesn't pay bills.`,
      chatter: (c) => `Driver: "${c.target} texted me the address — ${c.rival} is trying hard to buy our playbook."`,
      stakes: (c) => `Operative loyalty & morale protection`,
    },
  ],
  supply_hijack: [
    {
      id: "diverted_trotro",
      title: (c) => `DIVERTED CARGO: ${c.rival.toUpperCase()}`,
      desc: (c) => `${c.rival} flagged down a supply van heading into ${c.loc} and rerouted the crates toward their own depot near the rail yard.`,
      chatter: (c) => `Convoy driver: "They had a fake manifest and two rifles! ${c.boss}'s crew took the bypass!"`,
      stakes: (c) => `Supply load worth ~GH₵${c.dirtyFee.toLocaleString()} at risk`,
    },
    {
      id: "depot_switch",
      title: (c) => `MANIFEST SWITCH IN ${c.loc.toUpperCase()}`,
      desc: (c) => `Corrupt clerks tipped by ${c.rival} swapped the dispatch slip on your incoming goods in ${c.loc}, holding the pallets for a "release fee."`,
      chatter: (c) => `Logistics lead: "We can either grease the dock, pay a fixer, or roll in heavy and take it back."`,
      stakes: (c) => `Dirty toll fee vs. clean fixer clearance`,
    },
    {
      id: "rail_crossing_stop",
      title: (c) => `RAIL CROSSING HOLD-UP`,
      desc: (c) => `As the barrier dropped in ${c.loc}, ${c.rival} gunmen swarmed the rear tailgate of your haul truck demanding a heavy corridor cut.`,
      chatter: (c) => `Escort radio: "Train's blocking the front — we need orders before the cargo disappears!"`,
      stakes: (c) => `Cargo cash, vehicle risk & heat spike`,
    },
  ],
  informant_leak: [
    {
      id: "burner_screenshot",
      title: (c) => `LEAKED LOGS: ${c.rival.toUpperCase()}`,
      desc: (c) => `${c.rival} got hold of screenshots showing your drops in ${c.loc} and threatened to forward the folder straight to regional police.`,
      chatter: (c) => `Hacker on comms: "Metadata traces back to a burner ping near ${c.boss}'s hideout. Heat will jump fast!"`,
      stakes: (c) => `Police Heat +${c.heatDelta}% if unanswered`,
    },
    {
      id: "station_snitch",
      title: (c) => `STATION WHISPER IN ${c.loc.toUpperCase()}`,
      desc: (c) => `A paid informant from ${c.rival} is sitting in a corner tea stall near the precinct, trading your runner plate numbers for bail favours.`,
      chatter: (c) => `Inside contact: "We've got thirty seconds before the sergeant signs a warrant off ${c.boss}'s tip!"`,
      stakes: (c) => `Heat +${c.heatDelta}% & crew exposure`,
    },
    {
      id: "stolen_ledger",
      title: (c) => `MISSING DROP SCHEDULE`,
      desc: (c) => `Pages from your ${c.loc} pickup sheet landed on ${c.boss}'s desk — one anonymous call puts armed patrols on every corner tonight.`,
      chatter: (c) => `Abena: "Either buy the silence, kill the paper trail clean, or hunt the leak tonight."`,
      stakes: (c) => `Major police heat jump (+${c.heatDelta}%)`,
    },
  ],
  turf_ceasefire: [
    {
      id: "chopbar_parley",
      title: (c) => `TRUCE PARLEY: ${c.rival.toUpperCase()}`,
      desc: (c) => `${c.boss} sent an unarmed elder to ${c.loc} offering a quiet ceasefire — split the night routes, cool the sirens, and stop bleeding money.`,
      chatter: (c) => `Uncle Boadi: "Rare chance to drop heat and lower grudge cheap... or flip the table and hit them hard."`,
      stakes: (c) => `Chance to cut grudge −20 & heat −8, or ambush for GH₵${c.loot.toLocaleString()}`,
    },
    {
      id: "market_elder",
      title: (c) => `ELDER MEDIATION IN ${c.loc.toUpperCase()}`,
      desc: (c) => `Market leaders tired of stray bullets invited you and ${c.rival} to settle boundaries over palm wine near ${c.loc}.`,
      chatter: (c) => `Scout: "${c.boss}'s car is parked with only two guards. Peace is cheap tonight, so is a trap."`,
      stakes: (c) => `Diplomatic truce, tribute play, or risky double-cross`,
    },
    {
      id: "corridor_pact",
      title: (c) => `CORRIDOR PACT: ${c.rival.toUpperCase()}`,
      desc: (c) => `Police patrols have choked ${c.loc}. ${c.rival} proposes a temporary truce fee to share back-road lookouts and cool both sides.`,
      chatter: (c) => `Kojo: "We save face, lose heat, and stack cash — unless you feel like reminding ${c.boss} who's king."`,
      stakes: (c) => `Heat relief & alliance shift`,
    },
  ],
  mole_offer: [
    {
      id: "disgruntled_bookkeeper",
      title: (c) => `INSIDER TIP ON ${c.rival.toUpperCase()}`,
      desc: (c) => `${c.boss}'s underpaid bookkeeper slipped into ${c.loc} offering dead-drop coordinates to an unguarded ${c.rival} cash stash.`,
      chatter: (c) => `Unknown voice: "Wire a small front fee and the locker key in ${c.loc} is yours — no names."`,
      stakes: (c) => `Front GH₵${c.dirtyFee.toLocaleString()} for ~GH₵${c.loot.toLocaleString()} intel score`,
    },
    {
      id: "unpaid_lookout",
      title: (c) => `FLIPPED LOOKOUT: ${c.rival.toUpperCase()}`,
      desc: (c) => `One of ${c.rival}'s gate scouts in ${c.loc} is furious over missed wages and offered to hand over tonight's shift roster.`,
      chatter: (c) => `Abena: "Looks legit — if we wiretap cleanly or fund the mole, we own ${c.boss}'s blind spots."`,
      stakes: (c) => `High-value rival intel & cash opportunity`,
    },
    {
      id: "driver_schedule",
      title: (c) => `DOUBLE-AGENT OFFER`,
      desc: (c) => `A convoy driver loyal only to cedis offered to divert a ${c.rival} skim bag through ${c.loc} in exchange for an upfront payout.`,
      chatter: (c) => `Kojo: "Risky if it's bait, sweet if it's real. Your call, Boss."`,
      stakes: (c) => `Intel gamble (~GH₵${c.loot.toLocaleString()} upside) or safe walkaway`,
    },
  ],
};

export const RIVAL_CRISIS_SCENARIOS: Record<"rival_war" | "kidnap" | "ambush", RivalScenarioVariant[]> = {
  rival_war: [
    {
      id: "ore_bypass_clash",
      title: (c) => `TERRITORY WAR: ${c.rival.toUpperCase()} VS ${(c.rival2 || "RIVALS").toUpperCase()}`,
      desc: (c) => `Automatic gunfire erupted across ${c.loc} as ${c.boss}'s ${c.rival} collided with ${c.boss2 || "rival"}'s ${c.rival2} over bullion transit tolls.`,
      chatter: (c) => `Kojo on burner: "${c.boss} and ${c.boss2} are burning ammo in ${c.loc}! Cash crates are sitting in the ditch!"`,
      stakes: (c) => `Up to GH₵${c.loot.toLocaleString()} war chest · Shifting gang alliances`,
    },
    {
      id: "night_market_crossfire",
      title: (c) => `CROSSFIRE AT ${c.loc.toUpperCase()}`,
      desc: (c) => `${c.rival} ambushed a ${c.rival2} drop truck right inside ${c.loc}, scattering bundles of dirty cedis under flickering market bulbs.`,
      chatter: (c) => `Lookout: "Both crews are pinned behind concrete blocks — pick a side or scoop the cash and vanish!"`,
      stakes: (c) => `GH₵${c.loot.toLocaleString()} war payoff or fast scavenge haul`,
    },
    {
      id: "weighbridge_standoff",
      title: (c) => `STANDOFF: ${c.rival.toUpperCase()} × ${(c.rival2 || "RIVALS").toUpperCase()}`,
      desc: (c) => `Rival pickups locked bumpers at ${c.loc} after a sour gold weigh-in. Shopkeepers bolted their shutters as shots echoed down the ridge.`,
      chatter: (c) => `Radio chatter: "Whoever tips the balance in ${c.loc} walks away with the whole night's pot!"`,
      stakes: (c) => `Respect swing & GH₵${c.loot.toLocaleString()} disputed loot`,
    },
  ],
  kidnap: [
    {
      id: "black_van_snatch",
      title: (c) => `CREW KIDNAPPED: ${c.target.toUpperCase()}`,
      desc: (c) => `${c.boss}'s ${c.rival} enforcers dragged ${c.target} into a blacked-out van near ${c.loc} and demanded an immediate ransom.`,
      chatter: (c) => `Voice note from ${c.boss}: "Thirty seconds to send GH₵${c.dirtyFee.toLocaleString()} dirty or GH₵${c.cleanFee.toLocaleString()} clean — or bring steel."`,
      stakes: (c) => `${c.target}'s safety · GH₵${c.dirtyFee.toLocaleString()} dirty or GH₵${c.cleanFee.toLocaleString()} clean`,
    },
    {
      id: "warehouse_hold",
      title: (c) => `HOSTAGE AT ${c.loc.toUpperCase()}`,
      desc: (c) => `${c.rival} cornered ${c.target} behind an empty depot in ${c.loc}, sending a live photo of cable ties and a countdown clock.`,
      chatter: (c) => `Abena: "Only two guards near the back gate — we can storm it or wire ${c.boss}'s price right now."`,
      stakes: (c) => `Crew morale & GH₵${c.dirtyFee.toLocaleString()} ransom demand`,
    },
    {
      id: "after_shift_grab",
      title: (c) => `SNATCHED OFF SHIFT: ${c.target.toUpperCase()}`,
      desc: (c) => `On the walk home from ${c.loc}, ${c.target} vanished. Minutes later ${c.rival} called demanding cash for a clean handover.`,
      chatter: (c) => `Dispatcher: "We traced the ping to an old shed by ${c.loc}. Clock is ticking, Boss!"`,
      stakes: (c) => `Operative release · Rescue loot or ransom cost`,
    },
  ],
  ambush: [
    {
      id: "culvert_blockade",
      title: (c) => `CONVOY AMBUSH: ${c.rival.toUpperCase()}`,
      desc: (c) => `Burning tires and armed pickups from ${c.rival} sealed the ${c.loc} culvert, boxing in your transport under blinding high beams.`,
      chatter: (c) => `Driver (panicked): "${c.boss}'s crew has AKs leveled at the doors! Pay or punch through!"`,
      stakes: (c) => `GH₵${c.dirtyFee.toLocaleString()} toll cut, convoy safety & respect`,
    },
    {
      id: "bridge_pincer",
      title: (c) => `BRIDGE PINCER IN ${c.loc.toUpperCase()}`,
      desc: (c) => `${c.rival} blocked both ends of the ${c.loc} lane with flatbed trucks and demanded a steep safe-passage cut to drop the ramp.`,
      chatter: (c) => `Escort: "We can toss smoke down the alley, pay the gate, or come out firing!"`,
      stakes: (c) => `Passage bribe (GH₵${c.dirtyFee.toLocaleString()}) or shootout`,
    },
    {
      id: "checkpoint_trap",
      title: (c) => `AMBUSH TRAP: ${c.rival.toUpperCase()}`,
      desc: (c) => `Lookouts spotted ${c.boss}'s men springing a lane trap with nailed boards along ${c.loc} just as your van rolled into view.`,
      chatter: (c) => `Spotter: "Front tires are clear for now — pick a move before they close the gap!"`,
      stakes: (c) => `Convoy cash, vehicle risk & street pride`,
    },
  ],
};

export const RIVAL_EVENT_LABELS: Record<string, string> = {
  hustle_attack: "Attack on your hustle",
  turf_raid: "Turf raid",
  robbery: "Robbery",
  sabotage: "Sabotage",
  threat: "Threat",
  poach: "Crew poaching",
  supply_hijack: "Supply hijack",
  informant_leak: "Informant leak",
  turf_ceasefire: "Truce envoy",
  mole_offer: "Double-agent tip",
};

export function buildRivalEventChoices(ev: any): RivalEventChoiceDef[] {
  const dirtyFee = Number(ev.fee_dirty || ev.ransom_dirty || ev.bribe_cost || 2500);
  const cleanFee = Number(ev.fee_clean || ev.ransom_clean || ev.bribe_clean_cost || 1200);
  const loot = Number(ev.loot_reward || ev.intervene_loot || ev.ambush_loot || ev.rescue_loot || 3500);
  const repairCost = Number(ev.repair_cost || cleanFee);
  const scav = Number(ev.scavenge_loot || Math.round(loot * 0.58));

  switch (ev.type) {
    case "rival_war":
      return [
        { id: "intervene", title: "Back Rival", hint: `~GH₵${loot.toLocaleString()} war chest · Ally ${ev.rival1_name || "faction"}`, badge: "Fight", tone: "action", icon: "swords" },
        { id: "scavenge", title: "Scavenge Drop", hint: `+GH₵${scav.toLocaleString()} dirty · +${ev.heat_delta || 10} Heat`, badge: "Loot", icon: "crosshair" },
        { id: "observe", title: "Hold Perimeter", hint: "Safe play · +Respect", badge: "Watch", icon: "eye" },
        { id: "ignore", title: "Stand Down", hint: "Free · Lose street respect", badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "kidnap":
      return [
        { id: "rescue_raid", title: "Rescue Raid", hint: `Free · +GH₵${Number(ev.rescue_loot || loot).toLocaleString()} if won`, badge: "Raid", tone: "action", icon: "crosshair" },
        { id: "pay_ransom_dirty", title: "Cash Ransom", hint: `Free ${ev.crew_name || "operative"} immediately`, badge: "Pay", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "pay_ransom_clean", title: "Broker Tribute", hint: "Clean underworld release", badge: "Clean", costCurrency: "clean", costAmount: cleanFee, icon: "handshake" },
        { id: "snitch", title: "SWAT Tip", hint: "−10 Heat · +15 Rival grudge", badge: "Tip", icon: "siren" },
        { id: "ignore", title: "Take the Hit", hint: "Operative injured · −Respect", badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "ambush":
      return [
        { id: "fight_back", title: "Return Fire", hint: `Free · Break blockade (~GH₵${Number(ev.ambush_loot || loot).toLocaleString()})`, badge: "Fight", tone: "action", icon: "crosshair" },
        { id: "bribe", title: "Bribe Patrol", hint: "Pay off street gunmen", badge: "Pay", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "bribe_clean", title: "Fixer Passage", hint: "Clean channel clearance", badge: "Clean", costCurrency: "clean", costAmount: cleanFee, icon: "handshake" },
        { id: "evade", title: "Smoke Evade", hint: "Free · Slip down side alleys", badge: "Evade", icon: "wind" },
        { id: "ignore", title: "Surrender", hint: "Lose convoy cut & respect", badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "sabotage":
      return [
        { id: "repair", title: "Emergency Repair", hint: "Fix & restore +15% condition now", badge: "Fix", costCurrency: "clean", costAmount: repairCost, icon: "wrench" },
        { id: "attack", title: "Hunt Saboteurs", hint: `Strike back (~GH₵${loot.toLocaleString()} loot)`, badge: "Attack", tone: "action", icon: "swords" },
        { id: "payoff_dirty", title: "Hush Watchman", hint: "Settle quietly · −Grudge", badge: "Pay", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "snitch", title: "Tip Police", hint: "−10 Heat · +15 Rival grudge", badge: "Tip", icon: "siren" },
        { id: "ignore", title: "Leave Broken", hint: `−${ev.cond_loss || 30}% condition`, badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "poach":
      return [
        { id: "retain", title: "Retention Bonus", hint: `Boost ${ev.crew_name || "crew"} morale +18`, badge: "Keep", costCurrency: "clean", costAmount: cleanFee, icon: "userplus" },
        { id: "attack", title: "Warn Off Scouts", hint: `Drive them out (~GH₵${loot.toLocaleString()})`, badge: "Attack", tone: "action", icon: "swords" },
        { id: "payoff_dirty", title: "Buy Silence", hint: "Cool the pitch · −Grudge", badge: "Pay", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "snitch", title: "Tip Police", hint: "−10 Heat · +15 Rival grudge", badge: "Tip", icon: "siren" },
        { id: "ignore", title: "Do Nothing", hint: "Loyalty holds, morale drops", badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "supply_hijack":
      return [
        { id: "attack", title: "Intercept Load", hint: `Take cargo back (~GH₵${loot.toLocaleString()})`, badge: "Raid", tone: "action", icon: "crosshair" },
        { id: "payoff_dirty", title: "Pay Toll Cut", hint: "Clear the road fast", badge: "Pay", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "payoff_clean", title: "Customs Fixer", hint: "Clean paperwork release · −Grudge", badge: "Clean", costCurrency: "clean", costAmount: cleanFee, icon: "handshake" },
        { id: "evade", title: "Reroute Van", hint: "65% clean slip, 35% heat/loss", badge: "Evade", icon: "wind" },
        { id: "ignore", title: "Surrender Load", hint: "Lose cargo cut & respect", badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "informant_leak":
      return [
        { id: "payoff_dirty", title: "Hush Money", hint: "Silence the tip · No heat spike", badge: "Pay", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "payoff_clean", title: "Buy Witness", hint: "Heat −12 & Grudge −10", badge: "Clean", costCurrency: "clean", costAmount: cleanFee, icon: "shield" },
        { id: "attack", title: "Flush the Rat", hint: "High risk · Drop heat & gain respect", badge: "Hunt", tone: "action", icon: "swords" },
        { id: "ignore", title: "Lay Low", hint: `Police Heat +${ev.heat_delta || 12}%`, badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "turf_ceasefire":
      return [
        { id: "truce", title: "Sign 24h Truce", hint: "Grudge −22 · Heat −8 · Respect up", badge: "Truce", costCurrency: "clean", costAmount: cleanFee, icon: "handshake" },
        { id: "ambush_envoy", title: "Double-Cross", hint: `+GH₵${loot.toLocaleString()} dirty · Big grudge +25`, badge: "Trap", tone: "action", icon: "swords" },
        { id: "attack", title: "Demand Tribute", hint: "Power check for dirty cash", badge: "Press", icon: "crosshair" },
        { id: "ignore", title: "Walk Away", hint: "No deal · Slight respect dip", badge: "Pass", tone: "danger", icon: "ban" },
      ];
    case "mole_offer":
      return [
        { id: "fund_mole", title: "Fund the Mole", hint: `72% score ~GH₵${loot.toLocaleString()} dirty`, badge: "Fund", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "payoff_clean", title: "Clean Wiretap", hint: "Heat −10 · Grudge −12 · Respect+", badge: "Intel", costCurrency: "clean", costAmount: cleanFee, icon: "eye" },
        { id: "attack", title: "Flip & Expose", hint: "Risky showdown for street pride", badge: "Press", tone: "action", icon: "swords" },
        { id: "ignore", title: "Burn Contact", hint: "Walk away cleanly", badge: "Pass", icon: "ban" },
      ];
    default:
      return [
        { id: "attack", title: "Strike Back", hint: `Free · ~GH₵${loot.toLocaleString()} loot (risk injury)`, badge: "Attack", tone: "action", icon: "swords" },
        { id: "payoff_dirty", title: "Pay Off Dirty", hint: `Settle & −${ev.grudge_delta || 10} grudge`, badge: "Pay", costCurrency: "dirty", costAmount: dirtyFee, icon: "coins" },
        { id: "payoff_clean", title: "Clean Settlement", hint: "Broker peace · −15 grudge", badge: "Clean", costCurrency: "clean", costAmount: cleanFee, icon: "handshake" },
        { id: "snitch", title: "Tip Police", hint: "−10 Heat · +15 Rival grudge", badge: "Tip", icon: "siren" },
        { id: "ignore", title: "Take the Hit", hint: "Accept street loss", badge: "Pass", tone: "danger", icon: "ban" },
      ];
  }
}
