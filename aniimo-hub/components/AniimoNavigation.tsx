import React from 'react';
import { BookOpen, Brain, Home, MapPin, PawPrint, Swords, Users } from 'lucide-react';
import { NavLink } from 'react-router';

const items = [
  { label: '허브 홈', path: '/gallery/aniimo', icon: Home, end: true },
  { label: '애니모 도감', path: '/gallery/aniimo/characters', icon: PawPrint },
  { label: '원소 상성표', path: '/gallery/aniimo/type-chart', icon: Swords },
  { label: '성격 공략', path: '/gallery/aniimo/personality', icon: Brain },
  { label: '공략 모음', path: '/gallery/aniimo/guides', icon: BookOpen },
  { label: '파티 추천', path: '/gallery/aniimo/party-builder', icon: Users },
  { label: '지역별 도감', path: '/gallery/aniimo/locations', icon: MapPin },
];

export const AniimoMobileNav: React.FC = () => <nav aria-label="애니모 메뉴" className="overflow-x-auto border-b border-white/10 bg-[#0d0d0d]"><div className="mx-auto flex w-full min-w-max max-w-[1500px] gap-2 px-4 py-3 sm:px-6">{items.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} className={({ isActive }) => `flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-300 ${isActive ? 'border-violet-400/30 bg-violet-400/15 text-violet-200' : 'border-white/5 bg-white/[0.03] text-gray-400'}`}><Icon size={14} />{label}</NavLink>)}</div></nav>;
