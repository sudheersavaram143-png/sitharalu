import React from 'react';
import { ArrowRight, MapPin, Camera, Instagram, Youtube, Compass } from 'lucide-react';
import type {
  CommunityPhoto,
  CommunityStory,
  FoodPlace,
  GodavariEvent,
  Itinerary,
  Language,
  PageRoute,
  Place,
  SiteSettings,
  Temple,
} from '../types';
import { getT } from '../i18n/translations';
import { MediaFrame, BrandLogo } from '../components/MediaFrame';

const HERO_IMG = '/src/assets/images/hero_konaseema_backwaters_1798562092742.jpg';
const SANKRANTI_IMG = '/src/assets/images/sankranti_muggu_festival_1798562096291.jpg';

interface HomePageProps {
  lang: Language;
  places: Place[];
  temples: Temple[];
  food: FoodPlace[];
  itineraries: Itinerary[];
  photos: CommunityPhoto[];
  stories: CommunityStory[];
  events: GodavariEvent[];
  settings: SiteSettings;
  onNavigate: (r: PageRoute, searchPreset?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  lang,
  places,
  temples,
  food,
  itineraries,
  photos,
  stories,
  events,
  settings,
  onNavigate,
}) => {
  const t = getT(lang);
  const photoOfWeek = photos.find((p) => p.isPhotoOfWeek) ?? photos[0] ?? null;

  return (
    <div>
      {/* HERO BANNER */}
      <section className="relative min-h-[540px] lg:min-h-[620px] flex items-end overflow-hidden bg-[#153B2E]">
        <img
          src={HERO_IMG}
          alt="Aerial golden hour view of Konaseema coconut backwaters and wooden boat"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C221A]/90 via-[#0C221A]/45 to-[#0C221A]/15" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-14 pt-24">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#DFC686] mb-3">
              {t.hero.kicker}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] text-white tracking-tight">
              {t.hero.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
              {t.hero.subtitle}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('places')}
                className="px-6 py-3 rounded-md bg-white text-[#153B2E] text-sm font-semibold hover:bg-[#F2F6F4] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="px-6 py-3 rounded-md border border-white/50 text-white text-sm font-semibold hover:bg-white/10 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{t.hero.ctaSecondary}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ANNOUNCEMENT BAR (subtle, hairline, editorial) */}
      {settings.announcement && (
        <div className="bg-[#F2F6F4] border-b border-[#DEE6E1]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#526259]">
            <span>{settings.announcement}</span>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="text-[#0F5C7E] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t.nav.map}</span>
            </button>
          </div>
        </div>
      )}

      {/* INTRO + QUICK EXPLORE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E] leading-tight">
              {t.home.introTitle}
            </h2>
            <p className="mt-4 text-base text-[#526259] leading-relaxed max-w-2xl">
              {t.home.introBody}
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-x-6 gap-y-4 pt-1 border-t lg:border-t-0 lg:border-l border-[#DEE6E1] lg:pl-8">
            {(
              [
                { r: 'planner', label: t.nav.planner },
                { r: 'knowledge', label: t.nav.knowledge },
                { r: 'photomap', label: t.nav.photomap },
                { r: 'experiences', label: t.nav.experiences },
                { r: 'places', label: t.nav.places },
                { r: 'temples', label: t.nav.temples },
                { r: 'food', label: t.nav.food },
                { r: 'sankranti', label: t.nav.sankranti },
              ] as Array<{ r: PageRoute; label: string }>
            ).map((link) => (
              <button
                key={link.r}
                type="button"
                onClick={() => onNavigate(link.r)}
                className="group flex items-center justify-between py-2 border-b border-[#DEE6E1] text-sm font-medium text-[#17211C] hover:text-[#0F5C7E] transition-colors cursor-pointer"
              >
                <span>{link.label}</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR DESTINATIONS */}
      <section className="bg-[#F2F6F4]/70 border-y border-[#DEE6E1] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-9">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#153B2E]">
              {t.home.destinationsTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('places')}
              className="text-sm font-semibold text-[#0F5C7E] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>{t.home.viewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {places.slice(0, 3).map((p) => (
              <article
                key={p.id}
                onClick={() => onNavigate('places')}
                className="group cursor-pointer flex flex-col"
              >
                <MediaFrame
                  src={p.imageUrl}
                  alt={lang === 'en' ? p.titleEn : p.titleTe}
                  aspectClass="aspect-[4/3]"
                  className="rounded-xl"
                />
                <div className="pt-4">
                  <div className="text-xs text-[#526259] flex items-center gap-1.5">
                    <span>{p.district}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{p.category}</span>
                    {p.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8E691E]">Demo</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1.5 font-display text-xl font-semibold text-[#17211C] group-hover:text-[#0F5C7E] transition-colors">
                    {lang === 'en' ? p.titleEn : p.titleTe}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#526259] leading-relaxed line-clamp-2">
                    {lang === 'en' ? p.descriptionEn : p.descriptionTe}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PHOTO OF THE WEEK */}
      {photoOfWeek && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border border-[#DFC686] bg-white rounded-2xl overflow-hidden">
            <div className="lg:col-span-7 relative min-h-[300px]">
              <img
                src={photoOfWeek.imageUrl}
                alt={photoOfWeek.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 p-8 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#B58932]">
                {t.home.photoWeekTitle}
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#153B2E]">
                {photoOfWeek.title}
              </h2>
              <p className="mt-3 text-sm text-[#526259] leading-relaxed">
                {photoOfWeek.description}
              </p>
              <div className="mt-5 pt-4 border-t border-[#DEE6E1] text-xs text-[#526259] space-y-1">
                <div className="font-semibold text-[#17211C]">{photoOfWeek.photographerName}</div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0F5C7E]" />
                  <span>
                    {photoOfWeek.locationName} · {photoOfWeek.village} · {photoOfWeek.district}
                  </span>
                </div>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate('gallery')}
                  className="px-5 py-2.5 rounded-md bg-[#153B2E] text-white text-sm font-semibold hover:bg-[#1F5140] transition-colors cursor-pointer"
                >
                  {t.home.galleryTitle}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TEMPLES & FOOD SPLIT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <div className="flex items-end justify-between mb-6 pb-3 border-b border-[#DEE6E1]">
              <h2 className="font-display text-2xl font-semibold text-[#153B2E]">
                {t.home.templesTitle}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('temples')}
                className="text-xs font-semibold text-[#0F5C7E] hover:underline cursor-pointer"
              >
                {t.home.viewAll}
              </button>
            </div>
            <div className="space-y-5">
              {temples.slice(0, 3).map((tp) => (
                <article
                  key={tp.id}
                  onClick={() => onNavigate('temples')}
                  className="group flex gap-4 cursor-pointer pb-5 border-b border-[#DEE6E1]/70 last:border-b-0"
                >
                  <MediaFrame
                    src={tp.imageUrl}
                    alt={lang === 'en' ? tp.nameEn : tp.nameTe}
                    aspectClass="w-28 h-24 shrink-0"
                    className="rounded-lg"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-[#526259]">
                      {tp.district} · {tp.isVerified ? t.home.verifiedLabel : 'Demo Entry'}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#17211C] group-hover:text-[#0F5C7E] line-clamp-1">
                      {lang === 'en' ? tp.nameEn : tp.nameTe}
                    </h3>
                    <p className="mt-1 text-xs text-[#526259] line-clamp-2">{tp.timingsNote}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between mb-6 pb-3 border-b border-[#DEE6E1]">
              <h2 className="font-display text-2xl font-semibold text-[#153B2E]">
                {t.home.foodTitle}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('food')}
                className="text-xs font-semibold text-[#0F5C7E] hover:underline cursor-pointer"
              >
                {t.home.viewAll}
              </button>
            </div>
            <div className="space-y-5">
              {food.slice(0, 3).map((f) => (
                <article
                  key={f.id}
                  onClick={() => onNavigate('food')}
                  className="group flex gap-4 cursor-pointer pb-5 border-b border-[#DEE6E1]/70 last:border-b-0"
                >
                  <MediaFrame
                    src={f.imageUrl}
                    alt={lang === 'en' ? f.nameEn : f.nameTe}
                    aspectClass="w-28 h-24 shrink-0"
                    className="rounded-lg"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-[#526259]">
                      {f.category} · {f.district}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#17211C] group-hover:text-[#0F5C7E] line-clamp-1">
                      {lang === 'en' ? f.nameEn : f.nameTe}
                    </h3>
                    <p className="mt-1 text-xs text-[#526259] line-clamp-2">{f.dishHighlight}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SANKRANTI FEATURE BANNER */}
      <section className="bg-[#153B2E] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#DFC686]">
              Bhogi · Sankranti · Kanuma
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold leading-tight">
              {t.home.sankrantiTitle}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
              {lang === 'en'
                ? 'Explore vibrant village muggu competitions, devotional Haridasu mornings, decorated Gangireddu processions, and towering Prabhalu across Konaseema and the Godavari districts.'
                : 'కోనసీమ మరియు గోదావరి గ్రామాలలో భోగి మంటలు, ముగ్గుల పోటీలు, హరిదాసు కీర్తనలు, గంగిరెద్దులు మరియు కనుమ ప్రభల తీర్థం విశేషాలను అన్వేషించండి.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('sankranti')}
              className="mt-6 px-6 py-3 rounded-md bg-[#B58932] hover:bg-[#C69940] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{lang === 'en' ? 'Explore Sankranti Guide' : 'సంక్రాంతి విశేషాలు'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="lg:col-span-6">
            <MediaFrame
              src={SANKRANTI_IMG}
              alt="Sankranti village courtyard muggu and marigold celebration"
              aspectClass="aspect-[4/3]"
              className="rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* ROADMAPS + STORIES + EVENTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <div className="flex items-end justify-between mb-5">
              <h2 className="font-display text-2xl font-semibold text-[#153B2E]">
                {t.home.roadmapsTitle}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('roadmaps')}
                className="text-xs font-semibold text-[#0F5C7E] hover:underline cursor-pointer"
              >
                {t.home.viewAll}
              </button>
            </div>
            <div className="divide-y divide-[#DEE6E1] border-t border-b border-[#DEE6E1]">
              {itineraries.slice(0, 4).map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => onNavigate('roadmaps')}
                  className="w-full py-4 text-left hover:bg-[#F2F6F4]/70 transition-colors px-2 -mx-2 rounded-md cursor-pointer"
                >
                  <div className="text-xs text-[#526259]">
                    {it.districtFocus} · {it.durationLabel}
                  </div>
                  <div className="mt-0.5 font-display text-base font-semibold text-[#17211C]">
                    {lang === 'en' ? it.titleEn : it.titleTe}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-end justify-between mb-5">
              <h2 className="font-display text-2xl font-semibold text-[#153B2E]">
                {t.home.storiesTitle} & {t.home.eventsTitle}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('stories')}
                className="text-xs font-semibold text-[#0F5C7E] hover:underline cursor-pointer"
              >
                {t.home.viewAll}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {stories.slice(0, 2).map((s) => (
                <article
                  key={s.id}
                  onClick={() => onNavigate('stories')}
                  className="group cursor-pointer flex flex-col border border-[#DEE6E1] rounded-xl overflow-hidden bg-white"
                >
                  <MediaFrame src={s.imageUrl} alt={s.title} aspectClass="aspect-[16/10]" />
                  <div className="p-4">
                    <div className="text-xs text-[#526259]">
                      {s.category} · {s.district}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#17211C] group-hover:text-[#0F5C7E] line-clamp-2">
                      {s.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#526259] line-clamp-2">{s.content}</p>
                  </div>
                </article>
              ))}
            </div>
            {events[0] && (
              <div className="mt-5 pt-4 border-t border-[#DEE6E1] flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="text-[#17211C]">
                  <span className="text-[#B58932] font-semibold mr-2">Upcoming</span>
                  <span>{lang === 'en' ? events[0].titleEn : events[0].titleTe}</span>
                  <span className="text-[#526259] text-xs ml-2">· {events[0].dateNote}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('events')}
                  className="text-xs font-semibold text-[#0F5C7E] hover:underline cursor-pointer"
                >
                  {t.nav.events}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SOCIAL COMMUNITY STRIP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="border-t border-[#DEE6E1] pt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <BrandLogo size="lg" />
            <div>
              <h3 className="font-display text-xl font-semibold text-[#153B2E]">{t.brand}</h3>
              <p className="text-sm text-[#526259]">{t.footerMotto}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={settings.instagram_url || 'https://www.instagram.com/'}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-md border border-[#DEE6E1] text-sm font-medium text-[#17211C] hover:bg-[#F2F6F4] inline-flex items-center gap-2 transition-colors"
            >
              <Instagram className="w-4 h-4 text-[#153B2E]" />
              <span>{settings.instagram_handle || '@godavarisithralu'}</span>
            </a>
            <a
              href={settings.youtube_url || 'https://www.youtube.com/'}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-md border border-[#DEE6E1] text-sm font-medium text-[#17211C] hover:bg-[#F2F6F4] inline-flex items-center gap-2 transition-colors"
            >
              <Youtube className="w-4 h-4 text-[#153B2E]" />
              <span>YouTube</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
