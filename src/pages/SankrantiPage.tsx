import React, { useState } from 'react';
import { Camera } from 'lucide-react';
import type { GodavariEvent, Language, PageRoute } from '../types';
import { getT } from '../i18n/translations';
import { MediaFrame } from '../components/MediaFrame';

const SANKRANTI_IMG = '/src/assets/images/sankranti_muggu_festival_1798562096291.jpg';
const VILLAGE_IMG = '/src/assets/images/konaseema_village_paddy_1798562095283.jpg';

interface SankrantiPageProps {
  lang: Language;
  events: GodavariEvent[];
  onNavigate: (r: PageRoute) => void;
}

export const SankrantiPage: React.FC<SankrantiPageProps> = ({ lang, events, onNavigate }) => {
  const t = getT(lang);
  const [day, setDay] = useState<'all' | 'Bhogi' | 'Sankranti' | 'Kanuma'>('all');

  const sankrantiEvents = events.filter(
    (e) => e.eventType === 'sankranti' && (day === 'all' || e.sankrantiDay === day),
  );

  const traditions = [
    {
      title: lang === 'en' ? 'Muggu Competitions' : 'ముగ్గుల పోటీలు',
      body:
        lang === 'en'
          ? 'Village streets awaken at dawn with intricate rice-flour patterns adorned with gobbemmalu and fresh marigold petals.'
          : 'తెల్లవారుజామున ఇళ్ల ముంగిట బియ్యప్పిండి ముగ్గులు, గొబ్బెమ్మలు మరియు బంతిపూలతో శోభాయమానంగా కనిపిస్తాయి.',
    },
    {
      title: lang === 'en' ? 'Haridasu & Gangireddu' : 'హరిదాసు & గంగిరెద్దులు',
      body:
        lang === 'en'
          ? 'Devotional morning chants paired with brass bowls and decorated Gangireddu bulls walking from house to house.'
          : 'ఇంటింటికీ విచ్చేసే హరిదాసు కీర్తనలు, రంగురంగుల వస్త్రాలతో అలంకరించిన గంగిరెద్దుల సందడి.',
    },
    {
      title: lang === 'en' ? 'Prabhalu Teertham' : 'ప్రభల తీర్థం',
      body:
        lang === 'en'
          ? 'Towering handcrafted bamboo and silk structures carried across emerald paddy canals during Kanuma celebrations.'
          : 'కనుమ రోజున పచ్చని పొలాల మధ్య సాగే సంప్రదాయ ప్రభల తీర్థం ఊరేగింపులు కోనసీమ ప్రత్యేకత.',
    },
  ];

  return (
    <div>
      <section className="relative bg-[#153B2E] text-white overflow-hidden">
        <img
          src={SANKRANTI_IMG}
          alt="Sankranti village muggu and festive courtyard in Godavari"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#DFC686]">
            Bhogi · Makar Sankranti · Kanuma
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold max-w-2xl">
            {lang === 'en' ? 'Sankranti Special — Godavari Celebrations' : 'సంక్రాంతి ప్రత్యేకం — గోదావరి సంబరాలు'}
          </h1>
          <p className="mt-4 text-base text-white/85 max-w-2xl leading-relaxed">
            {lang === 'en'
              ? 'The harvest festival turns every village across Konaseema, East Godavari, and West Godavari into a living celebration of art, devotion, hospitality, and music.'
              : 'కోనసీమ, తూర్పు మరియు పశ్చిమ గోదావరి జిల్లాల ప్రతి గ్రామం సంక్రాంతి సమయంలో కళలు, ఆతిథ్యం మరియు ఆనందంతో విరాజిల్లుతుంది.'}
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="px-5 py-2.5 rounded-md bg-[#B58932] hover:bg-[#C69940] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{lang === 'en' ? 'Upload Sankranti Photos' : 'సంక్రాంతి ఫోటోలు అప్‌లోడ్ చేయండి'}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-14 border-b border-[#DEE6E1]">
          {traditions.map((tr) => (
            <div key={tr.title}>
              <h2 className="font-display text-xl font-semibold text-[#153B2E]">{tr.title}</h2>
              <p className="mt-2 text-sm text-[#526259] leading-relaxed">{tr.body}</p>
            </div>
          ))}
        </div>

        <div className="pt-12 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#153B2E]">
              {lang === 'en' ? 'Festival Schedule & Updates' : 'పండుగ వివరాలు & అప్‌డేట్‌లు'}
            </h2>
            <p className="mt-1 text-xs text-[#526259]">{t.common.demoNotice}</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] rounded-lg">
            {(['all', 'Bhogi', 'Sankranti', 'Kanuma'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDay(d)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  day === d ? 'bg-white text-[#153B2E] shadow-xs' : 'text-[#526259] hover:text-[#153B2E]'
                }`}
              >
                {d === 'all' ? t.common.all : d}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {sankrantiEvents.map((ev) => (
            <article key={ev.id} className="border border-[#DEE6E1] rounded-xl overflow-hidden bg-white flex flex-col">
              <MediaFrame
                src={ev.imageUrl || VILLAGE_IMG}
                alt={lang === 'en' ? ev.titleEn : ev.titleTe}
              />
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#8E691E] font-medium">
                  {ev.sankrantiDay || 'Festival'} · {ev.district}
                </div>
                <h3 className="mt-1.5 font-display text-xl font-semibold text-[#17211C]">
                  {lang === 'en' ? ev.titleEn : ev.titleTe}
                </h3>
                <p className="mt-2 text-sm text-[#526259] leading-relaxed flex-1">
                  {lang === 'en' ? ev.descriptionEn : ev.descriptionTe}
                </p>
                <div className="mt-4 pt-3 border-t border-[#DEE6E1] text-xs text-[#526259] space-y-1">
                  <div>{ev.dateNote}</div>
                  <div>{ev.place}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
