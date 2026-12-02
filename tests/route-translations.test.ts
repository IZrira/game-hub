import { describe, expect, it } from 'vitest';
import { getRouteTranslationPacks } from '../common-hub/utils/routeTranslations';

describe('route translation selection', () => {
  it('does not wait for skill or weapon descriptions in character lists', () => {
    expect(getRouteTranslationPacks('hsr', '/gallery/hsr', '?menu=캐릭터')).toEqual([]);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/', '?menu=캐릭터')).toEqual(['ww_ui']);
  });
  it('loads equipment translations on menu changes and direct detail links', () => {
    expect(getRouteTranslationPacks('hsr', '/gallery/hsr', '?menu=광추')).toEqual(['hsr_lightcones']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww', '?menu=무기')).toEqual(['ww_ui', 'ww_weapons']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/weapon/example')).toEqual(['ww_ui', 'ww_weapons']);
    expect(getRouteTranslationPacks('hsr', '/gallery/hsr/lightcones')).toEqual(['hsr_lightcones']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/weapons')).toEqual(['ww_ui', 'ww_weapons']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/characters')).toEqual(['ww_ui']);
  });
  it('loads only the selected character and shared terms for known details', () => {
    expect(getRouteTranslationPacks('ww', '/gallery/ww/character/camellya')).toEqual(['ww_ui', 'characters/shared', 'characters/camellya']);
    expect(getRouteTranslationPacks('ww', `/gallery/ww/character/${encodeURIComponent('카멜리아')}/`)).toEqual(['ww_ui', 'characters/shared', 'characters/camellya']);
    expect(getRouteTranslationPacks('hsr', '/gallery/hsr/character/evernight')).toEqual(['characters/shared', 'characters/evernight']);
  });
  it('loads only guide labels for setting guides, retaining complete packs on other routes', () => {
    expect(getRouteTranslationPacks('hsr', '/gallery/hsr/character/cyrene/guide')).toEqual(['guide_labels']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/character/camellya/guide/')).toEqual(['ww_ui', 'guide_labels']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/party')).toEqual(['ww_ui', 'ww_characters', 'ww_weapons']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/character/unknown')).toEqual(['ww_ui', 'ww_characters']);
    expect(getRouteTranslationPacks('ww', '/gallery/ww/character/%broken')).toEqual(['ww_ui', 'ww_characters']);
  });
});
