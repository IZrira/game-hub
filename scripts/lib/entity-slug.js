// 도감 항목 주소 조각(slug). 한글 주소는 복사하면 %EA%B7%B8…처럼 바뀌어 알아볼 수 없으므로
// 공식 영어 이름이 있으면 그것을, 없으면 한글 이름을 로마자(국어의 로마자 표기법 기본 규칙)로 적는다(2026-12-02 사용자 결정).
// 앱·사이트맵·초기 HTML·서버 301이 모두 이 규칙과 빌드가 만든 표(common-hub/data/generated/entity-slugs.json)를 쓴다.

const INITIALS = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MEDIALS = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const FINALS = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];

/** 한글 음절을 로마자로 적는다(예: 감정사 → gamjeongsa, 엘림 → ellim). */
export function romanizeKorean(text) {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    const code = ch.codePointAt(0) - 0xac00;
    if (code < 0 || code > 11171) { out += ch; continue; }
    const initial = Math.floor(code / 588);
    const medial = Math.floor((code % 588) / 28);
    const final = code % 28;
    // ㄹ 초성은 앞 글자 받침이 ㄹ이면 l(예: 엘림 → ellim), 그 밖에는 r.
    const init = initial === 5 && /l$/.test(out) ? 'l' : INITIALS[initial];
    out += init + MEDIALS[medial] + FINALS[final];
  }
  return out;
}

/** 소문자·숫자·하이픈만 남긴 주소 조각. */
export function slugify(text) {
  return romanizeKorean(String(text))
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

/** 한 종류(예: hsr/lightcone) 안에서 겹치지 않는 주소 조각을 나눠 준다. */
export function createSlugRegistry() {
  const byKind = new Map();
  return {
    /** 같은 이름은 늘 같은 조각을 받는다. 영어 이름이 있으면 영어 이름으로 만든다. */
    slugFor(kind, name, englishName) {
      const key = String(name).normalize('NFC');
      if (!byKind.has(kind)) byKind.set(kind, { names: new Map(), used: new Set() });
      const entry = byKind.get(kind);
      if (entry.names.has(key)) return entry.names.get(key);
      const base = slugify(englishName && /[a-z0-9]/i.test(englishName) ? englishName : key) || 'item';
      let slug = base;
      for (let n = 2; entry.used.has(slug); n += 1) slug = `${base}-${n}`;
      entry.used.add(slug);
      entry.names.set(key, slug);
      return slug;
    },
    /** { "hsr/lightcone": { "한글 이름": "slug" } } */
    toJSON() {
      const result = {};
      for (const [kind, { names }] of [...byKind.entries()].sort(([a], [b]) => a.localeCompare(b))) {
        result[kind] = Object.fromEntries([...names.entries()].sort(([a], [b]) => a.localeCompare(b, 'ko')));
      }
      return result;
    },
  };
}
