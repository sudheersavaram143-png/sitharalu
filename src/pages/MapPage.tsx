import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { Search, Navigation, X, MapPin, AlertCircle, ExternalLink } from 'lucide-react';
import type { FoodPlace, Language, Place, Temple } from '../types';

interface MapPinItem {
  id: string;
  label: string;
  subtitle: string;
  kind: 'place' | 'temple' | 'food' | 'search';
  position: google.maps.LatLngLiteral;
  mapsUri?: string;
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

const DEFAULT_CENTER: google.maps.LatLngLiteral = { lat: 16.75, lng: 81.95 };

function serializeEndpoint(val: string | google.maps.LatLngLiteral): string {
  if (typeof val === 'string') return val.trim();
  if (val && typeof val.lat === 'number' && typeof val.lng === 'number') {
    return `${val.lat},${val.lng}`;
  }
  return '';
}

function handleMaybeQuotaError(err: unknown) {
  const text = err instanceof Error ? err.message : String(err);
  if (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('Quota') ||
    text.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

const PinWithInfo: React.FC<{
  item: MapPinItem;
  isSelected: boolean;
  onSelect: (item: MapPinItem | null) => void;
  onUseAsDestination: (label: string) => void;
}> = ({ item, isSelected, onSelect, onUseAsDestination }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const color =
    item.kind === 'temple'
      ? '#B58932'
      : item.kind === 'food'
      ? '#9A3412'
      : item.kind === 'search'
      ? '#0F5C7E'
      : '#153B2E';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={item.position}
        title={item.label}
        onClick={() => onSelect(item)}
      >
        <Pin background={color} borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={1.1} />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => onSelect(null)}>
          <div className="text-[#17211C] p-1">
            <div className="text-[11px] uppercase tracking-wider text-[#526259] mb-0.5">
              {item.kind}
            </div>
            <div className="font-semibold text-sm leading-snug">{item.label}</div>
            <p className="text-xs text-[#526259] mt-1">{item.subtitle}</p>
            <div className="mt-2.5 flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => onUseAsDestination(item.label)}
                className="text-[#0F5C7E] font-semibold hover:underline cursor-pointer"
              >
                Route here
              </button>
              {item.mapsUri && (
                <a
                  href={item.mapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#153B2E] hover:underline inline-flex items-center gap-1"
                >
                  <span>Directions</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface RouteControllerProps {
  origin: string;
  destination: string;
  travelMode: 'DRIVING' | 'WALKING';
  onSummary: (summary: RouteSummary | null) => void;
  onStatus: (state: { loading: boolean; error: string | null }) => void;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

const RouteController: React.FC<RouteControllerProps> = ({
  origin,
  destination,
  travelMode,
  onSummary,
  onStatus,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const onSummaryRef = useRef(onSummary);
  const onStatusRef = useRef(onStatus);

  useEffect(() => {
    onSummaryRef.current = onSummary;
    onStatusRef.current = onStatus;
  });

  const originKey = serializeEndpoint(origin);
  const destKey = serializeEndpoint(destination);

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onSummaryRef.current(null);
      onStatusRef.current({ loading: false, error: null });
      return;
    }

    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: originKey,
        destination: destKey,
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onStatusRef.current({ loading: true, error: null });

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        onStatusRef.current({ loading: false, error: null });

        if (!routes || routes.length === 0) {
          onSummaryRef.current(null);
          onStatusRef.current({ loading: false, error: 'No route found between those points.' });
          return;
        }

        const primary = routes[0];
        const newLines = primary.createPolylines();
        newLines.forEach((line: google.maps.Polyline) => {
          line.setOptions({ strokeColor: '#0F5C7E', strokeWeight: 5 });
          line.setMap(map);
        });
        polylinesRef.current = newLines;

        if (primary.viewport) {
          map.fitBounds(primary.viewport);
        }

        onSummaryRef.current({
          distanceMeters: primary.distanceMeters ?? 0,
          durationMillis: primary.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        handleMaybeQuotaError(err);
        onSummaryRef.current(null);
        onStatusRef.current({
          loading: false,
          error: 'Unable to compute route. Try selecting specific town or landmark names.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

const PlacesSearchBridge: React.FC<{
  searchTrigger: { query: string; nonce: number } | null;
  onResults: (items: MapPinItem[], error: string | null) => void;
}> = ({ searchTrigger, onResults }) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const lastNonceRef = useRef(0);
  const onResultsRef = useRef(onResults);

  useEffect(() => {
    onResultsRef.current = onResults;
  });

  useEffect(() => {
    if (!searchTrigger || !searchTrigger.query.trim() || !placesLib || !map) return;
    if (searchTrigger.nonce === lastNonceRef.current) return;
    lastNonceRef.current = searchTrigger.nonce;

    let cancelled = false;
    placesLib.Place.searchByText({
      textQuery: searchTrigger.query,
      fields: ['id', 'displayName', 'location', 'formattedAddress', 'googleMapsURI'],
      maxResultCount: 8,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const mapped: MapPinItem[] = [];
        for (const p of places ?? []) {
          if (!p.location) continue;
          mapped.push({
            id: `search-${p.id ?? mapped.length}`,
            label: p.displayName ?? searchTrigger.query,
            subtitle: p.formattedAddress ?? 'Godavari region',
            kind: 'search',
            position: { lat: p.location.lat(), lng: p.location.lng() },
            mapsUri: p.googleMapsURI ?? undefined,
          });
        }
        onResultsRef.current(mapped, mapped.length === 0 ? 'No places found on Google Maps.' : null);
        if (mapped[0]) {
          map.panTo(mapped[0].position);
          map.setZoom(12);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        handleMaybeQuotaError(err);
        onResultsRef.current([], 'Search failed. Check connection or map quota.');
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, map, searchTrigger]);

  return null;
};

interface MapPageProps {
  lang: Language;
  places: Place[];
  temples: Temple[];
  food: FoodPlace[];
  initialSearch?: string;
}

export const MapPage: React.FC<MapPageProps> = ({
  lang,
  places,
  temples,
  food,
  initialSearch = '',
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [searchTrigger, setSearchTrigger] = useState<{ query: string; nonce: number } | null>(
    initialSearch ? { query: initialSearch, nonce: 1 } : null,
  );
  const [searchResults, setSearchResults] = useState<MapPinItem[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);

  const [originInput, setOriginInput] = useState('');
  const [destInput, setDestInput] = useState('');
  const [activeRoute, setActiveRoute] = useState<{
    origin: string;
    destination: string;
    mode: 'DRIVING' | 'WALKING';
  }>({ origin: '', destination: '', mode: 'DRIVING' });
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeStatus, setRouteStatus] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });

  const dbPins = useMemo<MapPinItem[]>(() => {
    const items: MapPinItem[] = [];
    for (const p of places) {
      if (p.lat != null && p.lng != null) {
        items.push({
          id: `place-${p.id}`,
          label: lang === 'en' ? p.titleEn : p.titleTe,
          subtitle: `${p.village} · ${p.district}`,
          kind: 'place',
          position: { lat: p.lat, lng: p.lng },
        });
      }
    }
    for (const tp of temples) {
      if (tp.lat != null && tp.lng != null) {
        items.push({
          id: `temple-${tp.id}`,
          label: lang === 'en' ? tp.nameEn : tp.nameTe,
          subtitle: `${tp.village} · ${tp.district}`,
          kind: 'temple',
          position: { lat: tp.lat, lng: tp.lng },
        });
      }
    }
    for (const f of food) {
      if (f.lat != null && f.lng != null) {
        items.push({
          id: `food-${f.id}`,
          label: lang === 'en' ? f.nameEn : f.nameTe,
          subtitle: `${f.village} · ${f.district}`,
          kind: 'food',
          position: { lat: f.lat, lng: f.lng },
        });
      }
    }
    return items;
  }, [places, temples, food, lang]);

  const allPins = [...dbPins, ...searchResults];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    setSearchError(null);
    setSearchTrigger((prev) => ({ query: searchInput.trim(), nonce: (prev?.nonce ?? 0) + 1 }));
  };

  const handleQuickSearch = (label: string) => {
    setSearchInput(label);
    setSearchError(null);
    setSearchTrigger((prev) => ({ query: label, nonce: (prev?.nonce ?? 0) + 1 }));
  };

  const handleRouteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!originInput.trim() || !destInput.trim()) return;
    setActiveRoute({ origin: originInput.trim(), destination: destInput.trim(), mode: activeRoute.mode });
  };

  const clearRoute = () => {
    setActiveRoute({ origin: '', destination: '', mode: activeRoute.mode });
    setRouteSummary(null);
    setRouteStatus({ loading: false, error: null });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#DEE6E1]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
          {lang === 'en' ? 'Interactive Tourist Map' : 'ఇంటరాక్టివ్ పర్యాటక మ్యాప్'}
        </h1>
        <p className="mt-2 text-sm text-[#526259] max-w-2xl">
          {lang === 'en'
            ? 'Search places, temples, beaches, and food spots live with Google Maps and calculate driving or walking routes.'
            : 'గూగుల్ మ్యాప్స్ ద్వారా ప్రదేశాలు, దేవాలయాలు, బీచ్‌లు మరియు ఆహార ప్రదేశాలను వెతికి, ప్రయాణ మార్గాలను లెక్కించండి.'}
        </p>
      </div>

      {!apiKey ? (
        <div className="mt-8 p-6 rounded-xl border border-[#DFC686] bg-[#FCF9F0] flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#B58932] shrink-0 mt-0.5" />
          <div className="text-sm text-[#17211C]">
            <p className="font-semibold">Google Maps API Key Not Configured</p>
            <p className="mt-1 text-[#526259]">
              Set <code className="font-mono text-xs bg-white px-1 py-0.5 rounded border">VITE_GOOGLE_MAPS_API_KEY</code> in your environment secrets to enable live maps, search, and route planning.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-4 space-y-6">
            {/* Search Places */}
            <form onSubmit={handleSearch} className="bg-white border border-[#DEE6E1] rounded-xl p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#153B2E]">
                {lang === 'en' ? 'Search Attractions' : 'ప్రదేశాలను వెతకండి'}
              </h2>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#526259] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="e.g. Konaseema, Annavaram, Rajahmundry"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-[#153B2E] text-white rounded-md hover:bg-[#1F5140] cursor-pointer"
                >
                  Search
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Konaseema Andhra Pradesh', 'Rajahmundry Godavari', 'Antarvedi Temple', 'Atreyapuram'].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleQuickSearch(preset)}
                      className="text-xs px-2.5 py-1 rounded-md bg-[#F2F6F4] text-[#17211C] hover:bg-[#E2EBE7] cursor-pointer"
                    >
                      {preset.split(' ')[0]}
                    </button>
                  ),
                )}
              </div>
              {searchError && <p className="text-xs text-[#991B1B]">{searchError}</p>}
            </form>

            {/* Route Planner */}
            <form onSubmit={handleRouteSubmit} className="bg-white border border-[#DEE6E1] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#153B2E]">
                  {lang === 'en' ? 'Route Planner' : 'మార్గ ప్రణాళిక'}
                </h2>
                {activeRoute.origin && (
                  <button
                    type="button"
                    onClick={clearRoute}
                    className="text-xs text-[#526259] hover:text-[#153B2E] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <input
                type="text"
                value={originInput}
                onChange={(e) => setOriginInput(e.target.value)}
                placeholder="Starting point (e.g. Rajahmundry)"
                className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <input
                type="text"
                value={destInput}
                onChange={(e) => setDestInput(e.target.value)}
                placeholder="Destination (e.g. Amalapuram)"
                className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <div className="flex items-center gap-2">
                <select
                  value={activeRoute.mode}
                  onChange={(e) =>
                    setActiveRoute((r) => ({ ...r, mode: e.target.value as 'DRIVING' | 'WALKING' }))
                  }
                  aria-label="Travel mode"
                  className="px-3 py-2 text-xs font-medium border border-[#DEE6E1] rounded-md bg-white cursor-pointer"
                >
                  <option value="DRIVING">Driving</option>
                  <option value="WALKING">Walking</option>
                </select>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 text-xs font-semibold bg-[#0F5C7E] text-white rounded-md hover:bg-[#1979A3] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Calculate Route</span>
                </button>
              </div>
              {routeStatus.loading && <p className="text-xs text-[#526259]">Calculating route...</p>}
              {routeStatus.error && <p className="text-xs text-[#991B1B]">{routeStatus.error}</p>}
              {routeSummary && (
                <div className="pt-3 border-t border-[#DEE6E1] grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-xs text-[#526259]">Distance</div>
                    <div className="font-semibold text-[#153B2E] tabular-nums">
                      {(routeSummary.distanceMeters / 1000).toFixed(1)} km
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#526259]">Est. Duration</div>
                    <div className="font-semibold text-[#153B2E] tabular-nums">
                      {Math.round(routeSummary.durationMillis / 60000)} min
                    </div>
                  </div>
                </div>
              )}
            </form>

            {/* Search results list */}
            {searchResults.length > 0 && (
              <div className="bg-white border border-[#DEE6E1] rounded-xl p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#526259] mb-3">
                  Live Google Maps Results
                </h3>
                <ul className="divide-y divide-[#DEE6E1] max-h-60 overflow-y-auto">
                  {searchResults.map((item) => (
                    <li key={item.id} className="py-2.5 flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPin(item)}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <div className="text-sm font-medium text-[#17211C] hover:text-[#0F5C7E]">
                          {item.label}
                        </div>
                        <div className="text-xs text-[#526259] line-clamp-1">{item.subtitle}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDestInput(item.label)}
                        title="Use as destination"
                        className="p-1.5 text-[#0F5C7E] hover:bg-[#F2F6F4] rounded-md cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Map */}
          <div className="lg:col-span-8 h-[520px] lg:h-[620px] rounded-2xl overflow-hidden border border-[#DEE6E1] bg-[#E9EFEC]">
            <APIProvider
              apiKey={apiKey}
              libraries={['marker', 'places', 'routes']}
              language={lang === 'te' ? 'te' : 'en'}
              region="IN"
            >
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={DEFAULT_CENTER}
                defaultZoom={9}
                gestureHandling="greedy"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                className="w-full h-full"
              >
                {allPins.map((item) => (
                  <PinWithInfo
                    key={item.id}
                    item={item}
                    isSelected={selectedPin?.id === item.id}
                    onSelect={setSelectedPin}
                    onUseAsDestination={(label) => setDestInput(label)}
                  />
                ))}
                <PlacesSearchBridge
                  searchTrigger={searchTrigger}
                  onResults={(items, err) => {
                    setSearchResults(items);
                    setSearchError(err);
                  }}
                />
                <RouteController
                  origin={activeRoute.origin}
                  destination={activeRoute.destination}
                  travelMode={activeRoute.mode}
                  onSummary={setRouteSummary}
                  onStatus={setRouteStatus}
                />
              </GoogleMap>
            </APIProvider>
          </div>
        </div>
      )}
    </div>
  );
};
