import React from 'react';
import {  } from 'lucide-react';
import { Link } from 'react-router';
import SEO from '../../common-hub/components/SEO';
import { aniimoLocationsDescription, aniimoLocationsTitle } from '../../common-hub/utils/pageSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import { AniimoMobileNav } from '../components/AniimoNavigation';
import aniimoData from '../data/aniimo-summary.json';
import type { AniimoEntry } from '../types';
import { getAniimoLocationPath, getAniimoLocationGroups } from '../utils/location';

const entries = aniimoData as unknown as AniimoEntry[];
const habitats = getAniimoLocationGroups(entries);

const LocationsAniimo: React.FC = () => (
  <div className="min-h-[100dvh] bg-surface-sunken text-white">
    <SEO
      title={aniimoLocationsTitle(habitats.length)}
      description={aniimoLocationsDescription({ habitats: habitats.filter(item => !item.regionId).length, waveLocations: habitats.filter(item => item.regionId).length })}
      url="/gallery/aniimo/locations"
      gameCategory="애니모"
      breadcrumbData={[
        { name: '홈', url: '/' },
        { name: '애니모', url: '/gallery/aniimo' },
        { name: '서식지 도감', url: '/gallery/aniimo/locations' }
      ]}
    />
    <PageHeader gameId="aniimo" category="허브" categoryUrl="/gallery/aniimo" title="서식지 도감" />
    <AniimoMobileNav />
    <main className="mx-auto grid max-w-[1500px] gap-8 px-4 pb-24 pt-6 sm:px-6 ">
      <div className="min-w-0 space-y-8">
        <section className="max-w-4xl">
          <h1 className="text-3xl font-black">공식 서식지 도감</h1>
          <p className="mt-3 text-sm leading-7 text-gray-300">
            서식지를 선택하면 해당 지역에서 확인되는 애니모와 형태를 볼 수 있습니다. 웨이브 군도는 기존 서식지와 구분해 표시합니다.
          </p>
        </section>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {habitats.map(habitat => {
            return (
              <Link
                key={getAniimoLocationPath(habitat.name, habitat.regionId)}
                to={getAniimoLocationPath(habitat.name, habitat.regionId)}
                className="group rounded-2xl border border-white/10 bg-brand-dark p-5 hover:border-violet-400/40"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-black group-hover:text-violet-300">{habitat.name}</h2>
                  <span className="text-xs font-bold text-gray-500">{habitat.count}종</span>
                </div>
                {habitat.regionName && <p className="mt-2 text-xs text-cyan-300">{habitat.regionName}</p>}
              </Link>
            );
          })}
        </section>
      </div>
    </main>
  </div>
);

export default LocationsAniimo;
