import React, { useMemo, useState } from 'react';
import { Search, MapPin, X, Compass } from 'lucide-react';
import type { Language, PageRoute, Place } from '../types';
import { DISTRICTS, getT } from '../i18n/translations';
import { MediaFrame } from '../components/MediaFrame';
import { NearbyIntelligence } from '../components/NearbyIntelligence';

interface PlacesPageProps {
  lang: Language;
  places: Place[];
  onNavigate: (r: PageRoute, searchPreset?: string) => void;
}

const PLACE_CATEGORIES = ['all', 'backwaters', 'bridges', 'villages', 'islands', 'beaches', 'heritage'];

export const PlacesPage: React.FC<PlacesPageProps> = ({ lang, places, onNavigate }) => {
  const t = getT(lang);
  const [district, setDistrict] = useState('all');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Place | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places.filter((p) => {
      if (district !== 'all' && p.district !== district) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (q) {
        return (
          p.titleEn.toLowerCase().includes(q) ||
          p.titleTe.toLowerCase().includes(q) ||
          p.village.toLowerCase().includes(q) ||
          p.descriptionEn.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [places, district, category, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DEE6E1]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Explore Godavari Places' : 'గోదావరి పర్యాటక ప్రదేశాలు'}
          </h1>
          <p className="mt-2 text-sm text-[#526259] max-w-2xl">{t.common.demoNotice}</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] rounded-lg">
          <button
            type="button"
            onClick={() => onNavigate('places')}
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-white text-[#153B2E] shadow-xs cursor-pointer"
          >
            {t.nav.places}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('food')}
            className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
          >
            {t.nav.food}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('roadmaps')}
            className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
          >
            {t.nav.roadmaps}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('knowledge')}
            className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
          >
            {t.nav.knowledge}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('experiences')}
            className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
          >
            {t.nav.experiences}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#526259] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#DEE6E1] rounded-md focus:outline-none focus:border-[#0F5C7E]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] rounded-lg">
            {DISTRICTS.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setDistrict(d.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  district === d.key ? 'bg-white text-[#153B2E] shadow-xs' : 'text-[#526259] hover:text-[#153B2E]'
                }`}
              >
                {lang === 'en' ? d.en : d.te}
              </button>
            ))}
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-xs font-medium bg-white border border-[#DEE6E1] rounded-md text-[#17211C] capitalize cursor-pointer"
          >
            {PLACE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? t.common.all : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-[#526259]">{t.common.noResults}</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((p) => (
            <article
              key={p.id}
              onClick={() => setSelected(p)}
              className="group cursor-pointer flex flex-col border border-[#DEE6E1] rounded-xl overflow-hidden bg-white hover:border-[#0F5C7E]/50 transition-colors"
            >
              <MediaFrame src={p.imageUrl} alt={lang === 'en' ? p.titleEn : p.titleTe} />
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#526259] flex items-center gap-1.5">
                  <span>{p.district}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{p.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className={p.isVerified ? 'text-[#153B2E] font-medium' : 'text-[#8E691E]'}>
                    {p.isVerified ? t.home.verifiedLabel : 'Demo'}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold text-[#17211C] group-hover:text-[#0F5C7E] transition-colors">
                  {lang === 'en' ? p.titleEn : p.titleTe}
                </h2>
                <p className="mt-2 text-sm text-[#526259] leading-relaxed line-clamp-2 flex-1">
                  {lang === 'en' ? p.descriptionEn : p.descriptionTe}
                </p>
                <div className="mt-4 pt-3 border-t border-[#DEE6E1] flex items-center justify-between text-xs">
                  <span className="text-[#526259] inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-[#0F5C7E]" />
                    <span className="truncate">{p.village}</span>
                  </span>
                  <span className="text-[#0F5C7E] font-semibold whitespace-nowrap ml-2">
                    {lang === 'en' ? 'Details' : 'వివరాలు'}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white max-w-2xl w-full rounded-2xl overflow-hidden shadow-2xl border border-[#DEE6E1] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <MediaFrame
                src={selected.imageUrl}
                alt={lang === 'en' ? selected.titleEn : selected.titleTe}
                aspectClass="aspect-[16/9]"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 sm:p-8">
              <div className="text-xs text-[#526259]">
                {selected.district} · {selected.village} · {selected.isVerified ? t.home.verifiedLabel : t.home.demoBadge}
              </div>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#153B2E]">
                {lang === 'en' ? selected.titleEn : selected.titleTe}
              </h2>
              <p className="mt-4 text-sm text-[#17211C] leading-relaxed">
                {lang === 'en' ? selected.descriptionEn : selected.descriptionTe}
              </p>

              <dl className="mt-6 pt-4 border-t border-[#DEE6E1] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-[#526259] mb-1">
                    {lang === 'en' ? 'Facilities' : 'సౌకర్యాలు'}
                  </dt>
                  <dd className="text-[#17211C]">{selected.facilities || 'Verify locally on arrival.'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#526259] mb-1">
                    {lang === 'en' ? 'Travel Tips' : 'ప్రయాణ సూచనలు'}
                  </dt>
                  <dd className="text-[#17211C]">{selected.travelTips || 'Plan early morning or sunset visits.'}</dd>
                </div>
              </dl>

              <NearbyIntelligence
                lat={selected.lat}
                lng={selected.lng}
                district={selected.district}
                excludeName={selected.titleEn}
                lang={lang}
              />

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const q = `${selected.titleEn}, ${selected.district}, Andhra Pradesh`;
                    setSelected(null);
                    onNavigate('map', q);
                  }}
                  className="px-5 py-2.5 rounded-md bg-[#0F5C7E] text-white text-sm font-semibold hover:bg-[#1979A3] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  <span>{t.home.openMap}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2.5 rounded-md border border-[#DEE6E1] text-sm font-medium text-[#17211C] hover:bg-[#F2F6F4] cursor-pointer"
                >
                  {t.common.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
