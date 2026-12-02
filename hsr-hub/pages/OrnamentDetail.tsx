import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { ChevronRight, X, Shield, Star, ArrowLeft, Copy, Check } from 'lucide-react';
import { HSR_ORNAMENT_DB } from '../data';
import PageHeader from '../../common-hub/components/PageHeader';
import SEO from '../../common-hub/components/SEO';
import { hsrOrnamentDescription, hsrOrnamentTitle } from '../../common-hub/utils/pageSeo.js';
import { useTranslation } from 'react-i18next';
import { matchesSlug } from '../../common-hub/utils/urlUtils';
import { HsrRecommendedCharactersSection } from '../components/HsrRecommendedCharactersSection';
import { entityNameFromParam } from '../../common-hub/utils/entitySlug';
import { entityPath } from '../../common-hub/utils/entitySlug';

const handlePlainCopy = (e: React.ClipboardEvent) => {
  const selection = window.getSelection()?.toString();
  if (selection) {
    e.clipboardData.setData('text/plain', selection);
    e.preventDefault();
  }
};

const OrnamentDetail: React.FC = () => {
  const { gameId, ornamentName: ornamentParam } = useParams<{ gameId: string; ornamentName: string }>();
  const ornamentName = entityNameFromParam(gameId || 'hsr', 'ornament', ornamentParam);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const isEn = i18n.language === 'en';

  
  // 다국어 텍스트 출력을 위해 현재 언어에 맞는 DB를 로드합니다.
  const ornament: any = HSR_ORNAMENT_DB.find((o: any) =>
    o.id === ornamentName || 
    o.name === ornamentName || 
    matchesSlug(o.name, ornamentName || '')
  );

  if (!ornament) {
    return (
      <div className="min-h-screen bg-surface-sunken text-white flex flex-col items-center justify-center p-8">
        <h1 className="text-2xl font-black mb-4 uppercase">{t('Ornament Not Found')}</h1>
        <Link to={`/gallery/${gameId}`} className="text-white hover:underline font-bold">{t('Back to Gallery')}</Link>
      </div>
    );
  }

  const BASE_IMAGE_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main/hsr images';
  
  // 이미지 로드를 위해 명시적으로 KO 데이터베이스를 참조합니다.
  const koOrnament = HSR_ORNAMENT_DB.find((o: any) => o.id === ornament?.id) || ornament;

  const getMainImageUrl = () => {
    const safeType = (koOrnament.type || '차원 장신구').normalize('NFC');
    const safeName = koOrnament.name.normalize('NFC');
    const url = `${BASE_IMAGE_URL}/${safeType}/${safeName}.webp`;
    return encodeURI(url);
  };

  const getPieceImageUrl = (pieceIndex: number) => {
    const safeType = (koOrnament.type || '차원 장신구').normalize('NFC');
    const piece = koOrnament.pieces[pieceIndex];
    const pieceName = typeof piece === 'string' ? piece : piece?.name;
    if (typeof pieceName !== 'string') return '';

    const safePieceName = pieceName.normalize('NFC');
    const url = `${BASE_IMAGE_URL}/${safeType}/${safePieceName}.webp`;
    return encodeURI(url);
  };

  const sanitizeEffect = (text?: string) => {
    if (!text) return '';
    return text.replace(/\s*\[용어\s*설명\][\s\S]*$/i, '').trim();
  };

  const displayName = isEn && ornament.enName ? ornament.enName : t(ornament.name);
  const effect2 = sanitizeEffect(isEn && ornament['en_2piece'] ? ornament['en_2piece'] : (ornament.setEffect?.['2piece'] || (ornament as any)['2piece']));

  const handleCopyTitle = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(displayName);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1500);
    }
  };

  const seoDescription = hsrOrnamentDescription(ornament.name);


  return (
    <div className="min-h-screen bg-surface-sunken text-white font-sans pb-20">
      <SEO 
        title={hsrOrnamentTitle(ornament.name)}
        description={seoDescription}
        url={`${entityPath(gameId, 'ornament', ornament.name)}`}
        image={getMainImageUrl()}
        gameCategory={ornament.gameId === 'ww' ? '명조 (Wuthering Waves)' : '붕괴: 스타레일'}
        itemType={ornament.gameId === 'ww' ? '에코' : '차원 장신구'}
      />
      {/* Page Header */}
    <PageHeader gameId={gameId} category={t("장신구")} title={displayName} />

      <div className="max-w-4xl mx-auto px-8 pt-8">
        <div className="bg-brand-dark rounded-3xl border border-white/10 overflow-hidden">
          <div className="p-12 space-y-12">
            <div className="flex flex-col md:flex-row items-center gap-12">
              <div className="w-48 h-48 rounded-3xl bg-white/5 p-6 flex items-center justify-center shrink-0 relative group">
                <div className="absolute inset-0 bg-brand-accent/20 blur-3xl rounded-full opacity-50" />
                <img 
                  src={getMainImageUrl()}
                  alt={ornament.name}
                  className="w-full h-full object-contain relative z-10"
                  fetchPriority="high"
                  decoding="async"
                />
              </div>
              <div className="space-y-4 text-center md:text-left">
                <div className="flex flex-wrap justify-center md:justify-start gap-3">
                  <span className="px-4 py-1.5 bg-brand-accent/20 text-white text-xs font-black rounded-full uppercase border border-brand-accent/30">
                  {t(ornament.type)}
                  </span>
                  <div className="flex gap-1 items-center bg-white/5 px-3 py-1 rounded-full border border-white/10">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={10} fill="#FFD600" className="text-[#FFD600]" />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-3 group/title">
                  <h1 
                    onCopy={handlePlainCopy}
                    className="text-4xl sm:text-5xl font-black tracking-tighter text-white select-text"
                  >
                    {displayName}
                  </h1>
                  <button
                    type="button"
                    onClick={handleCopyTitle}
                    title="이름 복사 (일반 텍스트)"
                    className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition flex items-center justify-center shrink-0"
                  >
                    {isCopied ? <Check size={22} className="text-green-400 animate-in zoom-in-50 duration-200" /> : <Copy size={22} className="opacity-70 group-hover/title:opacity-100 transition-opacity" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-12">
              {/* 세부 파츠 */}
              <div className="space-y-6">
                <h4 className="text-xs font-black text-gray-400 uppercase flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-accent" /> {t('세부 파츠')}
                </h4>
                <div className="grid grid-cols-2 gap-6">
                  {ornament.pieces.map((piece: any, idx: number) => {
                  const pieceKoName = typeof piece === 'string' ? piece : piece?.name;
                  const displayPieceName = isEn && piece.enName ? piece.enName : t(pieceKoName);
                  if (typeof pieceKoName !== 'string') return null;
                    return (
                      <div key={idx} className="bg-white/5 rounded-3xl p-8 border border-white/5 flex flex-col items-center text-center gap-4 group hover:bg-white/10 transition">
                        <div className="w-24 h-24 rounded-2xl bg-black/20 p-4">
                          <img 
                            src={getPieceImageUrl(idx)}
                          alt={pieceKoName}
                            className="w-full h-full object-contain"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => { (e.target as HTMLImageElement).src = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main/hsr images/items/relic_placeholder.webp'; }}
                          />
                        </div>
                    <span className="text-xs font-bold text-gray-400 group-hover:text-white transition-colors">{displayPieceName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 세트 효과 */}
              <div className="space-y-6">
                <h4 className="text-xs font-black text-gray-400 uppercase flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-brand-primary" /> {t('세트 효과')}
                </h4>
                <div className="bg-white/5 rounded-3xl p-8 border border-white/5 space-y-3">
              <div className="text-[11px] font-black text-white ">{t('2세트 효과')}</div>
              {effect2 && (
              <p className="text-gray-300 text-lg font-medium leading-relaxed italic">"{effect2}"</p>
              )}
                </div>
              </div>

              {ornament.guide && !isEn && (
                <div className="space-y-6">
                  <h2 className="text-xl font-black text-white">선택 및 활용 가이드</h2>
                  <div className="bg-white/5 rounded-3xl p-8 border border-white/5 space-y-8">
                    <p className="text-gray-300 leading-7">{ornament.guide.summary}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <h3 className="text-sm font-black text-white">추천 대상</h3>
                        <ul className="space-y-3 text-sm text-gray-300">
                          {ornament.guide.bestFor.map((item: string) => (
                            <li key={item} className="flex gap-3 leading-6">
                              <span className="text-white" aria-hidden="true">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-sm font-black text-white">선택 전 확인</h3>
                        <ul className="space-y-3 text-sm text-gray-300">
                          {ornament.guide.selectionTips.map((item: string) => (
                            <li key={item} className="flex gap-3 leading-6">
                              <span className="text-white" aria-hidden="true">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recommended Characters Section (Entity Graph) */}
        <div className="mt-8">
          <HsrRecommendedCharactersSection
            itemType="ornament"
            itemName={koOrnament.name}
            theme={{ primary: '#EAB308' }}
          />
        </div>


      </div>
    </div>
  );
};

export default OrnamentDetail;
