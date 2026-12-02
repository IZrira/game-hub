import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { Gamepad2, Globe, Download, LogOut, User as UserIcon, ShieldCheck, Menu, X, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isAdmin } from '../lib/admin';
import { useAuth } from '../context/AuthContext';
import GlobalSearch from './GlobalSearch';
import GameSwitcher, { currentGameId } from './GameSwitcher';
import ThemeToggle from './ThemeToggle';
import { ARCHIVE_DATA } from '../data/archive';
import { changeAppLanguage } from '../i18n';

const LoginModal = React.lazy(() => import('./LoginModal'));

const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { user, signOut, openLoginModal, isLoginModalOpen } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallPWA = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(() => setDeferredPrompt(null));
    }
  };

  const languages: ('ko' | 'en' | 'ja')[] = ['ko', 'en', 'ja'];

  const toggleLang = () => {
    const current = (i18n.language || 'ko').slice(0, 2) as 'ko' | 'en' | 'ja';
    const currentIndex = languages.indexOf(current);
    const next = languages[(currentIndex + 1) % languages.length];
    void changeAppLanguage(next);
  };

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition duration-500 border-b ${
        isScrolled
          ? 'bg-brand-dark/80 backdrop-blur-xl border-white/10 py-3 shadow-2xl shadow-black/50'
          : 'bg-transparent border-transparent py-3'
      }`}
      style={{ backfaceVisibility: 'hidden', transform: 'translateZ(0)' }}
    >
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-3 lg:gap-4">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-brand-primary to-brand-accent flex items-center justify-center text-on-color shadow-lg shadow-brand-primary/20 group-hover:scale-110 transition-transform shrink-0">
              <img src="/assets/brand/rira-fox-icon.webp" alt="" width={40} height={40} className="w-full h-full rounded-xl object-contain" />
            </div>
            <span className="text-base sm:text-lg md:text-xl font-black text-white tracking-tighter uppercase truncate">RIRA GAME HUB</span>
          </Link>
          {/* 다른 게임 허브로 바로 가기(넓은 화면). 좁은 화면은 메뉴 서랍 맨 위에 같은 목록이 있다. */}
          <div className="hidden md:block">
            <GameSwitcher />
          </div>
        </div>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-4 lg:gap-6">
          <Link to="/" className={`inline-flex h-9 items-center rounded-lg px-3 text-xs font-black uppercase tracking-widest transition-colors hover:bg-white/5 ${location.pathname === '/' ? 'text-brand-accent' : 'text-gray-400 hover:text-white'}`}>{t('HOME')}</Link>

          {isAdmin(user?.id) && (
            <Link to="/admin" className="flex h-9 items-center gap-1.5 px-3 bg-amber-500/10 text-amber-500 light:text-amber-700 rounded-lg text-xs font-black uppercase tracking-widest border border-amber-500/20 hover:bg-amber-500/20 transition">
              <ShieldCheck size={14} />
              ADMIN
            </Link>
          )}

          {/* 통합 검색 (데스크톱) */}
          <GlobalSearch />

          <div className="h-4 w-px bg-white/10" />

          {/* 다국어 전환 */}
          <button onClick={toggleLang} className="flex h-9 items-center gap-1 text-gray-400 hover:text-white transition-colors text-xs font-bold uppercase px-3 rounded-lg hover:bg-white/5">
            <Globe size={18} /> {i18n.language}
          </button>

          {/* 흰 배경 ↔ 어두운 배경 */}
          <ThemeToggle className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/5 hover:text-white" />

          {/* PWA 설치 버튼 (조건부 노출) */}
          {deferredPrompt && (
            <button onClick={handleInstallPWA} className="flex h-9 items-center gap-1 text-gray-400 hover:text-brand-primary-text transition-colors text-xs font-bold uppercase px-3 rounded-lg hover:bg-white/5">
              <Download size={18} /> App
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex h-9 items-center gap-2 bg-white/5 px-3 rounded-lg border border-white/10">
                <div className="w-6 h-6 rounded-full bg-brand-primary/20 flex items-center justify-center text-brand-primary-text">
                  <UserIcon size={14} />
                </div>
                <span className="text-xs font-black text-white uppercase tracking-wider">{user.user_metadata?.full_name || user.email?.split('@')[0]}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex h-9 items-center gap-2 px-4 bg-white/5 hover:bg-red-500/10 text-gray-400 hover:text-red-500 hover:light:text-red-700 rounded-lg border border-white/10 hover:border-red-500/20 transition text-[11px] font-black uppercase tracking-widest"
              >
                <LogOut size={14} />
                {t('LOGOUT')}
              </button>
            </div>
          ) : (
            <button
              onClick={openLoginModal}
              className="inline-flex h-9 items-center px-4 bg-brand-primary text-on-color text-[11px] font-black uppercase tracking-widest rounded-lg hover:scale-105 transition shadow-lg shadow-brand-primary/20 active:scale-95"
            >
              {t('LOGIN')}
            </button>
          )}
        </div>

        {/* Mobile Action Group */}
        <div className="flex items-center gap-2 md:hidden">
          {/* 모바일 검색 버튼 */}
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-global-search'))}
            className="p-2 text-gray-300 hover:text-white rounded-xl bg-white/5 border border-white/10 flex items-center justify-center active:scale-95"
            aria-label={t('통합 검색')}
            data-global-search-trigger
            title="통합 검색"
          >
            <Search size={18} className="text-brand-primary-text" />
          </button>

          <button
            onClick={toggleLang}
            className="p-2 text-gray-300 hover:text-white rounded-xl bg-white/5 border border-white/10 flex items-center gap-1 text-xs font-bold uppercase active:scale-95"
            aria-label={t('언어 변경')}
          >
            <Globe size={16} />
            <span className="text-xs font-black">{i18n.language?.toUpperCase()}</span>
          </button>

          <ThemeToggle className="p-2 text-gray-300 hover:text-white rounded-xl bg-white/5 border border-white/10 flex items-center justify-center active:scale-95" />

          <button
            className="p-2 text-white rounded-xl bg-white/5 border border-white/10 active:scale-95 transition-transform"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? t('메뉴 닫기') : t('메뉴 열기')}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-surface-sunken/98 backdrop-blur-2xl border-b border-white/10 p-5 sm:p-6 shadow-2xl animate-fade-in space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="flex flex-col gap-4">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                window.dispatchEvent(new CustomEvent('open-global-search'));
              }}
              className="p-3.5 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 text-white font-black text-sm uppercase tracking-widest flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <Search size={16} className="text-brand-primary-text" />
                <span>{t('통합 아카이브 검색')}</span>
              </span>
              <kbd className="px-2 py-0.5 text-xs font-mono text-brand-primary-text bg-brand-primary/20 rounded">⌘K</kbd>
            </button>

            <nav aria-label={t('게임 허브')}>
              <p className="mb-2 text-xs font-bold text-gray-400">{t('게임 허브')}</p>
              <ul className="grid grid-cols-2 gap-2">
                {ARCHIVE_DATA.games.map(game => {
                  const current = currentGameId(location.pathname) === game.id;
                  return (
                    <li key={game.id}>
                      <Link
                        to={`/gallery/${game.id}`}
                        onClick={() => setIsMobileMenuOpen(false)}
                        aria-current={current ? 'page' : undefined}
                        className={`flex min-h-11 items-center rounded-xl border px-3 text-sm font-bold ${current ? 'border-brand-primary/30 bg-brand-primary/10 text-brand-accent' : 'border-white/10 bg-white/5 text-gray-200'}`}
                      >
                        {t(game.title)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`p-3.5 rounded-2xl flex items-center justify-between font-black text-sm uppercase tracking-widest transition-colors ${
                location.pathname === '/' ? 'bg-brand-primary/10 text-brand-accent border border-brand-primary/20' : 'bg-white/5 text-white'
              }`}
            >
              <span>{t('HOME')}</span>
              <Gamepad2 size={16} className="text-brand-accent" />
            </Link>

            {isAdmin(user?.id) && (
              <Link
                to="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 light:text-amber-700 font-black text-sm uppercase tracking-widest flex items-center justify-between"
              >
                <span>ADMIN PANEL</span>
                <ShieldCheck size={16} />
              </Link>
            )}

            {deferredPrompt && (
              <button
                onClick={() => { handleInstallPWA(); setIsMobileMenuOpen(false); }}
                className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-gray-300 font-black text-sm uppercase tracking-widest flex items-center justify-between hover:text-white"
              >
                <span>{t('앱 설치 (PWA)')}</span>
                <Download size={16} className="text-brand-primary-text" />
              </button>
            )}

            <div className="h-px bg-white/10 my-1" />

            {user ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 p-3.5 bg-white/5 rounded-2xl border border-white/10">
                  <UserIcon size={18} className="text-brand-primary-text" />
                  <span className="text-white text-xs font-black truncate">{user.email}</span>
                </div>
                <button
                  onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                  className="w-full p-3.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-black text-xs uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2"
                >
                  <LogOut size={16} /> {t('LOGOUT')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setIsMobileMenuOpen(false); openLoginModal(); }}
                className="w-full p-4 bg-brand-primary text-on-color text-xs font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-brand-primary/20 active:scale-95"
              >
                {t('LOGIN')}
              </button>
            )}
          </div>
        </div>
      )}
      {/* 로그인할 때만 애니메이션 라이브러리와 모달 코드를 불러옵니다. */}
      {isLoginModalOpen && (
        <React.Suspense fallback={null}>
          <LoginModal />
        </React.Suspense>
      )}
    </nav>
  );
};

export default Navbar;
