import React, { useState } from 'react';
import levelData from '../data/skill-levels.json';
import { AzurText } from './AzurTermText';
import { parseSkillBlocks } from '../utils/azurData';

/**
 * 아주르 스킬 레벨별 수치(2026-12-02 사용자 요청: 스킬 레벨 슬라이더, 바뀌는 수치는 강조).
 * 문장은 공식 문구 그대로이고, 레벨에 따라 바뀌는 수치 자리만 갈아 끼운다.
 * 값은 공개 자료에서 모아 기존 문장의 'Lv.N 기준' 수치와 같은 레벨끼리 모두 맞는 것만 넣었다.
 */
interface SkillLevels { baseLevel: number; template: string; levels: string[][]; changing: number[] }
interface CharacterLevels { skills: Record<string, SkillLevels>; statLevels: number[]; stats: Array<{ name: string; ratio: boolean; values: number[] }> }

const DATA = levelData as unknown as Record<string, CharacterLevels>;
const MARK_START = '\u0001';
const MARK_END = '\u0002';

export const azurLevelData = (name: string): CharacterLevels | undefined => DATA[name];

/** 능력치 표기: 비율 값은 100으로 나눈 %(예: 500 → 5%). */
export const formatAzurStat = (value: number, ratio: boolean) => ratio ? `${Number((value / 100).toFixed(1))}%` : value.toLocaleString('ko-KR');

/** 레벨에 맞춘 문장. 바뀌는 수치는 표시 문자로 감싸 강조한다. */
export function fillSkillText(data: SkillLevels, level: number): string {
  const row = data.levels[level - 1] || data.levels[data.baseLevel - 1];
  return data.template
    .replace(/Lv\.\d+ 기준/, `Lv.${level} 기준`)
    .replace(/\{(\d+)\}/g, (_, index) => {
      const value = row[Number(index)] ?? '';
      return data.changing.includes(Number(index)) ? `${MARK_START}${value}${MARK_END}` : value;
    });
}

const Line: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(new RegExp(`(${MARK_START}[^${MARK_END}]*${MARK_END})`));
  return <>{parts.map((part, index) => part.startsWith(MARK_START)
    ? <strong key={index} className="rounded bg-sky-400/15 px-1 font-black tabular-nums text-sky-300" data-level-value>{part.slice(1, -1)}</strong>
    : part ? <AzurText key={index} text={part} /> : null)}</>;
};

/** 스킬 레벨 조절(1~12)과 레벨에 맞춘 스킬 문장. */
export const AzurSkillLevelText: React.FC<{ data: SkillLevels; label: string; accentClass?: string }> = ({ data, label }) => {
  const max = data.levels.length;
  const [level, setLevel] = useState(data.baseLevel);
  const blocks = parseSkillBlocks(fillSkillText(data, level));
  return <div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <span className="text-sm font-bold text-gray-300">스킬 레벨</span>
      <span className="min-w-12 rounded-md bg-sky-500 px-2 py-0.5 text-center text-sm font-black tabular-nums text-on-color">Lv.{level}</span>
      <div className="flex min-w-[12rem] max-w-sm flex-1 items-center gap-3">
        <button type="button" onClick={() => setLevel(value => Math.max(1, value - 1))} disabled={level <= 1} aria-label={`${label} 스킬 레벨 낮추기`} className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-lg font-bold text-gray-200 disabled:opacity-40">−</button>
        <input type="range" min={1} max={max} value={level} onChange={event => setLevel(Number(event.target.value))} aria-label={`${label} 스킬 레벨`} aria-valuetext={`레벨 ${level}`} className="range-slider w-full text-sky-400" />
        <button type="button" onClick={() => setLevel(value => Math.min(max, value + 1))} disabled={level >= max} aria-label={`${label} 스킬 레벨 올리기`} className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-lg font-bold text-gray-200 disabled:opacity-40">+</button>
      </div>
      <span className="text-xs text-gray-400">바탕이 칠해진 수치가 레벨에 따라 바뀝니다.</span>
    </div>
    <div className="mt-4 space-y-5" aria-live="polite">{blocks.map((block, index) => <div key={index}>
      {index === 0 && <p className="text-sm font-bold text-sky-300">{label}</p>}
      <h3 className={`${index === 0 ? 'text-3xl' : 'text-xl'} mt-1 font-black leading-tight text-white`}>{block.title}</h3>
      <div className="mt-3 max-w-[80ch] space-y-2 text-base leading-relaxed text-gray-200 md:text-lg">{block.lines.map((line, lineIndex) => <p key={lineIndex}><Line text={line} /></p>)}</div>
    </div>)}</div>
  </div>;
};
