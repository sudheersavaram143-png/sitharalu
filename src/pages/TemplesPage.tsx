import React, { useMemo, useState } from 'react';
import { Search, Compass, Clock, X } from 'lucide-react';
import type { Language, PageRoute, Temple } from '../types';
import { DISTRICTS, getT } from '../i18n/translations';
import { MediaFrame } from '../components/MediaFrame';
import { NearbyIntelligence } from '../components/NearbyIntelligence';

interface TemplesPageProps {
  lang: Language;
  temples: Temple[];
  onNavigate: (r: PageRoute, searchPreset?: string) => void;
}

export const TemplesPage: React.FC<TemplesPageProps> = ({ lang, temples, onNavigate }) => {
  const t = getT(lang);
  const [district, setDistrict] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Temple | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return temples.filter((tp) => {
      if (district !== 'all' && tp.district !== district) return false;
      if (q) {
        return (
          tp.nameEn.toLowerCase().includes(q) ||
          tp.nameTe.toLowerCase().includes(q) ||
          tp.deityEn.toLowerCase().includes(q) ||
          tp.village.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [temples, district, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#DEE6E1]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
          {lang === 'en' ? 'Famous Temples of Godavari' : 'గోదావరి ప్రసిద్ధ దేవాలయాలు'}
        </h1>
        <p className="mt-2 text-sm text-[#526259] max-w-2xl">
          {lang === 'en'
            ? 'Timings, addresses, and festival schedules are only shown as verified once confirmed by administrators.'
            : 'ఆలయ సమయాలు, చిరునామాలు మరియు ఉత్సవాల తేదీలు అడ్మిన్ ధృవీకరణ తర్వాత మాత్రమే అధికారికంగా చూపబడతాయి.'}
        </p>
      </div>

      <div className="mt-8 flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#526259] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#DEE6E1] rounded-md"
          />
        </div>
        <div className="flex flex-wrap gap-1 p-1 bg-[#F2F6F4] rounded-lg">
          {DISTRICTS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => setDistrict(d.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                district === d.key ? 'bg-white text-[#153B2E] shadow-xs' : 'text-[#526259] hover:text-[#153B2E]'
              }`}
            >
              {lang === 'en' ? d.en : d.te}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-[#526259]">{t.common.noResults}</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((tp) => (
            <article
              key={tp.id}
              onClick={() => setSelected(tp)}
              className="group cursor-pointer border border-[#DEE6E1] rounded-xl overflow-hidden bg-white flex flex-col hover:border-[#B58932] transition-colors"
            >
              <MediaFrame src={tp.imageUrl} alt={lang === 'en' ? tp.nameEn : tp.nameTe} />
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#526259]">
                  {tp.district} · {tp.isVerified ? t.home.verifiedLabel : 'Demo Entry'}
                </div>
                <h2 className="mt-1.5 font-display text-xl font-semibold text-[#17211C] group-hover:text-[#153B2E]">
                  {lang === 'en' ? tp.nameEn : tp.nameTe}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#8E691E]">
                  {lang === 'en' ? tp.deityEn : tp.deityTe}
                </p>
                <p className="mt-2.5 text-sm text-[#526259] line-clamp-2 flex-1">
                  {lang === 'en' ? tp.significanceEn : tp.significanceTe}
                </p>
                <div className="mt-4 pt-3 border-t border-[#DEE6E1] text-xs text-[#526259] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-[#B58932]" />
                  <span className="truncate">{tp.timingsNote}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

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
                alt={lang === 'en' ? selected.nameEn : selected.nameTe}
                aspectClass="aspect-[16/9]"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <div className="text-xs text-[#526259]">
                {selected.district} · {selected.village} · {selected.isVerified ? t.home.verifiedLabel : t.home.demoBadge}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#153B2E]">
                {lang === 'en' ? selected.nameEn : selected.nameTe}
              </h2>
              <p className="text-sm font-medium text-[#8E691E]">
                {lang === 'en' ? selected.deityEn : selected.deityTe}
              </p>
              <p className="text-sm text-[#17211C] leading-relaxed">
                {lang === 'en' ? selected.historyEn : selected.historyTe}
              </p>
              <dl className="pt-4 border-t border-[#DEE6E1] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-[#526259]">Timings</dt>
                  <dd className="mt-0.5 text-[#17211C]">{selected.timingsNote}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#526259]">Festivals</dt>
                  <dd className="mt-0.5 text-[#17211C]">{selected.festivals || 'Verify locally'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-[#526259]">Visitor Information</dt>
                  <dd className="mt-0.5 text-[#17211C]">{selected.visitorInfo || 'Confirm official rules on arrival.'}</dd>
                </div>
              </dl>
              <NearbyIntelligence
                lat={selected.lat}
                lng={selected.lng}
                district={selected.district}
                excludeName={selected.nameEn}
                lang={lang}
              />
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const q = `${selected.nameEn}, ${selected.district}, Andhra Pradesh`;
                    setSelected(null);
                    onNavigate('map', q);
                  }}
                  className="px-5 py-2.5 rounded-md bg-[#0F5C7E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  <span>{t.home.openMap}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2.5 rounded-md border border-[#DEE6E1] text-sm font-medium cursor-pointer"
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
