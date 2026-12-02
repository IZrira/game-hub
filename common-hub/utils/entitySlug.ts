import slugTable from '../data/generated/entity-slugs.json';

/**
 * 도감 항목 주소(2026-12-02 사용자 결정): 한글 이름 대신 영어 이름 또는 로마자 주소를 쓴다.
 * 표는 빌드(scripts/generate-sitemap.js)가 만든다. 표에 없는 이름은 예전처럼 한글 주소로 둔다(서버가 새 주소로 옮긴다).
 */
type SlugTable = Record<string, Record<string, string>>;
const TABLE = slugTable as SlugTable;

const reverse = new Map<string, Map<string, string>>();
const reverseOf = (kind: string) => {
  let map = reverse.get(kind);
  if (!map) {
    map = new Map(Object.entries(TABLE[kind] || {}).map(([name, slug]) => [slug, name]));
    reverse.set(kind, map);
  }
  return map;
};

/** 이름의 주소 조각. 표에 없으면 한글 이름을 인코딩해 돌려준다. */
export function entitySlug(gameId: string, type: string, name: string): string {
  const key = String(name ?? '').normalize('NFC');
  return TABLE[`${gameId}/${type}`]?.[key] ?? encodeURIComponent(key);
}

/** 항목 상세 주소. 예: entityPath('nte', 'character', '엘림') → /gallery/nte/character/ellim */
export function entityPath(gameId: string, type: string, name: string): string {
  return `/gallery/${gameId}/${type}/${entitySlug(gameId, type, name)}`;
}

/** 주소 조각(새 영어·로마자 또는 옛 한글)을 한글 이름으로. */
export function entityNameFromParam(gameId: string, type: string, param: string | undefined): string {
  if (!param) return '';
  let decoded = param;
  try { decoded = decodeURIComponent(param); } catch { /* 깨진 주소는 그대로 */ }
  decoded = decoded.normalize('NFC');
  return reverseOf(`${gameId}/${type}`).get(decoded) ?? decoded;
}

/** 옛 한글 항목 주소면 새 주소를, 아니면 null. 앱 안 링크가 한글 주소를 가리켜도 주소창은 새 주소로 바꾼다. */
export function modernEntityPath(pathname: string): string | null {
  const match = pathname.match(/^\/gallery\/([^/]+)\/([^/]+)\/([^/]+)(\/guide)?\/?$/);
  if (!match) return null;
  const [, gameId, type, raw, guide = ''] = match;
  let name = raw;
  try { name = decodeURIComponent(raw); } catch { return null; }
  if (!/[ㄱ-힝]/.test(name)) return null;
  const slug = TABLE[`${gameId}/${type}`]?.[name.normalize('NFC')];
  return slug ? `/gallery/${gameId}/${type}/${slug}${guide}` : null;
}
