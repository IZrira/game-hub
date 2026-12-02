// Text colors that stay readable on the site's dark surfaces (WCAG AA 4.5:1).
// Accent and data colors (element, path, tier) are often too dark for text on
// #121212, so text uses a lighter mix of the same hue instead of the raw value.

export const SURFACE = '#121212';
export const AA_TEXT_RATIO = 4.5;

type Rgb = [number, number, number];

function parseHex(value: string): Rgb | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const hex = match[1].length === 3 ? match[1].split('').map(c => c + c).join('') : match[1];
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

const toHex = (rgb: Rgb) => `#${rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** WCAG contrast ratio of two hex colors, or null when either is not a hex color. */
export function contrastRatio(foreground: string, background: string = SURFACE): number | null {
  const a = parseHex(foreground);
  const b = parseHex(background);
  if (!a || !b) return null;
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const cache = new Map<string, string>();

/**
 * The given color if it already reaches `minRatio` on `background`; otherwise
 * the first mix toward white (5% steps) that does. Non-hex input is returned
 * unchanged so CSS variables and named colors keep working.
 */
export function readableTextColor(color: string, background: string = SURFACE, minRatio: number = AA_TEXT_RATIO): string {
  const key = `${color}|${background}|${minRatio}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const rgb = parseHex(color);
  const ratio = contrastRatio(color, background);
  let result = color;
  if (rgb && ratio !== null && ratio < minRatio) {
    result = '#ffffff';
    for (let step = 1; step <= 20; step++) {
      const t = step / 20;
      const mixed = toHex(rgb.map(v => v + (255 - v) * t) as Rgb);
      if ((contrastRatio(mixed, background) ?? 0) >= minRatio) { result = mixed; break; }
    }
  }
  cache.set(key, result);
  return result;
}

/** White or near-black text, whichever reads better on a filled background color. */
export function textOn(background: string): string {
  const white = contrastRatio('#ffffff', background);
  if (white === null) return '#ffffff';
  return white >= AA_TEXT_RATIO ? '#ffffff' : '#0a0a0a';
}

/** 흰 배경 테마에서 글씨가 놓이는 가장 어두운 판(바탕 #f4f4f7 위 반투명 판). 이 위에서 4.5:1을 맞춘다. */
export const LIGHT_SURFACE = '#e4e4ea';

/** 흰 바탕에서 `minRatio`에 닿을 때까지 검정 쪽으로 섞은 색. */
export function readableOnLight(color: string, background: string = LIGHT_SURFACE, minRatio: number = AA_TEXT_RATIO): string {
  const key = `light|${color}|${background}|${minRatio}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const rgb = parseHex(color);
  const ratio = contrastRatio(color, background);
  let result = color;
  if (rgb && ratio !== null && ratio < minRatio) {
    result = '#1d1d23';
    for (let step = 1; step <= 20; step++) {
      const mixed = toHex(rgb.map(v => v * (1 - step / 20)) as Rgb);
      if ((contrastRatio(mixed, background) ?? 0) >= minRatio) { result = mixed; break; }
    }
  }
  cache.set(key, result);
  return result;
}

/**
 * 두 테마 모두에서 읽히는 글씨색. CSS `light-dark()`로 내보내 테마를 바꿔도 다시 그리지 않고 따라간다.
 * hex가 아니면 그대로 돌려준다. 색 이어 붙이기(`${c}80`)에는 쓰지 말고 `color` 값에만 쓴다.
 */
export function adaptiveTextColor(color: string): string {
  if (!parseHex(color)) return color;
  return `light-dark(${readableOnLight(color)}, ${readableTextColor(color)})`;
}

/** hex 색이 보라 계열(색상 250°~330°, 채도 있음)인지. 보라 글자 금지 규칙(2026-12-02)에 쓴다. */
export function isPurpleHue(color: string): boolean {
  const rgb = parseHex(color);
  if (!rgb) return false;
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 40) return false;
  let hue: number;
  if (max === r) hue = ((g - b) / (max - min)) * 60;
  else if (max === g) hue = (2 + (b - r) / (max - min)) * 60;
  else hue = (4 + (r - g) / (max - min)) * 60;
  if (hue < 0) hue += 360;
  return hue >= 250 && hue <= 330;
}

/**
 * 허브별 강조 글자색(캐릭터 테마색·게임 강조색). 각 허브 색 규칙은 그대로 쓰되,
 * 보라 계열만 본문 글자색으로 바꾼다(2026-12-02 사용자 결정: 보라 강조만 없앤다).
 */
export function emphasisTextColor(color: string): string {
  return isPurpleHue(color) ? 'var(--color-white)' : adaptiveTextColor(color);
}
