import React from 'react';
import { Dna, Home, PawPrint, Sparkles, Users } from 'lucide-react';
import { NavLink } from 'react-router';
import { useHubNavPortal } from '../../common-hub/components/HubNavSlot';

const items = [
  { label: '허브 홈', path: '/gallery/azur', icon: Home, end: true },
  { label: '캐릭터 도감', path: '/gallery/azur/characters', icon: Users, end: false },
  { label: '키보 도감', path: '/gallery/azur/kibo', icon: PawPrint, end: false },
  { label: '인자 도감', path: '/gallery/azur/genes', icon: Dna, end: false },
  { label: '원소 상성', path: '/gallery/azur/elements', icon: Sparkles, end: false },
];

export const AzurMobileNav: React.FC = () => {
  const { inBar, render } = useHubNavPortal();
  // 경로 줄(PageHeader) 안에 자리가 있으면 그 줄에 합쳐 그린다.
  return render(<nav aria-label="아주르 프로밀리아 메뉴" className={inBar ? 'min-w-0 overflow-x-auto scrollbar-hide' : 'overflow-x-auto border-b border-white/10 bg-surface-sunken'}>
    <div className={inBar ? 'flex w-full min-w-max gap-1' : 'mx-auto flex w-full min-w-max max-w-[1600px] gap-2 px-4 py-3 sm:px-6 md:px-8'}>{items.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} className={({ isActive }) => `flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${isActive ? 'border-sky-400/30 bg-sky-400/15 text-sky-100' : inBar ? 'border-transparent text-gray-400 hover:bg-white/[0.06] hover:text-gray-200' : 'border-white/5 bg-white/[0.03] text-gray-400'}`}><Icon size={14} aria-hidden="true" />{label}</NavLink>)}</div>
  </nav>);
};

/** 원소·직업 아이콘 + 글자. 아이콘이 없으면 글자만 남긴다. */
export const AzurTag: React.FC<{ icon: string; label: string; strong?: boolean }> = ({ icon, label, strong }) => <span className={`inline-flex items-center gap-1.5 ${strong ? 'text-base font-bold text-white' : 'text-sm font-semibold text-gray-200'}`}>
  <img src={icon} alt="" width={strong ? 24 : 18} height={strong ? 24 : 18} loading="lazy" referrerPolicy="no-referrer" className="shrink-0 object-contain" onError={event => { event.currentTarget.style.display = 'none'; }} />{label}
</span>;

export const AZUR_DATA_NOTE = '일부 항목은 정식 서비스 전 중국 CBT 자료로 정리해 실제 게임과 다를 수 있습니다. 정식 서비스 화면으로 확인하는 대로 고칩니다.';

export const AzurShell: React.FC<{ children: React.ReactNode }> = ({ children }) => <>
  <AzurMobileNav />
  <main className="mx-auto w-full max-w-[1600px] px-4 pb-24 pt-6 sm:px-6 md:px-8">
    <div className="min-w-0 space-y-10">
      {children}
      <p role="note" className="text-sm text-gray-400">{AZUR_DATA_NOTE}</p>
    </div>
  </main>
</>;
