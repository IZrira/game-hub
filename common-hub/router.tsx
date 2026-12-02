import React, { Suspense, useEffect, useState } from 'react';
import { createBrowserRouter, Navigate, Outlet, ScrollRestoration, useLocation, useNavigate, useParams } from 'react-router';
import { getPublishedGuide, getPublishedGuides } from './data/guideSummaries';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';
import i18n, { getGameLanguageScope, loadGameLanguageResources, SupportedLanguage } from './i18n';
import { useTranslation } from 'react-i18next';
import { getRouteTranslationPacks } from './utils/routeTranslations';
import { galleryMenuFromSlug, legacyGalleryMenuRedirect } from './utils/galleryMenu';
import InitialPrerenderFallback from './components/InitialPrerenderFallback';
import Home, { isHomeReady } from './pages/homeRuntime';
import { guidePathSlug, guideSlugFromParam } from './utils/guideSlug';

// 1. 페이지 지연 로딩 (Lazy Loading)
const GalleryHSR = React.lazy(() => import('../hsr-hub/pages/Gallery'));
const GalleryWW = React.lazy(() => import('../ww-hub/pages/Gallery'));
const GalleryNTE = React.lazy(() => import('../nte-hub/pages/Gallery'));
const GalleryAniimo = React.lazy(() => import('../aniimo-hub/pages/Gallery'));
const HubAniimo = React.lazy(() => import('../aniimo-hub/pages/Hub'));
const LocationsAniimo = React.lazy(() => import('../aniimo-hub/pages/Locations'));
const HubGF2 = React.lazy(() => import('../gf2-hub/pages/Hub'));
const DollsGF2 = React.lazy(() => import('../gf2-hub/pages/Dolls'));
const DollDetailGF2 = React.lazy(() => import('../gf2-hub/pages/DollDetail'));
const HubAzur = React.lazy(() => import('../azur-hub/pages/Hub'));
const CharactersAzur = React.lazy(() => import('../azur-hub/pages/Characters'));
const CharacterDetailAzur = React.lazy(() => import('../azur-hub/pages/CharacterDetail'));
const KiboAzur = React.lazy(() => import('../azur-hub/pages/Kibo'));
const KiboDetailAzur = React.lazy(() => import('../azur-hub/pages/KiboDetail'));
const ElementsAzur = React.lazy(() => import('../azur-hub/pages/Elements'));
const GenesAzur = React.lazy(() => import('../azur-hub/pages/Genes'));
const Detail = React.lazy(() => import('./pages/Detail'));
const CharacterDetailHSR = React.lazy(() => import('../hsr-hub/pages/CharacterDetail'));
const CharacterDetailWW = React.lazy(() => import('../ww-hub/pages/CharacterDetail'));
const CharacterDetailNTE = React.lazy(() => import('../nte-hub/pages/CharacterDetail'));
const CharacterDetailAniimo = React.lazy(() => import('../aniimo-hub/pages/CharacterDetail'));
const LocationDetailAniimo = React.lazy(() => import('../aniimo-hub/pages/LocationDetail'));
const TypeChartAniimo = React.lazy(() => import('../aniimo-hub/pages/TypeChart'));
const PersonalityGuideAniimo = React.lazy(() => import('../aniimo-hub/pages/PersonalityGuide'));
const PartyBuilderAniimo = React.lazy(() => import('../aniimo-hub/pages/PartyBuilder'));
const LightConeDetail = React.lazy(() => import('../hsr-hub/pages/LightConeDetail'));
const RelicDetail = React.lazy(() => import('../hsr-hub/pages/RelicDetail'));
const OrnamentDetail = React.lazy(() => import('../hsr-hub/pages/OrnamentDetail'));
const HSRTierList = React.lazy(() => import('../hsr-hub/pages/TierList'));
const HSRPartyRecommendations = React.lazy(() => import('../hsr-hub/pages/PartyRecommendations'));
const WWTierList = React.lazy(() => import('../ww-hub/pages/TierList'));
const NTETierList = React.lazy(() => import('../nte-hub/pages/TierList'));
const WWPartyRecommendations = React.lazy(() => import('../ww-hub/pages/PartyRecommendations'));
const NTEPartyRecommendations = React.lazy(() => import('../nte-hub/pages/PartyRecommendations'));
const WuwaWeaponDetail = React.lazy(() => import('../ww-hub/pages/WuwaWeaponDetail'));
const NTEArcDetail = React.lazy(() => import('../nte-hub/pages/NTEArcDetail'));
const Terminology = React.lazy(() => import('../hsr-hub/pages/Terminology'));
const CharacterGuideDetailHSR = React.lazy(() => import('../hsr-hub/pages/CharacterGuideDetail'));
const CharacterGuideDetailNTE = React.lazy(() => import('../nte-hub/pages/CharacterGuideDetail'));
const CharacterGuideDetailWW = React.lazy(() => import('../ww-hub/pages/WuwaCharacterGuideDetail'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const WuwaEchoDetail = React.lazy(() => import('../ww-hub/pages/WuwaEchoDetail'));
const ItemDetailDispatcher = React.lazy(() => import('./pages/ItemDetail'));
const NotFound = React.lazy(() => import('./pages/NotFound'));
const SearchPage = React.lazy(() => import('./pages/Search'));

// 새로 추가된 정책 및 블로그 페이지
const AboutUs = React.lazy(() => import('./pages/AboutUs'));
const PrivacyPolicy = React.lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = React.lazy(() => import('./pages/TermsOfService'));
const ContactUs = React.lazy(() => import('./pages/ContactUs'));
const BlogList = React.lazy(() => import('./pages/BlogList'));
const BlogPost = React.lazy(() => import('./pages/BlogPost'));
const GuideList = React.lazy(() => import('./pages/GuideList'));
const GuideArticle = React.lazy(() => import('./pages/GuideArticle'));
const Notices = React.lazy(() => import('./pages/Notices'));
const NoticeDetail = React.lazy(() => import('./pages/NoticeDetail'));

// Game Specific Page Dispatchers
const TierListDispatcher = () => {
  const { gameId } = useParams<{ gameId: string }>();
  if (gameId === 'ww') return <WWTierList />;
  if (gameId === 'nte') return <NTETierList />;
  return <HSRTierList />;
};

const PartyDispatcher = () => {
  const { gameId } = useParams<{ gameId: string }>();
  if (gameId === 'ww') return <WWPartyRecommendations />;
  if (gameId === 'nte') return <NTEPartyRecommendations />;
  return <HSRPartyRecommendations />;
};

const GalleryDispatcher = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const location = useLocation();
  // 옛 ?menu= 주소는 이름이 드러나는 경로 주소로 옮긴다(서버는 같은 규칙으로 301을 준다).
  const legacy = legacyGalleryMenuRedirect(gameId, location.search);
  if (legacy) return <Navigate to={legacy + location.hash} replace />;
  if (gameId === 'ww') return <GalleryWW />;
  if (gameId === 'nte') return <GalleryNTE />;
  if (gameId === 'aniimo') return <HubAniimo />;
  if (gameId === 'gf2') return <HubGF2 />;
  if (gameId === 'azur') return <HubAzur />;
  return <GalleryHSR />;
};

/** /gallery/hsr/lightcones 같은 허브 메뉴 경로. 모르는 조각은 404다. */
const GalleryMenuDispatcher = () => {
  const { gameId, menuSlug } = useParams<{ gameId: string; menuSlug: string }>();
  if (!galleryMenuFromSlug(gameId, menuSlug)) return <NotFound />;
  if (gameId === 'ww') return <GalleryWW />;
  if (gameId === 'nte') return <GalleryNTE />;
  return <GalleryHSR />;
};

const CharacterDetailDispatcher = () => {
  const { gameId } = useParams<{ gameId: string }>();
  if (gameId === 'ww') return <CharacterDetailWW />;
  if (gameId === 'nte') return <CharacterDetailNTE />;
  if (gameId === 'aniimo') return <CharacterDetailAniimo />;
  if (gameId === 'gf2') return <DollDetailGF2 />;
  if (gameId === 'azur') return <CharacterDetailAzur />;
  return <CharacterDetailHSR />;
};


const CharacterGuideDispatcher = () => {
  const { gameId, charName } = useParams<{ gameId: string; charName: string }>();
  if (gameId === 'ww') return <CharacterGuideDetailWW />;
  if (gameId === 'nte') {
    const guide = getPublishedGuides('nte').find(article => article.characterId === charName);
    return <Navigate to={guide ? `/gallery/nte/guides/${guidePathSlug('nte', guide.slug)}` : '/gallery/nte/guides'} replace />;
  }
  return <CharacterGuideDetailHSR />;
};

const GuideArticleDispatcher = () => {
  const { gameId = '', slug: slugParam = '' } = useParams<{ gameId: string; slug: string }>();
  const slug = guideSlugFromParam(gameId, slugParam);
  if (gameId === 'nte' && getPublishedGuide(gameId, slug)?.notionPageId) return <CharacterGuideDetailNTE key={slug} />;
  return <GuideArticle />;
};

// 로딩 화면 폴백. 처음 연 페이지는 서버가 보낸 본문을 그대로 보여 주어 빈 로딩 화면이 되지 않게 한다.
const PageFallback = () => <InitialPrerenderFallback>
  <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
    <Loader2 size={40} className="text-white animate-spin" />
    <span className="text-sm font-bold text-gray-400">불러오는 중입니다</span>
  </div>
</InitialPrerenderFallback>;

const RouteLanguageGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  useTranslation();
  const language = (i18n.language || 'ko') as SupportedLanguage;
  const scope = getGameLanguageScope(location.pathname);
  const resourceKey = `${language}:${scope}:${scope ? getRouteTranslationPacks(scope, location.pathname, location.search).join(',') : ''}`;
  const [readyKey, setReadyKey] = useState(() => location.pathname === '/' && isHomeReady() ? resourceKey : '');

  useEffect(() => {
    let isActive = true;
    void loadGameLanguageResources(language, scope, location.pathname, location.search)
      .catch((error) => {
        console.error('Failed to load route translations:', error);
      })
      .finally(() => {
        if (isActive) setReadyKey(resourceKey);
      });

    return () => {
      isActive = false;
    };
  }, [resourceKey]);

  return readyKey === resourceKey ? <>{children}</> : <PageFallback />;
};

/**
 * 앱 안 링크가 옛 한글 항목 주소(/gallery/nte/character/엘림)를 가리켜도 주소창은 새 주소(…/ellim)로 바꾼다.
 * 서버는 같은 표로 301을 준다. 표는 한글 주소일 때만 따로 받아 첫 화면 용량을 늘리지 않는다.
 */
const LegacyEntityAddress = () => {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    let decoded = location.pathname;
    try { decoded = decodeURIComponent(location.pathname); } catch { return; }
    if (!decoded.startsWith('/gallery/') || !/[ㄱ-힝]/.test(decoded)) return;
    let active = true;
    void import('./utils/entitySlug').then(({ modernEntityPath }) => {
      const next = modernEntityPath(location.pathname);
      if (active && next) navigate(next + location.search + location.hash, { replace: true });
    });
    return () => { active = false; };
  }, [location.pathname, location.search, location.hash, navigate]);
  return null;
};

// 2. 공통 레이아웃 래퍼 컴포넌트
const RootLayout = () => {
  return (
    <ErrorBoundary>
      {/* 💡 React Router v7 최신 기능: 페이지 이동 시 스크롤을 자동으로 맨 위로 올려줍니다.
          getKey를 pathname으로 설정하여 검색 파라미터(?search=)만 바뀔 때는 스크롤이 튀지 않도록 고정합니다. */}
      <ScrollRestoration 
        getKey={(location) => {
          return location.pathname;
        }} 
      />
      <LegacyEntityAddress />
      <Layout>
        <RouteLanguageGate>
          <Suspense fallback={<PageFallback />}>
            <Outlet /> {/* 자식 라우트들이 이 자리에 렌더링됩니다 */}
          </Suspense>
        </RouteLanguageGate>
      </Layout>
    </ErrorBoundary>
  );
};

// 3. 객체 배열 형태의 라우트 매핑 (Config-based)
export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    // 자식 라우트들을 배열로 깔끔하게 관리합니다.
    children: [
      { index: true, element: <Home /> }, // 최상위 경로 (/)
      { path: "search", element: <SearchPage /> },
      { path: "gallery/:gameId", element: <GalleryDispatcher /> },
      { path: "gallery/:gameId/:menuSlug", element: <GalleryMenuDispatcher /> },
      { path: "gallery/:gameId/post/:postId", element: <Detail /> },
      { path: "gallery/:gameId/character/:charName", element: <CharacterDetailDispatcher /> },
      { path: "gallery/aniimo/location/:locationSlug", element: <LocationDetailAniimo /> },
      { path: "gallery/aniimo/characters", element: <GalleryAniimo /> },
      { path: "gallery/aniimo/locations", element: <LocationsAniimo /> },
      { path: "gallery/aniimo/type-chart", element: <TypeChartAniimo /> },
      { path: "gallery/aniimo/personality", element: <PersonalityGuideAniimo /> },
      { path: "gallery/aniimo/party-builder", element: <PartyBuilderAniimo /> },
      { path: "gallery/gf2/dolls", element: <DollsGF2 /> },
      { path: "gallery/azur/characters", element: <CharactersAzur /> },
      { path: "gallery/azur/kibo", element: <KiboAzur /> },
      { path: "gallery/azur/kibo/:kiboNo", element: <KiboDetailAzur /> },
      { path: "gallery/azur/elements", element: <ElementsAzur /> },
      { path: "gallery/azur/genes", element: <GenesAzur /> },
      { path: "gallery/:gameId/lightcone/:lcName", element: <LightConeDetail /> },
      { path: "gallery/:gameId/relic/:relicName", element: <RelicDetail /> },
      { path: "gallery/:gameId/ornament/:ornamentName", element: <OrnamentDetail /> },
      { path: "gallery/ww/weapon/:lcName", element: <WuwaWeaponDetail /> },
      { path: "gallery/nte/weapon/:lcName", element: <NTEArcDetail /> },
      { path: "gallery/nte/arc/:lcName", element: <NTEArcDetail /> },
      { path: "gallery/:gameId/echo/:echoName", element: <WuwaEchoDetail /> },
      { path: "gallery/:gameId/item/:itemName", element: <ItemDetailDispatcher /> },
      { path: "gallery/:gameId/tierlist", element: <TierListDispatcher /> },
      { path: "gallery/:gameId/parties", element: <PartyDispatcher /> },
      { path: "gallery/:gameId/terminology", element: <Terminology /> },
      { path: "gallery/:gameId/guides", element: <GuideList /> },
      { path: "gallery/:gameId/guides/:slug", element: <GuideArticleDispatcher /> },
      { path: "gallery/:gameId/character/:charName/guide", element: <CharacterGuideDispatcher /> },
      { path: "admin", element: <AdminDashboard /> },
      
      // 애드센스 승인 대비 정책 및 정보성 라우트
      { path: "about", element: <AboutUs /> },
      { path: "privacy", element: <PrivacyPolicy /> },
      { path: "tos", element: <TermsOfService /> },
      { path: "contact", element: <ContactUs /> },
      { path: "blog", element: <BlogList /> },
      { path: "blog/:id", element: <BlogPost /> },
      { path: "notices", element: <Notices /> },
      { path: "notices/:id", element: <NoticeDetail /> },
      
      // 404 Not Found 처리 (존재하지 않는 페이지 접근 시)
      { path: "*", element: <NotFound /> }
    ],
  },
]);
