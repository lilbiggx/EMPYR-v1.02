import {CREW_TRAITS, CREW_FRONT_TRAITS, CREW_BACKGROUNDS, STRENGTHS, FLAWS,} from "../data/gameData";
import {TRAIT_FX, hasTrait, hasFlaw, traitAtkMult, traitDefMult, crewHeatMult, calcCrewDailyRate, calcEffectiveDailyRate, getHeroPerkSpec, getCrewStandingTierMultiplier,} from "../engine/gameEngine";
export type TraitPolarity = "positive" | "mixed" | "negative";
export type MetricIconKey =
  | "muscle" | "wheels" | "brains" | "stealth" | "attack" | "defense" | "heat" | "cash" | "xp" | "speed" | "heal" | "heist" | "wash" | "vault" | "wage" | "risk" | "morale";
export interface MetricToken {
  icon: MetricIconKey;
  value: string;
  polarity: "positive" | "negative" | "neutral";
}
export interface TraitNarrativeVariant {
  storyTitle: string;
  backstory: string;
  tokens: MetricToken[];
  positives: string[];
  negatives: string[];
  polarity: TraitPolarity;
}
export interface CrewStandingInfo {
  tier: "Recruit" | "Citizen" | "Veteran" | "Hero";
  stepIndex: 0 | 1 | 2 | 3;
  perkMult: number;
  unlockedSlots: number;
  nextRank: number | null;
  nextLabel: string | null;
  colorCls: string;
}
export interface ResolvedCrewTrait {
  id: string;
  engineName: string;
  storyTitle: string;
  backstory: string;
  polarity: TraitPolarity;
  tokens: MetricToken[];
  positives: string[];
  negatives: string[];
  kind: "trait" | "strength" | "flaw" | "lived";
  reqRank: number;
  unlocked: boolean;
  rehabbable?: boolean;
}
export interface CrewBuffEntry {
  icon: MetricIconKey;
  value: string;
  source: string;
  polarity: "positive" | "negative" | "neutral";
}
export interface CrewHeroPerkView {
  id: string;
  name: string;
  icon: MetricIconKey;
  coreTokens: MetricToken[];
  specialistTokens: MetricToken[];
  standingMult: number;
  desc: string;
}
export interface CrewDossier {
  standing: CrewStandingInfo;
  origin: string;
  temperament: string;
  bio: string;
  traitReason: string;
  heroPerk: CrewHeroPerkView | null;
  innateTraits: ResolvedCrewTrait[];
  rankTraits: ResolvedCrewTrait[];
  allTraits: ResolvedCrewTrait[];
  activeBuffs: CrewBuffEntry[];
  netPositiveCount: number;
  netNegativeCount: number;
}
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {h ^= input.charCodeAt(i); h = Math.imul(h, 16777619);}
  return h >>> 0;
}
function pickVariant<T>(list: T[], seedKey: string): T {if (list.length <= 1) return list[0]; return list[hashSeed(seedKey) % list.length];}
export function getCrewStanding(lvl = 1): CrewStandingInfo {
  const rank = Math.max(1, Number(lvl) || 1);
  const perkMult = getCrewStandingTierMultiplier(rank);
  if (rank >= 30) {
    return {tier: "Hero", stepIndex: 3, perkMult, unlockedSlots: 3, nextRank: null, nextLabel: null, colorCls: "bg-[#FFF4E0] text-[#9A4B06] border-[#D97712] dark:bg-amber-950/50 dark:text-gold dark:border-gold/50",};
  }
  if (rank >= 18) {
    return {
      tier: "Veteran",
      stepIndex: 2,
      perkMult,
      unlockedSlots: 2,
      nextRank: 30,
      nextLabel: "Hero",
      colorCls: "bg-[#E6F2FA] text-[#075985] border-[#075985] dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-500/40",
    };
  }
  if (rank >= 5) {
    return {
      tier: "Citizen",
      stepIndex: 1,
      perkMult,
      unlockedSlots: 1,
      nextRank: 18,
      nextLabel: "Veteran",
      colorCls: "bg-[#E6F4EC] text-[#0F6B3D] border-[#147A46] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/40",
    };
  }
  return {
    tier: "Recruit",
    stepIndex: 0,
    perkMult,
    unlockedSlots: 0,
    nextRank: 5,
    nextLabel: "Citizen",
    colorCls: "bg-[#F4EFE1] text-[#5C5A55] border-[#16181D]/50 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
  };
}
interface UniqueOriginProfile {
  origin: string;
  temperament: string;
  bio: string;
}
const UNIQUE_ORIGINS_BY_ARCH: Record<string, UniqueOriginProfile[]> = {
  enforcer: [
    {
      origin: "Bukom Ringside Sparring Partner",
      temperament: "Stoic & Unyielding",
      bio: "Spent five summers trading bare-knuckle rounds behind Bukom Square until promoters stopped finding locals willing to step in. Walks into every room already sizing up the exits.",
    },
    {
      origin: "Tema Night-Shift Dock Loader",
      temperament: "Quiet Heavyweight",
      bio: "Hauled unmanifested crates off Quay 2 barges in pouring Atlantic rain. Learned early that silence and broad shoulders get paid faster than shouting.",
    },
    {
      origin: "Obuasi Shaft Security Deserter",
      temperament: "Hard-Eyed & Vigilant",
      bio: "Guarded deep-level gold conveyors for a private mine contractor until he realized the directors were skimming more than the crew. Left with a locker key and three loyal buddies.",
    },
    {
      origin: "Nima Demolition Foreman",
      temperament: "Blunt & Fearless",
      bio: "Tore down condemned concrete blocks by hand with a fourteen-pound sledge. Keeps the same calm breathing whether breaking padlocks or breaking a rival siege.",
    },
    {
      origin: "Kejetia Market Debt Collector",
      temperament: "Relentless & Cold",
      bio: "Walked the crowded Kumasi lanes collecting weekly stall levies without ever raising his voice. Merchants still cross the street when they hear his boot heel.",
    },
    {
      origin: "Osu Rooftop Club Door Captain",
      temperament: "Suave & Immovable",
      bio: "Kept ministers, footballers, and cartel lieutenants from ruining each other's nights on Oxford Street. Knows every grudge in Accra and who carries a hidden blade.",
    },
    {
      origin: "Aflao Border Escort Guard",
      temperament: "Watchful & Disciplined",
      bio: "Rode shotgun on midnight timber lorries crossing the eastern frontier. Sleeps with one eye cracked and counts footsteps before anyone reaches the compound gate.",
    },
  ],
  driver: [
    {
      origin: "Kaneshie-Accra Sprinter Ace",
      temperament: "Cool Under Chaos",
      bio: "Threaded a packed twenty-seater through six-lane gridlock on two bald tires without spilling a passenger's sobolo. Reads bumper gaps like sheet music.",
    },
    {
      origin: "Suame Magazine Engine Whisperer",
      temperament: "Gritty Perfectionist",
      bio: "Could rebuild a seized Hilux turbo by flashlight before sunrise in Kumasi's scrap maze. Treats every getaway van like a prized racehorse.",
    },
    {
      origin: "Spintex Midnight Drift Runner",
      temperament: "Adrenaline Junkie",
      bio: "Ran illegal pink-slip sprints down the motorway service lane at 3 a.m. Knows every pothole, culvert ramp, and blind alley between Tema and Circle.",
    },
    {
      origin: "Takoradi Oil-Rig Supply Pilot",
      temperament: "Steady & Methodical",
      bio: "Hauled volatile diesel drums across washed-out western feeder roads during monsoon season. Never panics when tires lose grip or blue lights flash behind.",
    },
    {
      origin: "Jamestown Okada Dispatch Lead",
      temperament: "Nocturnal Daredevil",
      bio: "Coordinated eighteen unlicensed motorbike couriers weaving through coastal alleys with headlights taped dark. Can vanish down a staircase too narrow for a patrol jeep.",
    },
    {
      origin: "GPRTU Yard Marshall",
      temperament: "Commanding & Sharp",
      bio: "Controlled departure queues for forty commercial buses before cutting a side deal with smuggling brokers. Still runs every heist extraction on a stopwatch.",
    },
    {origin: "Aburi Hill Smuggler Chauffeur", temperament: "Nerve of Steel", bio: "Coasted overloaded cargo sedans down foggy mountain switchbacks in neutral so customs patrols below never heard an engine.",},
  ],
  hacker: [
    {
      origin: "Circle Tip-Toe Lane Board Surgeon",
      temperament: "Caffeine-Fueled Genius",
      bio: "Started resoldering drowned motherboards under a zinc stall behind the Circle overpass at fifteen. Now clones access fobs and scrubs CCTV loops before the kettle boils.",
    },
    {
      origin: "Ex-Adansi Reserve Ledger Auditor",
      temperament: "Ice-Cold Analyst",
      bio: "Spotted three million cedis missing from a bank vault reconciliation and copied the spreadsheets before the directors could pin it on him. Never forgets a single digit.",
    },
    {
      origin: "East Legon Fiber-Optic Splicer",
      temperament: "Sly & Curious",
      bio: "Installed private compound security cameras for half the city's tycoons — and quietly kept backup credentials for every gate controller he wired.",
    },
    {
      origin: "Madina Cyber-Cafe Night Owl",
      temperament: "Obsessive & Clever",
      bio: "Lived on instant noodles and four-hour naps while teaching himself packet sniffing on secondhand Pentium towers. Speaks fluent Python, Twi, and police radio shorthand.",
    },
    {
      origin: "High Court Docket Archivist",
      temperament: "Polished & Calculating",
      bio: "Managed warrant folders and bail ledgers for seven years. Knows exactly which missing stamp freezes a raid order for forty-eight hours.",
    },
    {
      origin: "Tema Customs EDI Clerk",
      temperament: "Detached & Precise",
      bio: "Spent years entering container manifest codes at the harbour terminal. One quiet keystroke turns a crate of rifles into spare tractor axles.",
    },
    {
      origin: "Legon Dropout Signal Engineer",
      temperament: "Eccentric Prodigy",
      bio: "Built a directional stingray antenna out of satellite dish scrap in his hostel room. Left campus one semester shy of graduation when street money beat lecturer salaries.",
    },
  ],
  infiltrator: [
    {
      origin: "Makola Market Cloth-Lane Ghost",
      temperament: "Observant & Charming",
      bio: "Grew up weaving between towering bales of wax print where a single glance tells you who is holding cash and who is plainclothes CID. Blends into any crowd in seconds.",
    },
    {
      origin: "Former CID Evidence Room Runner",
      temperament: "Paranoid & Discreet",
      bio: "Delivered sealed case boxes between precincts until he realized how much certain names would pay for a misplaced folder. Leaves zero fingerprints and never takes photos.",
    },
    {
      origin: "Labadi Resort Night Porter",
      temperament: "Smooth & Soft-Spoken",
      bio: "Carried luggage for visiting syndicate brokers and overheard enough room-service whispers to retire twice. Still walks down tiled hallways without making a sound.",
    },
    {
      origin: "Tutuka Chop-Bar Logistics Queen",
      temperament: "Warm Yet Ruthless",
      bio: "Fed three hundred miners before dawn while running an invisible cash-drop ledger behind the stew pots. Everyone underestimates a friendly smile until the safe is empty.",
    },
    {
      origin: "Kantamanto Bale Broker",
      temperament: "Fast-Talking Dealmaker",
      bio: "Moved whole shipping containers of vintage jerseys before sunrise on pure handshake credit. Can talk past a suspicious gate guard with nothing but a clipboard.",
    },
    {
      origin: "Harbour Pipeline Valve Technician",
      temperament: "Calculated Risk-Taker",
      bio: "Crawled narrow maintenance tunnels beneath the Tema refinery for six years. Tight vents, locked hatches, and pitch-black crawlspaces feel like home.",
    },
    {
      origin: "Accra Nightclub Coat-Check Insider",
      temperament: "Poised & Street-Smart",
      bio: "Swapped valet keys and photographed VIP guest lists between bass drops in Osu. Knows every back kitchen exit in the Greater Accra metro.",
    },
  ],
};
interface LivedPastTraitDef {
  id: string;
  storyTitle: string;
  backstory: string;
  polarity: TraitPolarity;
  tokens: MetricToken[];
  positives: string[];
  negatives: string[];
  archBias?: string[];
}
const LIVED_BACKSTORY_TRAITS: LivedPastTraitDef[] = [
  {
    id: "lived_dumsor_gen",
    storyTitle: "Fixed Generators Through Dumsor",
    backstory: "Kept half a compound running on spliced coils and diesel tins during the 2014 blackouts.",
    polarity: "positive",
    tokens: [{ icon: "brains", value: "TINKERER", polarity: "positive" }],
    positives: ["Improvises under pressure"],
    negatives: [],
    archBias: ["hacker", "driver"],
  },
  {
    id: "lived_sobolo_brewer",
    storyTitle: "Brews Ginger Sobolo for the Yard",
    backstory: "Steeps hibiscus, cloves, and fiery ginger every Sunday evening — keeps crew spirits sharp.",
    polarity: "positive",
    tokens: [{ icon: "morale", value: "YARD MORALE", polarity: "positive" }],
    positives: ["Lifts compound morale"],
    negatives: [],
  },
  {
    id: "lived_cutlass_pillow",
    storyTitle: "Sleeps With a Cutlass Nearby",
    backstory: "Never caught flat-footed after a rival crew kicked in his cousin's door in Ashaiman.",
    polarity: "positive",
    tokens: [{ icon: "defense", value: "LIGHT SLEEPER", polarity: "positive" }],
    positives: ["Instant night-raid readiness"],
    negatives: [],
    archBias: ["enforcer"],
  },
  {
    id: "lived_jamestown_choir",
    storyTitle: "Sang Bass in a Jamestown Choir",
    backstory: "Still hums old Ga hymns while cleaning weapons or waiting in a dark getaway van.",
    polarity: "positive",
    tokens: [{ icon: "morale", value: "CALM VOICE", polarity: "positive" }],
    positives: ["Steadies rattled teammates"],
    negatives: [],
  },
  {
    id: "lived_galamsey_pit",
    storyTitle: "Worked Illegal Galamsey Pits",
    backstory: "Pulled ore sacks out of flooded shafts near Dunkwa — tight spaces and hard labor don't faze him.",
    polarity: "positive",
    tokens: [{ icon: "muscle", value: "GRIT", polarity: "positive" }],
    positives: ["Unbreakable physical stamina"],
    negatives: [],
    archBias: ["enforcer"],
  },
  {
    id: "lived_nsawam_survivor",
    storyTitle: "Did Six Months in Nsawam",
    backstory: "Kept his mouth shut through a whole remand stretch and walked out with twenty loyal contacts.",
    polarity: "positive",
    tokens: [{ icon: "heat", value: "NEVER SNITCHES", polarity: "positive" }],
    positives: ["Iron silence under interrogation"],
    negatives: [],
  },
  {
    id: "lived_makola_raised",
    storyTitle: "Raised Under a Makola Stall",
    backstory: "Could spot a counterfeit 50-cedi note by thumbnail texture before learning multiplication.",
    polarity: "positive",
    tokens: [{ icon: "cash", value: "CASH EYE", polarity: "positive" }],
    positives: ["Spotting fake bills & bad deals"],
    negatives: [],
    archBias: ["infiltrator", "hacker"],
  },
  {
    id: "lived_trotro_whistle",
    storyTitle: "Knows Every Trotro Mate's Whistle",
    backstory: "Uses bus-park hand signs to pass street warnings across three junctions in seconds.",
    polarity: "positive",
    tokens: [{ icon: "wheels", value: "STREET SIGNALS", polarity: "positive" }],
    positives: ["Reads city traffic chatter"],
    negatives: [],
    archBias: ["driver", "infiltrator"],
  },
  {
    id: "lived_waakye_critic",
    storyTitle: "Picky About Shito & Waakye",
    backstory: "Refuses to eat watered-down stew before a heist — insists on proper fuel before rolling out.",
    polarity: "mixed",
    tokens: [{ icon: "morale", value: "FOOD CRITIC", polarity: "neutral" }],
    positives: ["High personal standards"],
    negatives: ["Complains about rushed rations"],
  },
  {
    id: "lived_oware_shark",
    storyTitle: "Hustled Oware for Rent Money",
    backstory: "Never lost a street board in Kumasi after age nineteen — counts moves before anyone blinks.",
    polarity: "positive",
    tokens: [{ icon: "brains", value: "PATTERN MIND", polarity: "positive" }],
    positives: ["Anticipates rival traps"],
    negatives: [],
    archBias: ["hacker"],
  },
  {
    id: "lived_cocoa_border",
    storyTitle: "Ran Cocoa Bags Across the Border",
    backstory: "Knew every unlit bush track between Dormaa and Côte d'Ivoire by the smell of wet red clay.",
    polarity: "positive",
    tokens: [{ icon: "stealth", value: "BUSH TRACKER", polarity: "positive" }],
    positives: ["Thrives off-grid in the dark"],
    negatives: [],
    archBias: ["driver", "infiltrator"],
  },
  {
    id: "lived_pencil_ledger",
    storyTitle: "Keeps Notes in Coded Shorthand",
    backstory: "Writes every drop, debt, and patrol plate in a pocket notebook only she can decipher.",
    polarity: "positive",
    tokens: [{ icon: "wash", value: "PAPERLESS", polarity: "positive" }],
    positives: ["Leaves zero readable trail"],
    negatives: [],
    archBias: ["hacker", "infiltrator"],
  },
  {
    id: "lived_no_suits",
    storyTitle: "Never Trusts Anyone in a Suit",
    backstory: "Got burned once by a well-dressed broker in Airport Residential — checks every handshake twice.",
    polarity: "mixed",
    tokens: [{ icon: "defense", value: "SKEPTICAL", polarity: "neutral" }],
    positives: ["Hard to double-cross"],
    negatives: ["Slow to warm up to VIP contacts"],
  },
  {
    id: "lived_hot_tar_tires",
    storyTitle: "Patched Blowouts With Hot Tar",
    backstory: "Kept a limping cargo van rolling forty kilometers to Cape Coast on a makeshift vulcanizer patch.",
    polarity: "positive",
    tokens: [{ icon: "wheels", value: "FIELD REPAIR", polarity: "positive" }],
    positives: ["Keeps rides alive under stress"],
    negatives: [],
    archBias: ["driver"],
  },
  {
    id: "lived_rooftop_pigeons",
    storyTitle: "Kept Pigeons on a Zinc Roof",
    backstory: "Spent teenage evenings watching Accra's skyline from above — remembers every alley rooftop gap.",
    polarity: "positive",
    tokens: [{ icon: "stealth", value: "HIGH GROUND", polarity: "positive" }],
    positives: ["Master of rooftop escapes"],
    negatives: [],
    archBias: ["infiltrator"],
  },
  {
    id: "lived_police_plates",
    storyTitle: "Memorized Unmarked Patrol Plates",
    backstory: "Can rattle off forty-two CID Toyota Corolla plate numbers from memory while half-asleep.",
    polarity: "positive",
    tokens: [{ icon: "heat", value: "SPOTTER", polarity: "positive" }],
    positives: ["Early police ambush warning"],
    negatives: [],
  },
  {
    id: "lived_highlife_vinyl",
    storyTitle: "Collects Classic Highlife Cassettes",
    backstory: "Plays Daddy Lumba and Pat Thomas low in the garage to keep nerves loose before dawn ops.",
    polarity: "positive",
    tokens: [{ icon: "morale", value: "COOL HEAD", polarity: "positive" }],
    positives: ["Keeps squad calm pre-raid"],
    negatives: [],
  },
  {
    id: "lived_night_watch",
    storyTitle: "Refuses to Sleep Before 4 A.M.",
    backstory: "Years on dockside graveyard shifts permanently flipped his clock — sharpest when the city goes quiet.",
    polarity: "positive",
    tokens: [{ icon: "defense", value: "NIGHT WATCH", polarity: "positive" }],
    positives: ["Alert through dark hours"],
    negatives: [],
  },
  {
    id: "lived_cold_baths",
    storyTitle: "Bucket Baths at 5 A.M. Sharp",
    backstory: "Runs five kilometers around the yard before sunrise no matter how late the last hit ended.",
    polarity: "positive",
    tokens: [{ icon: "heal", value: "CONDITIONED", polarity: "positive" }],
    positives: ["Bounces back fast after rough ops"],
    negatives: [],
    archBias: ["enforcer"],
  },
  {
    id: "lived_market_gossip",
    storyTitle: "Aunts in Every District Market",
    backstory: "Hears which rival general bought new rifles hours before street scouts file a report.",
    polarity: "positive",
    tokens: [{ icon: "heist", value: "STREET INTEL", polarity: "positive" }],
    positives: ["Deep community ear on turf"],
    negatives: [],
    archBias: ["infiltrator"],
  },
  {
    id: "lived_rain_runner",
    storyTitle: "Loves Operating in Heavy Rain",
    backstory: "Says tropical downpours drown out footsteps, wash away tracks, and keep lazy guards indoors.",
    polarity: "positive",
    tokens: [{ icon: "stealth", value: "STORM OP", polarity: "positive" }],
    positives: ["Unbothered by foul weather"],
    negatives: [],
  },
  {
    id: "lived_old_scar",
    storyTitle: "Carries a Scar From Kasoa Bridge",
    backstory: "Walked away from an ambush that broke two rival lieutenants — treats every close call as routine.",
    polarity: "positive",
    tokens: [{ icon: "defense", value: "IRON NERVES", polarity: "positive" }],
    positives: ["Never rattles in firefights"],
    negatives: [],
    archBias: ["enforcer"],
  },
  {
    id: "lived_burner_phones",
    storyTitle: "Snaps SIM Cards Every Friday",
    backstory: "Never uses the same handset twice for business and lectures rookies who post selfies.",
    polarity: "positive",
    tokens: [{ icon: "heat", value: "OPSEC", polarity: "positive" }],
    positives: ["Strict digital hygiene"],
    negatives: [],
    archBias: ["hacker"],
  },
  {
    id: "lived_church_drummer",
    storyTitle: "Played Talking Drum at Revivals",
    backstory: "Lightning wrist endurance and dead-on timing translate effortlessly to lockpicks and recoil.",
    polarity: "positive",
    tokens: [{ icon: "speed", value: "FAST WRISTS", polarity: "positive" }],
    positives: ["Crisp rhythm & manual dexterity"],
    negatives: [],
  },
  {
    id: "lived_superstitious",
    storyTitle: "Checks Lucky Charm Before Raids",
    backstory: "Won't step into a getaway car unless his brass ring is turned twice — swears it saved his life thrice.",
    polarity: "mixed",
    tokens: [{ icon: "morale", value: "SUPERSTITIOUS", polarity: "neutral" }],
    positives: ["Unshakable ritual confidence"],
    negatives: ["Refuses rushed departures"],
  },
  {
    id: "lived_black_tea",
    storyTitle: "Drinks Scalding Koko & Pepper",
    backstory: "Starts every stakeout with a steaming flask of spiced millet porridge that keeps him awake twelve hours.",
    polarity: "positive",
    tokens: [{ icon: "xp", value: "ENDURANCE", polarity: "positive" }],
    positives: ["Zero fatigue on long stakeouts"],
    negatives: [],
  },
  {
    id: "lived_battered_boots",
    storyTitle: "Re-Soles His Own Work Boots",
    backstory: "Glues scrap tire tread onto his heels for silent grip on wet concrete and zinc eaves.",
    polarity: "positive",
    tokens: [{ icon: "stealth", value: "SOFT TREAD", polarity: "positive" }],
    positives: ["Sure-footed on slick roofs"],
    negatives: [],
    archBias: ["infiltrator", "enforcer"],
  },
  {
    id: "lived_radio_ham",
    storyTitle: "Scans Harbour Marine Channels",
    backstory: "Listens to tugboat and port frequencies while eating dinner — always knows when big cargo docks.",
    polarity: "positive",
    tokens: [{ icon: "cash", value: "PORT EAR", polarity: "positive" }],
    positives: ["Spots high-value shipments early"],
    negatives: [],
    archBias: ["hacker"],
  },
  {
    id: "lived_poker_face",
    storyTitle: "Never Blinks During Shakedowns",
    backstory: "Sat through a two-hour customs inspection without his pulse rising a single beat.",
    polarity: "positive",
    tokens: [{ icon: "heist", value: "POKER FACE", polarity: "positive" }],
    positives: ["Bluffs past checkpoints cold"],
    negatives: [],
  },
  {
    id: "lived_scrap_welder",
    storyTitle: "Welded Steel Doors in Ashaiman",
    backstory: "Knows every weak hinge, cheap bolt, and reinforced seam on Accra's commercial shutters.",
    polarity: "positive",
    tokens: [{ icon: "vault", value: "BREACHER", polarity: "positive" }],
    positives: ["Spots structural weak points"],
    negatives: [],
    archBias: ["enforcer", "driver"],
  },
  {
    id: "lived_two_passports",
    storyTitle: "Keeps a Go-Bag by the Bunk",
    backstory: "Stashes clean cedis, spare shoes, and two names in a waterproof sack — always ready to pivot.",
    polarity: "positive",
    tokens: [{ icon: "speed", value: "READY TO MOVE", polarity: "positive" }],
    positives: ["Zero hesitation on evacuations"],
    negatives: [],
  },
  {
    id: "lived_football_keeper",
    storyTitle: "Former Colts Goalkeeper",
    backstory: "Dived onto gravel pitches across Cape Coast for ten years — cat-quick reflexes and fearless hands.",
    polarity: "positive",
    tokens: [{ icon: "speed", value: "REFLEXES", polarity: "positive" }],
    positives: ["Snappy split-second reactions"],
    negatives: [],
  },
  {
    id: "lived_stubborn_debt",
    storyTitle: "Never Forgets a Slight",
    backstory: "Keeps a mental tally of every rival crew that ever disrespected the block — fights harder in grudges.",
    polarity: "mixed",
    tokens: [{ icon: "attack", value: "GRUDGE DRIVEN", polarity: "neutral" }],
    positives: ["Fierce in rival turf clashes"],
    negatives: ["Holds long personal vendettas"],
  },
  {
    id: "lived_herbal_roots",
    storyTitle: "Learned Herbal Tonics From Grandma",
    backstory: "Packs bitter neem and mahogany bark tinctures in every squad duffel to kill fever fast.",
    polarity: "positive",
    tokens: [{ icon: "heal", value: "FIELD TONICS", polarity: "positive" }],
    positives: ["Keeps squad patched up"],
    negatives: [],
  },
  {
    id: "lived_taxi_meter",
    storyTitle: "Knows Every Back-Alley Shortcut",
    backstory: "Memorized three hundred unpaved shortcuts across Accra to dodge traffic bottlenecks and toll booths.",
    polarity: "positive",
    tokens: [{ icon: "wheels", value: "CITY MAPPER", polarity: "positive" }],
    positives: ["Shaves minutes off escapes"],
    negatives: [],
    archBias: ["driver"],
  },
  {
    id: "lived_quiet_mentor",
    storyTitle: "Drills Rookies After Lights Out",
    backstory: "Patiently teaches younger recruits how to check corners, count rounds, and keep their cool.",
    polarity: "positive",
    tokens: [{ icon: "xp", value: "MENTOR", polarity: "positive" }],
    positives: ["Raises squad discipline"],
    negatives: [],
  },
];
const TRAIT_STORY_VARIANTS: Record<string, TraitNarrativeVariant[]> = {
  iron_jaw: [
    {
      storyTitle: "Took a Crowbar at Quay 2",
      backstory: "Disarmed two ambushers on the docks after absorbing a steel bar to the ribs.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "defense", value: "+25% DEF", polarity: "positive" },],
      positives: ["+2 Muscle", "+25% Melee Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Trained in Bukom Concrete Pit",
      backstory: "Absorbed bare-knuckle body shots under dock floodlights since age seventeen.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "defense", value: "+25% DEF", polarity: "positive" },],
      positives: ["+2 Muscle", "+25% Melee Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Survived a Nima Bar Brawl",
      backstory: "Walked straight through three broken bottles without stepping back.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "defense", value: "+25% DEF", polarity: "positive" },],
      positives: ["+2 Muscle", "+25% Melee Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Shrugged Off a Truck Bumper",
      backstory: "Clipped by a reversing cargo tipper in Suame and walked himself straight to the chop bar.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "defense", value: "+25% DEF", polarity: "positive" },],
      positives: ["+2 Muscle", "+25% Melee Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Held a Alleyway Solo for Ten Minutes",
      backstory: "Blocked six rival collectors at a narrow Kaneshie staircase until backup rolled up.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "defense", value: "+25% DEF", polarity: "positive" },],
      positives: ["+2 Muscle", "+25% Melee Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Laughed Through a Baton Sweep",
      backstory: "Took two riot-baton cracks protecting the cash bag and still sprinted four blocks clean.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "defense", value: "+25% DEF", polarity: "positive" },],
      positives: ["+2 Muscle", "+25% Melee Defense"],
      negatives: [],
      polarity: "positive",
    },
  ],
  ghost_step: [
    {
      storyTitle: "Slipped Past Circle Floodlights",
      backstory: "Ran midnight parcels across zinc market rooftops without a sound.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }, { icon: "heat", value: "−20% HEAT", polarity: "positive" },],
      positives: ["+2 Stealth", "−20% Police Heat"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Dodged Border Foot Patrols",
      backstory: "Mapped every blindspot along the Aflao smuggling trails.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }, { icon: "heat", value: "−20% HEAT", polarity: "positive" },],
      positives: ["+2 Stealth", "−20% Police Heat"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Knows Every Alley Dead-Drop",
      backstory: "Vanishes down storm drains before sirens turn onto the main road.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }, { icon: "heat", value: "−20% HEAT", polarity: "positive" },],
      positives: ["+2 Stealth", "−20% Police Heat"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Walked Past Guard Dogs Unnoticed",
      backstory: "Crossed an East Legon walled yard in rubber sandals without waking a single Boerboel.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }, { icon: "heat", value: "−20% HEAT", polarity: "positive" },],
      positives: ["+2 Stealth", "−20% Police Heat"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Vanished Into Makola Crowds",
      backstory: "Swapped caps and shirts mid-stride while three detectives scanned ten feet away.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }, { icon: "heat", value: "−20% HEAT", polarity: "positive" },],
      positives: ["+2 Stealth", "−20% Police Heat"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Crawled Refinery Pipe Racks",
      backstory: "Moved twenty meters above spotlights along steel catwalks without rattling a single bolt.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }, { icon: "heat", value: "−20% HEAT", polarity: "positive" },],
      positives: ["+2 Stealth", "−20% Police Heat"],
      negatives: [],
      polarity: "positive",
    },
  ],
  quick_draw: [
    {
      storyTitle: "Cleared Jams Under Gunfire",
      backstory: "Drilled blindfolded magazine swaps until reloads took half a beat.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }, { icon: "speed", value: "+25% FIRE", polarity: "positive" },],
      positives: ["+2 Wheels", "+25% Reload & Fire Speed"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Former Escort Outrider",
      backstory: "Wove through highway traffic while drawing cleanly at speed.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }, { icon: "speed", value: "+25% FIRE", polarity: "positive" },],
      positives: ["+2 Wheels", "+25% Reload & Fire Speed"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Fastest Hands in Kantamanto",
      backstory: "Turned street sleight-of-hand into lightning-quick draw discipline.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }, { icon: "speed", value: "+25% FIRE", polarity: "positive" },],
      positives: ["+2 Wheels", "+25% Reload & Fire Speed"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Beat a Rival Ambush on the Draw",
      backstory: "Dropped two warning shots before the other crew's gunner cleared his jacket.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }, { icon: "speed", value: "+25% FIRE", polarity: "positive" },],
      positives: ["+2 Wheels", "+25% Reload & Fire Speed"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Practiced Dry-Fire by Candlelight",
      backstory: "Spent Dumsor nights perfecting muscle memory until every draw landed dead level.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }, { icon: "speed", value: "+25% FIRE", polarity: "positive" },],
      positives: ["+2 Wheels", "+25% Reload & Fire Speed"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "One-Handed Dash Reloads",
      backstory: "Can swap a fresh clip while steering a van through a roundabout with his knee.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }, { icon: "speed", value: "+25% FIRE", polarity: "positive" },],
      positives: ["+2 Wheels", "+25% Reload & Fire Speed"],
      negatives: [],
      polarity: "positive",
    },
  ],
  tactician: [
    {
      storyTitle: "Mapped Dispatch Patrol Grids",
      backstory: "Logs every shift change, camera blindspot, and clean exit lane.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "defense", value: "+15% SQUAD DEF", polarity: "positive" },],
      positives: ["+2 Brains", "+15% Squad Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Oware High-Stakes Champion",
      backstory: "Reads rival formations three moves ahead and sets crossfires early.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "defense", value: "+15% SQUAD DEF", polarity: "positive" },],
      positives: ["+2 Brains", "+15% Squad Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Ex-Vault Security Planner",
      backstory: "Designed compound choke points for bullion depots before flipping sides.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "defense", value: "+15% SQUAD DEF", polarity: "positive" },],
      positives: ["+2 Brains", "+15% Squad Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Timed Every Traffic Light in Osu",
      backstory: "Plans extraction routes down to the exact green-light cycle so chase cars hit red.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "defense", value: "+15% SQUAD DEF", polarity: "positive" },],
      positives: ["+2 Brains", "+15% Squad Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Former Cadet Platoon Leader",
      backstory: "Keeps panicking rookies locked into disciplined firing lanes when raids turn messy.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "defense", value: "+15% SQUAD DEF", polarity: "positive" },],
      positives: ["+2 Brains", "+15% Squad Defense"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Sketches Blueprints on Napkins",
      backstory: "Turns a five-minute walk past a rival warehouse into a complete breach diagram.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "defense", value: "+15% SQUAD DEF", polarity: "positive" },],
      positives: ["+2 Brains", "+15% Squad Defense"],
      negatives: [],
      polarity: "positive",
    },
  ],
  heavy_hitter: [
    {
      storyTitle: "Cracked Padlocks With Bare Pipe",
      backstory: "Built brutal torque hauling 100kg sacks and swinging heavy irons.",
      tokens: [{ icon: "muscle", value: "+3 MUS", polarity: "positive" }, { icon: "attack", value: "+35% CRIT", polarity: "positive" },],
      positives: ["+3 Muscle", "+35% Melee Crit Damage"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Collected Debt With One Swing",
      backstory: "A single warning strike settled overdue loans across three blocks.",
      tokens: [{ icon: "muscle", value: "+3 MUS", polarity: "positive" }, { icon: "attack", value: "+35% CRIT", polarity: "positive" },],
      positives: ["+3 Muscle", "+35% Melee Crit Damage"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Suame Forge Apprentice",
      backstory: "Swung a blacksmith hammer ten hours daily before joining street crews.",
      tokens: [{ icon: "muscle", value: "+3 MUS", polarity: "positive" }, { icon: "attack", value: "+35% CRIT", polarity: "positive" },],
      positives: ["+3 Muscle", "+35% Melee Crit Damage"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Split Mahogany Logs for Sport",
      backstory: "Grew up clearing Ashanti timber camps — hits with the weight of a falling truck axle.",
      tokens: [{ icon: "muscle", value: "+3 MUS", polarity: "positive" }, { icon: "attack", value: "+35% CRIT", polarity: "positive" },],
      positives: ["+3 Muscle", "+35% Melee Crit Damage"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Broke a Warehouse Shutter Hinge",
      backstory: "Shouldered straight through a rusted padlock chain when the bolt-cutters snapped.",
      tokens: [{ icon: "muscle", value: "+3 MUS", polarity: "positive" }, { icon: "attack", value: "+35% CRIT", polarity: "positive" },],
      positives: ["+3 Muscle", "+35% Melee Crit Damage"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Tossed a Bouncer Over the Rail",
      backstory: "Ended a Labadi parking-lot standoff before anyone could pull a second weapon.",
      tokens: [{ icon: "muscle", value: "+3 MUS", polarity: "positive" }, { icon: "attack", value: "+35% CRIT", polarity: "positive" },],
      positives: ["+3 Muscle", "+35% Melee Crit Damage"],
      negatives: [],
      polarity: "positive",
    },
  ],
  gold_hound: [
    {
      storyTitle: "Sniffs Out False Floorboards",
      backstory: "Hunted hidden bullion stashes in abandoned Obuasi mine offices.",
      tokens: [{ icon: "cash", value: "+15% HEIST LOOT", polarity: "positive" }],
      positives: ["+15% Cash Loot on Heists"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Weighs 24k Gold by Hand",
      backstory: "Tells real gold dust from brass in dim vault light by strap weight.",
      tokens: [{ icon: "cash", value: "+15% HEIST LOOT", polarity: "positive" }],
      positives: ["+15% Cash Loot on Heists"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Never Leaves a Safe Half-Cleaned",
      backstory: "Checks false ceilings and wall panels while others rush the exit.",
      tokens: [{ icon: "cash", value: "+15% HEIST LOOT", polarity: "positive" }],
      positives: ["+15% Cash Loot on Heists"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Taps Hollow Bricks by Knuckle",
      backstory: "Found a hidden stack of foreign bills sealed behind a chop-bar pantry wall.",
      tokens: [{ icon: "cash", value: "+15% HEIST LOOT", polarity: "positive" }],
      positives: ["+15% Cash Loot on Heists"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Ex-Pawnshop Appraiser",
      backstory: "Ignores worthless trinkets and grabs the high-carat watches and bearer bonds first.",
      tokens: [{ icon: "cash", value: "+15% HEIST LOOT", polarity: "positive" }],
      positives: ["+15% Cash Loot on Heists"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Checks Under Every Freezer Tray",
      backstory: "Knows every hiding spot Ghanaian landlords and cartel bosses trust with emergency cash.",
      tokens: [{ icon: "cash", value: "+15% HEIST LOOT", polarity: "positive" }],
      positives: ["+15% Cash Loot on Heists"],
      negatives: [],
      polarity: "positive",
    },
  ],
  street_medic: [
    {
      storyTitle: "Back-Alley Trauma Stitcher",
      backstory: "Worked unlicensed night shifts patching knife wounds with zero questions.",
      tokens: [{ icon: "brains", value: "+1 BRN", polarity: "positive" }, { icon: "heal", value: "+50% HEAL", polarity: "positive" },],
      positives: ["+1 Brains", "+50% Injury Recovery"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Herbal Salves & Sutures",
      backstory: "Pairs clinic antiseptics with Zongo poultices to get crew back fast.",
      tokens: [{ icon: "brains", value: "+1 BRN", polarity: "positive" }, { icon: "heal", value: "+50% HEAL", polarity: "positive" },],
      positives: ["+1 Brains", "+50% Injury Recovery"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Tied Tourniquets in Getaway Vans",
      backstory: "Saved a bleeding lieutenant mid-chase across the motorway.",
      tokens: [{ icon: "brains", value: "+1 BRN", polarity: "positive" }, { icon: "heal", value: "+50% HEAL", polarity: "positive" },],
      positives: ["+1 Brains", "+50% Injury Recovery"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Korle-Bu Ward Orderly",
      backstory: "Learned emergency triage during brutal night shifts before trading scrubs for syndicate pay.",
      tokens: [{ icon: "brains", value: "+1 BRN", polarity: "positive" }, { icon: "heal", value: "+50% HEAL", polarity: "positive" },],
      positives: ["+1 Brains", "+50% Injury Recovery"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Keeps a Trauma Kit in Every Boot",
      backstory: "Never lets a squad roll out without gauze, painkillers, and clean suture thread.",
      tokens: [{ icon: "brains", value: "+1 BRN", polarity: "positive" }, { icon: "heal", value: "+50% HEAL", polarity: "positive" },],
      positives: ["+1 Brains", "+50% Injury Recovery"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Set Broken Bones at Boxing Gyms",
      backstory: "Popped dislocated shoulders back in place between rounds behind Jamestown lighthouse.",
      tokens: [{ icon: "brains", value: "+1 BRN", polarity: "positive" }, { icon: "heal", value: "+50% HEAL", polarity: "positive" },],
      positives: ["+1 Brains", "+50% Injury Recovery"],
      negatives: [],
      polarity: "positive",
    },
  ],
  deadeye: [
    {
      storyTitle: "Shot Out Lights at 80 Meters",
      backstory: "Learned breath control hunting in Ashanti timberland before tactical optics.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "attack", value: "+20% RANGED CRIT", polarity: "positive" },],
      positives: ["+2 Brains", "+20% Ranged Crit"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Zeroed on Moving Targets",
      backstory: "Half a breath before every squeeze — rarely spends a second round.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "attack", value: "+20% RANGED CRIT", polarity: "positive" },],
      positives: ["+2 Brains", "+20% Ranged Crit"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Range Instructor's Prodigy",
      backstory: "Outshot senior tactical officers at trials before leaving for street pay.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "attack", value: "+20% RANGED CRIT", polarity: "positive" },],
      positives: ["+2 Brains", "+20% Ranged Crit"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Clipped a Drone Off a Rooftop",
      backstory: "Dropped a rival scout quadcopter in Harmattan wind with iron sights alone.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "attack", value: "+20% RANGED CRIT", polarity: "positive" },],
      positives: ["+2 Brains", "+20% Ranged Crit"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Former Mine Perimeter Marksman",
      backstory: "Spent lonely watchtower nights drilling cold-bore accuracy across open quarry pits.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "attack", value: "+20% RANGED CRIT", polarity: "positive" },],
      positives: ["+2 Brains", "+20% Ranged Crit"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Threaded Tires at Highway Speed",
      backstory: "Stopped a fleeing courier pickup with two clean rear-wheel shots from an overpass.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }, { icon: "attack", value: "+20% RANGED CRIT", polarity: "positive" },],
      positives: ["+2 Brains", "+20% Ranged Crit"],
      negatives: [],
      polarity: "positive",
    },
  ],
  loose_cannon: [
    {
      storyTitle: "Fired Warning Shots at Makola",
      backstory: "Settled a daytime shakedown loud — effective, but sirens swarmed.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "heat", value: "+25% HEAT", polarity: "negative" },],
      positives: ["+2 Muscle"],
      negatives: ["+25% Police Heat"],
      polarity: "mixed",
    },
    {
      storyTitle: "Never Waits for the Signal",
      backstory: "Hits harder than anyone on the block, but turns quiet runs loud.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "heat", value: "+25% HEAT", polarity: "negative" },],
      positives: ["+2 Muscle"],
      negatives: ["+25% Police Heat"],
      polarity: "mixed",
    },
    {
      storyTitle: "Rammed Through a Road Barrier",
      backstory: "Smashed a checkpoint instead of bribing — gained street fear and heat.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "heat", value: "+25% HEAT", polarity: "negative" },],
      positives: ["+2 Muscle"],
      negatives: ["+25% Police Heat"],
      polarity: "mixed",
    },
    {
      storyTitle: "Torched a Rival's Parked Sedan",
      backstory: "Sent an unforgettable message on Spintex Road — and lit up every patrol scanner.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "heat", value: "+25% HEAT", polarity: "negative" },],
      positives: ["+2 Muscle"],
      negatives: ["+25% Police Heat"],
      polarity: "mixed",
    },
    {
      storyTitle: "Kicked Down the Wrong Office Door",
      backstory: "Overwhelming force solves most locks, just not quietly.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }, { icon: "heat", value: "+25% HEAT", polarity: "negative" },],
      positives: ["+2 Muscle"],
      negatives: ["+25% Police Heat"],
      polarity: "mixed",
    },
  ],
  lead_foot_clumsy: [
    {
      storyTitle: "Stepped on Glass in Jamestown",
      backstory: "Heavy footsteps crunch bottles and loose zinc sheets in tight alleys.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }, { icon: "heist", value: "−5% ODDS", polarity: "negative" },],
      positives: [],
      negatives: ["−2 Stealth", "−5% Heist Odds (−8% Quiet)"],
      polarity: "negative",
    },
    {
      storyTitle: "Won't Ditch Steel-Toe Boots",
      backstory: "Thick boots echo three doorways down during silent runs.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }, { icon: "heist", value: "−5% ODDS", polarity: "negative" },],
      positives: [],
      negatives: ["−2 Stealth", "−5% Heist Odds (−8% Quiet)"],
      polarity: "negative",
    },
    {
      storyTitle: "Knocks Over Paint Tins in the Dark",
      backstory: "Broad shoulders clip every broom handle and empty jerrycan on tight warehouse exits.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }, { icon: "heist", value: "−5% ODDS", polarity: "negative" },],
      positives: [],
      negatives: ["−2 Stealth", "−5% Heist Odds (−8% Quiet)"],
      polarity: "negative",
    },
    {
      storyTitle: "Jingles a Ring of Twenty Keys",
      backstory: "Refuses to leave his master keychain behind — sounds like a wind chime in hallways.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }, { icon: "heist", value: "−5% ODDS", polarity: "negative" },],
      positives: [],
      negatives: ["−2 Stealth", "−5% Heist Odds (−8% Quiet)"],
      polarity: "negative",
    },
  ],
  glass_jaw: [
    {
      storyTitle: "Old Unhealed Jaw Fracture",
      backstory: "Drops fast whenever a heavy punch lands flush on the chin.",
      tokens: [{ icon: "defense", value: "−17% DEF", polarity: "negative" }],
      positives: [],
      negatives: ["Takes 20% More Damage"],
      polarity: "negative",
    },
    {
      storyTitle: "Shaken by Direct Hits",
      backstory: "Fierce fighter, fragile chin — pairs best with armored cover.",
      tokens: [{ icon: "defense", value: "−17% DEF", polarity: "negative" }],
      positives: [],
      negatives: ["Takes 20% More Damage"],
      polarity: "negative",
    },
    {
      storyTitle: "Concussed in a Motorbike Spill",
      backstory: "Still gets ring-eyed fast when brawls get close and heavy.",
      tokens: [{ icon: "defense", value: "−17% DEF", polarity: "negative" }],
      positives: [],
      negatives: ["Takes 20% More Damage"],
      polarity: "negative",
    },
    {
      storyTitle: "Flinches at Heavy Swings",
      backstory: "Great at range or tech, but struggles absorbing clean close-quarters strikes.",
      tokens: [{ icon: "defense", value: "−17% DEF", polarity: "negative" }],
      positives: [],
      negatives: ["Takes 20% More Damage"],
      polarity: "negative",
    },
  ],
  slow_reloader: [
    {
      storyTitle: "Fumbles Mags Under Fire",
      backstory: "Drops fresh magazines on the asphalt when brass starts flying.",
      tokens: [{ icon: "wheels", value: "−1 WHL", polarity: "negative" }, { icon: "speed", value: "−25% RELOAD", polarity: "negative" },],
      positives: [],
      negatives: ["−1 Wheels", "25% Slower Reload"],
      polarity: "negative",
    },
    {
      storyTitle: "Clings to Jam-Prone Mags",
      backstory: "Old surplus reload habit slows down sustained firefights.",
      tokens: [{ icon: "wheels", value: "−1 WHL", polarity: "negative" }, { icon: "speed", value: "−25% RELOAD", polarity: "negative" },],
      positives: [],
      negatives: ["−1 Wheels", "25% Slower Reload"],
      polarity: "negative",
    },
    {
      storyTitle: "Stuffs Spare Clips in Deep Pockets",
      backstory: "Always digs two seconds too long for his next reload when cover gets hot.",
      tokens: [{ icon: "wheels", value: "−1 WHL", polarity: "negative" }, { icon: "speed", value: "−25% RELOAD", polarity: "negative" },],
      positives: [],
      negatives: ["−1 Wheels", "25% Slower Reload"],
      polarity: "negative",
    },
    {
      storyTitle: "Double-Checks Every Round Seated",
      backstory: "Over-cautious thumbing costs precious seconds in frantic alley exchanges.",
      tokens: [{ icon: "wheels", value: "−1 WHL", polarity: "negative" }, { icon: "speed", value: "−25% RELOAD", polarity: "negative" },],
      positives: [],
      negatives: ["−1 Wheels", "25% Slower Reload"],
      polarity: "negative",
    },
  ],
  greedy_eyes: [
    {
      storyTitle: "Counts Every Pesewa Twice",
      backstory: "Audits the payout bag and demands a heavier daily cut.",
      tokens: [{ icon: "wage", value: "+20% WAGE", polarity: "negative" }],
      positives: [],
      negatives: ["+20% Daily Wage"],
      polarity: "negative",
    },
    {
      storyTitle: "Skims From the Pay Envelope",
      backstory: "Adds extra chop money and airtime charges every night.",
      tokens: [{ icon: "wage", value: "+20% WAGE", polarity: "negative" }],
      positives: [],
      negatives: ["+20% Daily Wage"],
      polarity: "negative",
    },
    {
      storyTitle: "Expensive Osu Nightlife Habit",
      backstory: "Always chasing VIP bottles on weekends and expects the syndicate to cover the tab.",
      tokens: [{ icon: "wage", value: "+20% WAGE", polarity: "negative" }],
      positives: [],
      negatives: ["+20% Daily Wage"],
      polarity: "negative",
    },
    {
      storyTitle: "Charges Hazard Pay for Rain",
      backstory: "Invented three separate allowances and renegotiates his rate every Monday.",
      tokens: [{ icon: "wage", value: "+20% WAGE", polarity: "negative" }],
      positives: [],
      negatives: ["+20% Daily Wage"],
      polarity: "negative",
    },
  ],
  loudmouth: [
    {
      storyTitle: "Brags at Local Chop Bars",
      backstory: "Drops hints about last night's hit after two cold drinks.",
      tokens: [{ icon: "risk", value: "+15% RETALIATION", polarity: "negative" }],
      positives: [],
      negatives: ["+15% Rival Retaliation"],
      polarity: "negative",
    },
    {
      storyTitle: "Name-Drops Syndicate Turf",
      backstory: "Rival scouts overhear his boasts and trace jobs straight back.",
      tokens: [{ icon: "risk", value: "+15% RETALIATION", polarity: "negative" }],
      positives: [],
      negatives: ["+15% Rival Retaliation"],
      polarity: "negative",
    },
    {
      storyTitle: "Flashes Fresh Bills in Betting Shops",
      backstory: "Can't resist letting rival runners know who funded his new sneakers.",
      tokens: [{ icon: "risk", value: "+15% RETALIATION", polarity: "negative" }],
      positives: [],
      negatives: ["+15% Rival Retaliation"],
      polarity: "negative",
    },
    {
      storyTitle: "Leaves Voice Notes on Open Wi-Fi",
      backstory: "Talks way too freely about turf beefs whenever he's riding in a shared taxi.",
      tokens: [{ icon: "risk", value: "+15% RETALIATION", polarity: "negative" }],
      positives: [],
      negatives: ["+15% Rival Retaliation"],
      polarity: "negative",
    },
  ],
};
const STRENGTH_STORY_VARIANTS: Record<string, TraitNarrativeVariant[]> = {
  sharp_eyes: [
    {
      storyTitle: "Spotted Plainclothes Tails",
      backstory: "Reads unmarked plates and rooftop cameras two blocks ahead.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }],
      positives: ["+2 Stealth"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Watched Makola Pickpockets",
      backstory: "Notices hidden safes and subtle signals others walk past.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }],
      positives: ["+2 Stealth"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Counts Security Lenses at a Glance",
      backstory: "Walks into a bank lobby once and remembers every dome angle and door sensor.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }],
      positives: ["+2 Stealth"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Catches Lies by Eye Twitch",
      backstory: "Spotted an undercover informant in a Nima tea stall before the first cup cooled.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }],
      positives: ["+2 Stealth"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Reads Shadows Under Door Cracks",
      backstory: "Never steps into an occupied hallway without knowing who is standing behind the jamb.",
      tokens: [{ icon: "stealth", value: "+2 STL", polarity: "positive" }],
      positives: ["+2 Stealth"],
      negatives: [],
      polarity: "positive",
    },
  ],
  lead_foot: [
    {
      storyTitle: "Drove Midnight Express Vans",
      backstory: "Knows every backroad shortcut between Obuasi and Kumasi flat-out.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }],
      positives: ["+2 Wheels"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Outran Two Patrols Lights-Off",
      backstory: "Takes hairpin dirt bends at highway speed without braking.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }],
      positives: ["+2 Wheels"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Drifted a Loaded Pickup in Mud",
      backstory: "Kept four hundred kilos of bullion upright through a washed-out culvert in pouring rain.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }],
      positives: ["+2 Wheels"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Split Gridlock at Kwame Nkrumah Circle",
      backstory: "Finds a getaway lane through bumper-to-bumper Accra rush hour where nobody sees space.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }],
      positives: ["+2 Wheels"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Shifts Gears by Engine Pitch Alone",
      backstory: "Squeezes every last drop of torque out of clapped-out syndicate vans.",
      tokens: [{ icon: "wheels", value: "+2 WHL", polarity: "positive" }],
      positives: ["+2 Wheels"],
      negatives: [],
      polarity: "positive",
    },
  ],
  iron_chin: [
    {
      storyTitle: "Sparred Jamestown Heavyweights",
      backstory: "Shrugs off body shots long after bigger brawlers gas out.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }],
      positives: ["+2 Muscle"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Took a Baton Without Blinking",
      backstory: "Hardened through street sweeps and refuses to hit the mat.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }],
      positives: ["+2 Muscle"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Hauled Cement Bags Up Four Flights",
      backstory: "Years on Accra construction scaffolds built dense shoulders and relentless grip.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }],
      positives: ["+2 Muscle"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Won a Harbour Tug-of-War Bet",
      backstory: "Anchored an eight-man dock crew solo and collected half a week's wages in cash.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }],
      positives: ["+2 Muscle"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Never Backed Down at Ashaiman",
      backstory: "Stands his ground when rival enforcers try to muscle the yard gate.",
      tokens: [{ icon: "muscle", value: "+2 MUS", polarity: "positive" }],
      positives: ["+2 Muscle"],
      negatives: [],
      polarity: "positive",
    },
  ],
  code_wizard: [
    {
      storyTitle: "Cracked Cyber Cafes at 16",
      backstory: "Writes SIM-swap scripts and slips past encrypted routers fast.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }],
      positives: ["+2 Brains"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Rewired Stolen Fleet Trackers",
      backstory: "Spoofs mobile money logs and jams camera feeds on the fly.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }],
      positives: ["+2 Brains"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Built a Pocket RFID Cloner",
      backstory: "Copies hotel and warehouse keycards just by brushing past a guard in the elevator.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }],
      positives: ["+2 Brains"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Bypassed Airport Freight Scanners",
      backstory: "Knows how to loop CCTV timestamps cleanly with a single pocket thumb drive.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }],
      positives: ["+2 Brains"],
      negatives: [],
      polarity: "positive",
    },
    {
      storyTitle: "Debugged Bank POS Terminals",
      backstory: "Can skim or scrub digital transfer records before an alert even hits headquarters.",
      tokens: [{ icon: "brains", value: "+2 BRN", polarity: "positive" }],
      positives: ["+2 Brains"],
      negatives: [],
      polarity: "positive",
    },
  ],
};
const FLAW_STORY_VARIANTS: Record<string, TraitNarrativeVariant[]> = {
  big_mouth: [
    {
      storyTitle: "Talks Too Much After Drinks",
      backstory: "Leaks loose heist details in taxis whenever a score lands.",
      tokens: [{ icon: "heat", value: "+25% HEAT", polarity: "negative" }],
      positives: [],
      negatives: ["+25% Heist Heat"],
      polarity: "negative",
    },
    {
      storyTitle: "Posts Coded Boasts Online",
      backstory: "Drops sloppy trails that CID detectives love stitching together.",
      tokens: [{ icon: "heat", value: "+25% HEAT", polarity: "negative" }],
      positives: [],
      negatives: ["+25% Heist Heat"],
      polarity: "negative",
    },
    {
      storyTitle: "Overshares at the Barber Shop",
      backstory: "Can't sit in a swivel chair for twenty minutes without hinting at next week's job.",
      tokens: [{ icon: "heat", value: "+25% HEAT", polarity: "negative" }],
      positives: [],
      negatives: ["+25% Heist Heat"],
      polarity: "negative",
    },
    {
      storyTitle: "Argues Loudly on Speakerphone",
      backstory: "Takes sensitive syndicate calls on the sidewalk with volume maxed.",
      tokens: [{ icon: "heat", value: "+25% HEAT", polarity: "negative" }],
      positives: [],
      negatives: ["+25% Heist Heat"],
      polarity: "negative",
    },
  ],
  lazy_bones: [
    {
      storyTitle: "Sleeps Through Roll Call",
      backstory: "Skips drills whenever nobody stands over him with a clipboard.",
      tokens: [{ icon: "xp", value: "−25% XP", polarity: "negative" }],
      positives: [],
      negatives: ["−25% XP Gain"],
      polarity: "negative",
    },
    {
      storyTitle: "Needs Three Coffees First",
      backstory: "Gets jobs done, just absorbs new street habits slower.",
      tokens: [{ icon: "xp", value: "−25% XP", polarity: "negative" }],
      positives: [],
      negatives: ["−25% XP Gain"],
      polarity: "negative",
    },
    {
      storyTitle: "Hides in the Lounge During Drills",
      backstory: "Always finds a shady bench to nap on the moment training hours start.",
      tokens: [{ icon: "xp", value: "−25% XP", polarity: "negative" }],
      positives: [],
      negatives: ["−25% XP Gain"],
      polarity: "negative",
    },
    {
      storyTitle: "Cuts Corners on Study Briefs",
      backstory: "Relies on old street instincts instead of drilling new syndicate techniques.",
      tokens: [{ icon: "xp", value: "−25% XP", polarity: "negative" }],
      positives: [],
      negatives: ["−25% XP Gain"],
      polarity: "negative",
    },
  ],
  hothead: [
    {
      storyTitle: "Never Ignores an Insult",
      backstory: "Picks loud fights with guards instead of blending into crowds.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Stealth"],
      polarity: "negative",
    },
    {
      storyTitle: "Slams Doors When Plans Shift",
      backstory: "Short fuse turns quiet infiltration runs unnecessarily tense.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Stealth"],
      polarity: "negative",
    },
    {
      storyTitle: "Honks at Police Vans in Traffic",
      backstory: "Zero patience for slow checkpoints — draws eyes wherever the squad goes.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Stealth"],
      polarity: "negative",
    },
    {
      storyTitle: "Shoves First, Whispers Later",
      backstory: "Prefers kicking down doors over waiting two minutes for a guard to turn away.",
      tokens: [{ icon: "stealth", value: "−2 STL", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Stealth"],
      polarity: "negative",
    },
  ],
  shaky_hands: [
    {
      storyTitle: "Sleepless Espresso Jitters",
      backstory: "Fingers tremble slightly on keypad wiring and tight lockpicks.",
      tokens: [{ icon: "brains", value: "−2 BRN", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Brains"],
      polarity: "negative",
    },
    {
      storyTitle: "Old Wire-Work Nerve Strain",
      backstory: "Struggles with delicate diagnostics under countdown timers.",
      tokens: [{ icon: "brains", value: "−2 BRN", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Brains"],
      polarity: "negative",
    },
    {
      storyTitle: "Cold Sweats on Vault Dials",
      backstory: "Steady enough in a brawl, but fine tumblers and micro-soldering make his knuckles twitch.",
      tokens: [{ icon: "brains", value: "−2 BRN", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Brains"],
      polarity: "negative",
    },
    {
      storyTitle: "Too Many Energy Drinks on Watch",
      backstory: "Over-caffeinated fingers occasionally slip on small keypad switches.",
      tokens: [{ icon: "brains", value: "−2 BRN", polarity: "negative" }],
      positives: [],
      negatives: ["−2 Brains"],
      polarity: "negative",
    },
  ],
};
function buildHeroPerkView(frontTraitId: string | null, lvl: number): CrewHeroPerkView | null {
  if (!frontTraitId) return null;
  const frontDef = CREW_FRONT_TRAITS.find((ft) => ft.id === frontTraitId);
  if (!frontDef) return null;
  const spec = getHeroPerkSpec(frontTraitId);
  const mult = getCrewStandingTierMultiplier(lvl);
  const pct = (v?: number) => Math.round((v || 0) * mult * 1000) / 10;
  const flat = (v?: number) => Math.round((v || 0) * mult);
  const coreTokens: MetricToken[] = [];
  if (spec) {
    if (spec.hustleIncomePct) coreTokens.push({ icon: "cash", value: `+${pct(spec.hustleIncomePct)}% Hustles`, polarity: "positive" });
    if (spec.heistPayoutPct) coreTokens.push({ icon: "heist", value: `+${pct(spec.heistPayoutPct)}% Heist Cash`, polarity: "positive" });
    if (spec.heistOddsPct) coreTokens.push({ icon: "heist", value: `+${pct(spec.heistOddsPct)}% Heist Odds`, polarity: "positive" });
    if (spec.heistSpeedPct) coreTokens.push({ icon: "speed", value: `−${pct(spec.heistSpeedPct)}% Heist Time`, polarity: "positive" });
    if (spec.frontCapPct) coreTokens.push({ icon: "wash", value: `+${pct(spec.frontCapPct)}% Wash Cap`, polarity: "positive" });
    if (spec.washSpeedPct) coreTokens.push({ icon: "speed", value: `−${pct(spec.washSpeedPct)}% Wash Time`, polarity: "positive" });
    if (spec.feeCut) coreTokens.push({ icon: "wash", value: `−${pct(spec.feeCut)}% Wash Fee`, polarity: "positive" });
    if (spec.heatReducePct) coreTokens.push({ icon: "heat", value: `−${pct(spec.heatReducePct)}% Heat`, polarity: "positive" });
    if (spec.vaultCapPct) coreTokens.push({ icon: "vault", value: `+${pct(spec.vaultCapPct)}% Vault`, polarity: "positive" });
    if (spec.defenseFlat) coreTokens.push({ icon: "defense", value: `+${flat(spec.defenseFlat)} DEF`, polarity: "positive" });
    if (spec.crewXpPct) coreTokens.push({ icon: "xp", value: `+${pct(spec.crewXpPct)}% Crew XP`, polarity: "positive" });
    if (spec.healSpeedPct) coreTokens.push({ icon: "heal", value: `+${pct(spec.healSpeedPct)}% Heal`, polarity: "positive" });
  }
  const specialistMap: Record<string, MetricToken[]> = {
    bookkeeper: [{ icon: "wash", value: "+40% Assigned Cap", polarity: "positive" }, { icon: "cash", value: "+15% Clean", polarity: "positive" },],
    chop_master: [{ icon: "speed", value: "−40% Food Wash", polarity: "positive" }, { icon: "cash", value: "+25% Food", polarity: "positive" },],
    night_owl: [{ icon: "wash", value: "+35% Assigned Cap", polarity: "positive" }, { icon: "speed", value: "−30% Wash", polarity: "positive" },],
    cleaner: [{ icon: "heat", value: "−75% Assigned Heat", polarity: "positive" }],
    smooth_talker: [{ icon: "wash", value: "−6% Assigned Fee", polarity: "positive" }, { icon: "cash", value: "+10% Tips", polarity: "positive" },],
    hustle_plug: [{ icon: "cash", value: "+35% Plot", polarity: "positive" }, { icon: "cash", value: "+15% District", polarity: "positive" },],
    iron_guard: [{ icon: "defense", value: "Blocks Shakedowns", polarity: "positive" }],
    tech_whiz: [{ icon: "cash", value: "+40% Phone & MoMo", polarity: "positive" }],
    fleet_captain: [{ icon: "speed", value: "+50% Transit", polarity: "positive" }],
    high_society: [{ icon: "wash", value: "+60% Club Cap", polarity: "positive" }],
    customs_insider: [{ icon: "cash", value: "+45% Port Ops", polarity: "positive" }, { icon: "heat", value: "−50% Port Heat", polarity: "positive" },],
    grease_monkey: [{ icon: "wash", value: "+50% Auto Fronts", polarity: "positive" }],
    loan_shark: [{ icon: "cash", value: "+48% Assigned Hustle", polarity: "positive" }],
    fuel_siphoner: [{ icon: "cash", value: "+50% Fuel Ring", polarity: "positive" }],
  };
  const iconByEffect: Record<string, MetricIconKey> = {
    cap: "wash",
    speed: "speed",
    heat: "heat",
    fee: "wash",
    income: "cash",
    defense: "defense",
    tech: "heist",
    fleet: "speed",
    vip: "heist",
    smuggle: "heist",
    mechanic: "vault",
    lender: "cash",
    fuel: "cash",
  };
  return {id: frontDef.id, name: frontDef.name, icon: iconByEffect[frontDef.effect] || "heist", coreTokens, specialistTokens: specialistMap[frontDef.id] || [], standingMult: mult, desc: frontDef.desc,};
}
function pickLivedBackstoryTraits(seedBase: string, arch: string): ResolvedCrewTrait[] {
  const h1 = hashSeed(`${seedBase}::lived_1`);
  const h2 = hashSeed(`${seedBase}::lived_2`);
  const biasedPool = LIVED_BACKSTORY_TRAITS.filter((t) => !t.archBias || t.archBias.includes(arch));
  const first = biasedPool[h1 % biasedPool.length] || LIVED_BACKSTORY_TRAITS[0];
  const remaining = LIVED_BACKSTORY_TRAITS.filter((t) => t.id !== first.id);
  const second = remaining[h2 % remaining.length];
  const chosen = second ? [first, second] : [first];
  return chosen.map((item) => ({
    id: item.id,
    engineName: "Lived Past",
    storyTitle: item.storyTitle,
    backstory: item.backstory,
    polarity: item.polarity,
    tokens: item.tokens,
    positives: item.positives,
    negatives: item.negatives,
    kind: "lived" as const,
    reqRank: 1,
    unlocked: true,
  }));
}
export function buildCrewDossier(c: any, p?: any, config?: any): CrewDossier {
  const lvl = Math.max(1, Number(c?.lvl) || 1);
  const standing = getCrewStanding(lvl);
  const arch = String(c?.arch || "enforcer").toLowerCase();
  const seedBase = `${c?.id || c?.name || "op"}::${c?.name || ""}::${arch}`;
  const bgMatch = CREW_BACKGROUNDS.find((b) => b.trait === c?.front_trait) || CREW_BACKGROUNDS.find((b) => b.origin === c?.origin) || CREW_BACKGROUNDS.find((b) => b.arch === c?.arch) || CREW_BACKGROUNDS[0];
  const uniqueArchPool = UNIQUE_ORIGINS_BY_ARCH[arch] || UNIQUE_ORIGINS_BY_ARCH.enforcer;
  const uniqueOrigin = pickVariant(uniqueArchPool, `${seedBase}::origin`);
  const usesStockBg = !c?.bio || CREW_BACKGROUNDS.some((b) => b.bio === c.bio);
  const origin = usesStockBg ? uniqueOrigin.origin : c?.origin || bgMatch?.origin || uniqueOrigin.origin;
  const temperament = usesStockBg ? uniqueOrigin.temperament : c?.temperament || bgMatch?.temperament || uniqueOrigin.temperament;
  const bio = usesStockBg ? uniqueOrigin.bio : c?.bio || bgMatch?.bio || uniqueOrigin.bio;
  const traitReason = c?.trait_reason || bgMatch?.trait_reason || "Street expertise fuels syndicate-wide operations.";
  const frontTraitId = c?.front_trait || bgMatch?.trait || null;
  const heroPerk = buildHeroPerkView(frontTraitId, lvl);
  const innateTraits: ResolvedCrewTrait[] = [];
  if (c?.strength) {
    const sDef = STRENGTHS.find((s) => s.id === c.strength);
    const variants = STRENGTH_STORY_VARIANTS[c.strength];
    const picked = variants
      ? pickVariant(variants, `${seedBase}::str::${c.strength}`)
      : {
          storyTitle: sDef?.name || c.strength,
          backstory: `Natural street edge honed as ${origin}.`,
          tokens: [{icon: (sDef?.stat as MetricIconKey) || "muscle", value: sDef ? `+${sDef.mod} ${sDef.stat.slice(0, 3).toUpperCase()}` : "+2 STAT", polarity: "positive" as const,},],
          positives: [sDef ? `+${sDef.mod} ${sDef.stat.toUpperCase()}` : "+2 Natural Edge"],
          negatives: [],
          polarity: "positive" as const,
        };
    innateTraits.push({
      id: c.strength,
      engineName: sDef?.name || c.strength,
      storyTitle: picked.storyTitle,
      backstory: picked.backstory,
      polarity: picked.polarity,
      tokens: picked.tokens,
      positives: picked.positives,
      negatives: picked.negatives,
      kind: "strength",
      reqRank: 1,
      unlocked: true,
    });
  }
  if (c?.flaw) {
    const fDef = FLAWS.find((f) => f.id === c.flaw);
    const variants = FLAW_STORY_VARIANTS[c.flaw];
    const picked = variants
      ? pickVariant(variants, `${seedBase}::flaw::${c.flaw}`)
      : {
          storyTitle: fDef?.name || c.flaw,
          backstory: "Old street habit that creates operational drag.",
          tokens: [{ icon: "risk" as const, value: fDef?.name || "Flaw", polarity: "negative" as const }],
          positives: [],
          negatives: [fDef?.desc || "Underworld drawback"],
          polarity: "negative" as const,
        };
    innateTraits.push({
      id: c.flaw,
      engineName: fDef?.name || c.flaw,
      storyTitle: picked.storyTitle,
      backstory: picked.backstory,
      polarity: picked.polarity,
      tokens: picked.tokens,
      positives: picked.positives,
      negatives: picked.negatives,
      kind: "flaw",
      reqRank: 1,
      unlocked: true,
      rehabbable: true,
    });
  }
  const livedTraits = pickLivedBackstoryTraits(seedBase, arch);
  innateTraits.push(...livedTraits);
  const traitSourceList: any[] = Array.isArray(config?.crew_traits) && config.crew_traits.length > 0 ? config.crew_traits : CREW_TRAITS;
  const rawTraits: string[] = Array.isArray(c?.traits) && c.traits.length > 0 ? c.traits.slice(0, 3) : [];
  const rankReqs = [5, 18, 30];
  const rankTraits: ResolvedCrewTrait[] = rawTraits.map((tid, idx) => {
    const tDef = traitSourceList.find((x) => x.id === tid) || CREW_TRAITS.find((x) => x.id === tid);
    const reqRank = rankReqs[idx] ?? 30;
    const unlocked = lvl >= reqRank;
    const variants = TRAIT_STORY_VARIANTS[tid];
    const picked = variants
      ? pickVariant(variants, `${seedBase}::t${idx}::${tid}`)
      : {
          storyTitle: tDef?.name || tid,
          backstory: tDef?.desc || "Hard-earned street trait.",
          tokens: [{icon: tDef?.type === "good" ? ("heist" as const) : ("risk" as const), value: tDef?.perk || tDef?.name || tid, polarity: tDef?.type === "good" ? ("positive" as const) : ("negative" as const),},],
          positives: tDef?.type === "good" ? [tDef?.perk || "Syndicate Perk"] : [],
          negatives: tDef?.type === "bad" ? [tDef?.perk || "Risk Penalty"] : [],
          polarity: (tDef?.type === "good" ? "positive" : "negative") as TraitPolarity,
        };
    return {
      id: tid,
      engineName: tDef?.name || tid,
      storyTitle: picked.storyTitle,
      backstory: picked.backstory,
      polarity: picked.polarity,
      tokens: picked.tokens,
      positives: picked.positives,
      negatives: picked.negatives,
      kind: "trait",
      reqRank,
      unlocked,
    };
  });
  const allTraits = [...innateTraits, ...rankTraits];
  const activeBuffs: CrewBuffEntry[] = [];
  if (heroPerk) {for (const tk of heroPerk.coreTokens) {activeBuffs.push({icon: tk.icon, value: tk.value, source: heroPerk.name, polarity: "positive",});}}
  const atkMult = traitAtkMult(c);
  if (atkMult > 1.001) {activeBuffs.push({icon: "attack", value: `+${Math.round((atkMult - 1) * 100)}% ATK`, source: "Combat Traits", polarity: "positive",});} else if (atkMult < 0.999) {activeBuffs.push({icon: "attack", value: `${Math.round((atkMult - 1) * 100)}% ATK`, source: "Reload Flaw", polarity: "negative",});}
  const defMult = traitDefMult(c);
  if (defMult > 1.001) {activeBuffs.push({icon: "defense", value: `+${Math.round((defMult - 1) * 100)}% DEF`, source: "Toughness", polarity: "positive",});} else if (defMult < 0.999) {activeBuffs.push({icon: "defense", value: `${Math.round((defMult - 1) * 100)}% DEF`, source: "Glass Jaw", polarity: "negative",});}
  const heatMult = crewHeatMult([c]);
  if (heatMult < 0.999) {activeBuffs.push({icon: "heat", value: `${Math.round((heatMult - 1) * 100)}% HEAT`, source: "Stealth Ops", polarity: "positive",});} else if (heatMult > 1.001) {activeBuffs.push({icon: "heat", value: `+${Math.round((heatMult - 1) * 100)}% HEAT`, source: "Noise Risk", polarity: "negative",});}
  const morale = c?.morale ?? 85;
  if (morale >= 80) {activeBuffs.push({icon: "morale", value: "+20% DEF", source: `Morale ${Math.round(morale)}%`, polarity: "positive",});} else if (morale < 40) {activeBuffs.push({icon: "morale", value: "−25% DEF", source: `Morale ${Math.round(morale)}%`, polarity: "negative",});}
  if ((c?.inspiration ?? 60) >= 70) {activeBuffs.push({icon: "xp", value: "+25% XP · +3% ODDS", source: `Insp ${Math.round(c.inspiration)}%`, polarity: "positive",});}
  if (hasTrait(c, "greedy_eyes")) {
    const effWage = calcEffectiveDailyRate(c);
    const rawWage = calcCrewDailyRate({...c, traits: (c.traits || []).filter((t: string) => t !== "greedy_eyes"),});
    if (effWage > rawWage) {activeBuffs.push({icon: "wage", value: `+${Math.round((TRAIT_FX.greedy_eyes_wage - 1) * 100)}% WAGE`, source: "Greedy Eyes", polarity: "negative",});}
  }
  if (hasFlaw(c, "lazy_bones")) {activeBuffs.push({icon: "xp", value: "−25% XP", source: "Lazy Bones", polarity: "negative",});}
  if (p?.boss_perks?.commander) {activeBuffs.push({icon: "attack", value: `+${p.boss_perks.commander} ALL · +${p.boss_perks.commander * 4} PWR`, source: `Commander Lv.${p.boss_perks.commander}`, polarity: "positive",});}
  const netPositiveCount = allTraits .filter((t) => t.unlocked && t.kind !== "lived") .reduce((s, t) => s + t.tokens.filter((tk) => tk.polarity === "positive").length, 0) + (heroPerk?.coreTokens.length || 0);
  const netNegativeCount = allTraits .filter((t) => t.unlocked && t.kind !== "lived") .reduce((s, t) => s + t.tokens.filter((tk) => tk.polarity === "negative").length, 0);
  return {standing, origin, temperament, bio, traitReason, heroPerk, innateTraits, rankTraits, allTraits, activeBuffs, netPositiveCount, netNegativeCount,};
}
