import slugTable from '../data/generated/guide-slugs.json';

/**
 * 공략 주소 조각. 한글 조각(예: 감정사-build-guide)은 로마자 조각(gamjeongsa-build-guide)으로 바뀌었다(2026-12-02).
 * 라우터가 공략 종류를 고를 때 쓰므로, 공략 표만 따로 꺼내 첫 화면에 큰 표가 실리지 않게 한다.
 */
const TABLE = slugTable as Record<string, Record<string, string>>;
const reverse = new Map<string, Map<string, string>>();

export function guideSlugFromParam(gameId: string, param: string): string {
  let decoded = param;
  try { decoded = decodeURIComponent(param); } catch { /* 깨진 주소는 그대로 */ }
  decoded = decoded.normalize('NFC');
  const kind = `${gameId}/guides`;
  if (!reverse.has(kind)) reverse.set(kind, new Map(Object.entries(TABLE[kind] || {}).map(([name, slug]) => [slug, name])));
  return reverse.get(kind)!.get(decoded) ?? decoded;
}

/** 공략 원래 조각(한글이면)을 주소 조각으로. 표에 없으면 인코딩만 한다. */
export function guidePathSlug(gameId: string, slug: string): string {
  const key = String(slug ?? '').normalize('NFC');
  return TABLE[`${gameId}/guides`]?.[key] ?? encodeURIComponent(key);
}
