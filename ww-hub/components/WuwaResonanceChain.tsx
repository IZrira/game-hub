import React from 'react';
import SkillTabs from '../../common-hub/components/SkillTabs';
import DetailSubHeading from '../../common-hub/components/characterDetail/DetailSubHeading';
import { useTranslation } from 'react-i18next';
import { CDN_URL, safeEncodeURIComponent } from '../../common-hub/utils/assetManager';
import { adaptiveTextColor } from '../../common-hub/utils/colorContrast';

interface WuwaResonanceChainProps {
  char: any;
  theme: { primary: string; secondary: string; shadow: string };
  renderContent: (text: string) => React.ReactNode;
  setTooltip: (tooltip: { text: string; x: number; y: number } | null) => void;
}

const WuwaResonanceChain: React.FC<WuwaResonanceChainProps> = ({ char, theme, renderContent, setTooltip }) => {
  const { t } = useTranslation();

  if (!char.eidolons || char.eidolons.length === 0) return null;

  return (
    <section className="space-y-8">
      <DetailSubHeading title={t('공명 체인')} />

      {/* 공명 체인 6개를 탭으로 하나씩 본다(모두 펼치기 가능). */}
      <SkillTabs label={t('공명 체인')} items={char.eidolons.map((eidolon: any, index: number) => {
          const iconUrl = `${CDN_URL}/ww%20images/skills/${safeEncodeURIComponent(char.folderName)}/공명%20체인${index + 1}.webp`;
          const rawName = t(eidolon.name);
          const cleanName = rawName.replace(/\*/g, '').trim();
          const displayRank = eidolon.rank ? (String(eidolon.rank).startsWith('R') ? eidolon.rank : `R${eidolon.rank}`) : `R${index + 1}`;
          
          return { key: String(index), label: `${displayRank} ${cleanName}`, content: (
            <div
              className="glass-card group flex flex-col gap-5 p-8 rounded-3xl border border-white/10 bg-black/40 hover:bg-white/[0.02] transition duration-500 shadow-xl overflow-hidden relative"
            >
              {/* Background Accent */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/[0.02] to-transparent rounded-bl-[100px] pointer-events-none" />
              
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center p-2 group-hover:scale-110 transition-transform duration-500 relative">
                  <img 
                    src={iconUrl} 
                    className="glyph-icon w-full h-full object-contain brightness-110"
                    alt={cleanName} 
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main/ww%20images/common/skill_placeholder.webp';
                    }}
                  />
                  <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-xs font-black text-white italic shadow-lg">
                    {displayRank}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-xl font-black text-white tracking-tight group-hover:text-white transition-colors italic" style={{ color: adaptiveTextColor(theme.primary) }}>
                    {cleanName}
                  </h3>
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-white/30" />
                    <span className="text-xs font-black text-gray-400 ">{t('공명 체인 노드')}</span>
                  </div>
                </div>
              </div>

              <div className="text-gray-300 text-base leading-relaxed font-medium whitespace-pre-line transition-colors">
                {renderContent(t(eidolon.description))}
              </div>
            </div>
          ) };
        })} />
    </section>
  );
};

export default WuwaResonanceChain;
