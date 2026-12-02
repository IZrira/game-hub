import React from 'react';
import { azurGeneTypeIcon } from '../utils/azurData';
import type { AzurKiboGene } from '../types';

/* 게임 인자 칸 모양을 본뜬 인자 칩. 색은 꾸밈이 아니라 등급(일반·우수·희귀)과 종류(반짝·디버프)를 알려 준다. */

export const GENE_GRADES = ['일반', '우수', '희귀'] as const;
export type GeneGrade = 0 | 1 | 2;

interface ChipTone { edge: string; edge2: string; fill: string; text: string; body: string; value: string; spark: string; light?: boolean }

// 게임 화면에서 잰 등급 색. 안쪽은 불투명해야 테두리 그라데이션이 글자 뒤로 비치지 않는다.
const GRADE_TONES: Record<GeneGrade, ChipTone> = {
  0: { edge: '#a2d1ff', edge2: '#7f9fd7', fill: 'linear-gradient(90deg,#3a4c63,#1b222b 42%,#121212 78%)', text: '#ffffff', body: '#e5e7eb', value: '#a2d1ff', spark: '#cfe6ff' },
  1: { edge: '#cba8ed', edge2: '#a095f3', fill: 'linear-gradient(90deg,#4a3c5e,#211c2c 42%,#121212 78%)', text: '#ffffff', body: '#e5e7eb', value: '#d9c2f4', spark: '#e4d2f7' },
  2: { edge: '#fccf5a', edge2: '#ae7c3e', fill: 'linear-gradient(90deg,#5e4a22,#2a2116 42%,#121212 78%)', text: '#ffffff', body: '#e5e7eb', value: '#fccf5a', spark: '#fde4a0' },
};
const SHINY_TONE: ChipTone = { edge: '#f5d0fe', edge2: '#bae6fd', fill: 'linear-gradient(90deg,#fdf4ff,#f1f5ff 55%,#e0f2fe)', text: '#111827', body: '#1f2937', value: '#a21caf', spark: '', light: true };
const DEBUFF_TONE: ChipTone = { edge: '#f87171', edge2: '#9f3a3a', fill: 'linear-gradient(90deg,#4d2424,#251616 42%,#121212 78%)', text: '#ffffff', body: '#e5e7eb', value: '#fca5a5', spark: '#fecaca' };

export const geneTone = (gene: Pick<AzurKiboGene, 'kind' | 'graded'>, grade: GeneGrade): ChipTone => {
  if (gene.kind === '반짝') return SHINY_TONE;
  if (gene.kind === '디버프') return DEBUFF_TONE;
  // 등급이 없는 선천·일반 인자는 게임처럼 금색 칸으로 보인다.
  return GRADE_TONES[gene.graded ? grade : 2];
};

/** "공격력 +⟦10 / 15 / 20⟧%" → 고른 등급의 값만 남긴 조각. */
export function splitGeneText(text: string, grade: GeneGrade): Array<{ value: string; strong: boolean }> {
  return text.split(/(⟦[^⟧]*⟧)/).filter(Boolean).map(part => {
    const match = part.match(/^⟦([^⟧]*)⟧$/);
    if (!match) return { value: part, strong: false };
    const values = match[1].split('/').map(value => value.trim());
    return { value: values[Math.min(grade, values.length - 1)], strong: true };
  });
}

/** 문장 안 수치를 등급 색으로 강조한다. 등급 표시가 없는 문장은 그대로. */
export const GeneText: React.FC<{ text: string; grade: GeneGrade; color: string }> = ({ text, grade, color }) => <>
  {splitGeneText(text, grade).map((part, index) => part.strong
    ? <b key={index} className="font-bold tabular-nums" style={{ color }}>{part.value}</b>
    : <React.Fragment key={index}>{part.value}</React.Fragment>)}
</>;

export const KiboGeneChip: React.FC<{ gene: AzurKiboGene; grade: GeneGrade; showKindTag?: boolean; children?: React.ReactNode }> = ({ gene, grade, showKindTag, children }) => {
  const tone = geneTone(gene, grade);
  const label = gene.graded ? GENE_GRADES[grade] : '';
  return <div className="relative flex rounded-xl p-px" style={{ background: `linear-gradient(90deg,${tone.edge},${tone.edge2} 45%,rgba(255,255,255,0.08))` }}>
    {showKindTag && <span className="absolute -top-2.5 left-3 z-10 rounded-full border bg-surface-sunken px-2 text-[11px] font-black" style={{ borderColor: tone.edge, color: tone.edge }}>{gene.kind}</span>}
    <div className="flex-1 rounded-xl px-3.5 pb-3 pt-2.5" style={{ background: tone.fill, color: tone.text }}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span aria-hidden="true" className="text-[11px] tracking-[2px]" style={tone.light
          ? { backgroundImage: 'linear-gradient(90deg,#f0abfc,#a5b4fc,#7dd3fc)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }
          : { color: tone.spark }}>✦✦✦</span>
        <img src={azurGeneTypeIcon(gene.familyIcon)} alt="" width={22} height={22} loading="lazy" referrerPolicy="no-referrer" className="h-[22px] w-[22px] object-contain" style={tone.light ? { filter: 'invert(1) brightness(0.25)' } : undefined} onError={event => { event.currentTarget.style.display = 'none'; }} />
        <span className="text-base font-black">{gene.name}</span>
        {label && <span className="text-xs font-bold" style={{ color: tone.value }}>{label}{gene.element ? ` · ${gene.element}` : ''}</span>}
        {!label && gene.element && <span className="text-xs font-bold" style={{ color: tone.value }}>{gene.element}</span>}
      </div>
      <p className="mt-1 text-base leading-relaxed" style={{ color: tone.body }}><GeneText text={gene.text} grade={grade} color={tone.value} /></p>
      {children}
    </div>
  </div>;
};

/** 일반·우수·희귀 고르기. 고른 등급에 맞춰 칩 색과 수치가 바뀐다. */
export const GeneGradeSwitch: React.FC<{ value: GeneGrade; onChange: (grade: GeneGrade) => void }> = ({ value, onChange }) => (
  <div className="inline-flex gap-1 rounded-full border border-white/10 bg-brand-dark p-1" role="group" aria-label="인자 등급">
    {GENE_GRADES.map((label, index) => {
      const active = value === index;
      const tone = GRADE_TONES[index as GeneGrade];
      return <button key={label} type="button" aria-pressed={active} onClick={() => onChange(index as GeneGrade)}
        className="min-h-9 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
        style={active ? { backgroundColor: tone.edge, color: '#111827' } : { color: '#d1d5db' }}>{label}</button>;
    })}
  </div>
);
