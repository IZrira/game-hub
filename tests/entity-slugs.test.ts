// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import table from '../common-hub/data/generated/entity-slugs.json';
import { entityNameFromParam, entityPath, modernEntityPath } from '../common-hub/utils/entitySlug';
import { createSlugRegistry, slugify } from '../scripts/lib/entity-slug.js';
import { onRequest } from '../functions/_middleware';

describe('entity addresses use English or romanized names (no %EA…)', () => {
  it('romanizes Korean names and prefers official English names', () => {
    expect(slugify('엘림')).toBe('ellim');
    expect(slugify('감정사')).toBe('gamjeongsa');
    expect(slugify('「나」의 탄생')).toBe('na-ui-tansaeng');
    const registry = createSlugRegistry();
    expect(registry.slugFor('gf2/character', '그로자', 'Groza')).toBe('groza');
    expect(registry.slugFor('gf2/character', '그로자', 'Groza')).toBe('groza');
    expect(registry.slugFor('gf2/character', '다른 그로자', 'Groza')).toBe('groza-2');
  });

  it('gives every entity a unique ASCII address', () => {
    for (const [kind, names] of Object.entries(table as Record<string, Record<string, string>>)) {
      const slugs = Object.values(names);
      expect(new Set(slugs).size, kind).toBe(slugs.length);
      for (const slug of slugs) expect(slug, `${kind} ${slug}`).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it('builds and reads addresses both ways and keeps unknown names as they were', () => {
    expect(entityPath('nte', 'character', '엘림')).toBe('/gallery/nte/character/ellim');
    expect(entityPath('gf2', 'character', '그로자')).toBe('/gallery/gf2/character/groza');
    expect(entityNameFromParam('nte', 'character', 'ellim')).toBe('엘림');
    expect(entityNameFromParam('nte', 'character', encodeURIComponent('엘림'))).toBe('엘림');
    expect(entityPath('hsr', 'character', 'gilgamesh')).toBe('/gallery/hsr/character/gilgamesh');
    expect(modernEntityPath(`/gallery/nte/character/${encodeURIComponent('엘림')}`)).toBe('/gallery/nte/character/ellim');
    expect(modernEntityPath('/gallery/nte/character/ellim')).toBeNull();
  });

  it('moves old Korean addresses to the new address with a 301 and keeps the query', async () => {
    const next = vi.fn(async () => new Response('app'));
    const response = await onRequest({ request: new Request(`https://riragamehub.com/gallery/hsr/lightcone/${encodeURIComponent('「나」의 탄생')}?ref=x`), next });
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('https://riragamehub.com/gallery/hsr/lightcone/na-ui-tansaeng?ref=x');
    expect(next).not.toHaveBeenCalled();
  });
});
