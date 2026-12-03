import React, { useState, useMemo } from 'react';
import DetailSubHeading from '../../common-hub/components/characterDetail/DetailSubHeading';
import { CompactSkillCard, SkillCardTabList, SkillTag } from '../../common-hub/components/characterDetail/CompactSkill';
import { SkillDetail } from '../../common-hub/types';
import { WuwaCharacter } from '../types';
import { Shield, Sparkles, Zap, Sword, Activity, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CDN_URL, safeEncodeURIComponent } from '../../common-hub/utils/assetManager';
import { readableTextColor } from '../../common-hub/utils/colorContrast';

interface WuwaSkillSectionProps {
  char: WuwaCharacter;
  theme: { primary: string; secondary: string; shadow: string };
  renderContent: (text: string) => (string | React.ReactElement)[];
  setTooltip: (tooltip: { text: string; x: number; y: number } | null) => void;
  concertDissipation?: { name: string, description: string };
}

const PlusCircle: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
);

const SKILL_CATEGORIES_WW = [
  { id: 'basic_atk', label: '기본 공격', icon: <Sword size={20} /> },
  { id: 'skill', label: '공명 스킬', icon: <Zap size={20} /> },
  { id: 'talent', label: '공명 회로', icon: <Activity size={20} /> },
  { id: 'bonus', label: '고유 스킬', icon: <PlusCircle size={20} /> },
  { id: 'ultimate', label: '공명 해방', icon: <Flame size={20} /> },
  { id: 'intro', label: '변주 스킬', icon: <Sparkles size={20} /> },
  { id: 'outro', label: '반주 스킬', icon: <Sparkles size={20} /> },
  { id: 'dissipation', label: '조화도 파괴', icon: <Shield size={20} /> }
];

const WuwaSkillSection: React.FC<WuwaSkillSectionProps> = ({ char, theme, renderContent, setTooltip, concertDissipation }) => {
  const { t } = useTranslation();
  const [activeCategory, setActiveCategory] = useState('basic_atk');
  
  const ICON_BASE = `${CDN_URL}/ww%20images/skills/${safeEncodeURIComponent(char.folderName || '')}/`;

  const groupedSkills = useMemo(() => {
    const groups: Record<string, { skill: SkillDetail, filename: string, label?: string }[]> = {
      basic_atk: [], skill: [], ultimate: [], talent: [], intro: [], outro: [], bonus: [], dissipation: []
    };
    
    // 1. Basic Skills
    char.skills?.forEach((skill) => {
      const tag = skill.tag || "";
      let type = 'talent';
      
      if (tag.includes('기본 공격') || tag.includes('일반 공격') || tag.toLowerCase().includes('basic atk')) type = 'basic_atk';
      else if (tag.includes('공명 스킬') || tag.includes('공명 어빌리티') || tag.toLowerCase().includes('skill')) type = 'skill';
      else if (tag.includes('공명 해방') || tag.toLowerCase().includes('ultimate')) type = 'ultimate';
      else if (tag.includes('공명 회로') || tag.toLowerCase().includes('talent')) type = 'talent';
      else if (tag.includes('고유 스킬') || tag.includes('고유스킬') || tag.toLowerCase().includes('bonus')) type = 'bonus';
      else if (tag.includes('변주 스킬') || tag.toLowerCase().includes('intro')) type = 'intro';
      else if (tag.includes('반주 스킬') || tag.toLowerCase().includes('outro')) type = 'outro';
      else if (tag.includes('조화도 파괴') || tag.toLowerCase().includes('dissipation')) type = 'dissipation';

      const catLabel = SKILL_CATEGORIES_WW.find(c => c.id === type)?.label || '공명 회로';
      let filename = type === 'basic_atk' ? '기본 공격.webp' : `${catLabel}.webp`;
      
      if (type === 'bonus') {
        const normalizedTag = tag.replace(/\s+/g, '');
        if (normalizedTag.includes('1')) filename = '고유 스킬1.webp';
        else if (normalizedTag.includes('2')) filename = '고유 스킬2.webp';
      }
      
      groups[type].push({ skill, filename });
    });

    // 2. Additional Abilities (Inherent Skills)
    char.additionalAbilities?.forEach((ability, idx) => {
      const label = `고유 스킬${idx + 1}`;
      groups['bonus'].push({
        skill: { name: ability.name, description: ability.description, tag: label },
        filename: `${label}.webp`
      });
    });

    // 3. Concert Dissipation
    if (concertDissipation) {
      groups['dissipation'].push({
        skill: { name: concertDissipation.name, description: concertDissipation.description, tag: '조화도 파괴' },
        filename: `조화도 파괴.webp`
      });
    }

    return groups;
  }, [char.skills, char.additionalAbilities, concertDissipation, t]);

  const handleSkillImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>, fallbackName?: string) => {
    const target = e.currentTarget;
    const currentSrc = target.src;
    
    // 1. 고유 스킬 띄어쓰기 변형 시도 (고유 스킬1 <-> 고유 스킬 1 <-> 고유 스킬)
    if (currentSrc.includes('고유%20스킬1') || currentSrc.includes('%EA%B3%A0%EC%9C%A0%20%EC%8A%A4%ED%82%AC1')) {
      target.src = currentSrc.replace(/고유%20스킬1|%EA%B3%A0%EC%9C%A0%20%EC%8A%A4%ED%82%AC1/g, safeEncodeURIComponent('고유 스킬 1'));
      return;
    }
    if (currentSrc.includes('고유%20스킬2') || currentSrc.includes('%EA%B3%A0%EC%9C%A0%20%EC%8A%A4%ED%82%AC2')) {
      target.src = currentSrc.replace(/고유%20스킬2|%EA%B3%A0%EC%9C%A0%20%EC%8A%A4%ED%82%AC2/g, safeEncodeURIComponent('고유 스킬 2'));
      return;
    }
    if (currentSrc.includes('고유%20스킬%201') || currentSrc.includes('%EA%B3%A0%EC%9C%A0%20%EC%8A%A4%ED%82%AC%201') || currentSrc.includes('고유%20스킬%202') || currentSrc.includes('%EA%B3%A0%EC%9C%A0%20%EC%8A%A4%ED%82%AC%202')) {
      target.src = `${ICON_BASE}${safeEncodeURIComponent('고유 스킬')}.webp`;
      return;
    }

    // 2. 최종 공통 아이콘 또는 플레이스홀더 처리
    target.style.display = 'none';
    const parent = target.parentElement;
    if (parent && !parent.querySelector('.fallback-skill-icon')) {
      const fallbackDiv = document.createElement('div');
      fallbackDiv.className = 'fallback-skill-icon flex items-center justify-center w-full h-full text-white/40 font-black text-xs';
      fallbackDiv.innerHTML = '✦';
      parent.appendChild(fallbackDiv);
    }
  };

  const activeSkills = groupedSkills[activeCategory] || [];

  return (
    <div className="space-y-16">
      <section className="space-y-4">
        <DetailSubHeading title={t('스킬 정보')} />
        
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <SkillCardTabList
              label={t('스킬 정보')}
              items={SKILL_CATEGORIES_WW.filter(cat => groupedSkills[cat.id]?.length > 0).map(cat => ({
                id: cat.id,
                kind: t(cat.label),
                name: t(groupedSkills[cat.id][0].skill.name).replace(/\*/g, '').trim(),
                icon: <img src={`${ICON_BASE}${safeEncodeURIComponent(cat.id === 'basic_atk' ? '기본 공격' : (cat.id === 'bonus' ? '고유 스킬1' : cat.label))}.webp`} className="glyph-icon" alt="" loading="lazy" decoding="async" onError={handleSkillImageError} />,
              }))}
              active={activeCategory}
              onChange={setActiveCategory}
            />
          </div>
          <div role="tabpanel" className="space-y-3">
            {activeSkills.map(({ skill, filename }: any, idx) => {
              const name = t(skill.name).replace(/\*/g, '').trim();
              return (
                <CompactSkillCard
                  key={idx}
                  icon={<img src={`${ICON_BASE}${safeEncodeURIComponent(filename.replace('.webp', ''))}.webp`} className="glyph-icon" alt={name} loading="lazy" decoding="async" onError={handleSkillImageError} />}
                  name={name}
                  tags={skill.tag ? <SkillTag>{skill.tag.split('|').map((part: string) => t(part.trim()).replace(/\*/g, '').trim()).join(' | ')}</SkillTag> : undefined}
                >
                  {renderContent(t(skill.description))}
                </CompactSkillCard>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default WuwaSkillSection;
