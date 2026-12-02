import { GALLERY_MENU_PATHS as menuPaths } from '../../scripts/lib/gallery-menu-paths.js';

/** 허브 갤러리가 화면을 가진 메뉴. 각 허브 Gallery.tsx의 화면 분기와 같아야 한다. */
export const GALLERY_MENUS = {
  hsr: ['홈', '캐릭터', '광추', '유물 & 장신구', '공략', '인벤토리'],
  ww: ['홈', '캐릭터', '무기', '에코', '공략', '인벤토리'],
  nte: ['홈', '캐릭터', '아크', '무기', '콘솔', '이동 수단', '차량', '공략', '인벤토리'],
} as const;

export type GalleryMenuGame = keyof typeof GALLERY_MENUS;

const MENU_PATHS = menuPaths as Record<GalleryMenuGame, Record<string, string>>;

export const isGalleryMenuGame = (gameId: string | undefined): gameId is GalleryMenuGame =>
  gameId === 'hsr' || gameId === 'ww' || gameId === 'nte';

/** 모르는 메뉴 값(예: 옛 ?menu=characters)은 빈 화면 대신 허브 홈으로 본다. */
export function resolveGalleryMenu(gameId: GalleryMenuGame, value: string | null): string {
  const menus: readonly string[] = GALLERY_MENUS[gameId];
  return value && menus.includes(value) ? value : '홈';
}

/**
 * 메뉴의 공개 주소. `?menu=` 쿼리 대신 이름이 드러나는 경로를 쓴다(2026-12-02 사용자 결정).
 * 예: 광추 → /gallery/hsr/lightcones, 홈 → /gallery/hsr
 */
export function galleryMenuPath(gameId: string, menu: string): string {
  const slug = isGalleryMenuGame(gameId) ? MENU_PATHS[gameId][menu] : undefined;
  return slug ? `/gallery/${gameId}/${slug}` : `/gallery/${gameId}`;
}

/** 주소의 메뉴 조각(예: lightcones)을 메뉴 이름으로. 없는 조각이면 null. */
export function galleryMenuFromSlug(gameId: string | undefined, slug: string | undefined): string | null {
  if (!isGalleryMenuGame(gameId) || !slug) return null;
  const found = Object.entries(MENU_PATHS[gameId]).find(([, value]) => value === slug);
  return found ? found[0] : null;
}

/** 옛 `?menu=` 주소를 새 경로 주소로. 다른 쿼리(검색·필터)는 그대로 붙인다. 옮길 필요가 없으면 null. */
export function legacyGalleryMenuRedirect(gameId: string | undefined, search: string): string | null {
  if (!isGalleryMenuGame(gameId)) return null;
  const params = new URLSearchParams(search);
  const menu = params.get('menu');
  if (menu === null) return null;
  params.delete('menu');
  const rest = params.toString();
  return `${galleryMenuPath(gameId, resolveGalleryMenu(gameId, menu))}${rest ? `?${rest}` : ''}`;
}
