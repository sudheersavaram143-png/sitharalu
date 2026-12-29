import React, { useEffect, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
} from '@vis.gl/react-google-maps';
import { Camera, MapPin, ShieldCheck, X } from 'lucide-react';
import type { CommunityPhoto, Language, PageRoute } from '../types';
import { NearbyIntelligence } from '../components/NearbyIntelligence';

interface PhotoMapPageProps {
  lang: Language;
  onNavigate: (r: PageRoute) => void;
}

const GODAVARI_CENTER = { lat: 16.72, lng: 81.95 };

export const PhotoMapPage: React.FC<PhotoMapPageProps> = ({ lang, onNavigate }) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [mappedPhotos, setMappedPhotos] = useState<CommunityPhoto[]>([]);
  const [totalApproved, setTotalApproved] = useState(0);
  const [unmappedCount, setUnmappedCount] = useState(0);
  const [selected, setSelected] = useState<CommunityPhoto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/photos/map')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed'))))
      .then((data) => {
        if (!active) return;
        setMappedPhotos(data.mappedPhotos ?? []);
        setTotalApproved(Number(data.totalApproved ?? 0));
        setUnmappedCount(Number(data.unmappedCount ?? 0));
      })
      .catch(() => {
        if (!active) return;
        setMappedPhotos([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#DEE6E1] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F5C7E] mb-2">
            <Camera className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Interactive Photography Map' : 'ఇంటరాక్టివ్ ఫోటోగ్రఫీ మ్యాప్'}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Godavari Photo Map' : 'గోదావరి ఫోటో మ్యాప్'}
          </h1>
          <p className="mt-2 text-sm text-[#526259]">
            {lang === 'en'
              ? 'Explore approved community photographs pinned at their verified Godavari locations. Click any pin to view credits, village details, and nearby tourist spots.'
              : 'ధృవీకరించబడిన కోఆర్డినేట్లు గల కమ్యూనిటీ ఫోటోలను మ్యాప్‌లో చూడండి.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('gallery')}
          className="px-4 py-2 rounded-md border border-[#153B2E] text-[#153B2E] text-xs font-semibold hover:bg-[#F2F6F4] shrink-0 cursor-pointer"
        >
          {lang === 'en' ? 'Open Photo Gallery' : 'ఫోటో గ్యాలరీ చూడండి'}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#526259] tabular-nums">
        <span>
          <strong className="text-[#153B2E]">{mappedPhotos.length}</strong> pinned photo(s) with coordinates
        </span>
        <span>·</span>
        <span>
          <strong className="text-[#153B2E]">{unmappedCount}</strong> of {totalApproved} approved photo(s) pending verified coordinates
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 border border-[#DEE6E1] rounded-xl overflow-hidden bg-white h-[520px]">
          {loading ? (
            <div className="h-full flex items-center justify-center text-sm text-[#526259]">
              Loading photo map...
            </div>
          ) : !apiKey ? (
            <div className="h-full flex items-center justify-center p-6 text-center text-sm text-[#526259]">
              Google Maps key is not configured for displaying the Photo Map.
            </div>
          ) : (
            <APIProvider apiKey={apiKey}>
              <GoogleMap
                defaultCenter={GODAVARI_CENTER}
                defaultZoom={9}
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                gestureHandling="greedy"
                className="w-full h-full"
              >
                {mappedPhotos.map((p) => (
                  <AdvancedMarker
                    key={p.id}
                    position={{ lat: p.lat!, lng: p.lng! }}
                    title={p.title}
                    onClick={() => setSelected(p)}
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-md bg-[#153B2E]">
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </AdvancedMarker>
                ))}
                {selected && selected.lat != null && selected.lng != null && (
                  <InfoWindow
                    position={{ lat: selected.lat, lng: selected.lng }}
                    onCloseClick={() => setSelected(null)}
                  >
                    <div className="w-52 text-xs">
                      <img
                        src={selected.imageUrl}
                        alt={selected.title}
                        className="w-full h-24 object-cover rounded mb-2"
                      />
                      <div className="font-semibold text-[#153B2E]">{selected.title}</div>
                      <div className="text-[#526259] mt-0.5">
                        {selected.photographerName} · {selected.village}
                      </div>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </APIProvider>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          {selected ? (
            <div className="bg-white border border-[#DEE6E1] rounded-xl p-5">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <div className="text-[11px] font-medium text-[#0F5C7E] inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {selected.locationVerified
                        ? 'Verified Coordinates'
                        : 'Contributor Coordinates (Pending Verification)'}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#153B2E]">
                    {selected.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-1 rounded hover:bg-[#F2F6F4] cursor-pointer"
                  aria-label="Close details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={selected.imageUrl}
                alt={selected.title}
                className="w-full aspect-[4/3] object-cover rounded-lg mb-3"
              />
              <p className="text-xs text-[#526259] leading-relaxed">{selected.description}</p>
              <div className="mt-3 pt-3 border-t border-[#DEE6E1] text-xs text-[#526259] space-y-1">
                <div>
                  <strong className="text-[#17211C]">Photographer:</strong> {selected.photographerName}
                </div>
                <div>
                  <strong className="text-[#17211C]">Location:</strong> {selected.locationName},{' '}
                  {selected.village} ({selected.district})
                </div>
              </div>
              <NearbyIntelligence
                lat={selected.lat}
                lng={selected.lng}
                district={selected.district}
                excludeName={selected.title}
                lang={lang}
              />
            </div>
          ) : (
            <div className="bg-white border border-[#DEE6E1] rounded-xl p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#153B2E] inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0F5C7E]" />
                <span>Pinned Photos</span>
              </h2>
              {mappedPhotos.length === 0 ? (
                <p className="text-xs text-[#526259] leading-relaxed">
                  No approved community photos currently have verified coordinates attached. Contributors can add optional coordinates when uploading a photograph in the Gallery.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
                  {mappedPhotos.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelected(p)}
                      className="w-full text-left flex items-center gap-3 p-2 rounded-lg border border-[#DEE6E1] hover:border-[#153B2E] transition-colors cursor-pointer"
                    >
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="w-14 h-12 rounded object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#17211C] truncate">{p.title}</div>
                        <div className="text-[11px] text-[#526259] truncate">
                          {p.photographerName} · {p.village}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
