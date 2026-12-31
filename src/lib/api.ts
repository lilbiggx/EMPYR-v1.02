import { useGame, gameClock } from "../store/game";
import { DISTRICTS } from "../data/gameData";
import { EMPIRE_33_TURFS } from "../components/three/ObuasiMapData";
import { genCrew, moveCash, calcDerived, calcPower, calcDefence } from "../engine/gameEngine";
import {buildCompetitiveLeaderboard, getSimulatedDistrictTurfLeaders,} from "../engine/simulatedRanking";
export const API = "/api";
function seededRandom(seed: number): number {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function getLocalPvPOpponents(playerPower: number) {
  const minPow = Math.max(10, Math.floor(playerPower * 0.85));
  const maxPow = Math.max(minPow, Math.floor(playerPower * 1.15));
  const day = Math.floor(gameClock() / 86400);
  const names = ["Bantama Waleed", "Kpakpa Red", "Iron Kwame", "Mama Gold", "Ghost Fiifi", "Blade Selasi"];
  return names.map((name, i) => {
    const base = Math.floor(playerPower) * 104729 + day * 7919 + i * 31;
    return {
      user_id: `pvp_opp_${i}`,
      name,
      district: DISTRICTS[i % DISTRICTS.length].id,
      power: Math.floor(minPow + seededRandom(base) * (maxPow - minPow)),
      bounty: Math.floor(5000 + seededRandom(base + 1) * 20000),
      level: Math.max(1, Math.floor(playerPower / 8)),
    };
  });
}
function clonePlayer(): any | null {const cur = useGame.getState().player; return cur ? JSON.parse(JSON.stringify(cur)) : null;}
function commitPlayer(p: any, now: number) {useGame.setState({ player: p, derived: calcDerived(p, now) }); useGame.getState().save();}
let localMarketListings = [
  (() => { const c = genCrew("hacker", 4); c.name = "Kofi Wire"; (c as any).owner_name = "Tema Syndicate"; return { id: "m_merc_1", crew: c, price: 1500, hours: 4 }; })(),
  (() => { const c = genCrew("driver", 5); c.name = "Selasi Speed"; (c as any).owner_name = "Osu Boys"; return { id: "m_merc_2", crew: c, price: 2200, hours: 6 }; })(),
  (() => { const c = genCrew("enforcer", 6); c.name = "Big Hammer"; (c as any).owner_name = "Nima Cartel"; return { id: "m_merc_3", crew: c, price: 3400, hours: 8 }; })(),
  (() => { const c = genCrew("infiltrator", 5); c.name = "Shadow Akua"; (c as any).owner_name = "Cantonments Shadow"; return { id: "m_merc_4", crew: c, price: 2800, hours: 4 }; })(),
];
export const api = {
  get: async (url: string, config?: any) => {
    const game = useGame.getState();
    if (url === "/config") {return { data: game.config };}
    if (url === "/state") {return {data: {player: game.player, derived: game.derived, news: game.news, server_time: Date.now() / 1000, welcome: null,},};}
    if (url.includes("/market")) {
      const p = game.player;
      const myListings = (p?.rentals || []).map((r) => ({
        id: r.id,
        crew_id: r.crew_id,
        crew: { name: r.crew_name, arch: r.arch, lvl: r.lvl, owner_name: p?.name || "You" },
        price: r.price,
        hours: r.hours,
        status: r.status,
        end: r.end,
      }));
      return {data: {listings: localMarketListings, mine: myListings,},};
    }
    if (url.includes("/season")) {
      const p = game.player;
      const nowMs = gameClock() * 1000;
      const d0 = new Date(nowMs);
      const seasonId = d0.toISOString().slice(0, 7);
      const ends = Math.floor(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 1) / 1000);
      const hourPulse = Math.floor(nowMs / (1800 * 1000)) % 16;
      const myPts = Number(p?.season?.points || 0);
      const myPow = p ? calcPower(p) : Number(game.derived?.power || 50);
      const districtBosses = getSimulatedDistrictTurfLeaders(nowMs);
      const bossFallbackPool = [
        "Bantama Waleed", "Blade Selasi", "Kpakpa Red", "Mama Gold",
        "Iron Kwame", "Ghost Fiifi", "Madam Silk", "Alhaji Simba",
        "Nii Armah", "Torgbui Razor", "Empress Abena", "Dada Boateng",
      ];
      const unlockedZoneIds = new Set(
        (Array.isArray(p?.player_plots) ? p.player_plots : [])
          .filter((pl: any) => pl?.isUnlocked && pl?.turfZoneId)
          .map((pl: any) => pl.turfZoneId)
      );
      unlockedZoneIds.add("zone_21");
      const gangRepMap = (p as any)?.gang_reputation || (p as any)?.gang_rep || {};
      const sortedTurfs = [...EMPIRE_33_TURFS].sort((a, b) => a.zoneNumber - b.zoneNumber);
      const rawTurf = sortedTurfs.map((z, i) => {
        const parentMeta = districtBosses[z.parentDistrictId];
        const bossName =
          i < 6 && parentMeta?.boss
            ? parentMeta.boss
            : bossFallbackPool[(z.zoneNumber * 5 + z.tier * 3) % bossFallbackPool.length];
        const cleanTitle = z.name.replace(/^Turf\s+\d+\s*·\s*/i, "");
        const syndicateName = `${cleanTitle.split(" ")[0]} Syndicate`;
        const basePts = 1800 + z.tier * 2400 + z.zoneNumber * 280;
        const basePow = 90 + z.tier * 135 + z.zoneNumber * 12;
        const npcPts = basePts + ((hourPulse * (z.zoneNumber + 3) * 43) % 520);
        const unlockedByMe = unlockedZoneIds.has(z.id);
        const isHome = z.id === "zone_21";
        const rep = Math.max(
          0,
          Math.min(100, Number(gangRepMap[z.id] ?? (isHome ? 52 : unlockedByMe ? 42 : 16 + (z.tier - 1) * 4)))
        );
        const playerLeads = unlockedByMe && (rep >= 55 || myPts >= npcPts);
        const topPts = playerLeads ? Math.max(myPts, npcPts + 50) : npcPts;
        const runnerUpPts = playerLeads ? npcPts : unlockedByMe ? myPts : Math.floor(npcPts * 0.78);
        const gap = Math.max(0, topPts - runnerUpPts);
        const pointsGap = Math.max(0, npcPts - myPts);
        const contested = gap < topPts * 0.22 || (rep >= 30 && rep < 55);
        return {
          id: z.id,
          code: z.code,
          zoneNumber: z.zoneNumber,
          tier: z.tier,
          name: cleanTitle,
          fullName: z.name,
          tagline: z.tagline,
          landmarkFeature: z.landmarkFeature,
          parentDistrictId: z.parentDistrictId,
          unlockedByMe,
          isHome,
          rep,
          boss: playerLeads ? (p?.name || "You") : bossName,
          syndicate: playerLeads ? "Player Syndicate" : syndicateName,
          bossPoints: topPts,
          boss_points: topPts,
          bossPower: playerLeads ? myPow : basePow,
          npc_boss: bossName,
          npc_points: npcPts,
          npc_power: basePow,
          runner_up: playerLeads ? bossName : unlockedByMe ? (p?.name || "You") : "Rival Contender",
          runnerUpPoints: runnerUpPts,
          runner_up_points: runnerUpPts,
          pointsGap,
          controlledByMe: playerLeads,
          player_controls: playerLeads,
          contested,
          rawWeight: Math.max(1000, topPts),
        };
      });
      const totalWeight = rawTurf.reduce((acc, t) => acc + t.rawWeight, 0) || 1;
      const turf = rawTurf.map((t) => ({...t, share: Math.max(2, Math.round((t.rawWeight / totalWeight) * 100)),}));
      return {data: {season: seasonId, ends, turf,},};
    }
    if (url.includes("/pvp/targets") || url.includes("/pvp")) {
      const pow = game.derived?.power || 50;
      const targets = getLocalPvPOpponents(pow);
      return {data: {targets, my_power: pow, cooldown_until: game.player?.pvp_cd || 0,},};
    }
    if (url.includes("/leaderboard")) {
      const p = game.player;
      const d = game.derived;
      const myDistrict = p?.district || "dockside";
      const myNw = Number(d?.nw_score || (Number(p?.clean || 0) + Number(p?.dirty || 0) + (p?.level || 1) * 2500));
      const myPow = p ? calcPower(p) : Math.max(15, Number(d?.power || 50));
      const myDef = p ? calcDefence(p) : 40;
      const scope = config?.params?.scope || "national";
      const me = {
        id: "player_me",
        rank: 0,
        name: p?.name || "You",
        level: p?.level || 1,
        district: myDistrict,
        prestige: p?.prestige || { count: 0 },
        nw_score: myNw,
        power: myPow,
        defence: myDef,
        season: p?.season || { points: 0 },
        wins: p?.ranked_wins || 0,
        lastActive: Date.now(),
        isOnline: true,
        isRealPlayer: true,
        me: true,
        trend: (p?.ranked_wins || 0) >= (p?.ranked_losses || 0) ? 1 : -1,
        title: "Your Syndicate",
      };
      const board = buildCompetitiveLeaderboard(scope, [me], myDistrict, Date.now());
      return {data: board,};
    }
    return { data: {} };
  },
  post: async (url: string, body?: any) => {
    const game = useGame.getState();
    const now = Math.floor(gameClock());
    const fail = (error: string) => ({ data: { ok: false, error } });
    if (url === "/player") {game.createOfflineBoss(body.name, body.district, "newbie"); return { data: { ok: true, player: useGame.getState().player } };}
    if (url === "/market/list") {
      const crew_id = body?.crew_id;
      const price = Math.floor(Number(body?.price));
      const hours = Math.floor(Number(body?.hours));
      if (!Number.isFinite(price) || price < 100 || price > 1_000_000) return fail("Price must be between GH₵100 and GH₵1,000,000");
      if (!Number.isFinite(hours) || hours < 1 || hours > 72) return fail("Contract length must be 1 to 72 hours");
      const p = clonePlayer();
      if (!p) return fail("No active player");
      const c = p.crew.find((x: any) => x.id === crew_id);
      if (!c) return fail("Crew member not found");
      if (c.assign || c.merc || c.injury) return fail(`${c.name} is busy, injured or on loan and cannot be listed right now`);
      if (!p.rentals) p.rentals = [];
      c.assign = "listed";
      p.rentals.push({id: `my_listing_${Date.now()}`, crew_id: c.id, crew_name: c.name, arch: c.arch, lvl: c.lvl, price, hours, start: now, end: now + hours * 3600, status: "open" as const,});
      p.log.unshift({t: now, msg: `Listed ${c.name} on the Mercenary Market for GH₵${price.toLocaleString()} (${hours}h contract).`, kind: "info",});
      commitPlayer(p, now);
      return {data: {ok: true, patch: useGame.getState().player, derived: useGame.getState().derived,},};
    }
    if (url === "/market/rent") {
      const { listing_id } = body || {};
      const idx = localMarketListings.findIndex((x) => x.id === listing_id);
      if (idx === -1) return fail("That mercenary is no longer available");
      const l = localMarketListings[idx];
      const p = clonePlayer();
      if (!p) return fail("No active player");
      if (BigInt(p.dirty) < BigInt(l.price)) {return fail("Not enough dirty cedis to rent mercenary");}
      moveCash(p, now, "dirty", -Number(l.price), "Crew & wages", `Rented mercenary ${l.crew.name}`);
      const recruit = l.crew;
      const hiredMember: any = {
        id: recruit.id || `hired_${Math.random().toString(36).slice(2, 8)}`,
        name: recruit.name,
        arch: recruit.arch,
        stats: recruit.stats ? { ...recruit.stats } : genCrew(recruit.arch as any, recruit.lvl || 1).stats,
        base_stats: recruit.base_stats ? { ...recruit.base_stats } : genCrew(recruit.arch as any, recruit.lvl || 1).base_stats,
        strength: recruit.strength,
        flaw: recruit.flaw,
        traits: recruit.traits ? [...recruit.traits] : [],
        loadout: recruit.loadout ? { ...recruit.loadout } : {},
        lvl: recruit.lvl || 1,
        xp: recruit.xp || 0,
        morale: recruit.morale || 90,
        merc: true,
        merc_until: now + l.hours * 3600,
      };
      p.crew.push(hiredMember);
      localMarketListings.splice(idx, 1);
      p.log.unshift({t: now, msg: `Hired mercenary ${hiredMember.name} (${hiredMember.arch.toUpperCase()}, Lv ${hiredMember.lvl}) for ${l.hours} hours! Moved directly to crew roster.`, kind: "good",});
      commitPlayer(p, now);
      return {data: {ok: true, patch: useGame.getState().player, derived: useGame.getState().derived,},};
    }
    if (url === "/market/cancel") {
      const { listing_id } = body || {};
      const p = clonePlayer();
      const idx = p?.rentals ? p.rentals.findIndex((x: any) => x.id === listing_id) : -1;
      if (!p || idx === -1) return fail("Listing not found");
      const l = p.rentals[idx];
      if (l.status === "rented") return fail("This crew member is already out on a rental");
      const c = p.crew.find((x: any) => x.id === l.crew_id);
      if (c) c.assign = null;
      p.rentals.splice(idx, 1);
      p.log.unshift({ t: now, msg: `Cancelled mercenary rental listing for ${l.crew_name}.`, kind: "info" });
      commitPlayer(p, now);
      return {data: {ok: true, patch: useGame.getState().player, derived: useGame.getState().derived,},};
    }
    if (url === "/actions") {
      const results: any[] = [];
      const actions = body?.actions || [];
      for (const a of actions) {const id = a.id; try {game.act(a.type, a.payload); results.push({ id, ok: true });} catch (err: any) {results.push({ id, ok: false, error: err.message });}}
      return {data: {patch: useGame.getState().player, derived: useGame.getState().derived, server_time: now, results,},};
    }
    if (url.includes("/pvp/attack") || url.includes("/pvp/fight")) {
      const targetName = body?.target_name || "Street Syndicate Rival";
      let out: any = null;
      if (game.player) game.act("pvp_attack", { target_name: targetName, opp_power: body?.target_power }, { onResult: (r: any) => { out = r; } });
      if (!out) throw new Error("Your crew is still regrouping");
      const { won, loot, my_power: pow, opp_power: oppPower } = out;
      return {data: {ok: true, patch: useGame.getState().player, derived: useGame.getState().derived, result: {won, loot, target: targetName, my_power: pow, opp_power: oppPower,},},};
    }
    return { data: { ok: true } };
  },
  put: async () => ({ data: { ok: true } }),
  delete: async () => ({ data: { ok: true } }),
};
export const errMsg = (e: any) => e?.response?.data?.detail || e?.message || "Something went wrong";
