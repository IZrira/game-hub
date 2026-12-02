import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import ListSummary from '../common-hub/components/ListSummary';

afterEach(cleanup);

const renderSummary = (props: React.ComponentProps<typeof ListSummary>) => render(<MemoryRouter><ListSummary {...props} /></MemoryRouter>);

describe('list summary under list titles', () => {
  it('shows the total, then how many of them match, with how to use the chips', () => {
    const { rerender } = renderSummary({ shown: 94, total: 94, unit: '명', help: { label: '용어 사전', to: '/gallery/hsr/terminology' } });
    expect(screen.getByRole('status').textContent).toBe('전체 94명');
    expect(screen.getByText('칩을 눌러 좁히고, 전체를 누르면 조건이 풀립니다.')).toBeTruthy();
    expect(screen.getByRole('link', { name: '용어 사전' }).getAttribute('href')).toBe('/gallery/hsr/terminology');
    rerender(<MemoryRouter><ListSummary shown={15} total={94} unit="명" /></MemoryRouter>);
    expect(screen.getByRole('status').textContent).toBe('전체 94명 중 15명 표시');
  });

  it('offers a reset when nothing matches', () => {
    const onReset = vi.fn();
    renderSummary({ shown: 0, total: 94, unit: '명', onReset });
    expect(screen.getByRole('status').textContent).toContain('조건에 맞는 항목이 없습니다.');
    fireEvent.click(screen.getByRole('button', { name: '검색 조건 초기화' }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
