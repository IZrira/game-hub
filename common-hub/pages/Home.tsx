import React from 'react';
import { Link, useNavigate } from 'react-router';
import { ARCHIVE_DATA } from '../data/archive';
import homeStatsData from '../data/search/home-stats.json';
import SEO from '../components/SEO';
import { PAGE_TITLES } from '../utils/pageSeo.js';
import { useTranslation } from 'react-i18next';
import { NoticeListView, useNoticeBadge } from '../components/NoticeComponents';
import { Notice } from '../data/types';
import { GLOBAL_NOTICES } from '../data/notices';
import AdPlaceholder from '../components/AdPlaceholder';
import {
  ChevronRight,
  Database,
  FileText,
  Users,
  Globe,
  Search,
  ArrowRight,
  TrainFront,
  Waves,
  Building2,
  PawPrint,
  Sparkles,
  type LucideIcon
} from 'lucide-react';

// WebP banner asset fallbacks for game hubs
export const DEFAULT_GAME_BANNERS = {
  hsr: '/assets/banners/hsr_placeholder.webp',
  ww: '/assets/banners/ww_placeholder.webp',
};

const Home: React.FC = () => {
  const { t } = useTranslation();
  const [globalNotices, setGlobalNotices] = React.useState<Notice[]>(GLOBAL_NOTICES);
  const navigate = useNavigate();
  const [dailyHubTab, setDailyHubTab] = React.useState<'patch_notes' | 'notices'>('patch_notes');
  const { markAsRead } = useNoticeBadge();

  React.useEffect(() => {
    let isActive = true;
    const refreshNotices = () => {
      import('../data/notices').then(({ fetchNotices }) => {
        fetchNotices().then((notices) => {
          if (isActive) setGlobalNotices(notices);
        });
      });
    };

    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(refreshNotices, { timeout: 3000 });
      return () => {
        isActive = false;
        window.cancelIdleCallback(idleId);
      };
    }

    const timer = setTimeout(refreshNotices, 1500);
    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, []);

  const gameStats = homeStatsData.games as Record<string, { characters: number; guides: number }>;
  // 게임 카드마다 많이 찾는 화면으로 바로 가는 링크를 둔다.
  const gameDescriptions: Record<string, { accent: string; icon: LucideIcon; links: { label: string; to: string }[] }> = {
    hsr: { accent: 'border-purple-400/30 hover:border-purple-400/70', icon: TrainFront, links: [
      { label: '캐릭터', to: '/gallery/hsr?menu=캐릭터' }, { label: '티어표', to: '/gallery/hsr/tierlist' }, { label: '추천 파티', to: '/gallery/hsr/parties' }, { label: '공략', to: '/gallery/hsr/guides' },
    ] },
    ww: { accent: 'border-emerald-400/30 hover:border-emerald-400/70', icon: Waves, links: [
      { label: '공명자', to: '/gallery/ww?menu=캐릭터' }, { label: '티어표', to: '/gallery/ww/tierlist' }, { label: '추천 파티', to: '/gallery/ww/parties' }, { label: '공략', to: '/gallery/ww/guides' },
    ] },
    nte: { accent: 'border-sky-400/30 hover:border-sky-400/70', icon: Building2, links: [
      { label: '캐릭터', to: '/gallery/nte?menu=캐릭터' }, { label: '티어표', to: '/gallery/nte/tierlist' }, { label: '추천 파티', to: '/gallery/nte/parties' }, { label: '공략', to: '/gallery/nte/guides' },
    ] },
    aniimo: { accent: 'border-amber-400/30 hover:border-amber-400/70', icon: PawPrint, links: [
      { label: '애니모 도감', to: '/gallery/aniimo/characters' }, { label: '원소 상성', to: '/gallery/aniimo/type-chart' }, { label: '파티 추천', to: '/gallery/aniimo/party-builder' }, { label: '성격', to: '/gallery/aniimo/personality' },
    ] },
    azur: { accent: 'border-cyan-400/30 hover:border-cyan-400/70', icon: Sparkles, links: [
      { label: '캐릭터', to: '/gallery/azur/characters' }, { label: '키보 도감', to: '/gallery/azur/kibo' }, { label: '인자 도감', to: '/gallery/azur/genes' }, { label: '원소 상성', to: '/gallery/azur/elements' },
    ] },
  };

  return (
    <div className="min-h-screen bg-surface-sunken text-white selection:bg-brand-primary font-sans">
      <SEO
        title={PAGE_TITLES.home}
        description="리라 아카이브는 애니모(Aniimo), 명조(Wuthering Waves), 붕괴: 스타레일, 이환, 아주르 프로밀리아의 캐릭터 도감, 능력치 비교, 티어표와 육성 가이드를 제공하는 통합 게임 데이터베이스입니다."
        keywords="리라 아카이브, 서브컬쳐 데이터베이스, 애니모, Aniimo, 애니모 도감, 애니모 능력치 비교, 명조, Wuthering Waves, 붕괴 스타레일, Honkai Star Rail, 이환, Neverness to Everness, 아주르 프로밀리아, Azur Promilia, 게임 공략, 티어표, 위키, DB"
        isHomepage={true}
        name="RIRA ARCHIVE"
        googleVerification={import.meta.env.VITE_GOOGLE_VERIFICATION}
      />
      {/* 첫 화면: 검색과 게임별 바로가기를 한 화면에 둔다. */}
      <section className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6">
        <h1 className="text-3xl font-black leading-tight break-keep">{t('게임을 고르고, 필요한 답부터 찾으세요.')}</h1>
        <p className="mt-2 max-w-2xl text-base leading-7 text-gray-300 break-keep">
          {t('캐릭터 이름이나 장비를 검색하거나, 플레이 중인 게임을 선택해 도감과 세팅·분석 가이드로 바로 이동하세요.')}
        </p>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-global-search'))}
          className="mt-5 flex w-full max-w-2xl items-center gap-4 rounded-2xl border border-white/10 bg-brand-dark px-5 py-3.5 text-left transition hover:border-brand-primary/50 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-primary-text"><Search size={20} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <strong className="block text-sm text-white">{t('전체 게임에서 검색')}</strong>
            <span className="mt-0.5 block truncate text-xs text-gray-400">{t('캐릭터·장비·공략 이름을 입력하세요')}</span>
          </span>
          <kbd className="hidden rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-xs font-bold text-gray-400 sm:block">⌘ K</kbd>
        </button>

        <h2 className="mt-8 text-lg font-black">{t('플레이 중인 게임')}</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {ARCHIVE_DATA.games.map((game) => {
            const meta = gameDescriptions[game.id];
            return <li key={game.id} className={`flex flex-col rounded-2xl border bg-brand-dark p-4 transition-colors ${meta.accent}`}>
              <Link to={`/gallery/${game.id}`} className="group flex items-start justify-between gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent">
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-base font-black text-white break-keep group-hover:text-brand-accent">
                    <meta.icon size={16} strokeWidth={2} className="shrink-0 text-brand-accent" aria-hidden="true" />
                    {game.title}
                  </span>
                  <span className="mt-1 block text-xs font-medium text-gray-400">{t('캐릭터')} {gameStats[game.id]?.characters ?? 0} · {t('가이드')} {gameStats[game.id]?.guides ?? 0}</span>
                </span>
                <ArrowRight size={15} className="mt-1.5 shrink-0 text-gray-500 transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
              </Link>
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/5 pt-3">
                {meta.links.map(link => <Link key={link.to} to={link.to} className="inline-flex min-h-8 items-center rounded-lg bg-white/[0.04] px-2.5 text-xs font-bold text-gray-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent">{t(link.label)}</Link>)}
              </div>
            </li>;
          })}
        </ul>
      </section>

      {/* 최근 업데이트 (패치 노트 및 공지사항 탭) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mb-8">
        <div className="bg-brand-dark border border-white/5 rounded-3xl p-5 sm:p-6 md:p-8">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-white/5 pb-5">
            <div className="flex flex-wrap items-center gap-3 sm:gap-6">
              <div className="flex items-center gap-2.5">
                <FileText size={20} className="text-brand-accent shrink-0" />
                <h2 className="text-base sm:text-lg font-black text-white">{t('최근 업데이트')}</h2>
              </div>
              <div className="flex items-center gap-1.5 bg-brand-dark p-1 rounded-xl border border-white/5">
                <button
                  onClick={() => setDailyHubTab('patch_notes')}
                  className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-black transition ${dailyHubTab === 'patch_notes' ? 'bg-brand-primary/20 text-brand-primary-text' : 'text-gray-400 hover:text-white'}`}
                >
                  {t('패치 노트')}
                </button>
                <button
                  onClick={() => setDailyHubTab('notices')}
                  className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-black transition ${dailyHubTab === 'notices' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  {t('전체 공지')}
                </button>
              </div>
            </div>

            <Link to="/notices" className="inline-flex min-h-6 items-center gap-1.5 text-xs font-black text-gray-400 hover:text-brand-primary-text transition-colors self-end sm:self-center">
              {t('+ 더보기')} <ChevronRight size={14} />
            </Link>
          </div>

          <div className="min-h-[160px]">
            {dailyHubTab === 'patch_notes' ? (
              <NoticeListView
                notices={globalNotices.filter(n => n.category === 'Update').slice(0, 3)}
                onNoticeClick={(n) => {
                  markAsRead(n.id);
                  navigate(`/notices/${n.id}`);
                }}
                emptyMessage={t('새로운 패치 노트가 없습니다.')}
              />
            ) : (
              <NoticeListView
                notices={globalNotices.slice(0, 3)}
                onNoticeClick={(n) => {
                  markAsRead(n.id);
                  navigate(`/notices/${n.id}`);
                }}
              />
            )}
          </div>
        </div>
      </section>

      {/* 데이터 분석 방법론 섹션 (E-E-A-T 강화) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-12">
          <div className="space-y-4 sm:space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center border border-brand-primary/20">
              <Users size={20} className="text-brand-primary-text" />
            </div>
            <h3 className="text-lg sm:text-xl font-black">{t('누가 운영하나요?')}</h3>
            <p className="text-base leading-7 text-gray-300">
              {t('리라 아카이브는 게임 정보를 한곳에서 빠르게 확인할 수 있도록 직접 운영하는 비공식 팬 아카이브입니다. 등록 데이터와 공략은 게시 전 원문 표기와 사이트 내 연결 상태를 확인합니다.')}
            </p>
          </div>
          <div className="space-y-4 sm:space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-brand-accent/10 flex items-center justify-center border border-brand-accent/20">
              <Database size={20} className="text-brand-accent" />
            </div>
            <h3 className="text-lg sm:text-xl font-black">{t('어떻게 검토하나요?')}</h3>
            <p className="text-base leading-7 text-gray-300">
              {t('공개된 게임 정보와 게임 내 설명을 기준으로 데이터를 정리하고, 추천 세팅과 운용 판단은 별도의 분석 영역으로 구분합니다. 패치로 내용이 바뀌면 적용 버전과 검토일을 갱신하며 제보된 오류도 다시 확인합니다.')}
            </p>
          </div>
          <div className="space-y-4 sm:space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 flex items-center justify-center border border-yellow-500/20">
              <Globe size={20} className="text-yellow-500 light:text-yellow-700" />
            </div>
            <h3 className="text-lg sm:text-xl font-black">{t('왜 Rira Archive인가요?')}</h3>
            <p className="text-base leading-7 text-gray-300">
              {t('도감의 사실 정보와 세팅 추천, 선택 이유를 분리해 사용자가 필요한 답을 빠르게 찾도록 구성합니다. 확정하기 어려운 내용은 단정하지 않고 업데이트 과정에서 계속 보완합니다.')}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-10 pb-16 sm:pb-24">
        <AdPlaceholder type="leaderboard" />
      </div>
    </div>
  );
};

export default Home;
