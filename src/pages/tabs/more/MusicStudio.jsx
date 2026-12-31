import { useState, useEffect, useMemo } from "react";
import { toast } from "../../../lib/toastGate";
import { computeCrewBusinessRating, getTierForRating } from "../../../lib/businessMetaHelpers";
import {Music, Plus, Clock, Coins, Sparkles, Award, Mic2, Radio, TrendingUp, Disc3, Lock,} from "lucide-react";
import { useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { cedi, dur, big, fmt } from "../../../lib/fmt";
import { Btn, Card, Bar, SectionTitle, Sheet, Stat } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import { useConfirm } from "../../../components/game/ConfirmContext";
import OperationClaimModal from "../../../components/game/OperationClaimModal";
import OperationCrewConversion from "../../../components/game/OperationCrewConversion";
import { MUSIC_TRACKS, STUDIO } from "../../../data/gameData";
import { calcEffectiveDailyRate, estimateConvertedSpecialistSalary } from "../../../engine/gameEngine";
const LABEL_ARTIST_CATALOG = [
  {
    id: "artist_kdrill",
    name: 'Kwesi "K-Drill" Mensah',
    stageName: "K-Drill",
    title: "Asakaa Drill Spitter",
    genre: "Drill",
    origin: "Kumasi / Obuasi",
    tier: 1,
    signCost: 25000,
    defaultSigned: false,
    baseHitBonus: 0.12,
    baseRoyaltyMult: 1.25,
    baseStreamRate: 420,
    color: "#ef4444",
    bio: "Raw street cadence over booming 808s. Turns underground drill sessions into neighbourhood anthems.",
  },
  {
    id: "artist_ama",
    name: "Ama Serwaa",
    stageName: "Ama S.",
    title: "Osu Afrobeats Queen",
    genre: "Afrobeats",
    origin: "Osu, Accra",
    tier: 2,
    signCost: 85000,
    defaultSigned: false,
    baseHitBonus: 0.16,
    baseRoyaltyMult: 1.45,
    baseStreamRate: 950,
    color: "#f59e0b",
    bio: "Silky vocal hooks and late-night coastal grooves that dominate radio airwaves across West Africa.",
  },
  {
    id: "artist_yaw808",
    name: 'Yaw "808" Bosomtwe',
    stageName: "Yaw 808",
    title: "Obuasi Street Lyricist",
    genre: "Drill",
    origin: "Obuasi Zongo",
    tier: 2,
    signCost: 50000,
    defaultSigned: false,
    baseHitBonus: 0.14,
    baseRoyaltyMult: 1.35,
    baseStreamRate: 720,
    color: "#f97316",
    bio: "Rapid-fire Zongo storyteller with a loyal cassette and boombox street following.",
  },
  {
    id: "artist_nana",
    name: "Nana HighlifeBoi",
    stageName: "Nana HB",
    title: "Palm-Wine Guitar Maestro",
    genre: "Highlife",
    origin: "Adabraka",
    tier: 3,
    signCost: 240000,
    defaultSigned: false,
    baseHitBonus: 0.20,
    baseRoyaltyMult: 1.70,
    baseStreamRate: 2200,
    color: "#10b981",
    bio: "Classic brass and two-finger Highlife guitar arrangements adored by VIP club owners and dons.",
  },
  {
    id: "artist_efya",
    name: 'Efya "GoldMic" Osei',
    stageName: "GoldMic",
    title: "Tema Crossover Diva",
    genre: "Afrobeats",
    origin: "Tema Harbour",
    tier: 4,
    signCost: 420000,
    defaultSigned: false,
    baseHitBonus: 0.22,
    baseRoyaltyMult: 1.85,
    baseStreamRate: 3400,
    color: "#ec4899",
    bio: "Powerhouse vocalist blending soulful Highlife melodies with global chart-topping production.",
  },
  {
    id: "artist_kofi",
    name: "Black Star Kofi",
    stageName: "Black Star",
    title: "Global Afro-Fusion Headliner",
    genre: "World",
    origin: "Labadi Beach",
    tier: 5,
    signCost: 650000,
    defaultSigned: false,
    baseHitBonus: 0.25,
    baseRoyaltyMult: 2.15,
    baseStreamRate: 5400,
    color: "#6366f1",
    bio: "International stadium headliner whose world tours launder syndicate prestige into platinum plaques.",
  },
];
export const ARTIST_TIER_LADDER = [
  {tier: 1, name: "Street Spitter", minRating: 0, maxRating: 24, baseHitBonus: 0.10, baseRoyaltyMult: 1.25, baseStreamRate: 450, color: "#71717a", badgeCls: "bg-zinc-700 text-zinc-100",},
  {tier: 2, name: "Club Hitmaker", minRating: 25, maxRating: 39, baseHitBonus: 0.14, baseRoyaltyMult: 1.45, baseStreamRate: 950, color: "#38bdf8", badgeCls: "bg-sky-700 text-white",},
  {tier: 3, name: "Chart Vocalist", minRating: 40, maxRating: 55, baseHitBonus: 0.18, baseRoyaltyMult: 1.70, baseStreamRate: 2100, color: "#10b981", badgeCls: "bg-emerald-700 text-white",},
  {tier: 4, name: "Platinum Star", minRating: 56, maxRating: 74, baseHitBonus: 0.22, baseRoyaltyMult: 2.00, baseStreamRate: 3600, color: "#a855f7", badgeCls: "bg-purple-700 text-white",},
  {
    tier: 5,
    name: "Global Headliner",
    minRating: 75,
    maxRating: 9999,
    baseHitBonus: 0.26,
    baseRoyaltyMult: 2.35,
    baseStreamRate: 5600,
    color: "#C5A059",
    badgeCls: "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]",
  },
];
const ARCH_TO_GENRE = {enforcer: "Drill", driver: "Afrobeats", hacker: "Highlife", infiltrator: "World",};
const computeCrewArtistRating = (crewMember) => computeCrewBusinessRating(crewMember);
const getArtistTierForRating = (rating) => getTierForRating(ARTIST_TIER_LADDER, rating);
const PROMO_GIGS = [
  {id: "radio_spin", name: "Adabraka FM Radio Spin", desc: "Pay DJ payola for heavy rotation on drive-time radio.", cost: 15000, hypeGain: 18, fansGain: 1400, staminaCost: 15, cooldownSec: 45,},
  {id: "club_show", name: "Osu VIP Club Showcase", desc: "Headline a packed midnight bottle-service showcase.", cost: 45000, hypeGain: 32, fansGain: 4200, staminaCost: 28, cooldownSec: 90,},
  {id: "stadium_tour", name: "Black Star Arena Concert", desc: "Sell out a massive live festival concert for peak hype and fans.", cost: 140000, hypeGain: 55, fansGain: 15000, staminaCost: 45, cooldownSec: 180,},
];
function getPlayerStudioMetaId(player) {if (player?.user_id) return `${player.user_id}_${player.created || 0}`; return player?.id || null;}
function getStorageKey(playerId, siteKey = null) {const base = `uw_music_artists_meta_v1_${playerId || "default"}`; return siteKey ? `${base}__${siteKey}` : base;}
function buildDefaultArtistMeta(nowSec) {return {artists: {}, convertedArtists: [], boothArtists: {}, lastStreamClaimAt: nowSec, totalStreamsEarned: 0, platinumPlaques: 0,};}
function loadArtistMeta(playerId, nowSec, siteKey = null) {
  if (!playerId) return buildDefaultArtistMeta(nowSec);
  try {
    const raw = localStorage.getItem(getStorageKey(playerId, siteKey));
    if (!raw) return buildDefaultArtistMeta(nowSec);
    const parsed = JSON.parse(raw);
    const def = buildDefaultArtistMeta(nowSec);
    const convertedArtists = Array.isArray(parsed?.convertedArtists) ? parsed.convertedArtists : [];
    const maxExp = nowSec + 8 * 3600;
    let clampedLegacyHits = false;
    const mergedArtists = { ...(parsed?.artists || {}) };
    Object.keys(mergedArtists).forEach((aid) => {
      const a = mergedArtists[aid];
      if (Array.isArray(a?.activeHits)) {
        const nextHits = a.activeHits.map((h) => {
          const exp = Number(h?.expiresAt || 0);
          if (exp > maxExp) {clampedLegacyHits = true; return { ...h, expiresAt: maxExp };}
          return h;
        });
        if (clampedLegacyHits) {mergedArtists[aid] = { ...a, activeHits: nextHits };}
      }
    });
    for (const ca of convertedArtists) {
      if (!mergedArtists[ca.id]) {mergedArtists[ca.id] = {signed: true, level: 1, hype: 45, stamina: 100, fans: 2200 + (ca.tier || 1) * 1200, hits: 0, releases: 0, cooldownUntil: 0, activeHits: [],};}
    }
    const result = {...def, ...parsed, artists: mergedArtists, convertedArtists, boothArtists: { ...def.boothArtists, ...(parsed?.boothArtists || {}) },};
    if (clampedLegacyHits) {try {localStorage.setItem(getStorageKey(playerId, siteKey), JSON.stringify(result));} catch {}}
    return result;
  } catch {return buildDefaultArtistMeta(nowSec);}
}
function getArtistComputedStats(artistDef, artistState, studioUpgrades) {
  const lvl = Math.max(1, Number(artistState?.level || 1));
  const hype = Math.max(0, Math.min(100, Number(artistState?.hype || 0)));
  const hits = Math.max(0, Number(artistState?.hits || 0));
  const mixingLvl = Number(studioUpgrades?.mixing || 0);
  const hitBonus = Math.min(0.58, artistDef.baseHitBonus + (lvl - 1) * 0.025 + (hype / 100) * 0.12 + Math.min(0.08, hits * 0.01));
  const royaltyMult = artistDef.baseRoyaltyMult * (1 + (lvl - 1) * 0.12 + (hype / 100) * 0.25 + mixingLvl * 0.05);
  const streamPerMin = Math.round(artistDef.baseStreamRate * (1 + (lvl - 1) * 0.22 + (hype / 100) * 0.5 + hits * 0.15));
  const trainCost = Math.round(28000 * Math.pow(1.65, lvl - 1));
  return {lvl, hype, hits, hitBonus, royaltyMult, streamPerMin, trainCost,};
}
function TrackSheet({ booth, studio, siteKey, assignedArtistDef, assignedArtistStats, signedArtists, onSelectArtist, onGoConvert, onClose }) {
  const p = useGame((s) => s.player);
  const act = useGame((s) => s.act);
  const defaultBaseHit = STUDIO.hit_chance ?? 0.35;
  const startRecording = (trackId) => {
    const boothObj = studio?.booths?.[booth];
    const nowSec = Math.floor(Date.now() / 1000);
    const cdUntil = Number(boothObj?.cooldownUntil || 0);
    if (nowSec < cdUntil) {toast.info(`Booth #${booth + 1} is locked for 12h after a hit (${dur(cdUntil - nowSec)} left).`); return;}
    act("music_start", { booth, trackId, siteKey });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} testid="musicstudio-track-sheet">
      <div className="space-y-3 pb-2">
        <div className="border-b border-zinc-800 pb-2">
          <div className="text-[10px] font-mono font-black uppercase tracking-[0.18em] text-gold"> RECORDING BOOTH #{booth + 1} · MASTER SESSION </div>
          <h3 className="font-display text-xl uppercase text-zinc-100 tracking-wide">Select Track & Lead Artist</h3>
        </div>
        <div className="rounded-[5px] border border-zinc-700 bg-zinc-900 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">Assigned Booth Lead Artist</span>
            {assignedArtistDef && (
              <span className="rounded-[3px] border border-gold/40 bg-gold/12 px-1.5 py-0.5 text-[9.5px] font-mono font-bold uppercase text-gold"> T{assignedArtistDef.tier || 1} · {assignedArtistDef.genre} </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {signedArtists.length === 0 ? (
              <div className="w-full flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-dashed border-gold/40 bg-gold/10 p-2.5 text-xs text-zinc-200">
                <span>No label artists yet. Convert an Enforcer crew member into a permanent artist first.</span>
                {onGoConvert && (
                  <button
                    type="button"
                    onClick={() => {onClose(); onGoConvert();}}
                    className="btn-press rounded-[4px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] px-2.5 py-1 text-[10px] font-mono font-black uppercase text-white dark:text-[#0E1117]"
                  >
                    Convert Crew →
                  </button>
                )}
              </div>
            ) : (
              signedArtists.map(({ def, state, stats }) => {
                const isSelected = assignedArtistDef?.id === def.id;
                return (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => onSelectArtist(booth, def.id)}
                    data-testid={`booth-${booth}-select-artist-${def.id}`}
                    className={`btn-press flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[10.5px] font-bold uppercase transition-colors ${
                      isSelected ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-surface text-zinc-200 hover:border-gold/60"
                    }`}
                  >
                    <Mic2 className="h-3 w-3 shrink-0" />
                    <span>T{def.tier || 1} {def.stageName}</span>
                    <span className="font-mono text-[9px] opacity-85 tabular-nums"> LV{state.level} (+{Math.round(stats.hitBonus * 100)}%) </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {MUSIC_TRACKS.map((track) => {
            const cantAfford = big(p.dirty) < big(track.cost);
            const isGenreMatch = assignedArtistDef?.genre === track.genre;
            const synergyBonus = isGenreMatch ? 0.10 : 0;
            const trackBaseHit = track.baseChance ?? defaultBaseHit;
            const effHitChance = Math.min(0.95, trackBaseHit + (assignedArtistStats?.hitBonus || 0) + synergyBonus);
            const effPayout = Math.round(track.payout * (assignedArtistStats?.royaltyMult || 1) * (isGenreMatch ? 1.2 : 1));
            return (
              <button
                key={track.id}
                type="button"
                disabled={cantAfford || signedArtists.length === 0}
                onClick={() => startRecording(track.id)}
                data-testid={`musicstudio-track-${track.id}`}
                className="btn-press flex items-center gap-3 rounded-[5px] border border-zinc-700 bg-surface p-2.5 text-left hover:border-gold disabled:opacity-50 transition-colors"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border bg-zinc-900" style={{ borderColor: track.color }} >
                  <Music className="h-5 w-5" style={{ color: track.color }} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-black text-zinc-100 uppercase tracking-wide">{track.name}</span>
                    <span className="font-mono text-[9.5px] font-bold text-zinc-400 uppercase tabular-nums"> T{track.tier || 1} · {track.genre} </span>
                    {isGenreMatch && (<span className="rounded-[3px] border border-kgreen/50 bg-kgreen/25 px-1.5 py-0.5 text-[8.5px] font-mono font-bold text-kgreen uppercase"> Synergy +20% </span>)}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono uppercase text-zinc-300 tabular-nums">
                    <span className="flex items-center gap-1 text-zinc-400"><Clock className="h-3 w-3" />{dur(track.dur)}</span>
                    <span className="flex items-center gap-1 text-kgreen font-bold"><Coins className="h-3 w-3" />{cedi(effPayout)} clean</span>
                    <span className="flex items-center gap-1 text-gold font-bold"> <Sparkles className="h-3 w-3" /> {Math.round(effHitChance * 100)}% Hit </span>
                    <span className="flex items-center gap-1 text-zinc-300"><Award className="h-3 w-3 text-gold" />+{track.respect} Rep</span>
                  </div>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <span className="block font-mono text-sm font-black text-gold">{cedi(track.cost)}</span>
                  <span className="text-[9px] font-mono font-bold text-zinc-400 uppercase">Dirty Fee</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
function StudioBoothTile({idx, booth, now, siteKey, assignedArtistDef, assignedArtistStats, onStart, onReleaseResult,}) {
  const act = useGame((s) => s.act);
  const track = MUSIC_TRACKS.find((x) => x.id === booth.trackId);
  const baseHit = track?.baseChance ?? STUDIO.hit_chance ?? 0.35;
  const isGenreMatch = Boolean(track && assignedArtistDef && assignedArtistDef.genre === track.genre);
  const effHitChance = Math.min(0.95, baseHit + (assignedArtistStats?.hitBonus || 0) + (isGenreMatch ? 0.10 : 0));
  const cdUntil = Number(booth.cooldownUntil || 0);
  const onWinCooldown = !booth.trackId && now < cdUntil;
  if (onWinCooldown) {
    const cdRemaining = Math.max(0, cdUntil - now);
    const cdPct = Math.min(100, Math.max(0, Math.round(((12 * 3600 - cdRemaining) / (12 * 3600)) * 100)));
    return (
      <Card className="flex min-h-[144px] flex-col justify-between p-3 opacity-90" data-testid={`musicstudio-booth-${idx}`} >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-[3px] border border-blood/50 bg-blood/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-blood"> BOOTH #{idx + 1} · 12H LOCK </span>
            <Lock className="h-4 w-4 shrink-0 text-blood" />
          </div>
          <div className="font-display text-sm font-black uppercase tracking-wide text-zinc-100">Booth Cooldown Lock</div>
          <div className="text-[10px] font-mono text-zinc-400"> Last hit record triggered a 12-hour studio reset for Booth #{idx + 1}. </div>
        </div>
        <div className="mt-2.5 space-y-1">
          <Bar pct={cdPct} color="gold" className="h-1.5" />
          <div className="flex justify-between items-center text-[10px] font-mono font-bold text-blood uppercase tabular-nums">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{dur(cdRemaining)} left</span>
            <span className="text-zinc-400">12h Win Lock</span>
          </div>
        </div>
      </Card>
    );
  }
  if (!booth.trackId) {
    return (
      <div
        onClick={onStart}
        data-testid={`musicstudio-booth-${idx}`}
        className="btn-press cursor-pointer flex min-h-[144px] flex-col justify-between rounded-[6px] border border-dashed border-zinc-700 bg-surface p-3 hover:border-gold transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-[3px] border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-gold"> BOOTH #{idx + 1} · STANDBY </span>
          {assignedArtistDef ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-zinc-300 tabular-nums">
              <Mic2 className="h-3 w-3 text-gold" />
              T{assignedArtistDef.tier || 1} {assignedArtistDef.stageName} (+{Math.round((assignedArtistStats?.hitBonus || 0) * 100)}%)
            </span>
          ) : (
            <span className="text-[10px] font-mono text-zinc-500">No Lead Artist</span>
          )}
        </div>
        <div className="my-1.5 flex flex-col items-center justify-center gap-1 py-1.5 text-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-gold/40 bg-gold/12 text-gold"><Plus className="h-5 w-5 stroke-[2.25]" /></div>
          <span className="font-display text-sm font-black uppercase tracking-wider text-zinc-100">Book Studio Session</span>
          <span className="text-[10px] font-mono text-zinc-400">Assign artist & record hit single</span>
        </div>
      </div>
    );
  }
  const pct = Math.min(100, Math.max(0, Math.round(((now - booth.start) / Math.max(1, booth.end - booth.start)) * 100)));
  const ready = now >= booth.end;
  return (
    <Card accent={ready ? "green" : "gold"} className="flex min-h-[144px] flex-col justify-between p-3" data-testid={`musicstudio-booth-${idx}`} >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[9.5px] font-bold uppercase text-gold"> BOOTH #{idx + 1} </span>
              {track?.genre && (<span className="font-mono text-[9.5px] font-bold uppercase text-zinc-400"> · {track.genre} </span>)}
              {isGenreMatch && (<span className="rounded-[3px] border border-kgreen/50 bg-kgreen/25 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase text-kgreen"> Synergy </span>)}
            </div>
            <div className="mt-0.5 truncate font-display text-base font-black uppercase tracking-wide text-zinc-100"> {track?.name || booth.trackId} </div>
          </div>
          <Disc3 className={`h-5 w-5 shrink-0 ${ready ? "text-kgreen" : "text-gold animate-spin"}`} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-zinc-300 tabular-nums">
          <span className="inline-flex items-center gap-1 font-bold">
            <Mic2 className="h-3 w-3 text-gold" />
            {assignedArtistDef ? `T${assignedArtistDef.tier || 1} ${assignedArtistDef.stageName} (LV${assignedArtistStats?.lvl || 1})` : "Session Vocalist"}
          </span>
          <span className="text-gold font-black"> {Math.round(effHitChance * 100)}% Hit </span>
        </div>
      </div>
      <div className="mt-2.5">
        {ready ? (
          <Btn
            variant="green"
            className="payout-hero-burst w-full h-9 text-[11px] uppercase font-black tracking-wider"
            onClick={() => act("music_claim", { booth: idx, siteKey }, {onResult: (r) => {onReleaseResult(idx, track, r, effHitChance);},})}
            data-testid={`musicstudio-claim-btn-${idx}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Drop Master ({Math.round(effHitChance * 100)}% Hit)</span>
          </Btn>
        ) : (
          <div className="space-y-1">
            <Bar pct={pct} color="gold" className="h-1.5" />
            <div className="flex justify-between items-center text-[10px] font-mono font-bold text-zinc-400 uppercase tabular-nums">
              <span className="flex items-center gap-1"> <Clock className="h-3 w-3 text-gold" /> {dur(booth.end - now)} remaining </span>
              <span className="text-zinc-100 font-black">{pct}%</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
export default function MusicStudio({ siteKey = null } = {}) {
  const config = useGame((s) => s.config);
  const p = useGame((s) => s.player);
  const act = useGame((s) => s.act);
  const setTab = useGame((s) => s.setTab);
  const { confirmAction } = useConfirm();
  const now = useNow(1000);
  const [activeBooth, setActiveBooth] = useState(null);
  const [studioView, setStudioView] = useState("booths");
  const [claimReport, setClaimReport] = useState(null);
  const studioMetaId = getPlayerStudioMetaId(p);
  const scopedSiteKey = siteKey && siteKey !== "musicstudio" ? siteKey : null;
  const [artistMeta, setArtistMeta] = useState(() => loadArtistMeta(studioMetaId, Math.floor(now), scopedSiteKey));
  useEffect(() => {setArtistMeta(loadArtistMeta(studioMetaId, Math.floor(now), scopedSiteKey)); setActiveBooth(null);}, [studioMetaId, scopedSiteKey]);
  const updateArtistMeta = (updater) => {
    setArtistMeta((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (studioMetaId) {
        try {localStorage.setItem(getStorageKey(studioMetaId, scopedSiteKey), JSON.stringify(next));} catch {
          // ignore storage quota errors
        }
      }
      return next;
    });
  };
  const studio = scopedSiteKey ? p?.facility_sites?.music_studio?.[scopedSiteKey] || { booths: [], up: {} } : p?.music_studio || { booths: [], up: {} };
  const booths = studio.booths || [];
  const readyIndices = booths .map((b, idx) => (b.trackId && now >= b.end ? idx : -1)) .filter((idx) => idx >= 0);
  const regularCrew = useMemo(() => {const list = Array.isArray(p?.crew) ? p.crew : []; return list.filter((c) => !c.merc);}, [p?.crew]);
  const hasStoredActiveHits = useMemo(() => Object.values(artistMeta.artists || {}).some((st) => Array.isArray(st?.activeHits) && st.activeHits.length > 0), [artistMeta.artists]);
  const hitExpiryTick = hasStoredActiveHits ? now : 0;
  const enrichedArtists = useMemo(() => {
    const converted = Array.isArray(artistMeta.convertedArtists) ? artistMeta.convertedArtists : [];
    const legacySigned = LABEL_ARTIST_CATALOG.filter((def) => artistMeta.artists?.[def.id]?.signed && !converted.some((c) => c.id === def.id));
    const allDefs = [...converted, ...legacySigned];
    return allDefs.map((def) => {
      const state = artistMeta.artists?.[def.id] || {signed: true, level: 1, hype: 45, stamina: 100, fans: 2200 + (def.tier || 1) * 1200, hits: 0, releases: 0, cooldownUntil: 0, activeHits: [],};
      const validHits = Array.isArray(state.activeHits) ? state.activeHits.filter((h) => Number(h.expiresAt || 0) > hitExpiryTick) : [];
      const cleanState = { ...state, signed: true, activeHits: validHits };
      const stats = getArtistComputedStats(def, cleanState, studio.up);
      return { def, state: cleanState, stats };
    });
  }, [artistMeta.convertedArtists, artistMeta.artists, studio.up, hitExpiryTick]);
  const signedArtists = enrichedArtists;
  const totalStreamPerMin = useMemo(() => {
    return signedArtists.reduce((sum, a) => {const hasActiveHit = Array.isArray(a.state.activeHits) && a.state.activeHits.length > 0; return sum + (hasActiveHit ? a.stats.streamPerMin : 0);}, 0);
  }, [signedArtists]);
  const totalFans = useMemo(() => signedArtists.reduce((sum, a) => sum + Number(a.state.fans || 0), 0), [signedArtists]);
  const accruedStreamingCash = useMemo(() => {
    if (totalStreamPerMin <= 0) return 0;
    const elapsedSec = Math.max(0, Math.min(7200, now - Number(artistMeta.lastStreamClaimAt || now)));
    return Math.floor((totalStreamPerMin / 60) * elapsedSec);
  }, [now, artistMeta.lastStreamClaimAt, totalStreamPerMin]);
  const assignArtistToBooth = (boothIdx, artistId) => {
    updateArtistMeta((prev) => ({...prev, boothArtists: {...(prev.boothArtists || {}), [boothIdx]: artistId,},}));
    const found = signedArtists.find((a) => a.def.id === artistId)?.def;
    if (found) {toast.success(`Assigned T${found.tier || 1} ${found.name} as Lead Artist for Booth #${boothIdx + 1}.`);}
  };
  const handleConvertCrewToArtist = (crewMember) => {
    if (!crewMember) return;
    const arch = String(crewMember.arch || crewMember.archetype || "").toLowerCase();
    if (arch !== "enforcer") {toast.error(`${crewMember.name} is a ${arch || "operative"} and cannot be converted. Only Enforcers can become agents for Studio.`); return;}
    if (regularCrew.length <= 1) {toast.error("Cannot convert your last crew member. Hire another recruit in Crew Agency first."); return;}
    if (crewMember.assign?.startsWith("heist")) {toast.error(`${crewMember.name} is currently assigned to a heist. Unassign them first.`); return;}
    if (crewMember.assign?.startsWith("listed")) {toast.error(`${crewMember.name} is listed on the Mercenary Exchange. Delist them first.`); return;}
    if (crewMember.assign?.startsWith("build:")) {toast.error(`${crewMember.name} is currently on a construction crew. Wait for the build to finish first.`); return;}
    if (crewMember.assign?.startsWith("trafficking:")) {toast.error(`${crewMember.name} is currently on a smuggling run. Wait for them to return first.`); return;}
    if (crewMember.assign?.startsWith("project:")) {toast.error(`${crewMember.name} is working on a syndicate project. Wait for it to finish first.`); return;}
    if (crewMember.status === "kidnapped") {toast.error(`${crewMember.name} is currently kidnapped and cannot enter the studio.`); return;}
    const rating = computeCrewArtistRating(crewMember);
    const tierDef = getArtistTierForRating(rating);
    const genre = ARCH_TO_GENRE[crewMember.arch] || "Afrobeats";
    const firstWord = String(crewMember.name || "Artist").trim().split(/\s+/)[0];
    const carrySalary = calcEffectiveDailyRate(crewMember);
    confirmAction(
      `Sign ${crewMember.name} Permanently?`,
      `${crewMember.name} (Rating ${rating}) will permanently leave your regular Crew Roster and become a Tier ${tierDef.tier} ${tierDef.name} (${genre}) on your Record Label. Keeps ${cedi(carrySalary)}/d daily salary on syndicate payroll. Any equipped gear returns to your Armory.`,
      () => {
        const res = act("convert_crew", { crew_id: crewMember.id, destination: "Obuasi Records" }, { confirmed: true });
        if (!res?.ok) {toast.error(res?.error || "Could not convert crew member."); return;}
        const preConvertSalary = Number(res.result?.salary || carrySalary);
        const newArtistId = `artist_crew_${crewMember.id}_${Date.now()}`;
        const newArtistDef = {
          id: newArtistId,
          sourceCrewId: crewMember.id,
          name: crewMember.name,
          stageName: firstWord,
          title: `Tier ${tierDef.tier} ${tierDef.name}`,
          genre,
          tier: tierDef.tier,
          tierName: tierDef.name,
          rating,
          originArch: crewMember.arch || "operative",
          originLvl: crewMember.lvl || 1,
          dailyRate: preConvertSalary,
          daily_rate: preConvertSalary,
          look: crewMember.look || null,
          gender: crewMember.look?.gender || crewMember.gender || null,
          baseHitBonus: tierDef.baseHitBonus,
          baseRoyaltyMult: tierDef.baseRoyaltyMult,
          baseStreamRate: tierDef.baseStreamRate,
          color: tierDef.color,
          bio: `Former LV${crewMember.lvl || 1} ${crewMember.arch || "operative"} (Rating ${rating}) signed permanently to Obuasi Records as a ${tierDef.name}.`,
        };
        updateArtistMeta((prev) => {
          const nextConverted = [newArtistDef, ...(prev.convertedArtists || [])];
          const nextBoothArtists = { ...(prev.boothArtists || {}) };
          for (let i = 0; i < booths.length; i++) {if (!nextBoothArtists[i]) {nextBoothArtists[i] = newArtistId; break;}}
          return {
            ...prev,
            convertedArtists: nextConverted,
            boothArtists: nextBoothArtists,
            artists: {...(prev.artists || {}), [newArtistId]: {signed: true, level: 1, hype: 45, stamina: 100, fans: 2200 + tierDef.tier * 1200, hits: 0, releases: 0, cooldownUntil: 0, activeHits: [],},},
          };
        });
        toast.success(`${crewMember.name} converted permanently into Tier ${tierDef.tier} ${tierDef.name} (${genre})!`);
      }
    );
  };
  const handleReleaseResult = (boothIdx, track, r, effHitChance, options = {}) => {
    const assignedId = artistMeta.boothArtists?.[boothIdx] || signedArtists[0]?.def.id;
    const assignedObj = enrichedArtists.find((a) => a.def.id === assignedId) || signedArtists[0];
    const isGenreMatch = Boolean(track && assignedObj && assignedObj.def.genre === track.genre);
    const trackBaseHit = track?.baseChance ?? STUDIO.hit_chance ?? 0.35;
    const rescueProb = Math.min(1, Math.max(0, effHitChance - trackBaseHit) / Math.max(0.01, 1 - trackBaseHit));
    const rescuedByArtist = !r?.hit && assignedObj && Math.random() < rescueProb;
    const effectiveHit = Boolean(r?.hit || rescuedByArtist);
    const mixingLvl = Number(studio.up?.mixing || 0);
    const basePayout = r?.hit ? Number(r?.payout || 0) : rescuedByArtist ? Math.floor((track?.payout || 140000) * (1 + mixingLvl * 0.1)) : 0;
    const artistBonusCut = effectiveHit && assignedObj ? Math.round((track?.payout || 12000) * Math.max(0.15, (assignedObj.stats.royaltyMult - 1) + (isGenreMatch ? 0.2 : 0))) : 0;
    if (rescuedByArtist && effectiveHit) {act("music_booth_cooldown", { booth: boothIdx, until: now + 12 * 3600, siteKey: scopedSiteKey }, { silent: true });}
    if (rescuedByArtist || artistBonusCut > 0) {
      const grantAmt = rescuedByArtist ? Math.round(basePayout + artistBonusCut) : artistBonusCut;
      if (grantAmt > 0) {
        act("music_artist_spend", {
          rewardClean: grantAmt,
          respect: rescuedByArtist ? track?.respect || 15 : 0,
          category: "Music Studio",
          label: `Artist Royalty Cut: ${track?.name || "Hit Single"}`,
          opWin: Boolean(effectiveHit),
          opKey: "musicstudio",
        });
      }
    }
    const hypeGain = effectiveHit ? 16 : 4;
    const fansGain = effectiveHit ? 3500 : 450;
    if (assignedObj) {
      updateArtistMeta((prev) => {
        const hadActiveHit = Object.values(prev.artists || {}).some((st) => Array.isArray(st?.activeHits) && st.activeHits.some((h) => Number(h.expiresAt || 0) > now));
        const cur = prev.artists?.[assignedObj.def.id] || {};
        const activeHits = Array.isArray(cur.activeHits) ? cur.activeHits.filter((h) => Number(h.expiresAt || 0) > now) : [];
        if (effectiveHit) {activeHits.push({trackName: track?.name || "Hit Single", genre: track?.genre || "Afrobeats", expiresAt: now + 8 * 3600,});}
        return {
          ...prev,
          lastStreamClaimAt: effectiveHit && !hadActiveHit ? now : prev.lastStreamClaimAt,
          platinumPlaques: Number(prev.platinumPlaques || 0) + (effectiveHit ? 1 : 0),
          artists: {
            ...prev.artists,
            [assignedObj.def.id]: {
              ...cur,
              releases: Number(cur.releases || 0) + 1,
              hits: Number(cur.hits || 0) + (effectiveHit ? 1 : 0),
              hype: Math.min(100, Number(cur.hype || 25) + hypeGain),
              fans: Number(cur.fans || 1000) + fansGain,
              activeHits,
            },
          },
        };
      });
    }
    const trackName = r?.trackName || track?.name || "Master Single";
    const artistName = assignedObj?.def.stageName || "Studio Artist";
    const artistLevel = assignedObj?.state.level || 1;
    const totalEarned = effectiveHit ? basePayout + artistBonusCut : 0;
    const respectEarned = effectiveHit ? Number(r?.respect || track?.respect || 15) : 0;
    const xpEarned = effectiveHit ? 40 : 0;
    if (Array.isArray(options.batchCollector)) {
      options.batchCollector.push({
        boothIdx,
        trackName,
        genre: track?.genre || "Afrobeats",
        artistName,
        artistLevel,
        isGenreMatch,
        effectiveHit,
        rescuedByArtist,
        effHitChance: effHitChance || track?.baseChance || 0.35,
        basePayout,
        artistBonusCut,
        totalEarned,
        respectEarned,
        xpEarned,
        hypeGain,
        fansGain,
      });
      return;
    }
    setClaimReport({
      domain: "studio",
      kind: "release",
      success: effectiveHit,
      currency: "clean",
      kicker: effectiveHit ? rescuedByArtist ? "Studio Master • Artist Star-Power Hit" : "Studio Master • Platinum Hit" : "Studio Master • Chart Underperformance",
      title: trackName,
      subtitle: effectiveHit
        ? `"${trackName}" ft. ${artistName} charted #1 across Ghana and is now streaming clean royalties for 8 hours.`
        : `"${trackName}" missed the charts this drop. Coach ${artistName}, raise Hype, or pair a matching genre to boost hit odds.`,
      totalCash: totalEarned,
      respect: respectEarned,
      xp: xpEarned,
      activeHitBadge: effectiveHit ? "8-Hour Charting Hit Active" : null,
      details: [
        {label: "Booth & Genre", value: `Booth #${boothIdx + 1} • ${track?.genre || "Afrobeats"}${isGenreMatch ? " (+10% Match)" : ""}`, tone: isGenreMatch ? "gold" : undefined,},
        {label: "Lead Artist", value: `T${assignedObj?.def.tier || 1} ${artistName} (LV ${artistLevel})`,},
        {label: "Hit Chance Rolled", value: `${Math.round((effHitChance || track?.baseChance || 0.35) * 100)}%`, tone: effectiveHit ? "green" : "red",},
        {label: `Base Master Payout${mixingLvl > 0 ? ` (Mix +${mixingLvl * 10}%)` : ""}`, value: effectiveHit ? cedi(basePayout) : "GH₵0", tone: effectiveHit ? "green" : "red",},
        {
          label: `Artist Royalty Cut (${(assignedObj?.stats.royaltyMult || 1).toFixed(2)}x${isGenreMatch ? " +20%" : ""})`,
          value: artistBonusCut > 0 ? `+${cedi(artistBonusCut)}` : "GH₵0",
          tone: artistBonusCut > 0 ? "gold" : undefined,
        },
      ],
      gains: assignedObj ? [{ label: `${artistName} Hype`, value: `+${hypeGain}%`, icon: "trend" }, { label: `${artistName} Fans`, value: `+${fmt(fansGain)}`, icon: "users" },] : [],
    });
  };
  const handleClaimStreams = () => {
    if (accruedStreamingCash < 50) {toast.info("Streaming royalties are still accumulating. Let your label artists build catalog spins!"); return;}
    const amt = accruedStreamingCash;
    const elapsedSec = Math.max(0, Math.min(7200, now - Number(artistMeta.lastStreamClaimAt || now)));
    const activeHitArtists = signedArtists.filter((a) => Array.isArray(a.state.activeHits) && a.state.activeHits.length > 0);
    const totalActiveHits = activeHitArtists.reduce((sum, a) => sum + a.state.activeHits.length, 0);
    const nextLifetimeStreams = Number(artistMeta.totalStreamsEarned || 0) + amt;
    act("music_artist_spend", {rewardClean: amt, category: "Music Studio", label: "8-Hour Hit Streaming & Airplay Royalties",});
    updateArtistMeta((prev) => ({...prev, lastStreamClaimAt: now, totalStreamsEarned: Number(prev.totalStreamsEarned || 0) + amt,}));
    setClaimReport({
      domain: "studio",
      kind: "streams",
      success: true,
      currency: "clean",
      kicker: "Obuasi Label • Streaming & Airplay",
      title: "Streaming Royalties Claimed",
      subtitle: `Collected clean cash royalties accrued across ${dur(Math.max(1, elapsedSec))} of active radio and streaming spins.`,
      totalCash: amt,
      respect: 0,
      xp: 0,
      activeHitBadge: `${totalActiveHits} Active 8-Hour Hit${totalActiveHits === 1 ? "" : "s"}`,
      details: [
        { label: "Stream Yield", value: cedi(totalStreamPerMin), tone: "green" },
        { label: "Accrual Window", value: dur(Math.max(1, elapsedSec)) },
        { label: "Charting Artists", value: `${activeHitArtists.length} Active` },
        { label: "Lifetime Stream Royalties", value: cedi(nextLifetimeStreams), tone: "gold" },
      ],
      gains: [{ label: "Label Fanbase", value: fmt(totalFans), icon: "users" }, { label: "Platinum Plaques", value: `${artistMeta.platinumPlaques || 0}`, icon: "coins" },],
      itemsTitle: "Charting Artists Contributing",
      items: activeHitArtists.map((a) => ({
        name: `T${a.def.tier || 1} ${a.def.stageName} (LV ${a.state.level})`,
        meta: `${a.def.genre} • ${a.state.activeHits.length} active hit${a.state.activeHits.length === 1 ? "" : "s"}`,
        success: true,
        rightPrimary: cedi(a.stats.streamPerMin),
        rightSecondary: `${fmt(a.state.fans)} fans`,
      })),
    });
  };
  const handleTrainArtist = (artistDef, state, stats) => {
    if (state.level >= 10) return;
    if (big(p?.dirty || 0) < big(stats.trainCost) && big(p?.clean || 0) < big(stats.trainCost)) {toast.error(`Need ${cedi(stats.trainCost)} for Vocal & Stage Coaching.`); return;}
    const curLvl = Number(state.level || 1);
    act(
      "music_artist_spend",
      {
        cost: stats.trainCost,
        label: `Vocal & Stage Coaching LV${curLvl + 1}: ${artistDef.stageName}`,
        confirmUpgrade: {
          title: "Confirm Artist Coaching",
          name: `${artistDef.stageName} · Vocal & Stage Coaching`,
          desc: "Elevates studio performance: +2.5% hit chance, +12% royalty multiplier, +22% passive streams, +12% Hype, and +1.8K Fans.",
          level: curLvl,
          nextLevel: Math.min(10, curLvl + 1),
          max: 10,
        },
      },
      {
        onResult: () => {
          updateArtistMeta((prev) => ({
            ...prev,
            artists: {
              ...prev.artists,
              [artistDef.id]: {...prev.artists[artistDef.id], level: Math.min(10, curLvl + 1), hype: Math.min(100, Number(state.hype || 25) + 12), stamina: 100, fans: Number(state.fans || 1000) + 1800,},
            },
          }));
          toast.success(`${artistDef.stageName} leveled up to LV ${curLvl + 1}! Hit bonus & royalty multiplier increased.`);
        },
      }
    );
  };
  const handleRunPromoGig = (artistDef, state, _stats, gig) => {
    if (now < Number(state.cooldownUntil || 0)) {toast.info(`${artistDef.stageName} is resting after tour duty (${dur(state.cooldownUntil - now)} left).`); return;}
    if (big(p?.dirty || 0) < big(gig.cost) && big(p?.clean || 0) < big(gig.cost)) {toast.error(`Need ${cedi(gig.cost)} booking fee for ${gig.name}.`); return;}
    const res = act("music_artist_spend", {cost: gig.cost, category: "Music Studio", label: `Promo gig hype boost: ${gig.name} (${artistDef.stageName})`,});
    if (!res?.ok) return;
    updateArtistMeta((prev) => ({
      ...prev,
      artists: {
        ...prev.artists,
        [artistDef.id]: {...prev.artists[artistDef.id], hype: Math.min(100, Number(state.hype || 20) + gig.hypeGain), fans: Number(state.fans || 1000) + gig.fansGain, cooldownUntil: now + gig.cooldownSec,},
      },
    }));
    toast.success(`${artistDef.stageName} crushed ${gig.name}! +${gig.hypeGain}% Hype & +${fmt(gig.fansGain)} Fans!`);
  };
  const activeBoothArtistId = activeBooth !== null ? artistMeta.boothArtists?.[activeBooth] || signedArtists[0]?.def.id : null;
  const activeBoothArtistObj = enrichedArtists.find((a) => a.def.id === activeBoothArtistId) || signedArtists[0];
  return (
    <div className="space-y-4 pb-10" data-testid="musicstudio-page">
      <Card className="p-0 overflow-hidden">
        <div className="border-b border-zinc-800 bg-zinc-900 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-gold/40 bg-gold/12 text-gold"><Music className="h-4.5 w-4.5 stroke-[2.25]" /></div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-gold">OBUASI HIGHLIFE & AFROBEATS LABEL</div>
              <h1 className="font-display text-lg sm:text-xl font-black uppercase tracking-wide text-zinc-100 leading-none">Music Studio & Artist Roster</h1>
            </div>
          </div>
          <Btn
            variant={accruedStreamingCash >= 50 ? "green" : "gold"}
            onClick={handleClaimStreams}
            data-testid="musicstudio-claim-streams-btn"
            className={`h-8 px-3 text-[11px] font-black tabular-nums ${accruedStreamingCash >= 50 ? "payout-hero-burst" : ""}`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Claim Streams ({cedi(accruedStreamingCash)})</span>
          </Btn>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3">
          <Stat label="Label Artists" value={`${signedArtists.length}`} sub={`${fmt(totalFans)} Fans`} color="text-gold" />
          <Stat label="Studio Booths" value={`${booths.length} / ${STUDIO.max_booths}`} sub={`${readyIndices.length} Ready`} color="text-zinc-100" />
          <Stat label="Stream Rate" value={`${cedi(totalStreamPerMin)}/m`} sub={`+${artistMeta.platinumPlaques || 0} Plaques`} color="text-kgreen" />
          <Stat
            label="Top Hit Chance"
            value={`${Math.round(Math.min(0.95, (STUDIO.hit_chance ?? 0.35) + Math.max(0, ...signedArtists.map((a) => a.stats.hitBonus)) + 0.1) * 100)}%`}
            sub="Base 35%–10% by Tier"
            color="text-gold"
          />
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setStudioView("booths")}
          data-testid="musicstudio-tab-booths"
          className={`btn-press flex items-center justify-center gap-2 rounded-[4px] border py-2 px-3 font-display text-xs sm:text-sm font-black uppercase tracking-wider transition-colors ${
            studioView === "booths" ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <Disc3 className="h-4 w-4 shrink-0" />
          <span>Booths ({booths.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setStudioView("artists")}
          data-testid="musicstudio-tab-artists"
          className={`btn-press flex items-center justify-center gap-2 rounded-[4px] border py-2 px-3 font-display text-xs sm:text-sm font-black uppercase tracking-wider transition-colors ${
            studioView === "artists" ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <Mic2 className="h-4 w-4 shrink-0" />
          <span>Artists ({signedArtists.length})</span>
        </button>
      </div>
      {studioView === "booths" ? (
        <div className="space-y-4">
          <SectionTitle title="Studio Booths & Acoustic Hardware" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Card className="p-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono font-bold text-zinc-400 uppercase">Expand Booths</div>
                <div className="font-display text-lg font-black text-zinc-100">{booths.length} / {STUDIO.max_booths} Booths</div>
                <div className="text-[10px] font-mono text-zinc-400">Record multiple singles in parallel</div>
              </div>
              <Btn
                variant="gold"
                disabled={booths.length >= STUDIO.max_booths || big(p?.clean || 0) < big(Math.floor(STUDIO.booth_cost * Math.pow(STUDIO.booth_growth, booths.length)))}
                onClick={() => act("music_buy_booth", { siteKey: scopedSiteKey })}
                className="h-8 px-2.5 text-[10px] uppercase font-black shrink-0"
                data-testid="musicstudio-buy-booth-btn"
              >
                <Plus className="h-3.5 w-3.5" />
                <span> {booths.length >= STUDIO.max_booths ? "Max" : `${cedi(Math.floor(STUDIO.booth_cost * Math.pow(STUDIO.booth_growth, booths.length)))} Clean`} </span>
              </Btn>
            </Card>
            {Object.entries(STUDIO.upgrades).map(([upKey, upDef]) => {
              const currentLvl = studio.up?.[upKey] || 0;
              const cost = Math.round(upDef.cost * Math.pow(1.8, currentLvl));
              const maxed = currentLvl >= upDef.max;
              return (
                <Card key={upKey} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-black text-gold uppercase">LV {currentLvl}/{upDef.max}</div>
                    <div className="font-display text-sm font-black uppercase text-zinc-100 truncate">{upDef.name}</div>
                    <div className="text-[10px] font-mono text-zinc-400 truncate">{upDef.desc}</div>
                  </div>
                  <Btn
                    variant="green"
                    disabled={maxed || big(p?.clean || 0) < big(cost)}
                    onClick={() => act("music_upgrade", { upId: upKey, siteKey: scopedSiteKey })}
                    className="h-8 px-2.5 text-[10px] uppercase font-black shrink-0"
                    data-testid={`musicstudio-upgrade-${upKey}`}
                  >
                    {maxed ? "Max" : cedi(cost)}
                  </Btn>
                </Card>
              );
            })}
          </div>
          {readyIndices.length > 1 && (
            <Btn
              variant="green"
              className="w-full h-10 text-xs font-black uppercase tracking-wider"
              onClick={() => {
                const batchCollector = [];
                readyIndices.forEach((idx) => {
                  const b = booths[idx];
                  const tr = MUSIC_TRACKS.find((x) => x.id === b?.trackId);
                  const aId = artistMeta.boothArtists?.[idx] || signedArtists[0]?.def.id;
                  const aObj = enrichedArtists.find((x) => x.def.id === aId) || signedArtists[0];
                  const effHit = Math.min(0.95, (tr?.baseChance ?? STUDIO.hit_chance ?? 0.35) + (aObj?.stats.hitBonus || 0) + (tr && aObj?.def.genre === tr.genre ? 0.1 : 0));
                  act("music_claim", { booth: idx, siteKey: scopedSiteKey }, {onResult: (r) => handleReleaseResult(idx, tr, r, effHit, { batchCollector }),});
                });
                if (batchCollector.length > 0) {
                  const hitsCount = batchCollector.filter((x) => x.effectiveHit).length;
                  const totalCash = batchCollector.reduce((s, x) => s + x.totalEarned, 0);
                  const totalBase = batchCollector.reduce((s, x) => s + x.basePayout, 0);
                  const totalArtistBonus = batchCollector.reduce((s, x) => s + x.artistBonusCut, 0);
                  const totalRespect = batchCollector.reduce((s, x) => s + x.respectEarned, 0);
                  const totalXp = batchCollector.reduce((s, x) => s + x.xpEarned, 0);
                  const totalFansGain = batchCollector.reduce((s, x) => s + x.fansGain, 0);
                  setClaimReport({
                    domain: "studio",
                    kind: "batch",
                    success: hitsCount > 0,
                    currency: "clean",
                    kicker: `Batch Studio Drop • ${batchCollector.length} Booths`,
                    title: hitsCount > 0 ? `${hitsCount}/${batchCollector.length} Platinum Hits` : `0/${batchCollector.length} Masters Charted`,
                    subtitle:
                      hitsCount > 0
                        ? `Released ${batchCollector.length} masters across your booths. ${hitsCount} charted #1 and activated 8-hour streaming royalties.`
                        : `All ${batchCollector.length} releases missed the charts. Coach your artists, boost Hype, or match track genres.`,
                    totalCash,
                    respect: totalRespect,
                    xp: totalXp,
                    activeHitBadge: hitsCount > 0 ? `${hitsCount}x 8-Hour Hit${hitsCount > 1 ? "s" : ""} Active` : null,
                    details: [
                      {label: "Chart Hit Rate", value: `${hitsCount} / ${batchCollector.length} Charted`, tone: hitsCount > 0 ? "green" : "red",},
                      {label: "Combined Base Payouts", value: cedi(totalBase), tone: totalBase > 0 ? "green" : undefined,},
                      {label: "Combined Artist Royalty Cuts", value: totalArtistBonus > 0 ? `+${cedi(totalArtistBonus)}` : "GH₵0", tone: totalArtistBonus > 0 ? "gold" : undefined,},
                    ],
                    gains: [{ label: "New Label Fans", value: `+${fmt(totalFansGain)}`, icon: "users" }, {label: "Platinum Plaques", value: `+${hitsCount}`, icon: "coins",},],
                    itemsTitle: "Booth-by-Booth Release Log",
                    items: batchCollector.map((it) => ({
                      name: `Booth #${it.boothIdx + 1}: ${it.trackName}`,
                      meta: `${it.artistName} (LV ${it.artistLevel}) • ${it.genre}${it.isGenreMatch ? " ★" : ""} • ${Math.round(it.effHitChance * 100)}% odds`,
                      success: it.effectiveHit,
                      rightPrimary: it.effectiveHit ? `+${cedi(it.totalEarned)}` : "FLOP",
                      rightSecondary: it.effectiveHit ? `+${it.respectEarned} Rep • 8h Hit` : `+${fmt(it.fansGain)} fans`,
                    })),
                  });
                }
              }}
              data-testid="musicstudio-claim-all-btn"
            >
              <Sparkles className="h-4 w-4" />
              <span>Release All Ready Masters ({readyIndices.length})</span>
            </Btn>
          )}
          {booths.length === 0 ? (
            <Card className="p-5 text-center space-y-3 border-dashed border-zinc-700">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[5px] border border-gold/40 bg-gold/12 text-gold"><Disc3 className="h-5 w-5" /></div>
              <div>
                <h3 className="font-display text-base font-black uppercase text-zinc-100">No Studio Booths Owned</h3>
                <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1">Purchase your first Recording Booth and convert an Enforcer crew member into a permanent label artist.</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Btn
                  variant="gold"
                  disabled={big(p?.clean || 0) < big(Math.floor(STUDIO.booth_cost * Math.pow(STUDIO.booth_growth, booths.length)))}
                  onClick={() => act("music_buy_booth", { siteKey: scopedSiteKey })}
                  className="h-9 px-3 text-xs font-black uppercase"
                  data-testid="musicstudio-buy-first-booth-btn"
                >
                  <Plus className="h-4 w-4" />
                  <span> Buy Booth #1 ({cedi(Math.floor(STUDIO.booth_cost * Math.pow(STUDIO.booth_growth, booths.length)))} Clean) </span>
                </Btn>
                <Btn variant="ghost" onClick={() => setStudioView("artists")} className="h-9 px-3 text-xs font-black uppercase" > <Mic2 className="h-4 w-4" /> <span>Convert Crew to Artist</span> </Btn>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {booths.map((booth, idx) => {
                const assignedId = artistMeta.boothArtists?.[idx] || signedArtists[0]?.def.id;
                const assignedObj = enrichedArtists.find((a) => a.def.id === assignedId) || signedArtists[0];
                return (
                  <div key={idx} className="space-y-1.5">
                    <StudioBoothTile
                      idx={idx}
                      booth={booth}
                      now={now}
                      siteKey={scopedSiteKey}
                      assignedArtistDef={assignedObj?.def}
                      assignedArtistStats={assignedObj?.stats}
                      onStart={() => {
                        const cdUntil = Number(booth.cooldownUntil || 0);
                        if (now < cdUntil) {toast.info(`Booth #${idx + 1} is locked for 12h after a hit (${dur(cdUntil - now)} left).`); return;}
                        setActiveBooth(idx);
                      }}
                      onReleaseResult={handleReleaseResult}
                    />
                    <div className="flex items-center justify-between gap-1.5 rounded-[5px] border border-zinc-700 bg-zinc-900 px-2.5 py-1.5">
                      <span className="text-[9.5px] font-mono font-bold uppercase text-zinc-400 shrink-0">Lead:</span>
                      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                        {signedArtists.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => setStudioView("artists")}
                            className="btn-press rounded-[3px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] px-2 py-0.5 text-[9.5px] font-mono font-black uppercase text-white dark:text-[#0E1117] whitespace-nowrap"
                          >
                            Convert Enforcer →
                          </button>
                        ) : (
                          signedArtists.map(({ def }) => {
                            const active = assignedObj?.def.id === def.id;
                            return (
                              <button
                                key={def.id}
                                type="button"
                                onClick={() => assignArtistToBooth(idx, def.id)}
                                className={`btn-press rounded-[3px] border px-2 py-0.5 text-[9.5px] font-mono font-bold uppercase whitespace-nowrap transition-colors ${
                                  active ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "border-zinc-700 bg-surface text-zinc-300 hover:border-gold/60"
                                }`}
                              >
                                T{def.tier || 1} {def.stageName} ({def.genre})
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5" data-testid="musicstudio-artists-meta">
          <OperationCrewConversion
            sectionTestId="convert-crew-artist-section"
            cardTestIdPrefix="convert-artist-card"
            btnTestIdPrefix="convert-artist-btn"
            kicker="Permanent Record Deal"
            title="Convert Crew to Artist"
            tierLadder={ARTIST_TIER_LADDER}
            regularCrew={regularCrew}
            player={p}
            config={config}
            requiredArchetype="enforcer"
            operationLabel="Studio"
            computeRating={computeCrewArtistRating}
            getTierForRating={getArtistTierForRating}
            getSpecialty={(c) => ARCH_TO_GENRE[c.arch] || "Afrobeats"}
            formatMetrics={(tierDef) => ({line1: `+${Math.round(tierDef.baseHitBonus * 100)}% Hit`, line2: `${tierDef.baseRoyaltyMult.toFixed(2)}× Pay`, line3: `${cedi(tierDef.baseStreamRate)}/m`,})}
            onConvert={handleConvertCrewToArtist}
            onOpenCrew={() => setTab("crew")}
            lastCrewWarning="You must keep at least 1 active operative in your Crew Roster. Hire another Enforcer to sign a crew member to your label permanently."
          />
          <div className="space-y-3">
            <SectionTitle
              kicker="Converted Label Roster"
              title={`Active Label Artists (${signedArtists.length})`}
              right={<span className="text-[11px] font-mono font-bold text-gold"> Match Genre for +20% Payout & +10% Hit </span>}
            />
            {signedArtists.length === 0 ? (
              <Card className="p-5 text-center space-y-2 border-dashed border-zinc-700">
                <Mic2 className="h-7 w-7 text-zinc-500 mx-auto" />
                <div className="font-display text-base font-black uppercase text-zinc-100">No Label Artists Yet</div>
                <p className="text-xs text-zinc-400 max-w-md mx-auto">Select an eligible Enforcer above to sign them permanently to your Record Label.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {signedArtists.map(({ def, state, stats }) => {
                  const onCooldown = now < Number(state.cooldownUntil || 0);
                  const assignedBoothIdx = Object.entries(artistMeta.boothArtists || {}).find(([bIdx, aId]) => Number(bIdx) < booths.length && aId === def.id)?.[0];
                  return (
                    <Card key={def.id} accent="gold" className="p-3 space-y-2.5" data-testid={`artist-card-${def.id}`} >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {def.look ? (
                            <div className="shrink-0 rounded-[5px] border bg-zinc-900 overflow-hidden" style={{ borderColor: def.color }} >
                              <Portrait crew={{ look: def.look, arch: def.originArch }} player={p} config={config} gender={def.gender} size={44} />
                            </div>
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] border bg-zinc-900 text-white" style={{ borderColor: def.color }} >
                              <Mic2 className="h-5 w-5" style={{ color: def.color }} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-display text-base font-black uppercase tracking-wide text-zinc-100">{def.name}</h3>
                              <span className="rounded-[3px] border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tabular-nums" style={{ color: def.color }} >
                                T{def.tier || 1} · LV {state.level}
                              </span>
                              {assignedBoothIdx !== undefined && (
                                <span className="rounded-[3px] border border-gold/40 bg-gold/12 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-gold"> Booth #{Number(assignedBoothIdx) + 1} </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10.5px] font-mono text-zinc-400 tabular-nums">
                              <span className="text-gold font-bold">{def.genre}</span>
                              <span>·</span>
                              <span>{def.tierName || "Artist"}</span>
                              {String(def.id || "").startsWith("artist_crew_") || def.sourceCrewId ? (
                                <>
                                  <span>·</span>
                                  <span className="text-zinc-300">Wage {cedi(estimateConvertedSpecialistSalary(def))}/d</span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        <Btn
                          variant="gold"
                          disabled={state.level >= 10}
                          onClick={() => handleTrainArtist(def, state, stats)}
                          data-testid={`coach-artist-${def.id}`}
                          className="h-8 px-3 text-[10.5px] font-black shrink-0 tabular-nums"
                        >
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span> {state.level >= 10 ? "MAX LV 10" : `Coach LV${state.level + 1} (${cedi(stats.trainCost)})`} </span>
                        </Btn>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">Hit Bonus</div>
                          <div className="text-sm font-black text-gold"> +{Math.round(stats.hitBonus * 100)}% </div>
                        </div>
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">Royalty Mult</div>
                          <div className="text-sm font-black text-kgreen">{stats.royaltyMult.toFixed(2)}×</div>
                        </div>
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">8h Hit Streams</div>
                          <div className={`text-sm font-black ${state.activeHits?.length > 0 ? "text-gold" : "text-zinc-500"}`}> {state.activeHits?.length > 0 ? `${cedi(stats.streamPerMin)}/m` : "GH₵0/m"} </div>
                        </div>
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">Hype & Fans</div>
                          <div className="text-sm font-black text-zinc-100"> {stats.hype}% · {fmt(state.fans || 0)} </div>
                        </div>
                      </div>
                      <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-mono">
                        {Array.isArray(state.activeHits) && state.activeHits.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                            <span className="text-kgreen font-bold uppercase"> {state.activeHits.length} Active Hit{state.activeHits.length > 1 ? "s" : ""}: </span>
                            {state.activeHits.map((h, hIdx) => (
                              <span key={hIdx} className="rounded-[3px] border border-kgreen/40 bg-kgreen/20 px-1.5 py-0.5 text-[9px] font-bold text-kgreen" >
                                "{h.trackName}" ({dur(Math.max(0, h.expiresAt - now))})
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-500">No active charting hit (Hits stream for 8 hours after release)</span>
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tabular-nums">
                          <span className="text-zinc-400"> Chart Hype ({stats.hype}% · {state.hits || 0} Hits) </span>
                          {onCooldown ? (<span className="text-gold"> Cooldown: {dur(state.cooldownUntil - now)} </span>) : (<span className="text-kgreen">Ready for Promo</span>)}
                        </div>
                        <Bar pct={stats.hype} color="gold" className="h-1.5" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                        {PROMO_GIGS.map((gig) => (
                          <button
                            key={gig.id}
                            type="button"
                            disabled={onCooldown}
                            onClick={() => handleRunPromoGig(def, state, stats, gig)}
                            data-testid={`artist-${def.id}-gig-${gig.id}`}
                            className="btn-press flex flex-col justify-between rounded-[4px] border border-zinc-700 bg-zinc-900 p-2 text-left hover:border-gold disabled:opacity-50 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display text-xs font-black uppercase text-zinc-100 truncate">{gig.name}</span>
                              <span className="font-mono text-[9.5px] font-bold text-kgreen shrink-0 tabular-nums">+{gig.hypeGain}%</span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[10px] font-mono font-bold tabular-nums">
                              <span className="text-gold">{cedi(gig.cost)}</span>
                              <span className="text-zinc-400">+{fmt(gig.fansGain)} Fans</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {activeBooth !== null && (
        <TrackSheet
          booth={activeBooth}
          studio={studio}
          siteKey={scopedSiteKey}
          assignedArtistDef={activeBoothArtistObj?.def}
          assignedArtistStats={activeBoothArtistObj?.stats}
          signedArtists={signedArtists}
          onSelectArtist={assignArtistToBooth}
          onGoConvert={() => setStudioView("artists")}
          onClose={() => setActiveBooth(null)}
        />
      )}
      <OperationClaimModal open={Boolean(claimReport)} report={claimReport} onClose={() => setClaimReport(null)} />
    </div>
  );
}
