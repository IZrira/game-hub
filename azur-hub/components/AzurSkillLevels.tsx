import React, { useState } from 'react';
import levelData from '../data/skill-levels.json';
import { AzurText, useAzurAccentText } from './AzurTermText';
import { parseSkillBlocks } from '../utils/azurData';
import { textOn } from '../../common-hub/utils/colorContrast';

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
  const accent = useAzurAccentText('text-sky-300');
  const parts = text.split(new RegExp(`(${MARK_START}[^${MARK_END}]*${MARK_END})`));
  return <>{parts.map((part, index) => part.startsWith(MARK_START)
    ? <strong key={index} className={`rounded bg-[color-mix(in_srgb,currentColor_15%,transparent)] px-1 font-black tabular-nums ${accent.className}`} style={accent.style} data-level-value>{part.slice(1, -1)}</strong>
    : part ? <AzurText key={index} text={part} /> : null)}</>;
};

/** 스킬 레벨 조절(1~12). */
const LevelPicker: React.FC<{ level: number; max: number; label: string; color?: string; onChange: (level: number) => void }> = ({ level, max, label, color, onChange }) =>
  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
    <span className="flex shrink-0 flex-col leading-none">
      <span className="text-[11px] font-bold text-gray-400">스킬 레벨</span>
      <span className={`mt-1 rounded px-1.5 py-0.5 text-center text-sm font-black tabular-nums ${color ? '' : 'bg-sky-500 text-on-color'}`} style={color ? { backgroundColor: color, color: textOn(color) } : undefined}>Lv.{level}</span>
    </span>
    <button type="button" onClick={() => onChange(Math.max(1, level - 1))} disabled={level <= 1} aria-label={`${label} 스킬 레벨 낮추기`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 font-bold text-gray-200 disabled:opacity-40">−</button>
    <input type="range" min={1} max={max} value={level} onChange={event => onChange(Number(event.target.value))} aria-label={`${label} 스킬 레벨`} aria-valuetext={`레벨 ${level}`} className={`range-slider min-w-0 flex-1 ${color ? '' : 'text-sky-400'}`} style={color ? { color } : undefined} />
    <button type="button" onClick={() => onChange(Math.min(max, level + 1))} disabled={level >= max} aria-label={`${label} 스킬 레벨 올리기`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 font-bold text-gray-200 disabled:opacity-40">+</button>
  </div>;

/**
 * 스킬 한 칸: 아이콘·분류·이름 머리 → 레벨 조절(레벨 자료가 있을 때) → 본문.
 * 본문은 한 화면에 스킬 전체가 들어오도록 작은 글씨·좁은 간격으로 촘촘히 보여 준다(2026-12-03 사용자 요청).
 * 문구와 수치는 줄이지 않는다.
 */
export const AzurSkillPanel: React.FC<{ icon: React.ReactNode; label: string; text: string; data?: SkillLevels; accent?: string }> = ({ icon, label, text, data, accent: color }) => {
  // 처음에는 모든 스킬을 1레벨로 보여 준다(2026-12-03 사용자 요청).
  const [level, setLevel] = useState(1);
  const accent = useAzurAccentText('text-sky-300');
  const [head, ...blocks] = parseSkillBlocks(data ? fillSkillText(data, level) : text);
  if (!head) return null;
  return <div className="space-y-3">
    <header className="flex items-center gap-3">
      {icon}
      <div className="min-w-0">
        <p className={`text-xs font-bold ${accent.className}`} style={accent.style}>{label}</p>
        <h3 className="text-lg font-black leading-tight text-white md:text-xl">{head.title}</h3>
        {head.lines.length > 0 && <p className="mt-0.5 text-xs text-gray-400">{head.lines.join(' · ')}</p>}
      </div>
    </header>
    {data && <LevelPicker level={level} max={data.levels.length} label={label} color={color} onChange={setLevel} />}
    <div className="space-y-3 text-sm leading-6 text-gray-200 md:text-[15px]" aria-live={data ? 'polite' : undefined}>{blocks.map((block, index) => <div key={index}>
      <h4 className="font-bold text-white">{block.title}</h4>
      <div className="mt-0.5 space-y-1">{block.lines.map((line, lineIndex) => <p key={lineIndex}><Line text={line} /></p>)}</div>
    </div>)}</div>
  </div>;
};

/** 예전 이름(레벨 자료가 있는 스킬). */
export const AzurSkillLevelText: React.FC<{ data: SkillLevels; label: string; accent?: string; icon?: React.ReactNode }> = ({ data, label, accent, icon }) =>
  <AzurSkillPanel icon={icon} label={label} text="" data={data} accent={accent} />;
