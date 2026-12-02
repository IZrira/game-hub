import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CharacterPremiumCard, LightConePremiumCard } from '../common-hub/components/GalleryCards';

afterEach(cleanup);

const renderAt = (element: React.ReactNode) => render(
  <MemoryRouter initialEntries={['/gallery/hsr/characters']}>
    <Routes><Route path="/gallery/:gameId/:menuSlug" element={element} /></Routes>
  </MemoryRouter>,
);

describe('gallery card art placeholder', () => {
  it('shows the first letter while the character art loads, then hides it', () => {
    const { container } = renderAt(<CharacterPremiumCard char={{ id: 'acheron', name: '아케론', attribute: '번개', rarity: 5 }} />);
    const placeholder = () => container.querySelector('a > span[aria-hidden="true"]');
    expect(placeholder()?.textContent).toBe('아');
    fireEvent.load(container.querySelector('img') as HTMLImageElement);
    expect(placeholder()).toBeNull();
  });

  it('does the same for light cone cards', () => {
    const { container } = renderAt(<LightConePremiumCard lc={{ name: '여정의 끝', path: '허무', rarity: 5 }} />);
    expect(container.querySelector('a > span[aria-hidden="true"]')?.textContent).toBe('여');
    fireEvent.load(container.querySelector('img') as HTMLImageElement);
    expect(container.querySelector('a > span[aria-hidden="true"]')).toBeNull();
  });
});
