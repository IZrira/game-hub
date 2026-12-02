import { describe, expect, it } from 'vitest';
import { galleryMenuFromSlug, galleryMenuPath, legacyGalleryMenuRedirect } from '../common-hub/utils/galleryMenu';
import { rewriteLegacyMenuUrl } from '../scripts/lib/gallery-menu-paths.js';

describe('hub menu addresses without ?menu=', () => {
  it('gives each menu a named path and the hub home its plain address', () => {
    expect(galleryMenuPath('hsr', '광추')).toBe('/gallery/hsr/lightcones');
    expect(galleryMenuPath('hsr', '유물 & 장신구')).toBe('/gallery/hsr/relics');
    expect(galleryMenuPath('ww', '에코')).toBe('/gallery/ww/echoes');
    expect(galleryMenuPath('nte', '이동 수단')).toBe('/gallery/nte/mobility');
    expect(galleryMenuPath('nte', '홈')).toBe('/gallery/nte');
    expect(galleryMenuFromSlug('hsr', 'lightcones')).toBe('광추');
    expect(galleryMenuFromSlug('hsr', 'unknown')).toBeNull();
  });

  it('moves old ?menu= addresses to the path and keeps search and filters', () => {
    expect(legacyGalleryMenuRedirect('hsr', '?menu=광추')).toBe('/gallery/hsr/lightcones');
    expect(legacyGalleryMenuRedirect('ww', '?menu=%EC%BA%90%EB%A6%AD%ED%84%B0&search=%EB%A6%B4%EB%A6%AC')).toBe('/gallery/ww/characters?search=%EB%A6%B4%EB%A6%AC');
    expect(legacyGalleryMenuRedirect('nte', '?menu=nope')).toBe('/gallery/nte');
    expect(legacyGalleryMenuRedirect('hsr', '?search=x')).toBeNull();
    expect(legacyGalleryMenuRedirect('aniimo', '?menu=캐릭터')).toBeNull();
  });

  it('rewrites old links inside guide text', () => {
    expect(rewriteLegacyMenuUrl('[도감](/gallery/ww?menu=캐릭터)')).toBe('[도감](/gallery/ww/characters)');
    expect(rewriteLegacyMenuUrl('[유물](/gallery/hsr?menu=%EC%9C%A0%EB%AC%BC%20%26%20%EC%9E%A5%EC%8B%A0%EA%B5%AC)')).toBe('[유물](/gallery/hsr/relics)');
    expect(rewriteLegacyMenuUrl('/gallery/nte?menu=공략&x=1')).toBe('/gallery/nte/character-guides?x=1');
  });
});
