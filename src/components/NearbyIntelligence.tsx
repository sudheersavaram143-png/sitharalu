import React, { useEffect, useState } from 'react';
import { Compass, Landmark, Utensils, Home, Camera } from 'lucide-react';
import type { Language, NearbyItem } from '../types';
import { MediaFrame } from './MediaFrame';

interface NearbyIntelligenceProps {
  lat: number | null | undefined;
  lng: number | null | undefined;
  district: string;
  excludeName?: string;
  lang: Language;
}

const KIND_META: Record<
  NearbyItem['kind'],
  { en: string; te: string; icon: React.ComponentType<{ className?: string }> }
> = {
  attraction: { en: 'Attraction', te: 'పర్యాటకం', icon: Compass },
  temple: { en: 'Temple', te: 'దేవాలయం', icon: Landmark },
  restaurant: { en: 'Food', te: 'ఆహారం', icon: Utensils },
  stay: { en: 'Stay', te: 'వసతి', icon: Home },
  photo: { en: 'Photo Spot', te: 'ఫోటో స్పాట్', icon: Camera },
};

export const NearbyIntelligence: React.FC<NearbyIntelligenceProps> = ({
  lat,
  lng,
  district,
  excludeName,
  lang,
}) => {
  const [items, setItems] = useState<NearbyItem[]>([]);
  const [hasCoords, setHasCoords] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (lat != null && lng != null && !(lat === 0 && lng === 0)) {
      params.set('lat', String(lat));
      params.set('lng', String(lng));
    }
    if (district) params.set('district', district);
    if (excludeName) params.set('excludeName', excludeName);

    fetch(`/api/travel-intelligence/nearby?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed'))))
      .then((data) => {
        if (!active) return;
        setItems(data.nearby ?? []);
        setHasCoords(Boolean(data.hasVerifiedCoords));
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lat, lng, district, excludeName]);

  return (
    <section className="mt-6 pt-5 border-t border-[#DEE6E1]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h4 className="font-display text-base font-semibold text-[#153B2E]">
          {lang === 'en' ? 'Nearby Travel Intelligence' : 'సమీప పర్యాటక సూచనలు'}
        </h4>
        <span className="text-[11px] text-[#526259]">
          {hasCoords
            ? lang === 'en'
              ? 'Straight-line distance from verified coordinates'
              : 'ధృవీకరించబడిన కోఆర్డినేట్ల ఆధారంగా దూరం'
            : lang === 'en'
            ? `Same district (${district}) · Exact distance not verified`
            : `అదే జిల్లా (${district}) · ఖచ్చితమైన దూరం ధృవీకరించబడలేదు`}
        </span>
      </div>

      {loading ? (
        <p className="text-xs text-[#526259] py-2">
          {lang === 'en' ? 'Finding nearby places...' : 'సమీప ప్రదేశాలను వెతుకుతోంది...'}
        </p>
      ) : items.length === 0 ? (
        <p className="text-xs text-[#526259] py-2">
          {lang === 'en'
            ? 'Information not verified — no nearby catalogued listings found yet.'
            : 'సమాచారం ధృవీకరించబడలేదు — సమీప నమోదులు ప్రస్తుతం లేవు.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item) => {
            const meta = KIND_META[item.kind];
            const Icon = meta.icon;
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 p-2.5 rounded-lg border border-[#DEE6E1] bg-[#FCFDFB]"
              >
                <div className="w-12 h-12 rounded-md overflow-hidden shrink-0 bg-[#F2F6F4]">
                  <MediaFrame
                    src={item.imageUrl}
                    alt={item.name}
                    aspectClass="w-full h-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#17211C] truncate">{item.name}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#526259] truncate">
                    <Icon className="w-3 h-3 text-[#0F5C7E] shrink-0" />
                    <span>{lang === 'en' ? meta.en : meta.te}</span>
                    <span>·</span>
                    <span className="truncate">{item.village}</span>
                  </div>
                </div>
                {item.distanceKm != null && (
                  <span className="text-[11px] font-semibold text-[#153B2E] tabular-nums shrink-0">
                    {item.distanceKm} km
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
