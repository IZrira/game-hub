import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import SkillTabs from '../common-hub/components/SkillTabs';

afterEach(cleanup);

const items = ['일반 공격', '전투 스킬', '필살기'].map((label, index) => ({ key: String(index), label, content: <p>{label} 설명</p> }));

describe('skill tabs', () => {
  it('shows one skill at a time and keeps the others in the document', () => {
    const { container } = render(<SkillTabs label="스킬" items={items} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map(tab => tab.textContent)).toEqual(['일반 공격', '전투 스킬', '필살기']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toBe('일반 공격 설명');
    // 숨긴 칸도 문서에는 남아 검색·화면 읽기에서 내용을 잃지 않는다.
    expect(container.textContent).toContain('필살기 설명');
    fireEvent.click(tabs[2]);
    expect(screen.getByRole('tabpanel').textContent).toBe('필살기 설명');
  });

  it('moves between tabs with arrow keys, Home and End', () => {
    render(<SkillTabs label="스킬" items={items} />);
    const list = screen.getByRole('tablist', { name: '스킬' });
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(document.activeElement?.textContent).toBe('전투 스킬');
    fireEvent.keyDown(list, { key: 'End' });
    expect(document.activeElement?.textContent).toBe('필살기');
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(document.activeElement?.textContent).toBe('일반 공격');
  });

  it('can expand every skill at once and go back to tabs', () => {
    render(<SkillTabs label="스킬" items={items} />);
    fireEvent.click(screen.getByRole('button', { name: '모두 펼치기 (3)' }));
    expect(screen.queryByRole('tablist')).toBeNull();
    for (const item of items) expect(screen.getByText(`${item.label} 설명`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '탭으로 보기' }));
    expect(screen.getByRole('tablist')).toBeTruthy();
  });

  it('renders a single skill without tabs', () => {
    render(<SkillTabs label="스킬" items={items.slice(0, 1)} />);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByText('일반 공격 설명')).toBeTruthy();
  });
});
