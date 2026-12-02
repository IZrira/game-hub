import React from 'react';
import SkillTabs from '../../common-hub/components/SkillTabs';
import DetailSubHeading from '../../common-hub/components/characterDetail/DetailSubHeading';
import ChainCard from '../../common-hub/components/characterDetail/ChainCard';
import { useTranslation } from 'react-i18next';
import { CDN_URL, safeEncodeURIComponent } from '../../common-hub/utils/assetManager';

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
          // 이름 앞 순번("1. ")은 배지(R1)와 겹치므로 뺀다.
          const cleanName = rawName.replace(/\*/g, '').replace(/^\d+\.\s*/, '').trim();
          const displayRank = eidolon.rank ? (String(eidolon.rank).startsWith('R') ? eidolon.rank : `R${eidolon.rank}`) : `R${index + 1}`;
          
          // 탭에는 단계만(R1·R2…) 적고, 이름은 카드 안에 본문 글자색으로 둔다(2026-12-02 사용자 요청).
          return { key: String(index), label: displayRank, content: (
            <ChainCard index={index} iconSrc={iconUrl} glyphIcon badge={displayRank} name={cleanName}>
              {renderContent(t(eidolon.description))}
            </ChainCard>
          ) };
        })} />
    </section>
  );
};

export default WuwaResonanceChain;
