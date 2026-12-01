import { describe, expect, it } from 'vitest';
import notionData from '../common-hub/data/notion-data.json';
import { getGameData } from '../common-hub/data/dataManager';

type NotionRow = { name?: string; type?: string; dbSource?: string; growthStats?: string };

// Notion「성장 스텟」은 줄마다 "레벨 : HP 공격력 방어력"이고, 일부 값은 굵게(**) 적혀 있다.
const levelLines = (text: string) =>
  text.split('\n').map((line) => line.replace(/\*\*/g, '')).filter((line) => /^\s*\d+\s*:\s*[\d,]+\s+[\d,]+\s+(?:-\s*)?[\d,]+/.test(line));

describe('WW growth stats from Notion', () => {
  it('keeps every level line, including bold-marked ones', () => {
    const characters = (getGameData('ww') as unknown as { CHARACTER_DB: Array<{ name: string; baseStats?: Record<string, unknown> }> }).CHARACTER_DB;
    const rows = (notionData as NotionRow[]).filter((row) => row.type === '캐릭터' && row.dbSource !== 'nte_characters' && row.growthStats);
    expect(rows.length).toBeGreaterThan(0);
    let checked = 0;
    for (const row of rows) {
      const character = characters.find((c) => c.name === row.name);
      if (!character) continue;
      const expected = levelLines(row.growthStats!).length;
      expect(Object.keys(character.baseStats || {}).length, row.name).toBe(expected);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('parses 청초 Lv.1 and Lv.20 exactly as written in Notion', () => {
    const characters = (getGameData('ww') as unknown as { CHARACTER_DB: Array<{ name: string; baseStats?: Record<string, Record<string, number>> }> }).CHARACTER_DB;
    const stats = characters.find((c) => c.name === '청초')!.baseStats!;
    expect(stats.lv1).toEqual({ '기초 HP': 824, '기초 공격력': 37, '기초 방어력': 91 });
    expect(stats.lv20).toEqual({ '기초 HP': 2143, '기초 공격력': 96, '기초 방어력': 233 });
    expect(stats.lv90).toEqual({ '기초 HP': 10300, '기초 공격력': 463, '기초 방어력': 1112 });
  });

  it('reads 경연 defense written as "- 0" as a fixed 0', () => {
    const characters = (getGameData('ww') as unknown as { CHARACTER_DB: Array<{ name: string; baseStats?: Record<string, Record<string, number>> }> }).CHARACTER_DB;
    const stats = characters.find((c) => c.name === '경연')!.baseStats!;
    expect(Object.keys(stats)).toHaveLength(9);
    expect(stats.lv1).toEqual({ '기초 HP': 1230, '기초 공격력': 25, '기초 방어력': 0 });
    expect(stats.lv90).toEqual({ '기초 HP': 15375, '기초 공격력': 313, '기초 방어력': 0 });
  });
});
