import React, { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import type { FoodPlace, Language, PageRoute } from '../types';
import { DISTRICTS, getT } from '../i18n/translations';
import { MediaFrame } from '../components/MediaFrame';

interface FoodPageProps {
  lang: Language;
  food: FoodPlace[];
  onNavigate: (r: PageRoute, searchPreset?: string) => void;
}

const FOOD_CATS = ['all', 'Seafood', 'Chicken', 'Sweets', 'Snacks', 'Meals'];

export const FoodPage: React.FC<FoodPageProps> = ({ lang, food, onNavigate }) => {
  const t = getT(lang);
  const [district, setDistrict] = useState('all');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(
    () =>
      food.filter((f) => {
        if (district !== 'all' && f.district !== district) return false;
        if (category !== 'all' && f.category !== category) return false;
        return true;
      }),
    [food, district, category],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DEE6E1]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Godavari Food Guide' : 'గోదావరి ఆహార మార్గదర్శి'}
          </h1>
          <p className="mt-2 text-sm text-[#526259] max-w-2xl">
            {lang === 'en'
              ? 'Fish pulusu, royalla iguru, crab masala, local chicken, Atreyapuram pootharekulu, sweets, and snacks. Prices and restaurant contacts are clearly labeled for local verification.'
              : 'చేపల పులుసు, రొయ్యల ఇగురు, పీతల కూర, నాటుకోడి, ఆత్రేయపురం పూతరేకులు మరియు సంప్రదాయ పిండివంటలు.'}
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
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-white text-[#153B2E] shadow-xs cursor-pointer"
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
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 p-1 bg-[#F2F6F4] rounded-lg">
          {FOOD_CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                category === c ? 'bg-white text-[#153B2E] shadow-xs' : 'text-[#526259] hover:text-[#153B2E]'
              }`}
            >
              {c === 'all' ? t.common.all : c}
            </button>
          ))}
        </div>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          aria-label="Filter food by district"
          className="px-3 py-2 text-xs font-medium bg-white border border-[#DEE6E1] rounded-md cursor-pointer"
        >
          {DISTRICTS.map((d) => (
            <option key={d.key} value={d.key}>
              {lang === 'en' ? d.en : d.te}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        {filtered.map((f) => (
          <article
            key={f.id}
            className="group border border-[#DEE6E1] rounded-xl overflow-hidden bg-white flex flex-col sm:flex-row"
          >
            <MediaFrame
              src={f.imageUrl}
              alt={lang === 'en' ? f.nameEn : f.nameTe}
              aspectClass="aspect-[4/3] sm:aspect-auto sm:w-52 shrink-0"
            />
            <div className="p-5 flex-1 flex flex-col">
              <div className="text-xs text-[#526259]">
                {f.category} · {f.district} · {f.isVerified ? t.home.verifiedLabel : 'Demo Guide'}
              </div>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-[#153B2E]">
                {lang === 'en' ? f.nameEn : f.nameTe}
              </h2>
              <p className="mt-2 text-sm text-[#526259] leading-relaxed flex-1">
                {lang === 'en' ? f.descriptionEn : f.descriptionTe}
              </p>
              <dl className="mt-4 pt-3 border-t border-[#DEE6E1] space-y-1 text-xs text-[#526259]">
                <div>
                  <span className="font-semibold text-[#17211C]">Price note: </span>
                  {f.priceRangeNote}
                </div>
                <div>
                  <span className="font-semibold text-[#17211C]">Contact: </span>
                  {f.contactNote}
                </div>
              </dl>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => onNavigate('map', `${f.dishHighlight}, ${f.district}, Andhra Pradesh`)}
                  className="text-xs font-semibold text-[#0F5C7E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Find on Google Maps' : 'మ్యాప్‌లో వెతకండి'}</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
