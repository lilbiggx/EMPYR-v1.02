export {TRAGEDY_ACT_META, TRAGEDY_CHARACTERS, getTragedyActMeta, type TragedyActMeta, type TragedyChoiceOption, type TragedyChoiceSet, type TragedyChapterData,} from "./storyTragedyShared";
import type { TragedyChapterData } from "./storyTragedyShared";
import { STORY_TRAGEDY_ACT_1_2 } from "./storyTragedyAct1_2";
import { STORY_TRAGEDY_ACT_3 } from "./storyTragedyAct3";
import { STORY_TRAGEDY_ACT_4_5 } from "./storyTragedyAct4_5";
export const STORY_TRAGEDY_CHAPTERS: Record<number, TragedyChapterData> = {...STORY_TRAGEDY_ACT_1_2, ...STORY_TRAGEDY_ACT_3, ...STORY_TRAGEDY_ACT_4_5,};
