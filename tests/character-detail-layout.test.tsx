import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import CharacterDetailLayout from '../common-hub/components/characterDetail/CharacterDetailLayout';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.location.hash = '';
});

describe('CharacterDetailLayout', () => {
  it('numbers the visible slots and matches nav to headings', () => {
    render(
      <CharacterDetailLayout
        accent="#f00"
        art={<img alt="art" />}
        heading={<h1>이름</h1>}
        profile={<p>프로필 내용</p>}
        sections={{ terms: { content: <p>용어</p> }, skills: { content: <p>스킬 내용</p> } }}
      />,
    );
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['1 프로필', '2 스킬', '3 용어']);
    const heading = document.querySelector('#skills')!.textContent!;
    expect(heading).toContain('2');
    expect(heading).toContain('스킬');
  });

  it('renders only the hero when nothing is present', () => {
    render(<CharacterDetailLayout accent="#f00" art={<img alt="art" />} heading={<h1>이름</h1>} profile={null} sections={{}} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByAltText('art')).toBeTruthy();
  });

  it('scrolls to the new slot for a legacy anchor', () => {
    window.location.hash = '#synergy';
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <CharacterDetailLayout
        accent="#f00"
        art={<img alt="art" />}
        heading={<h1>이름</h1>}
        profile={<p>p</p>}
        sections={{ party: { content: <p>파티</p> } }}
      />,
    );
    expect(spy).toHaveBeenCalled();
  });
});
