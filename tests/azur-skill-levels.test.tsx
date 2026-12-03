import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import levels from '../azur-hub/data/skill-levels.json';
import characters from '../azur-hub/data/characters.json';
import { AzurSkillLevelText, fillSkillText, formatAzurStat } from '../azur-hub/components/AzurSkillLevels';
import { AzurTermProvider } from '../azur-hub/components/AzurTermText';

afterEach(cleanup);
type Levels = Record<string, { skills: Record<string, { baseLevel: number; template: string; levels: string[][]; changing: number[] }>; statLevels: number[]; stats: Array<{ name: string; ratio: boolean; values: number[] }> }>;
const DATA = levels as unknown as Levels;
const strip = (text: string) => text.replace(/[\u0001\u0002]/g, '');

describe('Azur skill level data', () => {
  it('reproduces the official wording exactly at the level the wording was written for', () => {
    const byName = new Map((characters as unknown as Array<Record<string, string>>).map(c => [c.name, c]));
    let checked = 0;
    for (const [name, c] of Object.entries(DATA)) {
      for (const [key, skill] of Object.entries(c.skills)) {
        expect(strip(fillSkillText(skill, skill.baseLevel)), `${name} ${key}`).toBe(byName.get(name)?.[key]);
        expect(skill.levels).toHaveLength(12);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(70);
  });

  it('shows base stats at levels 1, 20, 30 … 100', () => {
    for (const c of Object.values(DATA)) {
      expect(c.statLevels).toEqual([1, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
      for (const stat of c.stats) expect(stat.values).toHaveLength(10);
    }
    expect(formatAzurStat(500, true)).toBe('5%');
    expect(formatAzurStat(3794, false)).toBe('3,794');
  });

  it('changes the highlighted numbers with the slider and the step buttons', () => {
    const skill = DATA['아비'].skills.basicAttack;
    render(<AzurTermProvider terms={[]}><AzurSkillLevelText data={skill} label="기본 공격" /></AzurTermProvider>);
    const values = () => [...document.querySelectorAll('[data-level-value]')].slice(0, 3).map(node => node.textContent);
    // 처음에는 1레벨(2026-12-03 사용자 요청).
    expect(values()).toEqual(['269%', '120%', '160%']);
    expect(screen.getByText('Lv.1 기준')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '기본 공격 스킬 레벨 올리기' }));
    expect(values()).toEqual(['296%', '132%', '176%']);
    fireEvent.change(screen.getByRole('slider', { name: '기본 공격 스킬 레벨' }), { target: { value: '6' } });
    expect(values()).toEqual(['404%', '180%', '240%']);
    expect(screen.getByText('Lv.6 기준')).toBeTruthy();
  });
});
