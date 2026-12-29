import React, { useState } from 'react';
import type { GodavariEvent, Language, PageRoute } from '../types';
import { getT } from '../i18n/translations';
import { MediaFrame } from '../components/MediaFrame';

interface EventsPageProps {
  lang: Language;
  events: GodavariEvent[];
  onNavigate: (r: PageRoute) => void;
}

export const EventsPage: React.FC<EventsPageProps> = ({ lang, events, onNavigate }) => {
  const t = getT(lang);
  const [type, setType] = useState('all');

  const filtered = events.filter((e) => type === 'all' || e.eventType === type);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#DEE6E1]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Events & Tourism Updates' : 'వేడుకలు & పర్యాటక అప్‌డేట్‌లు'}
          </h1>
          <p className="mt-2 text-sm text-[#526259]">{t.common.demoNotice}</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] rounded-lg">
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
          >
            {t.nav.gallery}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('stories')}
            className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
          >
            {t.nav.stories}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-white text-[#153B2E] shadow-xs cursor-pointer"
          >
            {t.nav.events}
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {['all', 'sankranti', 'festival', 'cultural', 'tourism', 'photography'].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setType(k)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize border cursor-pointer ${
              type === k
                ? 'bg-[#153B2E] text-white border-[#153B2E]'
                : 'bg-white text-[#526259] border-[#DEE6E1]'
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((ev) => (
          <article key={ev.id} className="border border-[#DEE6E1] rounded-xl overflow-hidden bg-white flex flex-col">
            <MediaFrame src={ev.imageUrl} alt={lang === 'en' ? ev.titleEn : ev.titleTe} />
            <div className="p-5 flex-1 flex flex-col">
              <div className="text-xs text-[#8E691E] font-medium capitalize">
                {ev.isUpcoming ? 'Upcoming' : 'Past'} · {ev.eventType} · {ev.district}
              </div>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-[#17211C]">
                {lang === 'en' ? ev.titleEn : ev.titleTe}
              </h2>
              <p className="mt-2 text-sm text-[#526259] leading-relaxed flex-1">
                {lang === 'en' ? ev.descriptionEn : ev.descriptionTe}
              </p>
              <dl className="mt-4 pt-3 border-t border-[#DEE6E1] text-xs text-[#526259] space-y-1">
                <div>
                  <span className="font-semibold text-[#17211C]">Schedule: </span>
                  {ev.dateNote}
                </div>
                <div>
                  <span className="font-semibold text-[#17211C]">Place: </span>
                  {ev.place}
                </div>
                <div>
                  <span className="font-semibold text-[#17211C]">Organizer: </span>
                  {ev.organizerNote}
                </div>
              </dl>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
