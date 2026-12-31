import type {StoryCharacter, StoryCharacterId, StoryJournalEntry, StoryObjectiveFlavor, TabloidShred, YamPhoneClue,} from "../../types/storyCampaign";
export interface TragedyActMeta {
  actNumber: 1 | 2 | 3 | 4 | 5;
  actTitle: string;
  chapterRange: [number, number];
  setting: string;
  dynamic: string;
}
export interface TragedyChoiceOption {
  id: string;
  label: string;
  reputationTone: "ghost" | "hustler" | "enforcer" | "protector";
  consequenceText: string;
  speakerAfter?: StoryCharacterId;
  bondDelta?: number;
  safetyDelta?: number;
}
export interface TragedyChoiceSet {
  prompt: string;
  options: [TragedyChoiceOption, TragedyChoiceOption];
}
export interface TragedyFightSpec {
  thrillerHook: string;
  challengeBadge: string;
  rivalId: string;
  enemyName: string;
  enemyRole: string;
  enemyFaction: string;
  arenaLabel: string;
  taunt: string;
  victoryLine: string;
  basePower: number;
  freshEarnDelta: number;
  freshCleanDelta: number;
}
export interface TragedyDialogueBeat {
  speaker: StoryCharacterId;
  text: string;
  emotion?: string;
}
export interface TragedyChapterData {
  title: string;
  subtitle: string;
  location: string;
  systemFocus: string;
  coverQuote: string;
  voltaGoalpost: string;
  lungTollLevel: 0 | 1 | 2 | 3;
  openingScene: TragedyDialogueBeat[];
  choice: TragedyChoiceSet;
  closingScene: TragedyDialogueBeat[];
  journalEntry: StoryJournalEntry;
  objectiveFlavor?: Record<string, StoryObjectiveFlavor>;
  fight: TragedyFightSpec;
  yamPhoneClue: YamPhoneClue;
  tabloidShred: TabloidShred;
}
export const TRAGEDY_ACT_META: TragedyActMeta[] = [
  { actNumber: 1, actTitle: "Act I · First Blood", chapterRange: [1, 7], setting: "High Street & Makola", dynamic: "Claim your first turf, fight collectors, and outrun the night patrol." },
  { actNumber: 2, actTitle: "Act II · Hot Cargo", chapterRange: [8, 14], setting: "Kejetia & Tema Harbour", dynamic: "Fast convoys, smuggling runs, port vaults, and cartel turf war." },
  { actNumber: 3, actTitle: "Act III · Velvet & Steel", chapterRange: [15, 21], setting: "Sakumono & Cyber Pass", dynamic: "Broadcast hijack, street circuits, chem labs, and coastal raids." },
  { actNumber: 4, actTitle: "Act IV · Iron Ridge", chapterRange: [22, 28], setting: "Kotoka & Nsawam", dynamic: "Valley ambushes, tanker strikes, bullion airlifts, and betrayal." },
  { actNumber: 5, actTitle: "Act V · Golden Stool", chapterRange: [29, 34], setting: "Volta Dam & Obuasi Arch", dynamic: "Five crowns fall. One final chase for the Golden Stool." },
];
export function getTragedyActMeta(chapterNum: number): TragedyActMeta {
  const n = Math.max(1, Math.min(34, Math.floor(Number(chapterNum) || 1)));
  return (TRAGEDY_ACT_META.find((a) => n >= a.chapterRange[0] && n <= a.chapterRange[1]) || TRAGEDY_ACT_META[0]);
}
export const TRAGEDY_CHARACTERS: Record<StoryCharacterId, StoryCharacter> = {
  protagonist: {id: "protagonist", name: "You", role: "Rising Street Boss", location: "Central High Street", accentHex: "#E2B665", faction: "self_made",},
  kojo: {id: "kojo", name: "Kobby Mensah", role: "Childhood Lieutenant & Enforcer", location: "Central High Street", accentHex: "#63CC92", faction: "self_made",},
  baba: {id: "baba", name: "Uncle Boadi", role: "Retired Mine Clerk & Mentor", location: "Old Quarters, Plot #1", accentHex: "#D99A4E", faction: "self_made",},
  esi: {id: "esi", name: "Auntie Esi", role: "Makola Broker & Chop-Bar Matriarch", location: "Makola Market Square", accentHex: "#E59A6C", faction: "coalition",},
  abena: {id: "abena", name: "Abena", role: "Police Radio Dispatcher", location: "Central Civic Basin", accentHex: "#7FB7E8", faction: "political",},
  mensah: {id: "mensah", name: "Inspector Boateng", role: "Taskforce Commander", location: "Central Civic Basin", accentHex: "#8AA1C4", faction: "political",},
  kweku: {id: "kweku", name: "Master Salifu", role: "Rail & Harbor Mechanic", location: "Rail Crossroads West", accentHex: "#86C2A8", faction: "coalition",},
  ama: {id: "ama", name: "Sister Ama", role: "Backstreet Clinic Nurse", location: "Osu Oxford Strip", accentHex: "#E88FA6", faction: "coalition",},
  tetteh: {id: "tetteh", name: "Kwame 'Bull' Tetteh", role: "Former Boxer & Yard Captain", location: "Chorkor Strait", accentHex: "#E07A7A", faction: "self_made",},
  akua: {id: "akua", name: "Serwaa", role: "Auditor & Front Bookkeeper", location: "Eastern Hub & Casino", accentHex: "#C99FE8", faction: "corporate",},
  adjei: {id: "adjei", name: "Broker Adjei", role: "Smuggling Route Fixer", location: "Tema Harbour", accentHex: "#6BC2D4", faction: "coalition",},
  minister: {id: "minister", name: "Dr. Kwesi Mensah-Bonsu", role: "Syndicate Financier & Directorate Chief", location: "Aburi Executive Ridge", accentHex: "#D96666", faction: "corporate",},
  nana: {id: "nana", name: "Nana Boadu", role: "Custodian of the Ridge Lands", location: "Achimota Sanctuary", accentHex: "#E8C374", faction: "chieftaincy",},
  goldtooth: {id: "goldtooth", name: "Goldtooth", role: "Zongo Lions Captain", location: "Apex Pit & Rail Rim", accentHex: "#F0A85B", faction: "self_made",},
};
export interface ChapterInput {
  num: number;
  title: string;
  subtitle: string;
  location: string;
  systemFocus: string;
  coverQuote: string;
  voltaGoalpost: string;
  lungTollLevel: 0 | 1 | 2 | 3;
  opening: Array<[StoryCharacterId, string]>;
  choicePrompt: string;
  optA: TragedyChoiceOption;
  optB: TragedyChoiceOption;
  closing: [StoryCharacterId, string] | Array<[StoryCharacterId, string]>;
  journalTone: StoryJournalEntry["tone"];
  journalText: string;
  enemyName: string;
  enemyRole: string;
  enemyFaction: string;
  taunt: string;
  victoryLine: string;
  hook: string;
  clueSender: string;
  clueText: string;
  headline: string;
  subhead: string;
}
export function makeChapter(c: ChapterInput): TragedyChapterData {
  const closingBeats: TragedyDialogueBeat[] = Array.isArray(c.closing[0])
    ? (c.closing as Array<[StoryCharacterId, string]>).map(([speaker, text]) => ({speaker, text,}))
    : [{speaker: (c.closing as [StoryCharacterId, string])[0], text: (c.closing as [StoryCharacterId, string])[1],},];
  const basePower = 120 + c.num * 28;
  return {
    title: c.title,
    subtitle: c.subtitle,
    location: c.location,
    systemFocus: c.systemFocus,
    coverQuote: c.coverQuote,
    voltaGoalpost: c.voltaGoalpost,
    lungTollLevel: c.lungTollLevel,
    openingScene: c.opening.map(([speaker, text]) => ({ speaker, text })),
    choice: {prompt: c.choicePrompt, options: [c.optA, c.optB],},
    closingScene: closingBeats,
    journalEntry: {dateLabel: `LOG ${String(c.num).padStart(2, "0")}`, tone: c.journalTone, text: c.journalText,},
    fight: {
      thrillerHook: c.hook,
      challengeBadge: `TURF ${c.num}`,
      rivalId: `story_rival_${c.num}`,
      enemyName: c.enemyName,
      enemyRole: c.enemyRole,
      enemyFaction: c.enemyFaction,
      arenaLabel: c.location,
      taunt: c.taunt,
      victoryLine: c.victoryLine,
      basePower,
      freshEarnDelta: Math.round(1200 * Math.pow(1.16, c.num - 1)),
      freshCleanDelta: Math.round(450 * Math.pow(1.14, c.num - 1)),
    },
    yamPhoneClue: {
      id: `clue_ch${c.num}`,
      sender: c.clueSender,
      senderTag: "BURNER",
      timestamp: `23:${String((c.num * 7) % 60).padStart(2, "0")}`,
      message: c.clueText,
      kind: c.num % 3 === 0 ? "nii_alert" : c.num % 2 === 0 ? "boateng_order" : "burner_clue",
    },
    tabloidShred: {masthead: "OBUASI EVENING DISPATCH", dateLabel: `ISSUE ${100 + c.num}`, headline: c.headline, subhead: c.subhead,},
  };
}
