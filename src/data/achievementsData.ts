export type AchievementTier = "bronze" | "silver" | "gold" | "legendary";
export type AchievementCategory = "empire" | "combat" | "crew" | "prestige";
export interface AchievementBadge {
  id: string;
  badge_name: string;
  tier: AchievementTier;
  category: AchievementCategory;
  earned_at: number;
}
export interface AchievementDef {
  id: string;
  name: string;
  badge_name?: string;
  desc: string;
  category: AchievementCategory;
  tier: AchievementTier;
  target: number;
  unit?: "cedi" | "count";
  reward_clean: number;
  reward_ap: number;
  reward_season: number;
  reward_xp: number;
  getValue: (p: any, d?: any) => number;
}
export function getAchievementBadgeName(ach: Pick<AchievementDef, "name" | "badge_name">): string {
  return ach.badge_name || `${ach.name} Badge`;
}
export interface RankingDivision {
  id: string;
  name: string;
  minPoints: number;
  maxPoints: number;
  badgeColor: string;
  borderColor: string;
  bgColor: string;
  perkDesc: string;
  dailyBonusClean: number;
}
export interface SeasonMilestone {
  id: string;
  points: number;
  title: string;
  reward_clean: number;
  reward_ap: number;
  reward_xp: number;
}
export const RANKING_DIVISIONS: RankingDivision[] = [
  {
    id: "street_runner",
    name: "Division VI · Street Runner",
    minPoints: 0,
    maxPoints: 999,
    badgeColor: "text-zinc-300",
    borderColor: "border-zinc-700",
    bgColor: "bg-zinc-900/80",
    perkDesc: "Entry Underworld Bracket · Qualify for District Clash",
    dailyBonusClean: 1000,
  },
  {
    id: "block_captain",
    name: "Division V · Block Captain",
    minPoints: 1000,
    maxPoints: 2999,
    badgeColor: "text-emerald-300",
    borderColor: "border-emerald-600/60",
    bgColor: "bg-emerald-950/30",
    perkDesc: "Block Contender · +15% Ranked Clash Bounties",
    dailyBonusClean: 3500,
  },
  {
    id: "district_enforcer",
    name: "Division IV · District Enforcer",
    minPoints: 3000,
    maxPoints: 6999,
    badgeColor: "text-sky-300",
    borderColor: "border-sky-500/60",
    bgColor: "bg-sky-950/30",
    perkDesc: "Regional Heavyweight · +30% Ranked Clash Bounties",
    dailyBonusClean: 8000,
  },
  {
    id: "underboss_elite",
    name: "Division III · Underboss Elite",
    minPoints: 7000,
    maxPoints: 14999,
    badgeColor: "text-violet-300",
    borderColor: "border-violet-500/60",
    bgColor: "bg-violet-950/30",
    perkDesc: "Accra Underboss · +50% Ranked Clash Bounties",
    dailyBonusClean: 18000,
  },
  {
    id: "high_council",
    name: "Division II · Accra High Council",
    minPoints: 15000,
    maxPoints: 29999,
    badgeColor: "text-amber-300",
    borderColor: "border-amber-500/70",
    bgColor: "bg-amber-950/30",
    perkDesc: "Syndicate Council Seat · +75% Ranked Clash Bounties",
    dailyBonusClean: 40000,
  },
  {
    id: "supreme_kingpin",
    name: "Division I · Supreme Kingpin",
    minPoints: 30000,
    maxPoints: 999_999_999_999_999,
    badgeColor: "text-gold",
    borderColor: "border-gold",
    bgColor: "bg-gold/15",
    perkDesc: "Apex Sovereign of Accra · +100% Ranked Clash Bounties",
    dailyBonusClean: 100000,
  },
];
export const SEASON_MILESTONES: SeasonMilestone[] = [
  { id: "ms_500", points: 500, title: "Street Contender", reward_clean: 5000, reward_ap: 1, reward_xp: 50 },
  { id: "ms_1500", points: 1500, title: "Block Enforcer", reward_clean: 15000, reward_ap: 1, reward_xp: 100 },
  { id: "ms_3500", points: 3500, title: "District Challenger", reward_clean: 35000, reward_ap: 2, reward_xp: 200 },
  { id: "ms_7500", points: 7500, title: "Underboss Ascendant", reward_clean: 75000, reward_ap: 2, reward_xp: 350 },
  { id: "ms_15000", points: 15000, title: "High Council Seat", reward_clean: 175000, reward_ap: 3, reward_xp: 600 },
  { id: "ms_30000", points: 30000, title: "Sovereign of Accra", reward_clean: 450000, reward_ap: 5, reward_xp: 1200 },
];
export function getDivisionForPoints(pts: number): RankingDivision {
  const p = Math.max(0, Number(pts) || 0);
  for (let i = RANKING_DIVISIONS.length - 1; i >= 0; i--) {if (p >= RANKING_DIVISIONS[i].minPoints) return RANKING_DIVISIONS[i];}
  return RANKING_DIVISIONS[0];
}
export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  {
    id: "ach_first_hustle",
    name: "Corner Peddler",
    desc: "Establish at least 1 active street hustle on your land plots.",
    category: "empire",
    tier: "bronze",
    target: 1,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 100,
    reward_xp: 40,
    getValue: (p) => (p?.player_plots || []).filter((pl: any) => pl.isUnlocked && pl.hustleID).length,
  },
  {
    id: "ach_land_baron_4",
    name: "District Landholder",
    desc: "Operate 4 active street hustles across unlocked land plots.",
    category: "empire",
    tier: "silver",
    target: 4,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 250,
    reward_xp: 80,
    getValue: (p) => (p?.player_plots || []).filter((pl: any) => pl.isUnlocked && pl.hustleID).length,
  },
  {
    id: "ach_land_mogul_8",
    name: "Accra Land Mogul",
    desc: "Fill all 8 land plots with thriving street hustles.",
    category: "empire",
    tier: "gold",
    target: 8,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 600,
    reward_xp: 200,
    getValue: (p) => (p?.player_plots || []).filter((pl: any) => pl.isUnlocked && pl.hustleID).length,
  },
  {
    id: "ach_clean_washer",
    name: "Clean Hands",
    desc: "Acquire at least 2 Commercial Fronts to launder dirty street cash.",
    category: "empire",
    tier: "bronze",
    target: 2,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 150,
    reward_xp: 60,
    getValue: (p) => Object.values(p?.fronts || {}).filter((v: any) => Number(v) > 0).length,
  },
  {
    id: "ach_front_syndicate",
    name: "Corporate Cartel",
    desc: "Control 5 or more Commercial Front businesses.",
    category: "empire",
    tier: "gold",
    target: 5,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 500,
    reward_xp: 180,
    getValue: (p) => Object.values(p?.fronts || {}).filter((v: any) => Number(v) > 0).length,
  },
  {
    id: "ach_lifetime_100k",
    name: "Six-Figure Hustler",
    desc: "Accumulate GH₵100,000 in lifetime syndicate earnings.",
    category: "empire",
    tier: "bronze",
    target: 100000,
    unit: "cedi",
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 200,
    reward_xp: 75,
    getValue: (p) => Number(p?.lifetime || 0),
  },
  {
    id: "ach_lifetime_1m",
    name: "Cedi Millionaire",
    desc: "Surpass GH₵1,000,000 in lifetime syndicate earnings.",
    category: "empire",
    tier: "silver",
    target: 1000000,
    unit: "cedi",
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 450,
    reward_xp: 150,
    getValue: (p) => Number(p?.lifetime || 0),
  },
  {
    id: "ach_lifetime_25m",
    name: "Golden Coast Tycoon",
    desc: "Surpass GH₵25,000,000 in lifetime syndicate earnings.",
    category: "empire",
    tier: "legendary",
    target: 25000000,
    unit: "cedi",
    reward_clean: 0,
    reward_ap: 4,
    reward_season: 1500,
    reward_xp: 500,
    getValue: (p) => Number(p?.lifetime || 0),
  },
  {
    id: "ach_power_150",
    name: "Armed & Dangerous",
    desc: "Reach 150 total Syndicate Attack Power.",
    category: "combat",
    tier: "bronze",
    target: 150,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 150,
    reward_xp: 50,
    getValue: (p, d) => Number(d?.power || p?.power || 0),
  },
  {
    id: "ach_power_500",
    name: "Heavy Firepower",
    desc: "Reach 500 total Syndicate Attack Power.",
    category: "combat",
    tier: "silver",
    target: 500,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 400,
    reward_xp: 120,
    getValue: (p, d) => Number(d?.power || p?.power || 0),
  },
  {
    id: "ach_power_1500",
    name: "Supreme Warlord",
    desc: "Reach 1,500 total Syndicate Attack Power.",
    category: "combat",
    tier: "legendary",
    target: 1500,
    reward_clean: 0,
    reward_ap: 3,
    reward_season: 1000,
    reward_xp: 350,
    getValue: (p, d) => Number(d?.power || p?.power || 0),
  },
  {
    id: "ach_area_don_1",
    name: "Kingpin Slayer",
    desc: "Defeat an Area Don in a street clash.",
    category: "combat",
    tier: "silver",
    target: 1,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 300,
    reward_xp: 100,
    getValue: (p) => Number(p?.area_don_defeated_count || 0),
  },
  {
    id: "ach_area_don_5",
    name: "Scourge of the Dons",
    desc: "Defeat 5 Area Dons across Accra districts.",
    category: "combat",
    tier: "gold",
    target: 5,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 750,
    reward_xp: 250,
    getValue: (p) => Number(p?.area_don_defeated_count || 0),
  },
  {
    id: "ach_ranked_clash_3",
    name: "Ranked Gladiator",
    desc: "Win 3 Competitive Ranked Turf Clashes on the Leaderboard.",
    category: "combat",
    tier: "silver",
    target: 3,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 350,
    reward_xp: 110,
    getValue: (p) => Number(p?.ranked_wins || 0),
  },
  {
    id: "ach_crew_4",
    name: "Inner Circle",
    desc: "Recruit a squad of at least 4 permanent crew members.",
    category: "crew",
    tier: "bronze",
    target: 4,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 150,
    reward_xp: 50,
    getValue: (p) => (p?.crew || []).filter((c: any) => !c.merc).length,
  },
  {
    id: "ach_crew_8",
    name: "Full Battalion",
    desc: "Command 8 or more permanent crew members in your syndicate.",
    category: "crew",
    tier: "gold",
    target: 8,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 500,
    reward_xp: 160,
    getValue: (p) => (p?.crew || []).filter((c: any) => !c.merc).length,
  },
  {
    id: "ach_auto_managers_3",
    name: "Hands-Off Executive",
    desc: "Station crew managers on at least 3 street hustle plots for auto-collection.",
    category: "crew",
    tier: "silver",
    target: 3,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 300,
    reward_xp: 100,
    getValue: (p) => Object.values(p?.plot_hustle_managers || {}).filter((arr: any) => Array.isArray(arr) && arr.length > 0).length,
  },
  {
    id: "ach_gear_collector_5",
    name: "Tactical Quartermaster",
    desc: "Own at least 5 weapons or boutique design wear pieces in your inventory.",
    category: "crew",
    tier: "bronze",
    target: 5,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 200,
    reward_xp: 60,
    getValue: (p) => (p?.gear || []).length,
  },
  {
    id: "ach_gear_collector_15",
    name: "Haute Couture & Heavy Metal",
    desc: "Own 15 or more weapons and designer outfits in your inventory.",
    category: "crew",
    tier: "gold",
    target: 15,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 600,
    reward_xp: 200,
    getValue: (p) => (p?.gear || []).length,
  },
  {
    id: "ach_level_10",
    name: "Rising Boss",
    desc: "Reach Boss Level 10.",
    category: "prestige",
    tier: "bronze",
    target: 10,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 250,
    reward_xp: 80,
    getValue: (p) => Number(p?.level || 1),
  },
  {
    id: "ach_level_25",
    name: "Underworld Veteran",
    desc: "Reach Boss Level 25.",
    category: "prestige",
    tier: "silver",
    target: 25,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 500,
    reward_xp: 175,
    getValue: (p) => Number(p?.level || 1),
  },
  {
    id: "ach_level_50",
    name: "Immortal Don",
    desc: "Reach Boss Level 50.",
    category: "prestige",
    tier: "legendary",
    target: 50,
    reward_clean: 0,
    reward_ap: 4,
    reward_season: 1200,
    reward_xp: 450,
    getValue: (p) => Number(p?.level || 1),
  },
  {
    id: "ach_facilities_2",
    name: "Fortified Compound",
    desc: "Construct 2 or more Syndicate Facilities at your Mansion.",
    category: "prestige",
    tier: "silver",
    target: 2,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 350,
    reward_xp: 120,
    getValue: (p) => Math.max((p?.installed_facilities || []).length, Object.values(p?.facilities || {}).filter((v: any) => Number(v) > 0).length),
  },
  {
    id: "ach_season_5000",
    name: "Season Contender",
    desc: "Earn 5,000 Season Points in the monthly city control race.",
    category: "prestige",
    tier: "gold",
    target: 5000,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 500,
    reward_xp: 220,
    getValue: (p) => Number(p?.season?.points || 0),
  },
  {
    id: "ach_story_mines_oath",
    name: "Blood Oath of Block C",
    desc: "Seal your first Mines Quarters brotherhood decision with your ride-or-die Kojo 'Sparks' Mensah.",
    category: "prestige",
    tier: "bronze",
    target: 1,
    reward_clean: 0,
    reward_ap: 1,
    reward_season: 200,
    reward_xp: 75,
    getValue: (p) => Number(p?.story_decisions_count || (p?.story_special_achievements || []).length || 0),
  },
  {
    id: "ach_story_street_code",
    name: "No Size on the Tar",
    desc: "Shape your character through 5 dramatic Obuasi story decisions affecting Heat and Rivals.",
    category: "prestige",
    tier: "silver",
    target: 5,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 400,
    reward_xp: 150,
    getValue: (p) => Number(p?.story_decisions_count || 0),
  },
  {
    id: "ach_story_kojo_shield",
    name: "My Brother's Keeper",
    desc: "Make 3 story decisions that protect or empower Kojo 'Sparks' against cartel crossfire.",
    category: "crew",
    tier: "gold",
    target: 3,
    reward_clean: 0,
    reward_ap: 2,
    reward_season: 550,
    reward_xp: 220,
    getValue: (p) => Number(p?.kojo_protected_count || 0),
  },
  {
    id: "ach_story_cartel_defiance",
    name: "Triple Cartel Breaker",
    desc: "Make 10 high-stakes story decisions standing up to Corporate, Political, and Chieftaincy greed.",
    category: "combat",
    tier: "gold",
    target: 10,
    reward_clean: 0,
    reward_ap: 3,
    reward_season: 800,
    reward_xp: 300,
    getValue: (p) => Number(p?.story_decisions_count || 0),
  },
  {
    id: "ach_story_peoples_champion",
    name: "Abusua & Street Crown",
    desc: "Champion Tutuka and the Mines Quarters across 15 story decisions.",
    category: "empire",
    tier: "gold",
    target: 15,
    reward_clean: 0,
    reward_ap: 3,
    reward_season: 1100,
    reward_xp: 400,
    getValue: (p) => Number(p?.story_decisions_count || 0),
  },
  {
    id: "ach_story_ride_or_die_crown",
    name: "From Mines Quarters to the Top",
    desc: "Complete all 20 story decisions and decide Kojo 'Sparks' Mensah's ultimate fate at the top of Obuasi.",
    category: "prestige",
    tier: "legendary",
    target: 20,
    reward_clean: 0,
    reward_ap: 5,
    reward_season: 2000,
    reward_xp: 800,
    getValue: (p) => Number(p?.story_decisions_count || 0),
  },
];
export function evaluateAchievements(p: any, d?: any) {
  const claimedSet = new Set<string>(p?.achievements_claimed || []);
  const badgeMap = new Map<string, AchievementBadge>(
    (Array.isArray(p?.achievement_badges) ? p.achievement_badges : [])
      .filter((b: any) => b?.id)
      .map((b: AchievementBadge) => [b.id, b])
  );
  const items = ACHIEVEMENTS_CATALOG.map((ach) => {
    const current = Math.max(0, Math.floor(ach.getValue(p, d) || 0));
    const unlocked = current >= ach.target;
    const claimed = claimedSet.has(ach.id);
    const pct = Math.min(100, Math.round((current / Math.max(1, ach.target)) * 100));
    const badgeName = getAchievementBadgeName(ach);
    const earnedBadge = badgeMap.get(ach.id) || null;
    return {
      ...ach,
      title: ach.name,
      badgeName,
      badgeTier: ach.tier,
      earnedBadge,
      rewardCash: 0,
      rewardSp: ach.reward_ap,
      rewardPts: ach.reward_season,
      isMoney: ach.unit === "cedi",
      current,
      unlocked,
      claimed,
      claimable: unlocked && !claimed,
      pct,
    };
  });
  const claimableCount = items.filter((i) => i.claimable).length;
  const unlockedCount = items.filter((i) => i.unlocked).length;
  const claimedCount = items.filter((i) => i.claimed).length;
  const earnedBadgesCount = items.filter((i) => i.claimed || Boolean(i.earnedBadge)).length;
  return { items, claimableCount, unlockedCount, claimedCount, earnedBadgesCount, total: items.length };
}
