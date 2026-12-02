import React from 'react';
import { BookOpen, Brain, Home, MapPin, PawPrint, Swords, Users } from 'lucide-react';
import { NavLink } from 'react-router';
import { useHubNavPortal } from '../../common-hub/components/HubNavSlot';

const items = [
  { label: '허브 홈', path: '/gallery/aniimo', icon: Home, end: true },
  { label: '애니모 도감', path: '/gallery/aniimo/characters', icon: PawPrint },
  { label: '원소 상성표', path: '/gallery/aniimo/type-chart', icon: Swords },
  { label: '성격 공략', path: '/gallery/aniimo/personality', icon: Brain },
  { label: '공략 모음', path: '/gallery/aniimo/guides', icon: BookOpen },
  { label: '파티 추천', path: '/gallery/aniimo/party-builder', icon: Users },
  { label: '지역별 도감', path: '/gallery/aniimo/locations', icon: MapPin },
];

export const AniimoMobileNav: React.FC = () => {
  const { inBar, render } = useHubNavPortal();
  // 경로 줄(PageHeader) 안에 자리가 있으면 그 줄에 합쳐 그린다.
  return render(<nav aria-label="애니모 메뉴" className={inBar ? 'min-w-0 overflow-x-auto scrollbar-hide' : 'overflow-x-auto border-b border-white/10 bg-surface-sunken'}>
    <div className={inBar ? 'flex w-full min-w-max gap-1' : 'mx-auto flex w-full min-w-max max-w-[1500px] gap-2 px-4 py-3 sm:px-6'}>{items.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} className={({ isActive }) => `flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300 ${isActive ? 'border-violet-400/30 bg-violet-400/15 text-violet-200' : inBar ? 'border-transparent text-gray-400 hover:bg-white/[0.06] hover:text-gray-200' : 'border-white/5 bg-white/[0.03] text-gray-400'}`}><Icon size={14} aria-hidden="true" />{label}</NavLink>)}</div>
  </nav>);
};
