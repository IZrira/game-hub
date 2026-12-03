import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import aha from '../hsr-hub/data/characters/hsr/aeon_aha';
import { CHARACTER_DATA } from '../hsr-hub/data/characters';
import SkillAndEidolonSection from '../hsr-hub/components/SkillAndEidolonSection';
import guideManifest from '../hsr-hub/data/generated/guide-runtime-manifest.json';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (value: string) => value }) }));
afterEach(cleanup);

describe('user-supplied Aeon Aha character', () => {
  it('renders each E2 character effect only while its own toggle is open', () => {
    const renderContent = vi.fn((text: string) => [text]);
    render(<SkillAndEidolonSection char={aha} gender="f" setGender={vi.fn()} theme={{ primary: '#a855f7', secondary: '#c084fc', shadow: '#000' }} renderContent={renderContent} setTooltip={vi.fn()} />);
    // 성혼은 탭으로 하나씩 보이므로 2성혼 탭을 연다.
    fireEvent.click(screen.getByRole('tab', { name: '2성혼' }));
    const effect = aha.eidolons![1].description.split('\n\n')[1].replace(/^• [^:]+:\s*/, '');
    expect(renderContent.mock.calls.some(([text]) => text.includes(effect))).toBe(false);
    const toggle = screen.getByRole('button', { name: '에바네시아' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(effect)).toBeTruthy();
    expect(screen.queryByText(/쾌감 포인트를 1pt 제공하고/)).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(effect)).toBeNull();
  });

  it('preserves all eight original character effects when expanded', () => {
    const renderContent = vi.fn((text: string) => [text]);
    render(<SkillAndEidolonSection char={aha} gender="f" setGender={vi.fn()} theme={{ primary: '#a855f7', secondary: '#c084fc', shadow: '#000' }} renderContent={renderContent} setTooltip={vi.fn()} />);
    // 성혼은 탭으로 하나씩 보이므로 2성혼 탭을 연다.
    fireEvent.click(screen.getByRole('tab', { name: '2성혼' }));
    const effects = [...aha.eidolons![1].description.matchAll(/(?:^|\n)• (.+?):\s*([\s\S]*?)(?=\n• |$)/g)];
    expect(effects).toHaveLength(8);
    for (const [, name, body] of effects) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(renderContent.mock.calls.some(([text]) => text === body)).toBe(true);
    }
    expect(screen.getAllByRole('button', { expanded: true })).toHaveLength(8);
  });

  it('registers exactly once ahead of 4.6 without replacing an existing character', () => {
    expect(CHARACTER_DATA.filter(character => character.id === 'aeon_aha')).toHaveLength(1);
    expect(CHARACTER_DATA[0]).toBe(aha);
    expect(CHARACTER_DATA).toHaveLength(94);
    expect(aha.name).toBe('에이언즈★아하');
    expect(aha.releaseVersion).toBe('4.7');
    expect(aha.attribute).toBe('양자');
    expect(aha.path).toBe('환락');
    expect(aha.updatedAt).toBe('2026-11-01');
    expect((guideManifest as Record<string, string>)['aeon_aha']).toMatch(/^\/assets\/data\/hsr\/guides\/aeon_aha\./);
  });

  it('uses the explicitly confirmed HP/ATK/DEF ordering and preserves base speed/resource', () => {
    expect(aha.baseStats?.lv1).toEqual({ '기초 HP': 143, '기초 공격력': 92, '기초 방어력': 69 });
    expect(aha.baseStats?.lv80).toEqual({ '기초 HP': 1046, '기초 공격력': 679, '기초 방어력': 509 });
    expect(aha.baseStats?.speed).toBe(94);
    expect(aha.baseStats?.taunt).toBe(100);
    expect(aha.baseStats?.energy).toBe(8);
    const elation = aha.skills?.find(skill => skill.name === '만월, 신이 있는 시간');
    expect(elation?.toughnessDMG).toBe('약점 격파 범위 10');
    expect([undefined, '', '0']).toContain(elation?.energyRegen);
  });

  it('preserves supplied skills, full six eidolons, materials and unique terms', () => {
    expect(aha.skills).toHaveLength(9);
    expect(aha.skills?.filter(skill => skill.tag?.startsWith('특성'))).toHaveLength(3);
    expect(aha.bonusAbilities).toHaveLength(3);
    expect(aha.eidolons).toHaveLength(6);
    expect(aha.eidolons?.[1].description).toContain('은랑 LV.999');
    expect(aha.eidolons?.[1].description).toContain('환락 개척자');
    expect(aha.eidolons?.[1].description).toContain('60%');
    expect(aha.materials_v2?.ascension).toHaveLength(5);
    expect(aha.materials_v2?.traces).toHaveLength(9);
    expect(aha.specialTerms?.['환락 채무']).toContain('HP 최대치를 점유');
    expect(JSON.stringify(aha)).not.toMatch(/https?:\/\/|<u>|\*\*/);
  });

  it('shows the exclusive effect separately without requesting an invented icon', () => {
    render(<SkillAndEidolonSection char={aha} gender="f" setGender={vi.fn()} theme={{ primary: '#a855f7', secondary: '#c084fc', shadow: '#000' }} renderContent={text => [text]} setTooltip={vi.fn()} />);
    // 탭은 분류와 스킬 이름을 함께 보여 준다(2026-12-03 사용자 요청).
    fireEvent.click(screen.getByRole('tab', { name: /^전용 효과/ }));
    expect(screen.getByRole('tab', { name: /^전용 효과/ }).textContent).toBe('전용 효과언제나 아하 타임');
    expect(screen.getByRole('heading', { name: '언제나 아하 타임' })).toBeTruthy();
    expect(screen.getByText(/기본 속도가 80/)).toBeTruthy();
    expect([...document.querySelectorAll('img')].some(img => img.getAttribute('src')?.includes('exclusive_effect'))).toBe(false);
    fireEvent.click(screen.getByRole('tab', { name: /^특성/ }));
    expect(screen.getByRole('heading', { name: '아하정전' })).toBeTruthy();
    expect([...document.querySelectorAll('img')].some(img => /talent_[23]\.webp/.test(img.getAttribute('src') || ''))).toBe(false);
    expect(screen.getByRole('heading', { name: '성혼' })).toBeTruthy();
  });
});
