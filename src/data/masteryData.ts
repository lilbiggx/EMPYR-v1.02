export const MASTERY_CATEGORIES = [
  {id: "heist", name: "Heist Maestro", desc: "Complete successful heists and bank raids across the city.", icon: "Crosshair", color: "text-rose-400", border: "border-rose-500/50", bg: "bg-rose-950/25",},
  {id: "launder", name: "Syndicate Banker", desc: "Launder dirty cash through fronts and legitimate front businesses.", icon: "Coins", color: "text-emerald-400", border: "border-emerald-500/50", bg: "bg-emerald-950/25",},
  {id: "crew", name: "Warlord & Commander", desc: "Recruit, train and command elite syndicate operatives.", icon: "Users", color: "text-gold", border: "border-gold/50", bg: "bg-amber-950/25",},
  {id: "territory", name: "Territory Overlord", desc: "Claim land plots, build hustles and establish empyr fronts.", icon: "Building2", color: "text-sky-400", border: "border-sky-500/50", bg: "bg-sky-950/25",},
];
export const MASTERY_TIERS = {
  heist: [
    { tier: 1, req: 3, title: "Street Burglar", bonusDesc: "+3% Heist Payout", bonus: { heist_mult: 0.03 }, rewardDirty: 15000, rewardSp: 1 },
    { tier: 2, req: 12, title: "Heist Captain", bonusDesc: "+6% Heist Payout", bonus: { heist_mult: 0.06 }, rewardDirty: 75000, rewardSp: 2 },
    { tier: 3, req: 30, title: "Vault Raider", bonusDesc: "+10% Heist Payout", bonus: { heist_mult: 0.10 }, rewardDirty: 300000, rewardSp: 4 },
    { tier: 4, req: 75, title: "Syndicate Mastermind", bonusDesc: "+15% Heist Payout", bonus: { heist_mult: 0.15 }, rewardDirty: 1200000, rewardSp: 7 },
    { tier: 5, req: 150, title: "Legendary Phantom", bonusDesc: "+25% Heist Payout", bonus: { heist_mult: 0.25 }, rewardDirty: 5000000, rewardSp: 12 },
  ],
  launder: [
    { tier: 1, req: 100000, title: "Street Launderer", bonusDesc: "+2% Laundering Efficiency", bonus: { launder_eff: 0.02 }, rewardDirty: 10000, rewardSp: 1 },
    { tier: 2, req: 1000000, title: "Clean Cashier", bonusDesc: "+5% Laundering Efficiency", bonus: { launder_eff: 0.05 }, rewardDirty: 50000, rewardSp: 2 },
    { tier: 3, req: 10000000, title: "Syndicate Banker", bonusDesc: "+8% Laundering Efficiency", bonus: { launder_eff: 0.08 }, rewardDirty: 250000, rewardSp: 4 },
    { tier: 4, req: 100000000, title: "Offshore Tycoon", bonusDesc: "+12% Laundering Efficiency", bonus: { launder_eff: 0.12 }, rewardDirty: 1000000, rewardSp: 7 },
    { tier: 5, req: 1000000000, title: "Sovereign Kingpin", bonusDesc: "+20% Laundering Efficiency", bonus: { launder_eff: 0.20 }, rewardDirty: 4500000, rewardSp: 12 },
  ],
  crew: [
    { tier: 1, req: 2, title: "Gang Recruiter", bonusDesc: "-5% Crew Daily Wage", bonus: { crew_wage: -0.05 }, rewardDirty: 12000, rewardSp: 1 },
    { tier: 2, req: 6, title: "Enforcer Chief", bonusDesc: "-10% Crew Daily Wage", bonus: { crew_wage: -0.10 }, rewardDirty: 60000, rewardSp: 2 },
    { tier: 3, req: 12, title: "Warlord", bonusDesc: "-15% Crew Daily Wage", bonus: { crew_wage: -0.15 }, rewardDirty: 220000, rewardSp: 4 },
    { tier: 4, req: 24, title: "Armada Commander", bonusDesc: "-20% Crew Daily Wage", bonus: { crew_wage: -0.20 }, rewardDirty: 900000, rewardSp: 7 },
    { tier: 5, req: 40, title: "Supreme Dictator", bonusDesc: "-30% Crew Daily Wage", bonus: { crew_wage: -0.30 }, rewardDirty: 3800000, rewardSp: 12 },
  ],
  territory: [
    { tier: 1, req: 2, title: "Block Boss", bonusDesc: "+5% Passive Hustle Income", bonus: { passive_income: 0.05 }, rewardDirty: 20000, rewardSp: 1 },
    { tier: 2, req: 6, title: "District Overlord", bonusDesc: "+10% Passive Hustle Income", bonus: { passive_income: 0.10 }, rewardDirty: 90000, rewardSp: 2 },
    { tier: 3, req: 12, title: "City Baron", bonusDesc: "+16% Passive Hustle Income", bonus: { passive_income: 0.16 }, rewardDirty: 350000, rewardSp: 4 },
    { tier: 4, req: 20, title: "Syndicate Sovereign", bonusDesc: "+22% Passive Hustle Income", bonus: { passive_income: 0.22 }, rewardDirty: 1400000, rewardSp: 7 },
    { tier: 5, req: 28, title: "Emperor of Accra", bonusDesc: "+35% Passive Hustle Income", bonus: { passive_income: 0.35 }, rewardDirty: 6000000, rewardSp: 12 },
  ],
};
