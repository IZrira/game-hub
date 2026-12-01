import { describe, expect, it } from 'vitest';
import { resolveGalleryMenu } from '../common-hub/utils/galleryMenu';

describe('hub gallery menu parameter', () => {
  it('keeps menus each hub can show', () => {
    expect(resolveGalleryMenu('hsr', '캐릭터')).toBe('캐릭터');
    expect(resolveGalleryMenu('hsr', '유물 & 장신구')).toBe('유물 & 장신구');
    expect(resolveGalleryMenu('ww', '에코')).toBe('에코');
    expect(resolveGalleryMenu('nte', '이동 수단')).toBe('이동 수단');
  });

  it('falls back to the hub home for unknown or other-hub menus', () => {
    expect(resolveGalleryMenu('hsr', 'characters')).toBe('홈');
    expect(resolveGalleryMenu('hsr', '에코')).toBe('홈');
    expect(resolveGalleryMenu('ww', '광추')).toBe('홈');
    expect(resolveGalleryMenu('nte', null)).toBe('홈');
  });
});
