import { lazy, Suspense, useMemo, useState } from "react";
import { toast } from "../../../lib/toastGate";
import { LUXURY_CATALOG } from "../../../data/luxury";
import { computeTideSnapshot, SYNODIC_MONTH_DAYS } from "../../../components/three/pixel";
import { computeWorldAtmosphereModifiers } from "../../../engine/worldAtmosphereMods";
import { saveTestClock, testClock, useGame } from "../../../store/game";
import { B, Box, Num, Row, dur, inputCls, runTT } from "./ttShared";

const HustleOpsGridLazy = lazy(() => import("../HustleOpsGrid"));

const TT_WEATHER_MODES = [
  { id: "clear", label: "Equatorial Sun", desc: "Clear Tropical Sun", perk: "Baseline visibility across Obuasi plots, compounds, and traffic arteries." },
  { id: "partly_cloudy", label: "Trade Clouds", desc: "Fair Cumulus", perk: "+2% hustle income, -4% farm grow duration under pleasant dappled skies." },
  { id: "humid_heat", label: "Sultry Heatwave", desc: "38°C+ Equatorial Heat", perk: "+5% hustle income, +6% heist heat under intense shimmering equatorial sun." },
  { id: "coastal_breeze", label: "Gulf Breeze", desc: "Atlantic Sea Breeze", perk: "+4% hustle income, +4% traffic speed, +2% escape bonus with crisp ocean air." },
  { id: "overcast", label: "Monsoon Overcast", desc: "Pre-Rain Cloud Deck", perk: "-5% heist heat, +1% heist odds, -6% farm grow duration, +2% escape bonus." },
  { id: "drizzle", label: "Light Showers", desc: "Passing Sun-Showers", perk: "-7% heist heat, -10% farm grow duration, -8% traffic speed, +2% escape bonus." },
  { id: "rain", label: "Tropical Rain", desc: "Monsoon Downpour", perk: "-12% heist heat, -16% farm grow duration, -16% traffic speed, +4% escape bonus." },
  { id: "thunderstorm", label: "Monsoon Squall", desc: "Line Squall & Lightning", perk: "-20% heist heat, +3% heist odds, -24% farm grow duration, -26% traffic speed, +8% escape." },
  { id: "rainbow_clearing", label: "After-Rain Glow", desc: "Sunbreak & Rainbow", perk: "+8% hustle income, -14% farm grow duration, -6% heist heat over fresh wet streets." },
  { id: "fog", label: "Coastal Mist", desc: "Gulf & Forest Morning Mist", perk: "+4% heist odds, -10% heist heat, -18% traffic speed, +6% escape bonus." },
  { id: "harmattan", label: "Harmattan Haze", desc: "Dry Saharan Trade Wind", perk: "+3% heist odds, -12% traffic speed, +5% escape bonus under golden dust glare." },
  { id: "dust_storm", label: "Dust Squall", desc: "Severe Harmattan Blow", perk: "+5% heist odds, -15% heist heat, -24% traffic speed, +7% escape bonus in red dust." },
];

export function AtmosphereTab() {
  const p = useGame((s) => s.player);
  const mapHour = useGame((s) => s.mapHour);
  const setMapHour = useGame((s) => s.setMapHour);
  const isAutoCycle = useGame((s) => s.isAutoCycle);
  const setIsAutoCycle = useGame((s) => s.setIsAutoCycle);
  const mapWeather = useGame((s) => s.mapWeather);
  const setMapWeather = useGame((s) => s.setMapWeather);
  const isAutoWeather = useGame((s) => s.isAutoWeather);
  const setIsAutoWeather = useGame((s) => s.setIsAutoWeather);
  const isAudioEnabled = useGame((s) => s.isAudioEnabled);
  const setIsAudioEnabled = useGame((s) => s.setIsAudioEnabled);
  const lunarDay = useGame((s) => s.lunarDay ?? 14.77);
  const setLunarDay = useGame((s) => s.setLunarDay);
  const cityDay = useGame((s) => s.cityDay ?? 0);
  const advanceCityDay = useGame((s) => s.advanceCityDay);
  const setCityDay = useGame((s) => s.setCityDay);

  const heat = Math.max(0, Math.min(100, Number(p?.heat || 0)));
  const wantedStars = heat >= 85 ? 5 : heat >= 65 ? 4 : heat >= 45 ? 3 : heat >= 25 ? 2 : heat >= 10 ? 1 : 0;
  const angryRivalCount = Object.values(p?.grudges || {}).filter((g) => Number(g || 0) >= 60).length;
  const mods = computeWorldAtmosphereModifiers({ hour: mapHour, weather: mapWeather, heat, wantedStars, angryRivalCount });
  const tideSnap = computeTideSnapshot(mapHour, lunarDay);
  const currentWeatherDef = TT_WEATHER_MODES.find((w) => w.id === mapWeather) || TT_WEATHER_MODES[0];

  const syncHour = (nextHour) => {
    setIsAutoCycle(false);
    setMapHour(nextHour);
    runTT("world_atmo", { hour: nextHour, weather: mapWeather });
  };
  const syncWeather = (nextWeather) => {
    setIsAutoWeather(false);
    setMapWeather(nextWeather);
    runTT("world_atmo", { hour: mapHour, weather: nextWeather });
  };

  return (
    <div data-testid="tt-tab-atmosphere" className="space-y-3">
      <Box title="Daily Obuasi Map Evolution" testid="tt-atmosphere-city-evolution">
        <div className="space-y-2.5 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <div>
              <span className="block font-bold text-zinc-200">Obuasi Evolution Day {cityDay + 1}</span>
              <span className="text-[10px] text-zinc-400">New infill builds &amp; vertical upgrades spawn every day</span>
            </div>
            <span className="font-mono text-xs font-bold text-emerald-300">Day {cityDay + 1}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <B variant="gold" onClick={() => advanceCityDay?.(1)} data-testid="tt-city-day-plus-1">+1 Day</B>
            <B variant="ghost" onClick={() => advanceCityDay?.(7)} data-testid="tt-city-day-plus-7">+7 Days</B>
            <B variant="ghost" onClick={() => advanceCityDay?.(30)} data-testid="tt-city-day-plus-30">+30 Days</B>
            <B variant="ghost" onClick={() => setCityDay?.(0)} data-testid="tt-city-day-reset">Day 1</B>
          </div>
        </div>
      </Box>

      <Box title="Obuasi Day & Night Control">
        <div className="space-y-3 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <div>
              <span className="block text-[10px] font-bold uppercase text-zinc-300">Auto 24h Day/Night Cycle</span>
              <span className="font-mono text-[10px] text-zinc-500">{mods.statusTag}</span>
            </div>
            <B variant={isAutoCycle ? "gold" : "ghost"} onClick={() => setIsAutoCycle(!isAutoCycle)} data-testid="tt-atmosphere-auto-time">
              {isAutoCycle ? "Auto Enabled" : "Manual Mode"}
            </B>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[10px] font-bold uppercase text-zinc-400">
              <span>Time of Day</span>
              <span className="font-mono text-sm font-bold text-gold">
                {String(Math.floor(mapHour)).padStart(2, "0")}:{String(Math.floor((mapHour % 1) * 60)).padStart(2, "0")}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="23.9"
              step="0.1"
              value={mapHour}
              onChange={(e) => syncHour(Number(e.target.value))}
              className="w-full cursor-pointer accent-gold"
              data-testid="tt-atmosphere-hour-slider"
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {[
              { label: "Dawn", h: 6.5 },
              { label: "Day", h: 13.0 },
              { label: "Dusk", h: 18.5 },
              { label: "Night", h: 23.5 },
            ].map((m) => (
              <B key={m.label} variant={Math.abs(mapHour - m.h) <= 1.5 ? "gold" : "ghost"} onClick={() => syncHour(m.h)} data-testid={`tt-atmosphere-time-${m.label.toLowerCase()}`}>
                {m.label}
              </B>
            ))}
          </div>
        </div>
      </Box>

      <Box title="Obuasi Weather & Live Engine Modifiers">
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
            <div>
              <div className="text-[10px] font-bold uppercase text-zinc-300">Automatic Weather System</div>
              <div className="text-[10px] text-zinc-500">Synced with computeWorldAtmosphereModifiers &amp; misty fog shaders</div>
            </div>
            <B variant={isAutoWeather ? "gold" : "ghost"} onClick={() => setIsAutoWeather(!isAutoWeather)} data-testid="tt-atmosphere-auto-weather">
              {isAutoWeather ? "Auto Weather ON" : "Manual Weather"}
            </B>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TT_WEATHER_MODES.map((w) => (
              <B key={w.id} variant={mapWeather === w.id ? "gold" : "ghost"} onClick={() => syncWeather(w.id)} data-testid={`tt-atmosphere-weather-${w.id}`}>
                {w.label}
              </B>
            ))}
          </div>
          <div className="border border-gold/30 bg-zinc-900/90 p-2.5 text-xs space-y-2 tabular-nums">
            <div className="text-[10px] font-black uppercase tracking-wider text-gold">
              Active Tactical Condition: {currentWeatherDef.label} ({currentWeatherDef.desc})
            </div>
            <div className="text-[11px] text-zinc-300">{currentWeatherDef.perk}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 border-t border-zinc-800 pt-2 font-mono text-[10px]">
              <div>Heist Odds: <b className="text-emerald-300">{mods.heistOddsDeltaPct >= 0 ? `+${mods.heistOddsDeltaPct}%` : `${mods.heistOddsDeltaPct}%`}</b></div>
              <div>Heist Heat: <b className="text-sky-300">{mods.heistHeatMult}x</b></div>
              <div>Escape: <b className="text-emerald-300">+{mods.escapeBonusPct}%</b></div>
              <div>Hustles: <b className="text-gold">{mods.hustleIncomeMult}x</b></div>
              <div>Farm Grow: <b className="text-emerald-300">{mods.farmGrowDurationMult}x</b></div>
              <div>Traffic Spd: <b className="text-zinc-200">{mods.trafficSpeedMult}x</b></div>
              <div>Roadblocks: <b className="text-rose-300">{mods.roadblockCount}</b></div>
            </div>
          </div>
        </div>
      </Box>

      <Box title="Moon Phase & Lunar Tide Simulator" testid="tt-atmosphere-lunar">
        <div className="space-y-3 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-bold text-zinc-200">{tideSnap.moonName}</span>
              <span className="text-zinc-400"> · {Math.round(tideSnap.fullness * 100)}% Lit · {tideSnap.isSpringTide ? "Spring Surge" : "Neap Tide"}</span>
            </div>
            <span className={`font-mono font-bold ${tideSnap.isHighTide ? "text-cyan-300" : "text-amber-300"}`}>
              {tideSnap.tideName} ({tideSnap.tideMeters >= 0 ? "+" : ""}{tideSnap.tideMeters.toFixed(2)}m)
            </span>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[10px] font-bold uppercase text-zinc-400">
              <span>Synodic Cycle Day</span>
              <span className="font-mono text-sky-300">{lunarDay.toFixed(2)}d / {SYNODIC_MONTH_DAYS}d</span>
            </div>
            <input
              type="range"
              min="0"
              max={SYNODIC_MONTH_DAYS}
              step="0.25"
              value={lunarDay}
              onChange={(e) => setLunarDay?.(Number(e.target.value))}
              className="w-full cursor-pointer accent-sky-300"
              data-testid="tt-atmosphere-lunar-slider"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {[
              { id: "new", label: "New Moon (0d)", day: 0 },
              { id: "first", label: "1st Qtr (7.38d)", day: 7.38 },
              { id: "full", label: "Full Moon (14.77d)", day: 14.77 },
              { id: "last", label: "Last Qtr (22.15d)", day: 22.15 },
            ].map((mp) => (
              <B key={mp.id} variant={Math.abs(lunarDay - mp.day) < 2.0 ? "gold" : "ghost"} onClick={() => setLunarDay?.(mp.day)} data-testid={`tt-atmosphere-moon-${mp.id}`}>
                {mp.label}
              </B>
            ))}
          </div>
        </div>
      </Box>

      <Box title="Procedural Sound FX">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-300">Ambient Weather Audio</span>
          <B variant={isAudioEnabled ? "green" : "ghost"} onClick={() => setIsAudioEnabled(!isAudioEnabled)} data-testid="tt-atmosphere-audio-toggle">
            {isAudioEnabled ? "Sound ON" : "Muted"}
          </B>
        </div>
      </Box>
    </div>
  );
}

export function BoutiqueTab() {
  const p = useGame((s) => s.player);
  const [q, setQ] = useState("");
  const owned = p.luxury || {};
  const list = useMemo(
    () => LUXURY_CATALOG.filter((i) => !q || `${i.name} ${i.category} ${i.id}`.toLowerCase().includes(q.toLowerCase())),
    [q]
  );

  return (
    <div data-testid="tt-tab-boutique">
      <Box title="Stock">
        <B variant="gold" className="w-full" onClick={() => runTT("refresh_boutique", {}, "Boutique stock and daily deal refreshed")} data-testid="tt-lux-refresh">
          Refresh stock &amp; daily deal
        </B>
      </Box>
      <Box title={`Grant items (${Object.keys(owned).length}/${LUXURY_CATALOG.length} owned)`}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search items" className={inputCls} data-testid="tt-lux-q" />
        <div className="mt-2 max-h-[46dvh] overflow-y-auto">
          {list.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-2 border-b border-zinc-800 py-1.5 text-xs last:border-0 tabular-nums">
              <div className="min-w-0 truncate text-zinc-300">
                {i.name} <span className="text-zinc-500">· T{i.tier} {i.category}{i.limited ? " · limited" : ""}</span>
              </div>
              {owned[i.id] ? (
                <B className="!px-2" onClick={() => runTT("grant_item", { id: i.id, remove: true }, `Removed ${i.name}`)} data-testid={`tt-lux-remove-${i.id}`}>Remove</B>
              ) : (
                <B variant="gold" className="!px-2" onClick={() => runTT("grant_item", { id: i.id }, `Granted ${i.name}`)} data-testid={`tt-lux-grant-${i.id}`}>Grant</B>
              )}
            </div>
          ))}
        </div>
      </Box>
    </div>
  );
}

export function TimeTab() {
  const [h, setH] = useState("8");
  const [, force] = useState(0);
  const ff = (hours) => {
    const secs = Math.round(Number(hours) * 3600);
    if (!(secs > 0)) return toast.error("Enter hours > 0");
    const g = useGame.getState();
    g.save();
    testClock.warp += secs;
    saveTestClock();
    g.load();
    force((x) => x + 1);
    toast.success(`Fast-forwarded ${hours}h (offline earnings, events, wear applied)`);
  };
  const scale = (s) => {
    testClock.scale = s;
    saveTestClock();
    force((x) => x + 1);
    toast.success(`Timescale x${s}`);
  };

  return (
    <div data-testid="tt-tab-time">
      <Box title="Fast-forward">
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Num value={h} onChange={setH} placeholder="hours" testid="tt-ff-hours" />
          <B variant="gold" onClick={() => ff(h)} data-testid="tt-ff-go">Skip hours</B>
        </div>
        <Row className="mt-2">
          {[1, 4, 8, 24, 72].map((x) => (
            <B key={x} className="!px-2" onClick={() => ff(x)} data-testid={`tt-ff-${x}`}>+{x}h</B>
          ))}
        </Row>
        <div className="mt-2 text-[10px] text-zinc-500">Runs catch-up: offline earnings, rival events, wear, and statement entries.</div>
      </Box>
      <Box title="Timescale">
        <Row>
          {[1, 10, 100].map((s) => (
            <B key={s} variant={testClock.scale === s ? "gold" : "ghost"} onClick={() => scale(s)} data-testid={`tt-scale-${s}`}>x{s}</B>
          ))}
        </Row>
      </Box>
      <Box title="Clock">
        <div className="text-xs text-zinc-300 tabular-nums" data-testid="tt-warp">
          Test clock is <b className="text-gold">{dur(testClock.warp)}</b> ahead of real time · scale x{testClock.scale}
        </div>
        <B
          className="mt-2"
          onClick={() => {
            testClock.warp = 0;
            testClock.scale = 1;
            saveTestClock();
            force((x) => x + 1);
            toast.success("Clock back to real time (timers set in the future stay in the future)");
          }}
          data-testid="tt-clock-reset"
        >
          Back to real time
        </B>
      </Box>
    </div>
  );
}

export function MicroTab() {
  return (
    <div data-testid="tt-tab-micro">
      <Box title="Engine Ticks" testid="tt-micro-ticks">
        <B variant="gold" className="w-full" onClick={() => runTT("tick", {}, "Game tick triggered")} data-testid="tt-micro-tick">
          Trigger Manual Tick
        </B>
        <div className="mt-2 text-[10px] text-zinc-500">Triggers a single pass of the game engine&apos;s tick logic.</div>
      </Box>
    </div>
  );
}

export function HoodOpsTab() {
  return (
    <div data-testid="tt-tab-hoodops" className="mt-3">
      <Suspense fallback={<div className="p-4 text-center font-mono text-xs text-zinc-400">Loading Hood Ops...</div>}>
        <HustleOpsGridLazy />
      </Suspense>
    </div>
  );
}
