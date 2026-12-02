
import React from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { 
  Home as HomeIcon, 
  Users, 
  Zap, 
  Shield, 
  BookOpen, 
  Backpack, 
  Trophy,
  LayoutGrid,
  Bell,
  FileText,
  CarFront
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNoticeBadge } from './NoticeComponents';
import { GLOBAL_NOTICES } from '../data/notices';
import { Notice } from '../data/types';
import { getPublishedGuides } from '../data/guideSummaries';
import { useHubNavPortal } from './HubNavSlot';

interface SidebarItem {
  label: string;
  icon: React.ReactNode;
  path?: string;
  menuKey?: string;
}

interface GallerySidebarProps {
  activeMenu?: string;
  setActiveMenu?: (menu: string) => void;
}

const GallerySidebar: React.FC<GallerySidebarProps> = ({ activeMenu, setActiveMenu }) => {
  const { t } = useTranslation();
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { pathname: currentPath } = useLocation();
  const { hasUnread } = useNoticeBadge();
  const { inBar, render } = useHubNavPortal();

  const gameNotices = GLOBAL_NOTICES.filter(n => n.gameId === gameId || n.gameId === 'common');
  const showNewBadge = hasUnread(gameNotices);

  const MAIN_NAVIGATION: SidebarItem[] = [
    { label: '홈', icon: <HomeIcon size={14} />, menuKey: '홈' },
    { label: '캐릭터', icon: <Users size={14} />, menuKey: '캐릭터' },
    { label: '광추', icon: <Zap size={14} />, menuKey: '광추' },
    { label: '유물 & 장신구', icon: <Shield size={14} />, menuKey: '유물 & 장신구' },
    ...(gameId === 'nte' ? [{ label: '이동 수단', icon: <CarFront size={14} />, menuKey: '이동 수단' }] : []),
    { label: '공략', icon: <BookOpen size={14} />, menuKey: '공략' },
    ...(gameId && getPublishedGuides(gameId).length > 0
      ? [{ label: '분석 가이드', icon: <FileText size={14} />, path: `/gallery/${gameId}/guides` }]
      : []),
    { label: '티어표', icon: <Trophy size={14} />, path: `/gallery/${gameId}/tierlist` },
    { label: '추천 파티 조합', icon: <LayoutGrid size={14} />, path: `/gallery/${gameId}/parties` },
    { label: '인벤토리', icon: <Backpack size={14} />, menuKey: '인벤토리' },
  ];

  const handleItemClick = (item: SidebarItem) => {
    if (item.path) {
      navigate(item.path);
    } else if (item.menuKey) {
      // Use query parameter for menu selection
      // This allows direct navigation from other pages
      navigate(`/gallery/${gameId}?menu=${item.menuKey}`);
      if (setActiveMenu) {
        setActiveMenu(item.menuKey);
      }
    }
  };

  // 경로 줄(PageHeader) 안에 자리가 있으면 그 줄에 합쳐 그린다. 넘치면 가로로 스크롤한다.
  return render(
    <nav aria-label={t('허브 메뉴')} className={inBar ? 'min-w-0' : 'min-w-0 border-b border-white/5 pb-3'}>
      <div className={`flex overflow-x-auto scrollbar-hide ${inBar ? 'gap-1' : 'gap-2'}`}>
        {MAIN_NAVIGATION.map(item => {
          let displayLabel = item.label;
          let menuKey = item.menuKey;

          if (gameId === 'ww') {
            if (displayLabel === '광추') {
              displayLabel = '무기';
              menuKey = '무기';
            }
            if (displayLabel === '유물 & 장신구') {
              displayLabel = '에코';
              menuKey = '에코';
            }
          }
          if (gameId === 'nte') {
            if (displayLabel === '광추') {
              displayLabel = '아크';
              menuKey = '아크';
            }
            if (displayLabel === '유물 & 장신구') {
              displayLabel = '콘솔';
              menuKey = '콘솔';
            }
          }

          const currentMenu = searchParams.get('menu') || activeMenu || '홈';

          const isActive = item.path
            ? currentPath === item.path
            : (currentPath === `/gallery/${gameId}` && currentMenu === menuKey);

          return (
            <button
              key={item.label}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleItemClick({ ...item, menuKey })}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-black tracking-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent ${
                isActive
                  ? 'border-brand-primary/30 bg-brand-primary/15 text-brand-accent'
                  : inBar
                    ? 'border-transparent text-gray-400 hover:bg-white/[0.06] hover:text-gray-200'
                    : 'border-white/5 bg-white/[0.03] text-gray-400 hover:bg-white/[0.06] hover:text-gray-200'
              }`}
            >
              <span aria-hidden="true" className={isActive ? 'text-brand-accent' : ''}>{item.icon}</span>
              <span>{t(displayLabel)}</span>
              {item.label === '공지사항' && showNewBadge && (
                <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              )}
            </button>
          );
        })}
      </div>
    </nav>,
  );
};

export default GallerySidebar;
