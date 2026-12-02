// 허브 메뉴 목록의 공개 주소(2026-12-02 사용자 결정: ?menu= 대신 이름이 드러나는 경로).
// 앱(common-hub/utils/galleryMenu.ts), 사이트맵(scripts/generate-sitemap.js), 서버 301(functions/_middleware.ts),
// 공략 본문 링크 정리(scripts/lib/public-guide-links.js)가 모두 이 표 하나를 쓴다.
export const GALLERY_MENU_PATHS = {
  hsr: { '캐릭터': 'characters', '광추': 'lightcones', '유물 & 장신구': 'relics', '공략': 'character-guides', '인벤토리': 'inventory' },
  ww: { '캐릭터': 'characters', '무기': 'weapons', '에코': 'echoes', '공략': 'character-guides', '인벤토리': 'inventory' },
  nte: {
    '캐릭터': 'characters', '아크': 'arcs', '무기': 'weapons', '콘솔': 'consoles', '이동 수단': 'mobility',
    '차량': 'vehicles', '공략': 'character-guides', '인벤토리': 'inventory',
  },
};

/** 옛 `/gallery/hsr?menu=광추&search=x` 꼴의 주소 문자열을 경로 주소로 바꾼다. 해당 없으면 그대로. */
export function rewriteLegacyMenuUrl(url) {
  return url.replace(/\/gallery\/(hsr|ww|nte)\?menu=([^)\s"'&#]+)(&)?/g, (match, game, rawMenu, amp) => {
    let menu = rawMenu;
    try { menu = decodeURIComponent(rawMenu.replace(/\+/g, ' ')); } catch { /* 깨진 값은 그대로 */ }
    if (menu === '홈') return `/gallery/${game}${amp ? '?' : ''}`;
    const slug = GALLERY_MENU_PATHS[game][menu];
    return slug ? `/gallery/${game}/${slug}${amp ? '?' : ''}` : match;
  });
}
