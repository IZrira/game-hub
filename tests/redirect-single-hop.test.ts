// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { getRedirectTarget, onRequest } from '../functions/_middleware';

// Search Console listed these old addresses (2026-12-07 Soft 404 report). Each must reach
// its final address in one 301, not ?lng= -> Korean name -> English slug.
const cases: Array<[string, string]> = [
  ['https://riragamehub.com/gallery/aniimo/location/%EB%8A%91%EB%8C%80%EC%9D%B4%EB%B9%A8-%EB%8A%A5%EC%84%A0?lng=ko', 'https://riragamehub.com/gallery/aniimo/location/neukdaeippal-neungseon'],
  ['https://riragamehub.com/gallery/hsr/lightcone/%ED%92%8D%EC%9E%91?lng=en', 'https://riragamehub.com/gallery/hsr/lightcone/pungjak'],
  ['https://riragamehub.com/gallery/ww/weapon/%EC%98%88%EB%A6%AC%ED%95%9C%20%EB%82%A0%EA%B0%9C%EA%B9%83/', 'https://riragamehub.com/gallery/ww/weapon/yerihan-nalgaegit'],
  ['https://rira-game-hub.pages.dev/gallery/hsr/lightcone/%ED%92%8D%EC%9E%91?lng=ko', 'https://riragamehub.com/gallery/hsr/lightcone/pungjak'],
];

describe('single-hop redirects', () => {
  it.each(cases)('sends %s straight to its final address', async (from, to) => {
    expect(getRedirectTarget(from)?.location).toBe(to);
    const next = vi.fn(async () => new Response('page'));
    const response = await onRequest({ request: new Request(from), next });
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(to);
    // The destination itself must not redirect again.
    expect(getRedirectTarget(to)).toBeNull();
  });

  it('keeps a non-Korean language choice as a cookie', () => {
    expect(getRedirectTarget('https://riragamehub.com/gallery/hsr/lightcone/%ED%92%8D%EC%9E%91?lng=en')?.cookie).toContain('rira_lang=en');
    expect(getRedirectTarget('https://riragamehub.com/gallery/hsr/lightcone/%ED%92%8D%EC%9E%91?lng=ko')?.cookie).toBeNull();
  });

  it('leaves clean addresses and asset queries alone', () => {
    expect(getRedirectTarget('https://riragamehub.com/gallery/hsr/character/march_7th_hunt')).toBeNull();
    expect(getRedirectTarget('https://riragamehub.com/assets/app.js?lng=en')).toBeNull();
  });
});
