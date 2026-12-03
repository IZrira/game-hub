import SkillTabs from '../../common-hub/components/SkillTabs';
import React, { useState, useMemo, useId } from 'react';
import DetailSubHeading from '../../common-hub/components/characterDetail/DetailSubHeading';
import ChainCard from '../../common-hub/components/characterDetail/ChainCard';
import { CompactSkillCard, SkillCardTabList, SkillIconFrame, SkillTag } from '../../common-hub/components/characterDetail/CompactSkill';
import { SkillDetail } from '../../common-hub/types';
import { HsrCharacter } from '../types';
import { ShieldAlert, PlusCircle, MinusCircle, Sparkles, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { safeEncodeURIComponent } from '../../common-hub/utils/assetManager';
import { readableTextColor } from '../../common-hub/utils/colorContrast';

interface SkillAndEidolonSectionProps {
  char: any;
  gender: 'm' | 'f';
  setGender: React.Dispatch<React.SetStateAction<'m' | 'f'>>;
  theme: { primary: string; secondary: string; shadow: string };
  renderContent: (text: string) => (string | React.ReactElement)[];
  setTooltip: (tooltip: { text: string; x: number; y: number } | null) => void;
  gameId?: string;
}

const STAT_ICON_MAP: Record<string, string> = {
  'HP': 'hp.webp', '공격력': 'atk.webp', '방어력': 'def.webp',
  '효과 저항': 'effect_res.webp', '치명타 확률': 'crit_rate.webp',
  '치명타 피해': 'crit_dmg.webp', '효과 적중': 'effect_hit_rate.webp', '효과 명중': 'effect_hit_rate.webp',
  '격파 특수 효과': 'break_effect.webp', '격파 특수효과': 'break_effect.webp', '속도': 'spd.webp',
  '환락 수치': 'elation.webp', '환락도': 'elation.webp',
  '번개 속성 피해 증가': 'lightning_dmg.webp', '화염 속성 피해 증가': 'fire_dmg.webp',
  '얼음 속성 피해 증가': 'ice_dmg.webp', '바람 속성 피해 증가': 'wind_dmg.webp',
  '양자 속성 피해 증가': 'quantum_dmg.webp', '허수 속성 피해 증가': 'imaginary_dmg.webp',
  '물리 속성 피해 증가': 'physical_dmg.webp',
  
  // 영문 모드 속성 보너스 (English Fallback)
  'CRIT DMG': 'crit_dmg.webp', 'CRIT Rate': 'crit_rate.webp',
  'Lightning DMG Boost': 'lightning_dmg.webp', 'Fire DMG Boost': 'fire_dmg.webp',
  'Ice DMG Boost': 'ice_dmg.webp', 'Wind DMG Boost': 'wind_dmg.webp', 'ATK Boost': 'atk.webp',
  'Quantum DMG Boost': 'quantum_dmg.webp', 'Imaginary DMG Boost': 'imaginary_dmg.webp', 'Physical DMG Boost': 'physical_dmg.webp'
};

const SKILL_CATEGORIES_HSR = [
  { id: 'basic_atk', label: '일반 공격' },
  { id: 'skill', label: '전투 스킬' },
  { id: 'ultimate', label: '필살기' },
  { id: 'talent', label: '특성' },
  { id: 'elation_skill', label: '환락 스킬' },
  { id: 'technique', label: '비술' },
  { id: 'assist_skill', label: '지원 스킬' },
  { id: 'exclusive_effect', label: '전용 효과' }
];

export default function SkillAndEidolonSection({ 
  char, 
  gender, 
  setGender, 
  theme, 
  renderContent, 
  setTooltip,
  gameId = 'hsr'
}: SkillAndEidolonSectionProps) { 
  const { t } = useTranslation();
  const [activeCategory, setActiveCategory] = useState('basic_atk');
  const [activeServantCategory, setActiveServantCategory] = useState(() => {
    if (char.skills?.some(s => s.tag?.includes('기억 정령 스킬'))) return 'memo_skill';
    if (char.skills?.some(s => s.tag?.includes('기억 정령 특성'))) return 'memo_talent';
    return 'memo_skill';
  });
  const categories = SKILL_CATEGORIES_HSR;

  const CDN_BASE = gameId === 'nte' 
    ? `https://raw.githubusercontent.com/IZrira/riragameinfo/main/nte images/skills/${safeEncodeURIComponent(char.name)}/`
    : `https://raw.githubusercontent.com/IZrira/riragameinfo/main/hsr images/skills/${safeEncodeURIComponent(char.folderName || char.name)}/`;
  const STAT_ICON_BASE = "https://raw.githubusercontent.com/IZrira/riragameinfo/main/hsr images/common/stats/";

  const groupedSkills = useMemo(() => {
    const groups: Record<string, { skill: SkillDetail, filename: string }[]> = {
      basic_atk: [], skill: [], ultimate: [], talent: [], technique: [], elation_skill: [], assist_skill: [], exclusive_effect: [],
      memo_info: [], memo_skill: [], memo_talent: [],
      intro: [], outro: []
    };
    const counters: Record<string, number> = { 
      basic_atk: 0, skill: 0, ultimate: 0, talent: 0, technique: 0, elation_skill: 0, assist_skill: 0, exclusive_effect: 0,
      memo_info: 0, memo_skill: 0, memo_talent: 0,
      intro: 0, outro: 0
    };

    const basicAtkSkills = char.skills?.filter((s) => {
      const tag = s.tag || "";
      return tag.includes('일반 공격') || tag.toLowerCase().includes('basic atk');
    }) || [];

    // 일반 공격이 여러 개인데 고유 아이콘이 1개 이하로 지정된 경우 basic_atk_1(또는 지정된 1개 아이콘)으로 통일
    const basicIconSet = new Set(basicAtkSkills.map((s) => s.icon).filter(Boolean));
    const unifiedBasicIcon = basicIconSet.size <= 1
      ? (Array.from(basicIconSet)[0] || 'basic_atk_1')
      : null;

    char.skills?.forEach((skill) => {
      const tag = skill.tag || "";
      let type = 'talent';
      
      if (tag.includes('전용 효과')) type = 'exclusive_effect';
      else if (tag.includes('기억 정령 스킬') || tag.toLowerCase().includes('memokeeper skill')) type = 'memo_skill';
      else if (tag.includes('기억 정령 특성') || tag.toLowerCase().includes('memokeeper talent')) type = 'memo_talent';
      else if (tag.includes('기억 정령') || tag.toLowerCase().includes('memokeeper')) type = 'memo_info';
      else if (tag.includes('일반 공격') || tag.toLowerCase().includes('basic atk')) type = 'basic_atk';
      else if (tag.includes('전투 스킬') || tag.includes('공명 스킬') || tag.toLowerCase().includes('skill')) type = 'skill';
      else if (tag.includes('필살기') || tag.toLowerCase().includes('ultimate')) type = 'ultimate';
      else if (tag.includes('비술') || tag.toLowerCase().includes('technique')) type = 'technique';
      else if (tag.includes('환락 스킬') || tag.toLowerCase().includes('elation')) type = 'elation_skill';
      else if (tag.includes('지원 스킬') || tag.toLowerCase().includes('assist skill')) type = 'assist_skill';
      else if (tag.includes('특성') || tag.toLowerCase().includes('talent')) type = 'talent';

      let filename;
      if (type === 'exclusive_effect' && !skill.icon) {
        filename = '';
      } else if (type === 'basic_atk' && unifiedBasicIcon && basicAtkSkills.length > 1) {
        filename = `${unifiedBasicIcon}.webp`;
      } else if (skill.icon) {
        filename = `${skill.icon}.webp`;
      } else {
        if (!skill.name.includes('(강화)') || counters[type] === 0) {
          counters[type]++;
        }
        if (tag.includes('기억 정령')) {
             if (type === 'memo_skill') filename = `memo_skill_${counters[type]}.webp`;
             else if (type === 'memo_talent') filename = `memo_talent_${counters[type]}.webp`;
             else if (type === 'memo_info') filename = `memo_info_${counters[type]}.webp`;
             else filename = `memo_${type.replace('memo_', '')}_${counters[type]}.webp`;
        } else if (type === 'elation_skill') {
             filename = `elation_skill_${counters[type]}.webp`;
        } else if (type === 'assist_skill') {
             filename = `assist_skill_${counters[type]}.webp`;
        } else {
             filename = `${type}_${counters[type]}.webp`;
        }
      }
      
      groups[type].push({ skill, filename });
    });
    return groups;
  }, [char.skills, char.folderName]);

  const activeSkills = groupedSkills[activeCategory] || [];
  const activeServantSkills = groupedSkills[activeServantCategory] || [];
  const hasServant = groupedSkills.memo_info.length > 0 || groupedSkills.memo_skill.length > 0 || groupedSkills.memo_talent.length > 0;

  const simplifyValue = (label: string, value: string) => {
    if (!value || value === "0") return null;
    if (label === '약점 격파' || label === 'Weakness Break') {
      return value
        .replace(/Weakness Break/gi, '')
        .replace(/약점 격파/g, '')
        .replace(/\(Single\)/gi, t('단일', { keySeparator: false, nsSeparator: false }))
        .replace(/\(AoE\)/gi, `/${t('범위', { keySeparator: false, nsSeparator: false })}`)
        .replace(/\(Blast\)/gi, `/${t('확산', { keySeparator: false, nsSeparator: false })}`)
        .replace(/\(Bounce\)/gi, `/${t('바운스', { keySeparator: false, nsSeparator: false })}`)
        .replace(/공격/g, '')
        .trim();
    }
    if (label === '에너지 회복' || label === 'Energy Regeneration') {
      return value
        .replace(/Energy Regeneration/gi, '')
        .replace(/Energy Regen/gi, '')
        .replace(/에너지 회복/g, '')
        .replace(/pt/g, '')
        .replace(/회복/g, '')
        .trim() + ' pt';
    }
    return value;
  };

  // 스킬 아이콘. 일반 공격 아이콘이 하나뿐이면 basic_atk_1로 대신한다.
  const skillIcon = (filename: string | undefined, alt: string) => filename ? <img
    src={`${CDN_BASE}${filename}`}
    className="glyph-icon"
    alt={alt}
    loading="lazy"
    decoding="async"
    onError={(e) => {
      const target = e.currentTarget;
      if (filename.startsWith('basic_atk_') && filename !== 'basic_atk_1.webp') target.src = `${CDN_BASE}basic_atk_1.webp`;
      else target.style.opacity = '0.3';
    }}
  /> : <Sparkles size={20} aria-hidden="true" />;

  const renderSkillCard = (skill: SkillDetail, filename: string, idx: number) => {
    const energy = simplifyValue('에너지 회복', skill.energyRegen || '');
    const toughness = simplifyValue('약점 격파', skill.toughnessDMG || '');
    const tag = skill.tag ? skill.tag.split('|').map(part => t(part.trim(), { keySeparator: false, nsSeparator: false })).join(' | ') : '';
    return (
      <CompactSkillCard
        key={idx}
        icon={skillIcon(filename, t(skill.name, { keySeparator: false, nsSeparator: false }))}
        name={t(skill.name, { keySeparator: false, nsSeparator: false })}
        tags={(tag || (skill.spRecovery && skill.spRecovery !== '0') || energy || toughness) ? <>
          {tag && <SkillTag>{tag}</SkillTag>}
          {skill.spRecovery && skill.spRecovery !== '0' && (
            <SkillTag className={skill.spRecovery.includes('+') ? 'border-green-500/20 bg-green-500/10 text-green-400' : 'border-red-500/20 bg-red-500/10 text-red-400'}>
              {skill.spRecovery.includes('+') ? <PlusCircle size={11} /> : <MinusCircle size={11} />} SP {skill.spRecovery}
            </SkillTag>
          )}
          {energy && <SkillTag className="border-white/10 bg-white/5 text-[light-dark(#8a6100,#facc15)]"><Zap size={11} aria-hidden="true" /><span className="tabular-nums">{energy}</span></SkillTag>}
          {toughness && <SkillTag><ShieldAlert size={11} aria-hidden="true" />{toughness}</SkillTag>}
        </> : undefined}
      >
        {renderContent(t(skill.description, { keySeparator: false, nsSeparator: false }))}
      </CompactSkillCard>
    );
  };

  return (
    <div className="hsr-skill-details space-y-16">
      {/* 스킬 정보 */}
      <section className="space-y-4">
        <DetailSubHeading title={t('스킬 정보', { keySeparator: false, nsSeparator: false })} />
        
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <SkillCardTabList
              label={t('스킬 정보', { keySeparator: false, nsSeparator: false })}
              items={categories.filter(c => !['memo_skill', 'memo_talent'].includes(c.id) && groupedSkills[c.id]?.length > 0).map(cat => ({
                id: cat.id,
                kind: t(cat.label, { keySeparator: false, nsSeparator: false }),
                name: t(groupedSkills[cat.id][0].skill.name, { keySeparator: false, nsSeparator: false }),
                icon: skillIcon(groupedSkills[cat.id][0].filename, ''),
              }))}
              active={activeCategory}
              onChange={setActiveCategory}
            />
          </div>
          <div role="tabpanel" className="space-y-3">{activeSkills.map(({ skill, filename }, idx) => renderSkillCard(skill, filename, idx))}</div>
        </div>
      </section>

      {/* 기억 정령 (있을 때) */}
      {hasServant && (
        <section className="space-y-4">
          <DetailSubHeading title={t('기억 정령', { keySeparator: false, nsSeparator: false })} />

          <div className="grid grid-cols-1 gap-10">
            {groupedSkills.memo_info.map(({ skill, filename }, idx) => (
              <div key={`info-${idx}`} className="glass-card rounded-3xl border border-white/10 bg-black overflow-hidden flex justify-center p-8 bg-gradient-to-b from-white/[0.02] to-transparent">
                 <img src={`${CDN_BASE}${filename}`} className="w-auto h-auto max-h-[400px] object-contain drop-shadow-2xl" alt={skill.name} loading="lazy" decoding="async" />
              </div>
            ))}

            <div className="space-y-3">
              <SkillCardTabList
                label={t('기억 정령', { keySeparator: false, nsSeparator: false })}
                items={[{ id: 'memo_skill', label: '기억 정령 스킬' }, { id: 'memo_talent', label: '기억 정령 특성' }].filter(cat => groupedSkills[cat.id]?.length > 0).map(cat => ({
                  id: cat.id,
                  kind: t(cat.label, { keySeparator: false, nsSeparator: false }),
                  name: t(groupedSkills[cat.id][0].skill.name, { keySeparator: false, nsSeparator: false }),
                  icon: skillIcon(groupedSkills[cat.id][0].filename, ''),
                }))}
                active={activeServantCategory}
                onChange={setActiveServantCategory}
              />
              <div role="tabpanel" className="space-y-3">{activeServantSkills.map(({ skill, filename }, idx) => renderSkillCard(skill, filename, idx))}</div>
            </div>
          </div>
        </section>
      )}

      {/* 추가 능력 & 속성 보너스 */}
      <section className="space-y-4">
        <DetailSubHeading title={t('추가 능력 & 속성 보너스', { keySeparator: false, nsSeparator: false })} />
        
        <SkillTabs
          label={t('추가 능력', { keySeparator: false, nsSeparator: false })}
          items={(char.additionalAbilities || char.bonusAbilities || []).map((ability, idx) => {
            const icon = <img src={`${CDN_BASE}${ability.icon ? `${ability.icon}.webp` : `bonus_${idx + 1}.webp`}`} className="glyph-icon" alt="" loading="lazy" decoding="async" onError={(e) => e.currentTarget.style.opacity = '0.3'} />;
            const name = t(ability.name, { keySeparator: false, nsSeparator: false });
            return { key: String(idx), label: name, kind: `${t('추가 능력', { keySeparator: false, nsSeparator: false })} ${idx + 1}`, icon: <SkillIconFrame>{icon}</SkillIconFrame>, content: (
              <CompactSkillCard icon={icon} name={name}>
                {renderContent(t(ability.description || '', { keySeparator: false, nsSeparator: false }))}
              </CompactSkillCard>
            ) };
          })}
        />

        {/* 추가 능력치는 개수(3·4개)와 상관없이 한 줄에 놓는다(2026-12-03 사용자 요청). 아주 좁은 화면만 두 줄. */}
        <div className={`pt-2 grid grid-cols-2 gap-3 ${(char.attributeBonuses || char.statBonuses || []).length >= 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
          {(char.attributeBonuses || char.statBonuses || []).map((stat, i) => (
            <StatBox 
              key={i}
              icon={<img src={`${STAT_ICON_BASE}${STAT_ICON_MAP[stat.type] || 'atk.webp'}`} className="w-full h-full object-contain" alt={stat.type} loading="lazy" decoding="async" onError={(e) => e.currentTarget.src = `${STAT_ICON_BASE}atk.webp`} />}
              label={t(stat.type, { keySeparator: false, nsSeparator: false })}
              value={`+${stat.value}`}
              color="text-white"
            />
          ))}
        </div>
      </section>

      {/* 성혼 */}
      <section className="space-y-10">
        <DetailSubHeading title={t('성혼', { keySeparator: false, nsSeparator: false })} />
        {/* 성혼 6개를 한 번에 펼치면 화면이 길어지므로 탭으로 하나씩 본다(모두 펼치기 가능). */}
        <SkillTabs
          label={t('성혼', { keySeparator: false, nsSeparator: false })}
          items={(char.eidolons || []).map((eidolon: any, idx: number) => {
            const iconKey = char.isTrailblazer
              ? ((gender === 'f' ? eidolon.icon_f : eidolon.icon_m) || eidolon.icon)
              : eidolon.icon;
            const filename = iconKey ? `${iconKey}.webp` : `eidolon_${idx + 1}.webp`;

            return { key: String(idx), label: `${idx + 1}성혼`, content: (
              <ChainCard
                index={idx}
                iconSrc={`${CDN_BASE}${filename}`}
                iconClassName="scale-[1.2] group-hover:scale-[1.5] transition-transform duration-700"
                badge={eidolon.rank || `E${String(idx + 1).padStart(2, '0')}`}
                name={t(eidolon.name, { keySeparator: false, nsSeparator: false })}
              >
                {char.id === 'aeon_aha' && idx === 1
                  ? <CharacterEidolonEffects description={t(eidolon.description, { keySeparator: false, nsSeparator: false })} renderContent={renderContent} />
                  : renderContent(t(eidolon.description, { keySeparator: false, nsSeparator: false }))}
              </ChainCard>
            ) };
          })}
        />
      </section>

      {/* EX 성혼: 일부 캐릭터만 보유 */}
      {char.exEidolon && (
        <section className="space-y-10">
          <DetailSubHeading title={t('EX 성혼', { keySeparator: false, nsSeparator: false })} />

          <div className="glass-card rounded-3xl border border-white/5 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="relative aspect-[8/5] bg-black/40 overflow-hidden">
              {char.exEidolon.backgroundImage && (
                <img
                  src={`${CDN_BASE}${char.exEidolon.backgroundImage}.webp`}
                  className="w-full h-full object-cover"
                  alt={char.exEidolon.name}
                  loading="lazy"
                  decoding="async"
                />
              )}
            </div>

            <div className="p-6 md:p-8 space-y-5 bg-black/10">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl border border-white/10 bg-black/30 p-2 shrink-0 flex items-center justify-center">
                  <img src={`${CDN_BASE}${char.exEidolon.icon}.webp`} className="w-full h-full object-contain" alt={char.exEidolon.name} loading="lazy" decoding="async" onError={(e) => (e.currentTarget.style.opacity = '0.3')} />
                </div>
                <div className="min-w-0">
                  <span className="inline-block text-xs font-black text-white px-2.5 py-0.5 rounded-lg bg-brand-primary/10 border border-brand-primary/20 mb-1">{char.exEidolon.rank}</span>
                  <h3 className="text-lg font-black text-white leading-tight">{t(char.exEidolon.name, { keySeparator: false, nsSeparator: false })}</h3>
                  {char.exEidolon.tag && <p className="text-xs text-gray-400 font-bold mt-0.5">{t(char.exEidolon.tag, { keySeparator: false, nsSeparator: false })}</p>}
                </div>
              </div>

              <p className="text-base text-gray-300 leading-relaxed font-medium whitespace-pre-line">
                {renderContent(t(char.exEidolon.description, { keySeparator: false, nsSeparator: false }))}
              </p>

              {char.exEidolon.insight !== undefined && (
                <p className="text-xs text-gray-500">인성 소모: <span className="font-bold text-gray-300">{char.exEidolon.insight}</span></p>
              )}

              {!!char.exEidolon.relatedSkills?.length && (
                <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5">
                  {char.exEidolon.relatedSkills.map((name: string) => (
                    <span key={name} className="px-3 py-1 rounded-xl bg-brand-primary/10 text-white text-sm font-bold">
                      {t(name, { keySeparator: false, nsSeparator: false })}
                    </span>
                  ))}
                </div>
              )}

              {char.exEidolon.material && (
                <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                  <div className="w-14 h-14 rounded-xl border border-amber-400/40 bg-amber-500/10 p-1.5 shrink-0 flex items-center justify-center">
                    <img src={`${CDN_BASE}${char.exEidolon.material.icon}.webp`} className="w-full h-full object-contain" alt={char.exEidolon.material.name} loading="lazy" decoding="async" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-gray-300 font-medium truncate">{t(char.exEidolon.material.name, { keySeparator: false, nsSeparator: false })}</p>
                    <p className="text-xs text-gray-500 font-bold">x{char.exEidolon.material.count}</p>
                  </div>
                </div>
              )}

              {!!char.exEidolon.additionalEffects?.length && (
                <details className="pt-4 border-t border-white/5">
                  <summary className="cursor-pointer text-sm font-bold text-gray-300">{t('추가 효과', { keySeparator: false, nsSeparator: false })}</summary>
                  <div className="mt-3 space-y-3">
                    {char.exEidolon.additionalEffects.map((effect: { name: string; description: string }, i: number) => (
                      <div key={i}>
                        <p className="text-sm font-bold text-white">{t(effect.name, { keySeparator: false, nsSeparator: false })}</p>
                        <p className="text-sm text-gray-400 mt-1">{t(effect.description, { keySeparator: false, nsSeparator: false })}</p>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

const CharacterEidolonEffects: React.FC<{
  description: string;
  renderContent: SkillAndEidolonSectionProps['renderContent'];
}> = ({ description, renderContent }) => {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const id = useId();
  const parts = useMemo(() => description.split(/\n(?=• )/), [description]);
  const effects = parts.slice(1).map(part => /^• (.+?):\s*([\s\S]*)$/.exec(part));
  // Unknown/localized formats retain the full original description.
  if (!effects.length || effects.some(effect => !effect)) return <>{renderContent(description)}</>;
  return <div className="space-y-3">
    <div>{renderContent(parts[0])}</div>
    {effects.map((effect, index) => effect && <div key={index} className="rounded-2xl border border-white/10 bg-white/[0.02]">
      <button type="button" aria-expanded={!!open[index]} aria-controls={`${id}-${index}`} onClick={() => setOpen(current => ({ ...current, [index]: !current[index] }))} className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-sm font-bold text-white hover:bg-white/5 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent">
        <span>{effect[1]}</span><span aria-hidden="true">{open[index] ? '−' : '+'}</span>
      </button>
      <div id={`${id}-${index}`} hidden={!open[index]}>{open[index] && <div className="px-4 pb-4 text-base">{renderContent(effect[2])}</div>}</div>
    </div>)}
  </div>;
};

const StatBox: React.FC<{ icon: React.ReactNode; label: string; value: string; color: string }> = ({ icon, label, value, color }) => {
  const displayValue = useMemo(() => {
    if (!value) return null;
    const parts = value.split(/(\d+(?:\.\d+)?%?)/g);
    return (
      <div className="flex items-center justify-end gap-1">
        {parts.map((part, i) => {
          if (/^\d+(?:\.\d+)?%?$/.test(part)) {
            return <span key={i} className="text-base xl:text-lg font-black text-[light-dark(#8a6100,#FFD600)] tabular-nums">{part}</span>;
          }
          return part ? <span key={i} className="text-[11px] font-black text-gray-400 uppercase tracking-tighter">{part}</span> : null;
        })}
      </div>
    );
  }, [value]);

  return (
    <div className="w-full min-w-0 flex items-center justify-between gap-3 px-3 py-2.5 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/[0.08] group/stat transition">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="h-10 w-10 shrink-0 p-1.5 rounded-xl bg-black/40 border border-white/5 group-hover/stat:scale-110 transition-transform">{icon}</div>
        <span className={`text-xs font-black uppercase break-keep ${color}`}>{label}</span>
      </div>
      <div className="shrink-0 tabular-nums">{displayValue}</div>
    </div>
  );
};
