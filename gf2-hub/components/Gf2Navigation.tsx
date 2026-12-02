import React from 'react';
import { Home, Users } from 'lucide-react';
import { NavLink } from 'react-router';
import { useHubNavPortal } from '../../common-hub/components/HubNavSlot';

const items = [
  { label: '허브 홈', path: '/gallery/gf2', icon: Home, end: true },
  { label: '인형 도감', path: '/gallery/gf2/dolls', icon: Users, end: false },
];

export const Gf2MobileNav: React.FC = () => {
  const { inBar, render } = useHubNavPortal();
  // 경로 줄(PageHeader) 안에 자리가 있으면 그 줄에 합쳐 그린다.
  return render(<nav aria-label="소녀전선2 메뉴" className={inBar ? 'min-w-0 overflow-x-auto scrollbar-hide' : 'overflow-x-auto border-b border-white/10 bg-surface-sunken'}>
    <div className={inBar ? 'flex w-full min-w-max gap-1' : 'mx-auto flex w-full min-w-max max-w-[1600px] gap-2 px-4 py-3 sm:px-6 md:px-8'}>{items.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} className={({ isActive }) => `flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-300 ${isActive ? 'border-orange-400/30 bg-orange-400/15 text-orange-100' : inBar ? 'border-transparent text-gray-400 hover:bg-white/[0.06] hover:text-gray-200' : 'border-white/5 bg-white/[0.03] text-gray-400'}`}><Icon size={14} aria-hidden="true" />{label}</NavLink>)}</div>
  </nav>);
};

/** 직업·속성·탄종 아이콘 + 글자. 색만으로 구분하지 않도록 항상 글자를 함께 쓴다. */
export const Gf2Tag: React.FC<{ icon: string; label: string; strong?: boolean }> = ({ icon, label, strong }) => <span className={`inline-flex items-center gap-1.5 ${strong ? 'text-base font-bold text-white' : 'text-sm font-semibold text-gray-200'}`}>
  <img src={icon} alt="" width={strong ? 24 : 18} height={strong ? 24 : 18} loading="lazy" referrerPolicy="no-referrer" className="shrink-0 object-contain" onError={event => { event.currentTarget.style.visibility = 'hidden'; }} />{label}
</span>;

export const GF2_PRIVATE_NOTE = '준비 중인 허브입니다. 검색에 노출되지 않으며 내용은 계속 보완됩니다.';
