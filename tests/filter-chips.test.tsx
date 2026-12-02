import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import FilterChips, { countBy } from '../common-hub/components/FilterChips';

afterEach(cleanup);

describe('list filter chips', () => {
  it('shows every option as a chip with its count, starting with 전체', () => {
    const items = [{ path: '파멸' }, { path: '파멸' }, { path: '수렵' }];
    render(<FilterChips label="운명의 길" value="전체" onChange={() => {}} options={['파멸', '수렵', '지식']} counts={countBy(items, item => item.path)} total={items.length} />);
    const group = screen.getByRole('group', { name: '운명의 길' });
    expect(within(group).getAllByRole('button').map(button => button.textContent)).toEqual(['전체3', '파멸2', '수렵1', '지식0']);
    expect(within(group).getByRole('button', { name: '전체 3' }).getAttribute('aria-pressed')).toBe('true');
    expect(group.textContent).not.toContain('ALL');
  });

  it('reports the picked option and marks it pressed', () => {
    const onChange = vi.fn();
    const { rerender } = render(<FilterChips label="등급" value="전체" onChange={onChange} options={['5', '4']} formatOption={value => `${value}성`} />);
    fireEvent.click(screen.getByRole('button', { name: '5성' }));
    expect(onChange).toHaveBeenCalledWith('5');
    rerender(<FilterChips label="등급" value="5" onChange={onChange} options={['5', '4']} formatOption={value => `${value}성`} />);
    expect(screen.getByRole('button', { name: '5성' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: '전체' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('uses a custom first label for sort-like rows', () => {
    render(<FilterChips label="정렬" value="전체" onChange={() => {}} options={['최고 속도순']} allLabel="기본순" />);
    expect(screen.getByRole('button', { name: '기본순' }).getAttribute('aria-pressed')).toBe('true');
  });
});
