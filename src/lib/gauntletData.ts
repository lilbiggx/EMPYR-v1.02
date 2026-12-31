export const GAUNTLET_COOLDOWN_MS = 8 * 3600 * 1000;

export interface GauntletWeapon {
  id: string;
  name: string;
  power: number;
  evasion: number;
  lootMult: number;
}

export interface GauntletRelic {
  id: string;
  name: string;
  desc: string;
  effect: {
    powerBonus?: number;
    evasionBonus?: number;
    lootMult?: number;
    healOnWin?: number;
  };
}

export interface GauntletNode {
  id: string;
  act: number;
  col: number;
  type: "skirmish" | "event" | "stash" | "safehouse" | "boss";
  title: string;
  reward: number;
  resolved: boolean;
}

export interface GauntletActMap {
  act: number;
  name: string;
  nodes: GauntletNode[];
}

export const ACT_NAMES: ReadonlyArray<{ act: number; name: string }> = [
  { act: 1, name: "Makola Midnight Alley" },
  { act: 2, name: "Tema Harbour Smuggler Docks" },
  { act: 3, name: "Obuasi Shaft Vault Citadel" },
];

export const GAUNTLET_WEAPONS: ReadonlyArray<GauntletWeapon> = [
  { id: "gold_ak", name: "Gold-Plated AK", power: 24, evasion: 0.05, lootMult: 0.15 },
  { id: "silent_mac", name: "Suppressed MAC-10", power: 18, evasion: 0.18, lootMult: 0.1 },
  { id: "cutlass_king", name: "Ashanti Cutlass", power: 22, evasion: 0.12, lootMult: 0.22 },
];

export const GAUNTLET_RELICS: ReadonlyArray<GauntletRelic> = [
  {
    id: "tro_tro_getaway",
    name: "Trotro Escape Pass",
    desc: "+15% Evasion & +10 Power",
    effect: { powerBonus: 10, evasionBonus: 0.15 },
  },
  {
    id: "susu_ledger",
    name: "Golden Susu Ledger",
    desc: "+30% Run Loot",
    effect: { lootMult: 0.3 },
  },
  {
    id: "jollof_flask",
    name: "Spiced Jollof Flask",
    desc: "Heal +12 HP on combat win",
    effect: { healOnWin: 12, powerBonus: 6 },
  },
  {
    id: "kente_vest",
    name: "Kevlar Kente Vest",
    desc: "+25 Power & +8% Evasion",
    effect: { powerBonus: 25, evasionBonus: 0.08 },
  },
];

export function getDailySeed(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `daily_${y}${m}${day}`;
}

export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let s = h || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateGauntletMap(runSeed: string): GauntletActMap[] {
  const rng = createSeededRng(runSeed);
  const midTypes: Array<GauntletNode["type"]> = ["skirmish", "event", "stash", "safehouse"];
  const titles: Record<GauntletNode["type"], string[]> = {
    skirmish: ["Street Checkpoint", "Rival Roadblock", "Dockside Ambush"],
    event: ["Midnight Shakedown", "Wiretap Exchange", "Contraband Drop"],
    stash: ["Hidden Susu Vault", "Smuggler Crate", "Bullion Cache"],
    safehouse: ["Back-Alley Safehouse", "Chopbar Hideout", "Quiet Compound"],
    boss: ["Makola Enforcer Boss", "Harbour Cartel Captain", "Vault Citadel Don"],
  };

  return ACT_NAMES.map(({ act, name }) => {
    const nodes: GauntletNode[] = [];
    for (let col = 0; col < 5; col++) {
      const type: GauntletNode["type"] =
        col === 0 ? "skirmish" : col === 4 ? "boss" : midTypes[Math.floor(rng() * midTypes.length)];
      const pool = titles[type];
      const title = type === "boss" ? pool[act - 1] || pool[0] : pool[Math.floor(rng() * pool.length)];
      const reward = Math.round((8000 + act * 6500 + col * 2500) * (type === "boss" ? 1.8 : 1));
      nodes.push({
        id: `a${act}_n${col}`,
        act,
        col,
        type,
        title,
        reward,
        resolved: false,
      });
    }
    return { act, name, nodes };
  });
}
