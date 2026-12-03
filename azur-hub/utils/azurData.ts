import { REPOSITORY_IMAGE_BASE } from '../../common-hub/utils/imageSources';
import characterData from '../data/characters.json';
import kiboData from '../data/kibo.json';
import type { AzurCharacter, AzurKibo, AzurKiboDetails, AzurKiboGene } from '../types';
import { entityPath } from '../../common-hub/utils/entitySlug';

export const AZUR_ACCENT = '#38bdf8';
export const AZUR_CHARACTERS = (characterData as AzurCharacter[]).slice().sort((a, b) => a.releaseOrder - b.releaseOrder);
export const AZUR_KIBO = kiboData as AzurKibo[];
export const AZUR_JOBS = ['폭발', '파괴', '맹공', '증폭', '부여'] as const;
export const AZUR_ELEMENTS = ['불', '얼음', '나무', '바람', '땅', '번개', '물', '빛', '어둠', '무'] as const;
/** 원소 아이콘 바탕색(게임 속성 아이콘 기준). 캐릭터 상세는 메인 원소(첫째) 색으로 강조한다(2026-12-03 사용자 요청). */
export const AZUR_ELEMENT_COLORS: Record<string, string> = {
  불: '#f05a5a', 물: '#4a9df0', 나무: '#5cba4a', 번개: '#6a6cf0', 바람: '#f2803a',
  얼음: '#3cc9b4', 땅: '#d4a72c', 빛: '#f0a63c', 어둠: '#7a52d6', 무: '#7f97ab',
};
/** 캐릭터의 메인 원소 색. 원소가 없으면 허브 강조색. */
export const azurElementAccent = (elements: string[]) => AZUR_ELEMENT_COLORS[elements[0]] ?? AZUR_ACCENT;

/** 스킬·직업이 채워진 캐릭터만 「정리됨」으로 본다. */
export const isFilled = (character: AzurCharacter) => Boolean(character.job && character.basicAttack);
export const findAzurCharacter = (name: string) => AZUR_CHARACTERS.find(character => character.name === name);
export const azurCharacterPath = (name: string) => `${entityPath('azur', 'character', name)}`;

const image = (path: string) => encodeURI(`${REPOSITORY_IMAGE_BASE}/azur images/${path}`);
export const azurPortrait = (name: string) => image(`skills/${name}/${name}.webp`);
export const azurSkillImage = (name: string, file: string) => image(`skills/${name}/${file}.webp`);
export const azurElementIcon = (element: string) => image(`common/attribute/${element}.webp`);
export const azurJobIcon = (job: string) => image(`common/class/${job}.webp`);
export const azurRarityIcon = (rarity: string) => image(`common/rarity/${rarity}.webp`);
/** 키보 그림: art(배경 없는 일러스트)·card(목록 카드)·bg(서식 배경)·icon(작은 얼굴)·skill(스킬 아이콘). */
export const azurKiboImage = (kind: 'art' | 'card' | 'bg' | 'icon' | 'skill', file: string) => image(`kibo/${kind}/${file}.webp`);
export const azurGeneTypeIcon = (familyIcon: number) => image(`common/gene-type/${familyIcon}.webp`);
export const azurGenesPath = '/gallery/azur/genes';
/** 인자 도감 인자 수(주소 설명용). 데이터를 바꾸면 테스트가 이 값을 확인한다. */
export const AZUR_GENE_COUNT = 122;
export const loadAzurKiboGenes = () => import('../data/kibo-genes.json').then(module => module.default as unknown as AzurKiboGene[]);
export const azurWorkIcon = (work: string) => image(`common/housing/labor-${WORK_ICON[work] ?? 5}.webp`);
const WORK_ICON: Record<string, number> = { 점화: 1, 수작업: 2, 벌목: 3, 원소: 4, 경작: 5, 물주기: 6, 채굴: 7, 시터: 9, 단조: 11 };
export const AZUR_KIBO_ROLES = ['화력', '격파', '보조', '회복'] as const;
export const formatKiboNo = (kibo: Pick<AzurKibo, 'no'>) => `No.${kibo.no}`;
export const azurKiboPath = (kibo: Pick<AzurKibo, 'slug'>) => `/gallery/azur/kibo/${kibo.slug}`;
export const findAzurKibo = (slug: string) => AZUR_KIBO.find(kibo => kibo.slug === slug.toLowerCase());
export const findAzurKiboById = (id: string) => AZUR_KIBO.find(kibo => kibo.id === id);
/** 스킬 문장의 {0}, {1} 자리에 고른 레벨의 수치를 넣는다. */
export const fillKiboSkill = (text: string, values: string[] = []) => text.replace(/\{(\d+)\}/g, (match, index) => values[Number(index)] ?? match);
export const loadAzurKiboDetails = () => import('../data/kibo-details.json').then(module => module.default as unknown as AzurKiboDetails);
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
