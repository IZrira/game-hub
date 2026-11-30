import { REPOSITORY_IMAGE_BASE } from '../../common-hub/utils/imageSources';
import characterData from '../data/characters.json';
import kiboData from '../data/kibo.json';
import type { AzurCharacter, AzurKibo } from '../types';

export const AZUR_ACCENT = '#38bdf8';
export const AZUR_CHARACTERS = (characterData as AzurCharacter[]).slice().sort((a, b) => a.releaseOrder - b.releaseOrder);
export const AZUR_KIBO = (kiboData as AzurKibo[]).slice().sort((a, b) => a.no - b.no);
export const AZUR_JOBS = ['폭발', '파괴', '강공', '증폭', '부여'] as const;
export const AZUR_ELEMENTS = ['불', '얼음', '나무', '바람', '땅', '번개', '물', '빛', '어둠', '무'] as const;

/** 스킬·직업이 채워진 캐릭터만 「정리됨」으로 본다. */
export const isFilled = (character: AzurCharacter) => Boolean(character.job && character.basicAttack);
export const findAzurCharacter = (name: string) => AZUR_CHARACTERS.find(character => character.name === name);
export const azurCharacterPath = (name: string) => `/gallery/azur/character/${encodeURIComponent(name)}`;

const image = (path: string) => encodeURI(`${REPOSITORY_IMAGE_BASE}/azur images/${path}`);
export const azurPortrait = (name: string) => image(`skills/${name}/${name}.webp`);
export const azurSkillImage = (name: string, file: string) => image(`skills/${name}/${file}.webp`);
export const azurElementIcon = (element: string) => image(`common/attribute/${element}.webp`);
export const azurJobIcon = (job: string) => image(`common/class/${job}.webp`);
export const azurRarityIcon = (rarity: string) => image(`common/rarity/${rarity}.webp`);
export const azurKiboImage = (file: string) => image(`kibo/${file}`);
export const azurKiboPath = (no: number) => `/gallery/azur/kibo/${no}`;
export const findAzurKibo = (no: number) => AZUR_KIBO.find(kibo => kibo.no === no);
/** "새싹 여우(유년기) → 솜꼬리 여우(성장기)" → [{ name, stage, kibo }] */
export const parseKiboGrowth = (growth: string) => growth.split('→').map(part => part.trim()).filter(Boolean).map(part => {
  const match = part.match(/^(.*)\(([^()]*)\)$/);
  const name = (match ? match[1] : part).trim();
  return { name, stage: match ? match[2] : '', kibo: AZUR_KIBO.find(kibo => kibo.name === name) };
});
export const azurGuideImage = (file: string) => image(`guides/attribute/${file}.webp`);

export const splitLines = (value: string) => value.split('\n').map(line => line.trim()).filter(Boolean);

/** "제목\n설명…\n\n제목\n설명…" 형식의 스킬 원문을 블록으로 나눈다. */
export const parseSkillBlocks = (value: string) => value.split(/\n\s*\n/).map(block => splitLines(block)).filter(lines => lines.length).map(([title, ...lines]) => ({ title, lines }));

/** "이름: 설명" 줄 목록 (전투 포지션) */
export const parsePositions = (value: string) => splitLines(value).map(line => {
  const index = line.indexOf(':');
  return index > 0 ? { name: line.slice(0, index).trim(), text: line.slice(index + 1).trim() } : { name: line, text: '' };
});

export { ELEMENT_MATCHUPS, ELEMENT_SEALS, JOB_DESCRIPTIONS } from '../data/azurGuideData.js';
