import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { DetailHeading, DetailProfile } from '../common-hub/components/characterDetail/DetailProfile';
import LevelStats from '../common-hub/components/characterDetail/LevelStats';

afterEach(cleanup);

describe('shared character profile pieces', () => {
  it('renders heading parts in a fixed order', () => {
    render(
      <MemoryRouter>
        <DetailHeading
          accent="#f00"
          label="명조 캐릭터"
          name="설지"
          subtitle="Baizhi"
          badges={[{ label: '등급', value: '4성' }, { label: '속성', value: '응결', accent: true }]}
          guide={{ to: '/guide', label: '세팅 공략' }}
        />
      </MemoryRouter>,
    );
    const text = document.body.textContent!;
    const order = ['명조 캐릭터', '설지', 'Baizhi', '등급', '응결', '세팅 공략'].map((part) => text.indexOf(part));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('설지');
    expect(screen.getByRole('link', { name: /세팅 공략/ }).getAttribute('href')).toBe('/guide');
  });

  it('orders facts, tags, intro and lists and skips empty parts', () => {
    render(
      <DetailProfile
        facts={[{ label: '소속', value: '금주' }, { label: '출시 버전', value: 'v1.0' }]}
        tags={{ title: '전투 역할', items: [{ name: '생존 치료', text: '아군 회복' }] }}
        intro="소개 문단"
        lists={[{ title: '성우', items: [{ label: 'KR', value: '성우1' }] }, { title: '언어별 표기', items: [] }]}
      />,
    );
    const text = document.body.textContent!;
    const order = ['소속', '전투 역할', '생존 치료', '아군 회복', '소개 문단', '성우', 'KR'].map((part) => text.indexOf(part));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(text).not.toContain('언어별 표기');
  });

  it('puts the level control on the left and hides it for a single level', () => {
    const onChange = vi.fn();
    const rows = [{ label: '기초 HP', value: 100 }, { label: '기초 공격력', value: 10 }, { label: '기초 방어력', value: 0 }];
    const { rerender } = render(<LevelStats accent="#f00" levels={[1, 90]} index={1} onIndexChange={onChange} rows={rows} />);
    const slider = screen.getByRole('slider', { name: '레벨' });
    const header = slider.closest('[data-level-header]')!;
    expect(header.firstElementChild!.textContent).toBe('Lv.90');
    fireEvent.change(slider, { target: { value: '0' } });
    expect(onChange).toHaveBeenCalledWith(0);
    expect(document.body.textContent).toContain('기초 방어력0');
    rerender(<LevelStats accent="#f00" levels={[90]} index={0} onIndexChange={onChange} rows={rows} />);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(document.body.textContent).toContain('Lv.90 기준');
    rerender(<LevelStats accent="#f00" levels={[]} index={0} onIndexChange={onChange} rows={rows} />);
    expect(document.querySelector('[data-level-header]')).toBeNull();
    expect(document.body.textContent).toContain('기초 HP100');
  });

  it('keeps a row icon when the hub supplies one', () => {
    render(<LevelStats accent="#f00" levels={[]} index={0} onIndexChange={() => {}} rows={[{ label: '공격', value: 670, icon: <img alt="" data-testid="stat-icon" /> }]} />);
    expect(screen.getByTestId('stat-icon')).toBeTruthy();
  });
});
