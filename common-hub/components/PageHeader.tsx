import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router';
import { ChevronRight, ArrowLeft, Home, Pin, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHubNavSlotHost } from './HubNavSlot';
import { galleryMenuPath } from '../utils/galleryMenu';

// 게임 ID → i18n 키 매핑 (t()로 번역됨)
const GAME_NAME_KEYS: Record<string, string> = {
  hsr: '스타레일',
  ww: '명조',
  nte: 'NTE',
  aniimo: '애니모',
  gf2: '소녀전선2',
  azur: '아주르 프로밀리아',
};

interface PageHeaderProps {
  gameId?: string;
  category?: string;      // 예: '캐릭터', '광추', '티어표' 등
  categoryUrl?: string;   // 카테고리 클릭 시 이동할 커스텀 주소 (선택)
  title: string;          // 예: '아케론', '종합 티어표'
}

export default function PageHeader({ gameId, category, categoryUrl, title }: PageHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const currentUrl = location.pathname + location.search;
  const { setSlot, hasNav } = useHubNavSlotHost();
  const barRef = useRef<HTMLDivElement>(null);

  const [isFavorite, setIsFavorite] = useState(false);

  // 기본은 고정하지 않는다. 상세 화면에서 고정 줄이 세 겹(헤더·경로·바로가기)으로 쌓이지 않게 한다.
  const [isSticky, setIsSticky] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rira_header_sticky');
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const favs = JSON.parse(localStorage.getItem('rira_favorites') || '[]');
    setIsFavorite(favs.some((f: any) => f.url === currentUrl));
  }, [currentUrl]);

  // Sticky elements below this header (section tabs) read its height from this variable.
  // 좁은 화면에서는 허브 메뉴가 둘째 줄로 내려가 높이가 바뀌므로 실제 높이를 잰다.
  useEffect(() => {
    const root = document.documentElement;
    const bar = barRef.current;
    const apply = () => root.style.setProperty('--rira-page-header-height', isSticky && bar ? `${bar.offsetHeight}px` : '0px');
    apply();
    const observer = typeof ResizeObserver === 'undefined' || !bar ? undefined : new ResizeObserver(apply);
    if (bar) observer?.observe(bar);
    return () => {
      observer?.disconnect();
      root.style.removeProperty('--rira-page-header-height');
    };
  }, [isSticky]);

  const toggleSticky = () => {
    const newVal = !isSticky;
    setIsSticky(newVal);
    localStorage.setItem('rira_header_sticky', JSON.stringify(newVal));
  };

  const toggleFavorite = () => {
    let favs = JSON.parse(localStorage.getItem('rira_favorites') || '[]');
    if (isFavorite) {
      favs = favs.filter((f: any) => f.url !== currentUrl);
    } else {
      favs.push({ title: `${t(GAME_NAME_KEYS[gameId || 'hsr'])} - ${t(title)}`, url: currentUrl });
    }
    localStorage.setItem('rira_favorites', JSON.stringify(favs));
    setIsFavorite(!isFavorite);
  };

  // 카테고리 기본 주소 생성 (예: /gallery/hsr?menu=캐릭터)
  const defaultCategoryUrl = gameId && category ? galleryMenuPath(gameId, category) : '/';

  return (
    <div
      ref={barRef}
      className={`z-[40] flex min-h-14 w-full flex-wrap items-center gap-x-3 border-b border-white/5 bg-surface-sunken/95 px-4 md:flex-nowrap md:px-8 ${
        isSticky ? 'sticky top-16' : 'relative'
      }`}
    >
      {/* 왼쪽: 뒤로 가기와 경로. 허브 메뉴가 같은 줄에 있으면 게임 이름까지만 보인다. */}
      <div className="flex min-h-14 min-w-0 items-center gap-2 overflow-hidden">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={t('이전으로')}
          className="group -ml-2 flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-bold text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
          {!hasNav && <span className="hidden sm:block">{t('이전으로')}</span>}
        </button>

        <div className="mx-1 hidden h-4 w-px bg-white/10 sm:block" />

        <nav aria-label={t('현재 위치')} className="flex min-w-0 items-center gap-1 truncate text-xs font-bold text-gray-400 sm:gap-2">
          {!hasNav && (
            <>
              <Link to="/" className="inline-flex min-h-6 min-w-6 shrink-0 items-center justify-center gap-1 rounded px-1 transition-colors hover:text-white">
                <Home size={12} className="hidden sm:block" /> {t('메인')}
              </Link>
              <ChevronRight size={10} className="shrink-0 opacity-60" />
            </>
          )}

          {gameId && (
            <>
              <Link
                to={galleryMenuPath(gameId, '홈')}
                className={`inline-flex min-h-6 shrink-0 items-center rounded px-1 transition-colors hover:text-white ${hasNav ? 'text-sm text-white' : ''}`}
              >
                {t(GAME_NAME_KEYS[gameId] || gameId)}
              </Link>
              {!hasNav && <ChevronRight size={10} className="shrink-0 opacity-60" />}
            </>
          )}

          {!hasNav && category && (
            <>
              <Link to={categoryUrl || defaultCategoryUrl} className="hidden min-h-6 shrink-0 items-center rounded px-1 transition-colors hover:text-white xs:inline-flex">
                {t(category)}
              </Link>
              <ChevronRight size={10} className="hidden shrink-0 opacity-60 xs:inline-block" />
            </>
          )}

          {!hasNav && <span className="truncate text-white">{t(title)}</span>}
        </nav>
      </div>

      {/* 허브 메뉴 자리. 넓은 화면은 같은 줄 가운데, 좁은 화면은 둘째 줄 전체. */}
      <div
        ref={setSlot}
        className={hasNav ? 'order-last w-full min-w-0 pb-2 md:order-none md:w-auto md:flex-1 md:pb-0' : 'hidden'}
      />

      {/* 오른쪽: 고정과 즐겨찾기 */}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={toggleSticky}
          className={`rounded-xl border p-2 transition ${
            isSticky ? 'border-brand-primary/30 bg-brand-primary/10 text-white' : 'border-white/5 bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
          }`}
          title={isSticky ? t('고정 해제') : t('상단 고정')}
          aria-label={isSticky ? t('고정 해제') : t('상단 고정')}
          aria-pressed={isSticky}
        >
          <Pin size={16} className={isSticky ? 'fill-current' : ''} />
        </button>

        <button
          type="button"
          onClick={toggleFavorite}
          aria-label={isFavorite ? t('즐겨찾기 해제') : t('즐겨찾기 추가')}
          aria-pressed={isFavorite}
          className={`rounded-xl border p-2 transition ${
            isFavorite ? 'border-yellow-500/30 bg-yellow-500/10 text-yellow-500 light:text-yellow-700' : 'border-white/5 bg-white/5 text-gray-400 hover:bg-white/10 hover:text-yellow-500/50 hover:light:text-yellow-700/50'
          }`}
        >
          <Star size={16} className={isFavorite ? 'fill-yellow-500' : ''} />
        </button>
      </div>
    </div>
  );
}
