import React, { useMemo, useState } from 'react';
import { ArrowUp, ArrowDown, Plus, Trash2, Compass } from 'lucide-react';
import type { Itinerary, ItineraryStop, Language, PageRoute } from '../types';
import { getT } from '../i18n/translations';

interface RoadmapsPageProps {
  lang: Language;
  itineraries: Itinerary[];
  onNavigate: (r: PageRoute, searchPreset?: string) => void;
}

const TOUR_TYPES = [
  'all',
  'one-day',
  'two-day',
  'three-day',
  'temple',
  'family',
  'friends',
  'bike',
  'photography',
  'beach',
];

export const RoadmapsPage: React.FC<RoadmapsPageProps> = ({ lang, itineraries, onNavigate }) => {
  const t = getT(lang);
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<number | null>(itineraries[0]?.id ?? null);
  const [customStops, setCustomStops] = useState<Record<number, ItineraryStop[]>>({});
  const [newStopName, setNewStopName] = useState('');
  const [newStopDuration, setNewStopDuration] = useState('1 hr');

  const filtered = useMemo(
    () => (filter === 'all' ? itineraries : itineraries.filter((i) => i.tourType === filter)),
    [itineraries, filter],
  );

  const selected = filtered.find((i) => i.id === selectedId) ?? filtered[0] ?? null;

  const stops: ItineraryStop[] = useMemo(() => {
    if (!selected) return [];
    if (customStops[selected.id]) return customStops[selected.id];
    try {
      return JSON.parse(selected.stopsJson) as ItineraryStop[];
    } catch {
      return [];
    }
  }, [selected, customStops]);

  const updateStops = (next: ItineraryStop[]) => {
    if (!selected) return;
    setCustomStops((prev) => ({
      ...prev,
      [selected.id]: next.map((s, idx) => ({ ...s, order: idx + 1 })),
    }));
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= stops.length) return;
    const copy = [...stops];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updateStops(copy);
  };

  const addStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newStopName.trim()) return;
    updateStops([
      ...stops,
      {
        order: stops.length + 1,
        placeName: newStopName.trim(),
        durationNote: newStopDuration.trim() || 'Flexible',
        note: 'Custom stop',
      },
    ]);
    setNewStopName('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DEE6E1]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Travel Roadmaps & Itineraries' : 'యాత్రా మార్గాలు & ప్రణాళికలు'}
          </h1>
          <p className="mt-2 text-sm text-[#526259] max-w-2xl">
            {lang === 'en'
              ? 'Sample stop-by-stop routes. Reorder, add, or remove stops to customize your own trip plan.'
              : 'నమూనా యాత్రా మార్గాలను మీ సౌకర్యానికి అనుగుణంగా మార్చుకోండి.'}
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] rounded-lg">
          <button
            type="button"
            onClick={() => onNavigate('places')}
            className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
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
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-white text-[#153B2E] shadow-xs cursor-pointer"
          >
            {t.nav.roadmaps}
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="mt-6 flex flex-wrap gap-1.5">
        {TOUR_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setFilter(type)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer border transition-colors ${
              filter === type
                ? 'bg-[#153B2E] text-white border-[#153B2E]'
                : 'bg-white text-[#526259] border-[#DEE6E1] hover:border-[#153B2E]/40'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-[#526259]">{t.common.noResults}</p>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Itinerary list */}
          <div className="lg:col-span-5 space-y-3">
            {filtered.map((it) => {
              const active = selected?.id === it.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setSelectedId(it.id)}
                  className={`w-full text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F2F6F4] border-[#153B2E]'
                      : 'bg-white border-[#DEE6E1] hover:border-[#153B2E]/40'
                  }`}
                >
                  <div className="text-xs text-[#526259]">
                    {it.districtFocus} · {it.durationLabel} · Demo
                  </div>
                  <h2 className="mt-1 font-display text-lg font-semibold text-[#153B2E]">
                    {lang === 'en' ? it.titleEn : it.titleTe}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#526259] leading-relaxed">
                    {lang === 'en' ? it.summaryEn : it.summaryTe}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Stop Customizer */}
          {selected && (
            <div className="lg:col-span-7 bg-white border border-[#DEE6E1] rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#DEE6E1]">
                <div>
                  <div className="text-xs text-[#8E691E] font-medium">
                    {selected.districtFocus} · {selected.durationLabel}
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#153B2E]">
                    {lang === 'en' ? selected.titleEn : selected.titleTe}
                  </h2>
                  <p className="mt-1 text-xs text-[#526259]">{selected.distanceNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('map', `${selected.districtFocus}, Andhra Pradesh`)}
                  className="px-4 py-2 rounded-md bg-[#0F5C7E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Plan on Map</span>
                </button>
              </div>

              <ol className="mt-6 divide-y divide-[#DEE6E1]">
                {stops.map((s, idx) => (
                  <li key={`${s.placeName}-${idx}`} className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#153B2E] text-white text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#17211C]">{s.placeName}</div>
                        <div className="text-xs text-[#526259] mt-0.5">
                          {s.durationNote} · {s.note}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => move(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move stop up"
                        className="p-1.5 rounded hover:bg-[#F2F6F4] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(idx, 1)}
                        disabled={idx === stops.length - 1}
                        aria-label="Move stop down"
                        className="p-1.5 rounded hover:bg-[#F2F6F4] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStops(stops.filter((_, i) => i !== idx))}
                        aria-label="Remove stop"
                        className="p-1.5 rounded hover:bg-red-50 text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>

              <form onSubmit={addStop} className="mt-6 pt-5 border-t border-[#DEE6E1] flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newStopName}
                  onChange={(e) => setNewStopName(e.target.value)}
                  placeholder="Add your own stop..."
                  className="flex-1 px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
                />
                <input
                  type="text"
                  value={newStopDuration}
                  onChange={(e) => setNewStopDuration(e.target.value)}
                  placeholder="Duration"
                  className="sm:w-28 px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#153B2E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Stop</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
