/** 허브 갤러리가 화면을 가진 ?menu= 값. 각 허브 Gallery.tsx의 화면 분기와 같아야 한다. */
export const GALLERY_MENUS = {
  hsr: ['홈', '캐릭터', '광추', '유물 & 장신구', '공략', '인벤토리'],
  ww: ['홈', '캐릭터', '무기', '에코', '공략', '인벤토리'],
  nte: ['홈', '캐릭터', '아크', '무기', '콘솔', '이동 수단', '차량', '공략', '인벤토리'],
} as const;

/** 모르는 메뉴 값(예: ?menu=characters)은 빈 화면 대신 허브 홈으로 본다. */
export function resolveGalleryMenu(gameId: keyof typeof GALLERY_MENUS, value: string | null): string {
  const menus: readonly string[] = GALLERY_MENUS[gameId];
  return value && menus.includes(value) ? value : '홈';
}
