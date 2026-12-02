import React from 'react';
import { Link } from 'react-router';
import { Search, Home, ArrowLeft } from 'lucide-react';
import SEO from '../components/SEO';
import { useTranslation } from 'react-i18next';

const GAME_LINKS = [
  { label: '붕괴: 스타레일', to: '/gallery/hsr' },
  { label: '명조', to: '/gallery/ww' },
  { label: '이환', to: '/gallery/nte' },
  { label: '애니모', to: '/gallery/aniimo' },
  { label: '아주르 프로밀리아', to: '/gallery/azur' },
];

const NotFound: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center px-4 py-16">
      <SEO
        title="404 - Page Not Found"
        description="요청하신 페이지를 찾을 수 없습니다. 리라 아카이브의 다른 공략이나 데이터베이스를 탐색해보세요."
      />
      {/* Search Engine Directive: Inform crawlers that this is a 404 page even if status code is 200 */}
      <meta name="robots" content="noindex, nofollow" />

      <p className="text-sm font-bold text-gray-400 tabular-nums">404</p>
      <h1 className="mt-2 text-3xl font-black text-white">{t('페이지를 찾을 수 없습니다')}</h1>
      <p className="mt-3 text-base leading-7 text-gray-300">
        {t('찾으시는 페이지가 삭제되었거나 주소가 바뀌었을 수 있습니다. 검색하거나 아래 게임 허브에서 다시 찾아보세요.')}
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-global-search'))}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-black text-on-color transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          <Search size={16} aria-hidden="true" /> {t('검색하기')}
        </button>
        <Link
          to="/"
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 text-sm font-black text-gray-200 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          <Home size={16} aria-hidden="true" /> {t('홈으로')}
        </Link>
        <button
          type="button"
          onClick={() => window.history.back()}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 text-sm font-black text-gray-200 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          <ArrowLeft size={16} aria-hidden="true" /> {t('이전 화면')}
        </button>
      </div>

      <h2 className="mt-10 text-sm font-black text-gray-300">{t('게임 허브')}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {GAME_LINKS.map(link => (
          <li key={link.to}>
            <Link to={link.to} className="inline-flex min-h-9 items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 text-sm font-bold text-gray-300 transition hover:border-white/25 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent">
              {t(link.label)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default NotFound;
