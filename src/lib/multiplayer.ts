import { auth } from "./firebase";
import { serverCall, serverGet, subscribeServerEvents } from "./server";
import { calcPower, calcDefence } from "../engine/gameEngine";
import {buildCompetitiveLeaderboard, getSimPvpTargetsForPower, type CompetitiveLeaderboardResult,} from "../engine/simulatedRanking";
const PROFILE_CACHE_MS = 120_000;
let profileCache: { at: number; rows: { id: string; data: any }[] } | null = null;
let profilesInFlight: Promise<{ id: string; data: any }[]> | null = null;
export function clearProfileCache() {profileCache = null;}
function getActiveUser() {
  if (auth.currentUser) return auth.currentUser;
  if (typeof window !== "undefined") {const guestUid = localStorage.getItem("ge_guest_uid"); if (guestUid) return { uid: guestUid, isAnonymous: true, displayName: "Guest Boss" };}
  return null;
}
async function readProfiles(forceRefresh = false): Promise<{ id: string; data: any }[]> {
  if (!forceRefresh && profileCache && Date.now() - profileCache.at < PROFILE_CACHE_MS) {return profileCache.rows;}
  if (!forceRefresh && profilesInFlight) {return profilesInFlight;}
  const req = (async () => {
    const res = await serverGet("/api/profiles");
    if (res?.ok && Array.isArray(res.profiles)) {
      const rows = res.profiles.map((u: any) => ({ id: String(u.uid || u.id), data: u }));
      profileCache = { at: Date.now(), rows };
      return rows;
    }
    return profileCache ? profileCache.rows : [];
  })();
  profilesInFlight = req;
  try {return await req;} finally {if (profilesInFlight === req) profilesInFlight = null;}
}
export interface CrewMarketListing {
  id: string;
  ownerId: string;
  ownerName: string;
  crew: {
    id: string;
    name: string;
    arch: string;
    lvl: number;
    stats?: Record<string, number>;
    base_stats?: Record<string, number>;
    traits?: string[];
    strength?: string;
    flaw?: string;
    gender?: string;
    morale?: number;
    owner_name?: string;
    look?: any;
    daily_rate?: number;
    xp?: number;
    front_trait?: string;
    rarity?: string;
    loadout?: Record<string, string>;
    initial_gear?: Array<{ uid: string; id: string; lvl?: number; source?: string }>;
  };
  price: number;
  hours: number;
  status: "available" | "rented" | "cancelled";
  rentedBy?: string;
  rentedByName?: string;
  rentedAt?: number;
  expiresAt?: number;
  createdAt: number;
}
export interface PlayerLeaderboardRow {
  id: string;
  rank: number;
  name: string;
  syndicate?: string;
  title?: string;
  level: number;
  district: string;
  power: number;
  defence: number;
  nw_score: number;
  season?: { points: number };
  prestige?: { count: number };
  wins?: number;
  lastActive: number;
  isOnline: boolean;
  isRealPlayer?: boolean;
  isSimulated?: boolean;
  me: boolean;
  trend: number;
  shieldUntil?: number;
  minigames_score?: number;
  dividerBefore?: boolean;
  dividerLabel?: string;
}
export interface PvpTarget {
  uid: string;
  name: string;
  district: string;
  level: number;
  power: number;
  defence: number;
  dirtyCash: number;
  vaultCap: number;
  unprotectedCash: number;
  shieldUntil: number;
  lastActive: number;
  isShielded: boolean;
  isSimulated?: boolean;
}
export async function publishCrewListing(
  crew: any,
  price: number,
  hours: number,
  ownerName: string,
  customListingId?: string,
  ownerGear?: Array<{ uid: string; id: string; lvl?: number; source?: string; tier2?: string | null }>
): Promise<string> {
  const user = getActiveUser();
  if (!user) throw new Error("Must be signed in to rent out crew members");
  const safeCrewId = String(crew.id || "crew").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 24);
  const rawListingId = customListingId || `listing_${user.uid}_${safeCrewId}_${Date.now()}`;
  const listingId = rawListingId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
  const safeOwnerName = String(ownerName || "Syndicate Boss").trim().slice(0, 40) || "Syndicate Boss";
  const safeCrewName = String(crew.name || "Mercenary").trim().slice(0, 60) || "Mercenary";
  const gearPool = [...(Array.isArray(crew.initial_gear) ? crew.initial_gear : []), ...(Array.isArray(ownerGear) ? ownerGear : []),];
  const equippedUids = new Set(Object.values(crew.loadout || {}).filter(Boolean));
  const resolvedInitialGear = gearPool .filter((g) => g && g.uid && g.id && equippedUids.has(g.uid))
    .map((g) => ({ uid: String(g.uid), id: String(g.id), lvl: Number(g.lvl || 0), ...(g.source ? { source: String(g.source) } : {}), ...(g.tier2 ? { tier2: String(g.tier2) } : {}) }));
  const cleanCrewData: CrewMarketListing["crew"] = {
    id: String(crew.id || safeCrewId),
    name: safeCrewName,
    arch: crew.arch || "enforcer",
    lvl: crew.lvl || 1,
    stats: crew.stats || {},
    base_stats: crew.base_stats || {},
    traits: crew.traits || [],
    strength: crew.strength || "Tenacious",
    flaw: crew.flaw || "Greedy",
    gender: crew.gender || crew.look?.gender || "Mercenary",
    morale: crew.morale ?? 95,
    owner_name: safeOwnerName,
    ...(crew.look !== undefined ? { look: crew.look } : {}),
    ...(Number.isFinite(Number(crew.daily_rate)) ? { daily_rate: Math.max(0, Math.floor(Number(crew.daily_rate))) } : {}),
    ...(Number.isFinite(Number(crew.xp)) ? { xp: Math.max(0, Math.floor(Number(crew.xp))) } : {}),
    ...(crew.front_trait ? { front_trait: String(crew.front_trait) } : {}),
    ...(crew.rarity ? { rarity: String(crew.rarity) } : {}),
    ...(crew.loadout && typeof crew.loadout === "object" ? { loadout: { ...crew.loadout } } : {}),
    ...(resolvedInitialGear.length > 0 ? { initial_gear: resolvedInitialGear } : {}),
  };
  const res = await serverCall("/api/market/publish", {
    crew: cleanCrewData,
    price: Math.max(100, Math.min(5_000_000, Math.floor(price))),
    hours: Math.max(1, Math.min(72, Math.floor(hours))),
    ownerName: safeOwnerName,
    listingId,
  });
  if (res?.ok) return res.listingId || listingId;
  throw new Error(res?.error || "Could not publish listing to cloud market");
}
export async function rentCrewListing(
  listing: CrewMarketListing,
  renterName: string
): Promise<{ ok: boolean; error?: string; rentalId?: string; status?: number }> {
  const user = getActiveUser();
  if (!user) return { ok: false, error: "Sign in to rent other players' crew" };
  if (listing.ownerId === user.uid) {return { ok: false, error: "You cannot rent your own crew member" };}
  const safeRenterName = String(renterName || "Rival Syndicate").trim().slice(0, 40) || "Rival Syndicate";
  const res = await serverCall("/api/market/rent", { listingId: listing.id, renterName: safeRenterName });
  if (res.ok) return { ok: true, rentalId: res.rentalId };
  return { ok: false, status: res.status, error: res.error || "Could not rent this crew member" };
}
export async function cancelCrewListing(listingId: string): Promise<boolean> {
  if (!getActiveUser() || !listingId) return false;
  const res = await serverCall("/api/market/cancel", { listingId });
  return Boolean(res?.ok);
}
export async function returnRentedCrewToMarket(listingId: string): Promise<boolean> {
  if (!listingId) return false;
  const res = await serverCall("/api/market/return", { listingId });
  return Boolean(res?.ok);
}
function normalizeMarketList(items: CrewMarketListing[]): CrewMarketListing[] {
  const nowMs = Date.now();
  return items .filter((item) => item && item.status !== "cancelled")
    .map((item) =>
      item.status === "rented" && item.expiresAt && item.expiresAt <= nowMs ? { ...item, status: "available" as const, rentedBy: undefined, rentedByName: undefined, rentedAt: undefined, expiresAt: undefined } : item
    )
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}
export function subscribeCrewMarket(
  callback: (listings: CrewMarketListing[]) => void
): () => void {
  let cancelled = false;
  let byId = new Map<string, CrewMarketListing>();
  const emit = () => {if (!cancelled) callback(normalizeMarketList(Array.from(byId.values())));};
  const fetchFromServer = async () => {
    const res = await serverGet("/api/market/listings");
    if (!cancelled && res?.ok && Array.isArray(res.listings)) {byId = new Map(res.listings.filter((x: any) => x?.id).map((x: any) => [x.id, x])); emit();}
  };
  fetchFromServer().catch(() => {});
  let seenConnected = false;
  const unsubSse = subscribeServerEvents(["market", "connected"], (ev) => {
    if (cancelled) return;
    if (ev.type === "connected") {
      if (seenConnected) fetchFromServer().catch(() => {});
      seenConnected = true;
      return;
    }
    if (ev.action === "publish" && ev.listing?.id) {
      byId.set(ev.listing.id, ev.listing);
      emit();
      return;
    }
    if (ev.action === "cancel" && ev.listingId) {
      byId.delete(ev.listingId);
      emit();
      return;
    }
    if (ev.action === "rent" && ev.listingId && byId.has(ev.listingId)) {
      const prev = byId.get(ev.listingId)!;
      byId.set(ev.listingId, {...prev, status: "rented", rentedBy: ev.rentedBy, rentedByName: ev.rentedByName || prev.rentedByName, rentedAt: ev.rentedAt || Date.now(), expiresAt: ev.expiresAt || prev.expiresAt,});
      emit();
      return;
    }
    if (ev.action === "return" && ev.listingId && ev.reopened && byId.has(ev.listingId)) {
      const prev = byId.get(ev.listingId)!;
      byId.set(ev.listingId, {...prev, status: "available", rentedBy: undefined, rentedByName: undefined, rentedAt: undefined, expiresAt: undefined,});
      emit();
      return;
    }
    fetchFromServer().catch(() => {});
  });
  return () => {cancelled = true; unsubSse();};
}
export async function claimPendingRentEarnings(userId: string): Promise<{ amount: number; notice?: string }> {
  if (!userId) return { amount: 0 };
  const res = await serverCall("/api/rent/claim", {});
  if (!res.ok) return { amount: 0 };
  return { amount: Math.max(0, Math.floor(Number(res.amount) || 0)), notice: res.notice || undefined };
}
export async function fetchCompetitiveLeaderboard(
  scope: string = "national",
  currentPlayer: any,
  opts?: { forceRefresh?: boolean }
): Promise<CompetitiveLeaderboardResult> {
  const user = getActiveUser();
  const currentUid = user?.uid;
  const now = Date.now();
  const realPlayers: PlayerLeaderboardRow[] = [];
  try {
    const rows = await readProfiles(!!opts?.forceRefresh);
    rows.forEach(({ id: docId, data: u }) => {
      const lastActive = Number(u.lastActive || 0);
      const isOnline = now - lastActive < 3 * 60 * 1000;
      const isMe = docId === currentUid;
      const pwr = isMe && currentPlayer ? calcPower(currentPlayer) : Number(u.power || 50);
      const def = isMe && currentPlayer ? calcDefence(currentPlayer) : Number(u.defence || 50);
      const lvl = isMe && currentPlayer ? Number(currentPlayer.level || 1) : Number(u.level || 1);
      const dist = isMe && currentPlayer ? (currentPlayer.district || "dockside") : (u.district || "dockside");
      const dirty = isMe && currentPlayer ? Number(currentPlayer.dirty || 0) : Number(u.dirty ?? 0);
      const clean = isMe && currentPlayer ? Number(currentPlayer.clean || 0) : Number(u.clean ?? 0);
      const nw = isMe && currentPlayer ? clean + dirty + lvl * 2500 : Number(u.nw_score || dirty + clean + lvl * 2500);
      const seasonPts = isMe && currentPlayer ? Number(currentPlayer.season?.points || 0) : Number(u.season_points ?? 0);
      const minigamesScore = isMe && currentPlayer ? Number(currentPlayer.minigames_score || 0) : Number(u.minigames_score || (u.level || 1) * 750);
      const rawProfileShield = Number(u.shieldUntil || 0);
      const profileShieldMs = rawProfileShield > 0 && rawProfileShield < 1e11 ? rawProfileShield * 1000 : rawProfileShield;
      realPlayers.push({
        id: docId,
        rank: 0,
        name: isMe && currentPlayer?.name ? currentPlayer.name : (u.displayName || u.name || `Boss ${docId.slice(0, 5)}`),
        level: lvl,
        district: dist,
        power: pwr,
        defence: def,
        nw_score: nw,
        season: { points: seasonPts },
        prestige: { count: isMe && currentPlayer ? Number(currentPlayer.prestige?.count || 0) : Number(u.prestige_count ?? 0) },
        wins: isMe && currentPlayer ? Number(currentPlayer.ranked_wins || currentPlayer.pvp_stats?.wins || 0) : Number(u.ranked_wins || 0),
        lastActive: isMe ? now : lastActive,
        isOnline: isMe ? true : isOnline,
        isRealPlayer: true,
        isSimulated: false,
        me: isMe,
        trend: isMe && currentPlayer ? ((currentPlayer.ranked_wins || 0) >= (currentPlayer.ranked_losses || 0) ? 1 : -1) : 0,
        shieldUntil: profileShieldMs,
        minigames_score: minigamesScore,
      });
    });
  } catch (err: any) {console.warn("Real profiles fetch failed, merging current boss into 15,000-player ladder:", err?.message || err);}
  if (currentPlayer && (!currentUid || !realPlayers.some((p) => p.me))) {
    const rawMyShield = Number(currentPlayer.shield_until || 0);
    const myShieldMs = rawMyShield > 0 && rawMyShield < 1e11 ? rawMyShield * 1000 : rawMyShield;
    realPlayers.push({
      id: currentUid || "player_me",
      rank: 0,
      name: currentPlayer.name || "You",
      level: currentPlayer.level || 1,
      district: currentPlayer.district || "dockside",
      power: calcPower(currentPlayer),
      defence: calcDefence(currentPlayer),
      nw_score: Number(currentPlayer.clean || 0) + Number(currentPlayer.dirty || 0) + (currentPlayer.level || 1) * 2500,
      season: { points: Number(currentPlayer.season?.points || 0) },
      prestige: { count: Number(currentPlayer.prestige?.count || 0) },
      wins: Number(currentPlayer.ranked_wins || currentPlayer.pvp_stats?.wins || 0),
      lastActive: now,
      isOnline: true,
      isRealPlayer: true,
      isSimulated: false,
      me: true,
      trend: (currentPlayer.ranked_wins || 0) >= (currentPlayer.ranked_losses || 0) ? 1 : -1,
      shieldUntil: myShieldMs,
      minigames_score: Number(currentPlayer.minigames_score || 0),
    });
  }
  return buildCompetitiveLeaderboard(scope, realPlayers as any, currentPlayer?.district || "dockside", now);
}
const SIM_PVP_SHIELDS_KEY = "ge_sim_pvp_shields_v1";
function readSimPvpShields(now: number): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SIM_PVP_SHIELDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const active: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {const until = Number(v || 0); if (until > now) active[k] = until;}
    return active;
  } catch {return {};}
}
function saveSimPvpShield(targetUid: string, shieldUntilMs: number): void {
  if (typeof window === "undefined" || !targetUid || shieldUntilMs <= Date.now()) return;
  try {
    const cur = readSimPvpShields(Date.now());
    cur[targetUid] = shieldUntilMs;
    localStorage.setItem(SIM_PVP_SHIELDS_KEY, JSON.stringify(cur));
  } catch {}
}
export async function fetchOfflinePvpTargets(
  currentUserId: string,
  opts?: { forceRefresh?: boolean; attackPower?: number }
): Promise<PvpTarget[]> {
  const now = Date.now();
  const activeUser = getActiveUser();
  const selfUid = activeUser?.uid || currentUserId;
  const targets: PvpTarget[] = [];
  try {
    if (activeUser) {
      const rows = await readProfiles(!!opts?.forceRefresh);
      rows.forEach(({ id: uid, data: u }) => {
        if (uid === currentUserId || uid === selfUid) return;
        const lastActive = Number(u.lastActive || 0);
        if (now - lastActive < 2 * 60 * 1000) return;
        const rawShield = Number(u.shieldUntil || 0);
        const shieldUntil = rawShield > 0 && rawShield < 1e11 ? rawShield * 1000 : rawShield;
        const dirtyCash = Math.max(0, Number(u.dirty ?? 0));
        const defenderVaultCap = Math.max(5000, Number(u.vaultCap || 5000));
        targets.push({
          uid,
          name: u.displayName || u.name || `Syndicate ${uid.slice(0, 5)}`,
          district: u.district || "dockside",
          level: Number(u.level || 1),
          power: Number(u.power || 50),
          defence: Number(u.defence || 50),
          dirtyCash,
          vaultCap: defenderVaultCap,
          unprotectedCash: Math.max(0, dirtyCash - defenderVaultCap),
          shieldUntil,
          lastActive,
          isShielded: shieldUntil > now,
          isSimulated: false,
        });
      });
    }
  } catch (e: any) {console.warn("Failed to fetch offline pvp targets:", e?.message || e);}
  if (targets.length < 6) {
    const simShields = readSimPvpShields(now);
    const simTargets = getSimPvpTargetsForPower(opts?.attackPower || 60, 6 - targets.length, now);
    simTargets.forEach((st) => {const shieldUntil = Number(simShields[st.uid] || 0); targets.push({ ...st, shieldUntil, isShielded: shieldUntil > now });});
  }
  return targets;
}
export async function executeOfflinePvpRaid(
  attackerName: string,
  attackerPower: number,
  target: PvpTarget,
  syncBeforeRaid?: () => Promise<boolean>
): Promise<{ won: boolean; loot: number; vaultProtected: number; message: string }> {
  if (!getActiveUser()) throw new Error("Sign in first or switch on Guest session to raid");
  let res = await serverCall("/api/pvp/raid", { targetUid: target.uid, attackerName });
  if (!res.ok && String(res.error || "").toLowerCase().includes("save your game online first") && syncBeforeRaid) {
    if (await syncBeforeRaid().catch(() => false)) {res = await serverCall("/api/pvp/raid", { targetUid: target.uid, attackerName });}
  }
  if (!res.ok) throw new Error(res.error || "Raid failed");
  if (res.simulated && res.shieldUntil) {saveSimPvpShield(target.uid, Number(res.shieldUntil));}
  clearProfileCache();
  return {won: !!res.won, loot: Math.max(0, Math.floor(Number(res.loot) || 0)), vaultProtected: Number(res.vaultProtected) || 0, message: res.message || "",};
}
export async function executeRankedClash(
  rivalName: string,
  rivalPower: number,
  syncBeforeClash?: () => Promise<boolean>
): Promise<{ok: boolean; won?: boolean; my_power?: number; rival_power?: number; rival_name?: string; at?: number; error?: string;}> {
  if (!getActiveUser()) return { ok: false, error: "Sign in first to compete in ranked clashes" };
  const safeName = String(rivalName || "Rival Syndicate").slice(0, 48);
  const safePower = Math.max(10, Math.floor(Number(rivalPower) || 50));
  let res = await serverCall("/api/ranked/clash", { rivalName: safeName, rivalPower: safePower });
  if (!res.ok && String(res.error || "").toLowerCase().includes("save your game online first") && syncBeforeClash) {
    if (await syncBeforeClash().catch(() => false)) {res = await serverCall("/api/ranked/clash", { rivalName: safeName, rivalPower: safePower });}
  }
  if (!res.ok) return { ok: false, error: res.error || "Ranked clash failed. Try again." };
  clearProfileCache();
  return {ok: true, won: !!res.won, my_power: Number(res.my_power || 0), rival_power: Number(res.rival_power || safePower), rival_name: res.rival_name || safeName, at: Number(res.at || Date.now()),};
}

export interface SyndicateMember {
  uid: string;
  name: string;
  role: "boss" | "captain" | "member";
  contributed: number;
  joinedAt: number;
}

export interface SyndicateWarLogEntry {
  at: number;
  msg: string;
  won?: boolean;
}

export interface SyndicateClan {
  id: string;
  name: string;
  tag: string;
  motto: string;
  bossUid: string;
  bossName: string;
  level: number;
  treasury: number;
  warPoints: number;
  wins: number;
  losses: number;
  members: SyndicateMember[];
  warLog: SyndicateWarLogEntry[];
  createdAt: number;
  disbanded?: boolean;
}

export interface PlayerTradeOffer {
  id: string;
  sellerId: string;
  sellerName: string;
  itemId: string;
  itemLabel: string;
  qty: number;
  price: number;
  currency: "dirty" | "clean";
  status: "open" | "sold" | "cancelled";
  buyerId?: string;
  buyerName?: string;
  createdAt: number;
  soldAt?: number;
}

export interface SyndicatesSnapshot {
  syndicates: SyndicateClan[];
  mySyndicateId: string | null;
  warCooldownUntil: number;
}

export interface TradeOffersSnapshot {
  offers: PlayerTradeOffer[];
  pendingTradeDirty: number;
  pendingTradeClean: number;
}

export async function fetchSyndicatesSnapshot(): Promise<SyndicatesSnapshot> {
  const res = await serverGet("/api/syndicates");
  if (!res?.ok) return { syndicates: [], mySyndicateId: null, warCooldownUntil: 0 };
  return {
    syndicates: Array.isArray(res.syndicates) ? res.syndicates : [],
    mySyndicateId: res.mySyndicateId || null,
    warCooldownUntil: Number(res.warCooldownUntil || 0),
  };
}

export function subscribeSyndicates(callback: (snap: SyndicatesSnapshot) => void): () => void {
  let cancelled = false;
  const load = () => {
    fetchSyndicatesSnapshot().then((snap) => { if (!cancelled) callback(snap); }).catch(() => {});
  };
  load();
  let seenConnected = false;
  const unsub = subscribeServerEvents(["syndicate", "connected"], (ev) => {
    if (cancelled) return;
    if (ev.type === "connected") {
      if (seenConnected) load();
      seenConnected = true;
      return;
    }
    load();
  });
  return () => { cancelled = true; unsub(); };
}

export async function createSyndicateClan(name: string, tag: string, motto: string, bossName: string): Promise<{ ok: boolean; syndicate?: SyndicateClan; error?: string }> {
  if (!getActiveUser()) return { ok: false, error: "Sign in to found a syndicate" };
  const res = await serverCall("/api/syndicates/create", { name, tag, motto, bossName });
  if (!res?.ok) return { ok: false, error: res?.error || "Could not create syndicate" };
  return { ok: true, syndicate: res.syndicate };
}

export async function joinSyndicateClan(syndicateId: string, memberName: string): Promise<{ ok: boolean; syndicate?: SyndicateClan; error?: string }> {
  if (!getActiveUser()) return { ok: false, error: "Sign in to join a syndicate" };
  const res = await serverCall("/api/syndicates/join", { syndicateId, memberName });
  if (!res?.ok) return { ok: false, error: res?.error || "Could not join syndicate" };
  return { ok: true, syndicate: res.syndicate };
}

export async function leaveSyndicateClan(): Promise<{ ok: boolean; error?: string }> {
  if (!getActiveUser()) return { ok: false, error: "Sign in first" };
  const res = await serverCall("/api/syndicates/leave", {});
  if (!res?.ok) return { ok: false, error: res?.error || "Could not leave syndicate" };
  return { ok: true };
}

export async function donateToSyndicateClan(amount: number, donorName: string): Promise<{ ok: boolean; syndicate?: SyndicateClan; amount?: number; donationId?: string; error?: string }> {
  if (!getActiveUser()) return { ok: false, error: "Sign in first" };
  const res = await serverCall("/api/syndicates/donate", { amount: Math.max(1000, Math.floor(Number(amount) || 0)), donorName });
  if (!res?.ok) return { ok: false, error: res?.error || "Donation failed" };
  return { ok: true, syndicate: res.syndicate, amount: Number(res.amount || amount), donationId: res.donationId };
}

export async function launchSyndicateWarStrike(
  targetId: string,
  attackerName: string,
  attackerPower: number
): Promise<{
  ok: boolean;
  won?: boolean;
  bounty?: number;
  points?: number;
  targetName?: string;
  cooldownUntil?: number;
  syndicate?: SyndicateClan;
  error?: string;
}> {
  if (!getActiveUser()) return { ok: false, error: "Sign in to launch syndicate war strikes" };
  const res = await serverCall("/api/syndicates/war-strike", {
    targetId,
    attackerName,
    attackerPower: Math.max(10, Math.floor(Number(attackerPower) || 50)),
  });
  if (!res?.ok) return { ok: false, error: res?.error || "War strike failed" };
  return {
    ok: true,
    won: Boolean(res.won),
    bounty: Math.max(0, Math.floor(Number(res.bounty) || 0)),
    points: Math.max(0, Math.floor(Number(res.points) || 0)),
    targetName: res.targetName || "Rival Front",
    cooldownUntil: Number(res.cooldownUntil || 0),
    syndicate: res.syndicate,
  };
}

export async function fetchTradeOffersSnapshot(): Promise<TradeOffersSnapshot> {
  const res = await serverGet("/api/trade/offers");
  if (!res?.ok) return { offers: [], pendingTradeDirty: 0, pendingTradeClean: 0 };
  return {
    offers: Array.isArray(res.offers) ? res.offers : [],
    pendingTradeDirty: Math.max(0, Math.floor(Number(res.pendingTradeDirty) || 0)),
    pendingTradeClean: Math.max(0, Math.floor(Number(res.pendingTradeClean) || 0)),
  };
}

export function subscribeTradeOffers(callback: (snap: TradeOffersSnapshot) => void): () => void {
  let cancelled = false;
  const load = () => {
    fetchTradeOffersSnapshot().then((snap) => { if (!cancelled) callback(snap); }).catch(() => {});
  };
  load();
  let seenConnected = false;
  const unsub = subscribeServerEvents(["trade", "trade_sold", "connected"], (ev) => {
    if (cancelled) return;
    if (ev.type === "connected") {
      if (seenConnected) load();
      seenConnected = true;
      return;
    }
    load();
  });
  return () => { cancelled = true; unsub(); };
}

export async function postPlayerTradeOffer(payload: {
  itemId: string;
  itemLabel: string;
  qty: number;
  price: number;
  currency: "dirty" | "clean";
  sellerName: string;
}): Promise<{ ok: boolean; offer?: PlayerTradeOffer; error?: string }> {
  if (!getActiveUser()) return { ok: false, error: "Sign in to post exchange offers" };
  const res = await serverCall("/api/trade/post", payload);
  if (!res?.ok) return { ok: false, error: res?.error || "Could not post trade offer" };
  return { ok: true, offer: res.offer };
}

export async function acceptPlayerTradeOffer(offerId: string, buyerName: string): Promise<{ ok: boolean; offer?: PlayerTradeOffer; tradeId?: string; error?: string }> {
  if (!getActiveUser()) return { ok: false, error: "Sign in to buy from exchange" };
  const res = await serverCall("/api/trade/accept", { offerId, buyerName });
  if (!res?.ok) return { ok: false, error: res?.error || "Could not complete purchase" };
  return { ok: true, offer: res.offer, tradeId: res.tradeId };
}

export async function cancelPlayerTradeOffer(offerId: string): Promise<{ ok: boolean; offer?: PlayerTradeOffer; error?: string }> {
  if (!getActiveUser()) return { ok: false, error: "Sign in first" };
  const res = await serverCall("/api/trade/cancel", { offerId });
  if (!res?.ok) return { ok: false, error: res?.error || "Could not cancel listing" };
  return { ok: true, offer: res.offer };
}

export async function claimPlayerTradeEarnings(): Promise<{ ok: boolean; dirty: number; clean: number; error?: string }> {
  if (!getActiveUser()) return { ok: false, dirty: 0, clean: 0, error: "Sign in first" };
  const res = await serverCall("/api/trade/claim", {});
  if (!res?.ok) return { ok: false, dirty: 0, clean: 0, error: res?.error || "Could not claim sales" };
  return {
    ok: true,
    dirty: Math.max(0, Math.floor(Number(res.dirty) || 0)),
    clean: Math.max(0, Math.floor(Number(res.clean) || 0)),
  };
}
