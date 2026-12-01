import { describe, expect, it } from 'vitest';
import { numberSlots, resolveDetailAnchor } from '../common-hub/components/characterDetail/slots';

describe('character detail slots', () => {
  it('numbers only present slots in fixed order', () => {
    expect(numberSlots({ terms: true, skills: true, profile: true, gallery: true, gear: false }))
      .toEqual([
        { id: 'profile', num: 1, title: '프로필' },
        { id: 'skills', num: 2, title: '스킬' },
        { id: 'gallery', num: 3, title: '일러스트' },
        { id: 'terms', num: 4, title: '용어' },
      ]);
  });
  it('does not skip numbers when party is missing', () => {
    const ids = numberSlots({ profile: true, stats: true, growth: true, skills: true, gear: true, party: false, gallery: true, terms: true });
    expect(ids.map(s => `${s.num} ${s.title}`)).toEqual(['1 프로필', '2 능력치', '3 육성', '4 스킬', '5 장비', '6 일러스트', '7 용어']);
  });
  it('maps legacy anchors to new slots', () => {
    expect(resolveDetailAnchor('#overview')).toBe('profile');
    expect(resolveDetailAnchor('#materials')).toBe('growth');
    expect(resolveDetailAnchor('#equipment')).toBe('gear');
    expect(resolveDetailAnchor('#synergy')).toBe('party');
    expect(resolveDetailAnchor('#resonance-chain')).toBe('skills');
    expect(resolveDetailAnchor('#console-layout')).toBe('skills');
    expect(resolveDetailAnchor('#skins')).toBe('gallery');
    expect(resolveDetailAnchor('#bond')).toBe('gear');
    expect(resolveDetailAnchor('#positions')).toBe('profile');
    expect(resolveDetailAnchor('#gear')).toBe('gear');
    expect(resolveDetailAnchor('#unknown')).toBeNull();
  });
});
