import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Compass,
  Download,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Share2,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import type {
  DbContextRecord,
  DbUser,
  GeneratedTripPlan,
  Language,
  TripPlannerInputs,
  TripStop,
} from '../types';
import { authFetch } from '../lib/firebase';
import { buildWhatsAppShareUrl } from '../lib/geo';
import { NearbyIntelligence } from '../components/NearbyIntelligence';

const TRIP_STYLES = [
  'Budget Trip',
  'Family Trip',
  'Temple Trip',
  'Nature Trip',
  'Photography Trip',
  'Weekend Escape',
  'Food Trail',
  'Complete Godavari Tour',
] as const;

const INTEREST_OPTIONS = [
  'temples',
  'beaches',
  'rivers',
  'boating',
  'food',
  'nature',
  'photography',
  'villages',
  'culture',
  'festivals',
] as const;

const GROUP_TYPES = ['family', 'friends', 'couples', 'solo'] as const;
const TRANSPORTS = ['car', 'bike', 'bus', 'other'] as const;
const GODAVARI_CENTER = { lat: 16.72, lng: 81.95 };

interface RouteLegSummary {
  from: string;
  to: string;
  distanceText: string;
  durationText: string;
}

interface PlannerRouteLayerProps {
  stops: TripStop[];
  onLegsComputed: (legs: RouteLegSummary[]) => void;
  onRouteError: (msg: string | null) => void;
}

const PlannerRouteLayer: React.FC<PlannerRouteLayerProps> = ({
  stops,
  onLegsComputed,
  onRouteError,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const coordStops = useMemo(
    () => stops.filter((s) => s.lat != null && s.lng != null),
    [stops],
  );

  useEffect(() => {
    if (!map) return;
    if (coordStops.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      coordStops.forEach((s) => bounds.extend({ lat: s.lat!, lng: s.lng! }));
      map.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
    }
  }, [map, coordStops]);

  useEffect(() => {
    polylinesRef.current.forEach((pl) => pl.setMap(null));
    polylinesRef.current = [];
    onRouteError(null);

    if (!map || !routesLib || coordStops.length < 2) {
      onLegsComputed([]);
      return;
    }

    let cancelled = false;
    const compute = async () => {
      try {
        const origin = { lat: coordStops[0].lat!, lng: coordStops[0].lng! };
        const destination = {
          lat: coordStops[coordStops.length - 1].lat!,
          lng: coordStops[coordStops.length - 1].lng!,
        };
        const intermediates = coordStops.slice(1, -1).map((s) => ({
          location: { lat: s.lat!, lng: s.lng! },
        }));

        const { routes } = await routesLib.Route.computeRoutes({
          origin,
          destination,
          intermediates: intermediates.length > 0 ? intermediates : undefined,
          travelMode: routesLib.TravelMode.DRIVING,
          fields: ['path', 'distanceMeters', 'durationMillis', 'legs'],
        });

        if (cancelled || !routes || routes.length === 0) {
          onLegsComputed([]);
          return;
        }

        const primary = routes[0];
        if (primary.path && primary.path.length > 0) {
          const line = new google.maps.Polyline({
            path: primary.path,
            strokeColor: '#0F5C7E',
            strokeOpacity: 0.9,
            strokeWeight: 4,
            map,
          });
          polylinesRef.current.push(line);
        }

        const legs: RouteLegSummary[] = (primary.legs ?? []).map((leg, idx) => {
          const distM = leg.distanceMeters ?? 0;
          const durMs = leg.durationMillis ?? 0;
          const km = distM ? `${(distM / 1000).toFixed(1)} km` : 'Not available';
          const mins = durMs ? `${Math.round(durMs / 60000)} min` : 'Not available';
          return {
            from: coordStops[idx]?.name ?? `Stop ${idx + 1}`,
            to: coordStops[idx + 1]?.name ?? `Stop ${idx + 2}`,
            distanceText: km,
            durationText: mins,
          };
        });
        onLegsComputed(legs);
      } catch (err) {
        if (!cancelled) {
          onLegsComputed([]);
          onRouteError(
            err instanceof Error
              ? `Live road route unavailable: ${err.message}`
              : 'Live road routing unavailable right now.',
          );
        }
      }
    };

    void compute();

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((pl) => pl.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, coordStops, onLegsComputed, onRouteError]);

  return null;
};

interface TripPlannerPageProps {
  lang: Language;
  user: DbUser | null;
  onSignIn: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const TripPlannerPage: React.FC<TripPlannerPageProps> = ({
  lang,
  user,
  onSignIn,
  onNotify,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [inputs, setInputs] = useState<TripPlannerInputs>({
    startingLocation: 'Rajahmundry',
    destination: 'Entire Godavari & Konaseema Tour',
    startDate: '',
    returnDate: '',
    days: 2,
    travellers: 4,
    adults: 3,
    children: 1,
    groupType: 'family',
    transport: 'car',
    budget: '',
    accommodation: 'Mid-range family stay',
    tripStyle: 'Family Trip',
    interests: ['temples', 'rivers', 'nature', 'food'],
    language: lang,
  });

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<GeneratedTripPlan | null>(null);
  const [availableRecords, setAvailableRecords] = useState<DbContextRecord[]>([]);
  const [activeDay, setActiveDay] = useState(1);
  const [selectedStop, setSelectedStop] = useState<TripStop | null>(null);
  const [routeLegs, setRouteLegs] = useState<RouteLegSummary[]>([]);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [addRecordId, setAddRecordId] = useState('');
  const [savingTrip, setSavingTrip] = useState(false);

  const toggleInterest = (interest: string) => {
    setInputs((prev) => {
      const exists = prev.interests.includes(interest);
      if (exists && prev.interests.length === 1) return prev;
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest],
      };
    });
  };

  const applyTripStyle = (style: string) => {
    const presetInterests: Record<string, string[]> = {
      'Budget Trip': ['temples', 'villages', 'food'],
      'Family Trip': ['temples', 'nature', 'boating', 'food'],
      'Temple Trip': ['temples', 'culture', 'festivals'],
      'Nature Trip': ['rivers', 'nature', 'beaches', 'villages'],
      'Photography Trip': ['photography', 'rivers', 'villages', 'beaches'],
      'Weekend Escape': ['nature', 'boating', 'food'],
      'Food Trail': ['food', 'villages', 'culture'],
      'Complete Godavari Tour': ['temples', 'rivers', 'beaches', 'food', 'nature', 'photography'],
    };
    setInputs((prev) => ({
      ...prev,
      tripStyle: style,
      days: style === 'Weekend Escape' ? 2 : style === 'Complete Godavari Tour' ? 4 : prev.days,
      interests: presetInterests[style] ?? prev.interests,
    }));
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setGenerating(true);
    setError(null);
    setRouteLegs([]);
    setSelectedStop(null);

    try {
      const res = await fetch('/api/planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...inputs,
          budget: inputs.budget.trim() || 'Information not verified',
          language: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate itinerary.');
      }
      setPlan(data.itinerary);
      setAvailableRecords(data.availableRecords ?? []);
      setActiveDay(1);
      onNotify('success', lang === 'en' ? 'Personalized itinerary ready.' : 'మీ యాత్రా ప్రణాళిక సిద్ధమైంది.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate itinerary.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setGenerating(false);
    }
  };

  const currentDayObj = plan?.days.find((d) => d.dayNumber === activeDay) ?? plan?.days[0] ?? null;

  const updateDayStops = (dayNumber: number, updater: (stops: TripStop[]) => TripStop[]) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.dayNumber === dayNumber
            ? {
                ...d,
                stops: updater(d.stops).map((s, idx) => ({ ...s, order: idx + 1 })),
              }
            : d,
        ),
      };
    });
  };

  const moveStop = (dayNumber: number, index: number, dir: -1 | 1) => {
    updateDayStops(dayNumber, (stops) => {
      const target = index + dir;
      if (target < 0 || target >= stops.length) return stops;
      const copy = [...stops];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const removeStop = (dayNumber: number, index: number) => {
    updateDayStops(dayNumber, (stops) => stops.filter((_, i) => i !== index));
    setSelectedStop(null);
  };

  const addStopFromDb = () => {
    if (!currentDayObj || !addRecordId) return;
    const rec = availableRecords.find((r) => r.id === addRecordId);
    if (!rec) return;
    updateDayStops(currentDayObj.dayNumber, (stops) => [
      ...stops,
      {
        order: stops.length + 1,
        name: rec.name,
        district: rec.district,
        category: rec.category,
        recommendedDuration: 'Flexible — verify locally',
        openingHours: rec.visitingInfo || 'Information not verified',
        facilities: rec.facilities || 'Information not verified',
        notes: 'Added manually from the Godavari catalog.',
        nearbySuggestion: 'Check Nearby Travel Intelligence below.',
        verificationStatus: rec.verificationStatus,
        lat: rec.lat,
        lng: rec.lng,
      },
    ]);
    setAddRecordId('');
    onNotify('success', `Added ${rec.name} to Day ${currentDayObj.dayNumber}.`);
  };

  const handleDownloadPdf = () => {
    if (!plan) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 48;
    const margin = 44;
    const pageW = doc.internal.pageSize.getWidth() - margin * 2;

    const ensureSpace = (needed: number) => {
      if (y + needed > doc.internal.pageSize.getHeight() - 48) {
        doc.addPage();
        y = 48;
      }
    };

    doc.setFontSize(18);
    doc.setTextColor(21, 59, 46);
    doc.text(plan.title, margin, y);
    y += 22;

    doc.setFontSize(10);
    doc.setTextColor(82, 98, 89);
    const meta = `Start: ${inputs.startingLocation} | Style: ${inputs.tripStyle} | ${inputs.days} Days | ${inputs.travellers} Travellers (${inputs.transport})`;
    doc.text(meta, margin, y);
    y += 18;

    const summaryLines = doc.splitTextToSize(plan.summary, pageW);
    doc.setTextColor(23, 33, 28);
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 14 + 12;

    doc.setFontSize(9);
    doc.setTextColor(142, 105, 30);
    const noticeLines = doc.splitTextToSize(`Notice: ${plan.verificationNotice}`, pageW);
    doc.text(noticeLines, margin, y);
    y += noticeLines.length * 12 + 16;

    plan.days.forEach((day) => {
      ensureSpace(60);
      doc.setFontSize(13);
      doc.setTextColor(21, 59, 46);
      doc.text(`Day ${day.dayNumber}: ${day.theme}`, margin, y);
      y += 16;

      doc.setFontSize(9);
      doc.setTextColor(82, 98, 89);
      const ds = doc.splitTextToSize(day.dailySummary, pageW);
      doc.text(ds, margin, y);
      y += ds.length * 12 + 10;

      day.stops.forEach((s) => {
        ensureSpace(46);
        doc.setFontSize(10);
        doc.setTextColor(23, 33, 28);
        doc.text(`${s.order}. ${s.name} (${s.district} · ${s.category})`, margin + 10, y);
        y += 13;
        doc.setFontSize(8.5);
        doc.setTextColor(82, 98, 89);
        const detail = `Hours: ${s.openingHours} | Facilities: ${s.facilities} | Status: ${s.verificationStatus}`;
        const lines = doc.splitTextToSize(detail, pageW - 14);
        doc.text(lines, margin + 16, y);
        y += lines.length * 11 + 8;
      });
      y += 8;
    });

    ensureSpace(80);
    doc.setFontSize(12);
    doc.setTextColor(21, 59, 46);
    doc.text('Estimated Expenses (Verify Locally)', margin, y);
    y += 15;
    doc.setFontSize(9);
    doc.setTextColor(23, 33, 28);
    [
      `Fuel: ${plan.estimatedExpenses.fuelEstimate}`,
      `Food: ${plan.estimatedExpenses.foodEstimate}`,
      `Accommodation: ${plan.estimatedExpenses.accommodationEstimate}`,
      `Entry: ${plan.estimatedExpenses.entryEstimate}`,
      `Total: ${plan.estimatedExpenses.totalEstimate}`,
    ].forEach((line) => {
      doc.text(line, margin + 10, y);
      y += 13;
    });

    doc.save('godavari-sithralu-trip-plan.pdf');
    onNotify('success', 'PDF itinerary downloaded.');
  };

  const handleWhatsAppShare = () => {
    if (!plan) return;
    const summaryLines = [
      `*${plan.title}*`,
      `${inputs.days} Days · ${inputs.tripStyle} · Start: ${inputs.startingLocation}`,
      '',
      ...plan.days.map(
        (d) =>
          `Day ${d.dayNumber} (${d.theme}): ${d.stops.map((s) => s.name).join(' → ')}`,
      ),
      '',
      'Note: Verify temple timings, distances, and local prices before travel.',
      'Planned via Godavari Sithralu',
    ];
    const url = buildWhatsAppShareUrl(summaryLines.join('\n'));
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleSaveTrip = async () => {
    if (!plan) return;
    if (!user) {
      onSignIn();
      return;
    }
    setSavingTrip(true);
    try {
      const res = await authFetch('/api/planner/trips', {
        method: 'POST',
        body: JSON.stringify({
          title: plan.title,
          inputs,
          itinerary: plan,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error || 'Could not save itinerary.');
      }
      onNotify('success', 'Trip saved to your account.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save trip.');
    } finally {
      setSavingTrip(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="pb-8 border-b border-[#DEE6E1] max-w-3xl">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8E691E] tracking-wide mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{lang === 'en' ? 'AI Smart Trip Planner' : 'స్మార్ట్ ట్రిప్ ప్లానర్'}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
          {lang === 'en' ? 'Plan My Godavari Trip' : 'నా గోదావరి యాత్రను ప్లాన్ చేయండి'}
        </h1>
        <p className="mt-3 text-sm text-[#526259] leading-relaxed">
          {lang === 'en'
            ? 'Built directly from our Konaseema, East Godavari, and West Godavari database records with live Google Maps road routing. Unverified timings, facilities, or expenses are clearly labeled "Information not verified" and never invented.'
            : 'కోనసీమ, తూర్పు మరియు పశ్చిమ గోదావరి డేటాబేస్ రికార్డులు మరియు లైవ్ Google Maps మార్గాలతో వ్యక్తిగతీకరించిన ప్రణాళిక. ధృవీకరించని వివరాలు స్పష్టంగా సూచించబడతాయి.'}
        </p>
      </div>

      {/* Trip Style Presets */}
      <div className="mt-6">
        <div className="text-xs font-semibold text-[#526259] mb-2.5">
          {lang === 'en' ? 'Quick Trip Styles' : 'యాత్ర రకం ఎంచుకోండి'}
        </div>
        <div className="flex flex-wrap gap-2">
          {TRIP_STYLES.map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => applyTripStyle(style)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                inputs.tripStyle === style
                  ? 'bg-[#153B2E] text-white border-[#153B2E]'
                  : 'bg-white text-[#17211C] border-[#DEE6E1] hover:bg-[#F2F6F4]'
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      {/* Intake Form */}
      <form
        onSubmit={handleGenerate}
        className="mt-6 bg-white border border-[#DEE6E1] rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Starting Location' : 'ప్రారంభ స్థలం'}
            </label>
            <input
              required
              value={inputs.startingLocation}
              onChange={(e) => setInputs({ ...inputs, startingLocation: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              placeholder="e.g., Rajahmundry, Vijayawada"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Destination / Tour Scope' : 'గమ్యం / పర్యటన పరిధి'}
            </label>
            <input
              required
              value={inputs.destination}
              onChange={(e) => setInputs({ ...inputs, destination: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              placeholder="Entire Godavari or Amalapuram"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Travel Date' : 'ప్రారంభ తేదీ'}
            </label>
            <input
              type="date"
              value={inputs.startDate}
              onChange={(e) => setInputs({ ...inputs, startDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Return Date' : 'తిరిగి వచ్చే తేదీ'}
            </label>
            <input
              type="date"
              value={inputs.returnDate}
              onChange={(e) => setInputs({ ...inputs, returnDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Days (1–7)' : 'రోజులు'}
            </label>
            <input
              type="number"
              min={1}
              max={7}
              value={inputs.days}
              onChange={(e) => setInputs({ ...inputs, days: Math.max(1, Math.min(7, Number(e.target.value))) })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Travellers' : 'ప్రయాణికులు'}
            </label>
            <input
              type="number"
              min={1}
              max={40}
              value={inputs.travellers}
              onChange={(e) =>
                setInputs({ ...inputs, travellers: Math.max(1, Number(e.target.value)) })
              }
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Adults' : 'పెద్దలు'}
            </label>
            <input
              type="number"
              min={1}
              max={40}
              value={inputs.adults}
              onChange={(e) => setInputs({ ...inputs, adults: Math.max(1, Number(e.target.value)) })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Children' : 'పిల్లలు'}
            </label>
            <input
              type="number"
              min={0}
              max={20}
              value={inputs.children}
              onChange={(e) =>
                setInputs({ ...inputs, children: Math.max(0, Number(e.target.value)) })
              }
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Group Type' : 'బృందం రకం'}
            </label>
            <select
              value={inputs.groupType}
              onChange={(e) => setInputs({ ...inputs, groupType: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white capitalize"
            >
              {GROUP_TYPES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Transport' : 'ప్రయాణ సాధనం'}
            </label>
            <select
              value={inputs.transport}
              onChange={(e) => setInputs({ ...inputs, transport: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white capitalize"
            >
              {TRANSPORTS.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Total Budget (optional)' : 'మొత్తం బడ్జెట్ (ఐచ్ఛికం)'}
            </label>
            <input
              value={inputs.budget}
              onChange={(e) => setInputs({ ...inputs, budget: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              placeholder="e.g., INR 10,000 or leave blank"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#526259] mb-1">
              {lang === 'en' ? 'Accommodation Preference' : 'వసతి ప్రాధాన్యత'}
            </label>
            <input
              value={inputs.accommodation}
              onChange={(e) => setInputs({ ...inputs, accommodation: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              placeholder="Homestay, Budget hotel, Resort, Day trip"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#526259] mb-2">
            {lang === 'en' ? 'Interests' : 'ఆసక్తులు'}
          </label>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const selected = inputs.interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border capitalize cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#0F5C7E] text-white border-[#0F5C7E]'
                      : 'bg-[#FCFDFB] text-[#526259] border-[#DEE6E1] hover:border-[#0F5C7E]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={generating}
            className="px-6 py-2.5 rounded-md bg-[#153B2E] hover:bg-[#1F5140] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {generating
                ? lang === 'en'
                  ? 'Building your Godavari itinerary...'
                  : 'ప్రణాళిక సిద్ధమవుతోంది...'
                : lang === 'en'
                ? 'Generate Smart Itinerary'
                : 'స్మార్ట్ ప్రణాళిక రూపొందించండి'}
            </span>
          </button>
          <span className="text-xs text-[#526259]">
            {lang === 'en'
              ? 'Uses live database records & Google Maps Routes API for road distances.'
              : 'డేటాబేస్ రికార్డులు & Google Maps Routes API ఉపయోగించబడుతుంది.'}
          </span>
        </div>
      </form>

      {error && (
        <div className="mt-6 p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Results */}
      {plan && currentDayObj && (
        <div className="mt-10 space-y-8">
          <div className="bg-[#F2F6F4] border border-[#DEE6E1] rounded-xl p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="max-w-3xl">
              <div className="text-xs font-semibold text-[#8E691E]">
                {inputs.tripStyle} · {inputs.days} Days · {inputs.travellers} Travellers · {inputs.transport}
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#153B2E]">
                {plan.title}
              </h2>
              <p className="mt-2 text-sm text-[#17211C] leading-relaxed">{plan.summary}</p>
              <p className="mt-3 text-xs text-[#8E691E] font-medium">{plan.verificationNotice}</p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="px-3.5 py-2 rounded-md bg-white border border-[#DEE6E1] text-xs font-semibold text-[#153B2E] hover:bg-[#FCFDFB] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="px-3.5 py-2 rounded-md bg-white border border-[#DEE6E1] text-xs font-semibold text-[#153B2E] hover:bg-[#FCFDFB] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" /> WhatsApp
              </button>
              <button
                type="button"
                onClick={handleSaveTrip}
                disabled={savingTrip}
                className="px-3.5 py-2 rounded-md bg-[#153B2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{user ? (savingTrip ? 'Saving...' : 'Save Trip') : 'Sign in to Save'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                className="px-3.5 py-2 rounded-md bg-[#0F5C7E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Regenerate
              </button>
            </div>
          </div>

          {/* Day Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[#DEE6E1] pb-3">
            {plan.days.map((d) => (
              <button
                key={d.dayNumber}
                type="button"
                onClick={() => {
                  setActiveDay(d.dayNumber);
                  setSelectedStop(null);
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                  d.dayNumber === currentDayObj.dayNumber
                    ? 'bg-[#153B2E] text-white'
                    : 'bg-[#F2F6F4] text-[#17211C] hover:bg-[#E2EBE7]'
                }`}
              >
                Day {d.dayNumber}: {d.theme}
              </button>
            ))}
          </div>

          {/* Day View: Stops + Route Map */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-4">
              <div className="p-4 rounded-xl bg-white border border-[#DEE6E1] space-y-2">
                <p className="text-sm text-[#17211C]">{currentDayObj.dailySummary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#DEE6E1] text-xs text-[#526259]">
                  <div className="flex items-start gap-2">
                    <Sunrise className="w-4 h-4 text-[#B58932] shrink-0 mt-0.5" />
                    <span>{currentDayObj.sunriseTip || 'Information not verified'}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Sunset className="w-4 h-4 text-[#0F5C7E] shrink-0 mt-0.5" />
                    <span>{currentDayObj.sunsetTip || 'Information not verified'}</span>
                  </div>
                </div>
              </div>

              {currentDayObj.stops.map((stop, idx) => (
                <article
                  key={`${currentDayObj.dayNumber}-${stop.order}-${stop.name}`}
                  className="p-4 rounded-xl bg-white border border-[#DEE6E1] space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold text-[#0F5C7E] tabular-nums">
                        Stop {stop.order} · {stop.district} · {stop.category} · {stop.verificationStatus}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#153B2E]">
                        {stop.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveStop(currentDayObj.dayNumber, idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move stop up"
                        className="p-1.5 rounded hover:bg-[#F2F6F4] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStop(currentDayObj.dayNumber, idx, 1)}
                        disabled={idx === currentDayObj.stops.length - 1}
                        aria-label="Move stop down"
                        className="p-1.5 rounded hover:bg-[#F2F6F4] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStop(currentDayObj.dayNumber, idx)}
                        aria-label="Remove stop"
                        className="p-1.5 rounded text-[#991B1B] hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#526259] leading-relaxed">{stop.notes}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#DEE6E1] text-[11px] text-[#526259]">
                    <div>
                      <span className="font-semibold text-[#17211C]">Suggested Time:</span>{' '}
                      {stop.recommendedDuration || 'Information not verified'}
                    </div>
                    <div>
                      <span className="font-semibold text-[#17211C]">Opening Hours:</span>{' '}
                      {stop.openingHours || 'Information not verified'}
                    </div>
                    <div>
                      <span className="font-semibold text-[#17211C]">Facilities / Parking:</span>{' '}
                      {stop.facilities || 'Information not verified'}
                    </div>
                    <div>
                      <span className="font-semibold text-[#17211C]">Nearby:</span>{' '}
                      {stop.nearbySuggestion || 'Information not verified'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStop(stop)}
                    className="text-xs font-semibold text-[#0F5C7E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" /> View nearby attractions & food
                  </button>
                </article>
              ))}

              {/* Add stop from DB */}
              <div className="p-4 rounded-xl bg-[#F2F6F4] border border-[#DEE6E1] flex flex-col sm:flex-row gap-2">
                <select
                  value={addRecordId}
                  onChange={(e) => setAddRecordId(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
                >
                  <option value="">Add another destination from catalog...</option>
                  {availableRecords.map((rec) => (
                    <option key={rec.id} value={rec.id}>
                      {rec.name} ({rec.district} · {rec.category})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addStopFromDb}
                  disabled={!addRecordId}
                  className="px-4 py-2 rounded-md bg-[#153B2E] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Stop
                </button>
              </div>
            </div>

            {/* Interactive Route Map */}
            <div className="lg:col-span-6 space-y-4">
              <div className="border border-[#DEE6E1] rounded-xl overflow-hidden bg-white">
                <div className="p-3 border-b border-[#DEE6E1] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#153B2E] inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0F5C7E]" /> Day {currentDayObj.dayNumber} Live Route Map
                  </span>
                  <span className="text-[#526259]">
                    {currentDayObj.stops.filter((s) => s.lat != null && s.lng != null).length} of{' '}
                    {currentDayObj.stops.length} stops mapped
                  </span>
                </div>
                <div className="h-[400px] w-full">
                  {apiKey ? (
                    <APIProvider apiKey={apiKey}>
                      <GoogleMap
                        defaultCenter={GODAVARI_CENTER}
                        defaultZoom={9}
                        mapId="DEMO_MAP_ID"
                        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                        gestureHandling="greedy"
                        className="w-full h-full"
                      >
                        <PlannerRouteLayer
                          stops={currentDayObj.stops}
                          onLegsComputed={setRouteLegs}
                          onRouteError={setRouteError}
                        />
                        {currentDayObj.stops
                          .filter((s) => s.lat != null && s.lng != null)
                          .map((stop) => (
                            <AdvancedMarker
                              key={`${stop.order}-${stop.name}`}
                              position={{ lat: stop.lat!, lng: stop.lng! }}
                              title={stop.name}
                              onClick={() => setSelectedStop(stop)}
                            >
                              <div className="w-7 h-7 rounded-full bg-[#153B2E] text-white text-xs font-bold flex items-center justify-center border-2 border-white shadow">
                                {stop.order}
                              </div>
                            </AdvancedMarker>
                          ))}
                        {selectedStop && selectedStop.lat != null && selectedStop.lng != null && (
                          <InfoWindow
                            position={{ lat: selectedStop.lat, lng: selectedStop.lng }}
                            onCloseClick={() => setSelectedStop(null)}
                          >
                            <div className="text-xs max-w-[200px]">
                              <div className="font-semibold text-[#153B2E]">{selectedStop.name}</div>
                              <div className="text-[#526259] mt-0.5">
                                {selectedStop.district} · {selectedStop.category}
                              </div>
                            </div>
                          </InfoWindow>
                        )}
                      </GoogleMap>
                    </APIProvider>
                  ) : (
                    <div className="h-full flex items-center justify-center p-6 text-center text-xs text-[#526259]">
                      Google Maps key is not configured for live route rendering.
                    </div>
                  )}
                </div>
              </div>

              {/* Verified Live Road Legs */}
              <div className="p-4 rounded-xl bg-white border border-[#DEE6E1]">
                <h3 className="font-display text-base font-semibold text-[#153B2E] mb-2">
                  Live Road Distances & Driving Times
                </h3>
                {routeError ? (
                  <p className="text-xs text-amber-800">{routeError}</p>
                ) : routeLegs.length === 0 ? (
                  <p className="text-xs text-[#526259]">
                    Information not verified — live road routing requires at least two stops with verified coordinates.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#DEE6E1] text-xs">
                    {routeLegs.map((leg, i) => (
                      <li key={i} className="py-2 flex items-center justify-between gap-3">
                        <span className="text-[#17211C] truncate">
                          {leg.from} → {leg.to}
                        </span>
                        <span className="font-semibold text-[#0F5C7E] tabular-nums shrink-0">
                          {leg.distanceText} · {leg.durationText}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Expenses & Hidden Gems */}
              <div className="p-4 rounded-xl bg-white border border-[#DEE6E1] space-y-3">
                <h3 className="font-display text-base font-semibold text-[#153B2E]">
                  Estimated Expenses
                </h3>
                <p className="text-[11px] text-[#8E691E]">{plan.estimatedExpenses.disclaimer}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-[#FCFDFB] border border-[#DEE6E1]">
                    <div className="text-[#526259]">Fuel</div>
                    <div className="font-semibold text-[#17211C] mt-0.5">{plan.estimatedExpenses.fuelEstimate}</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#FCFDFB] border border-[#DEE6E1]">
                    <div className="text-[#526259]">Food</div>
                    <div className="font-semibold text-[#17211C] mt-0.5">{plan.estimatedExpenses.foodEstimate}</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#FCFDFB] border border-[#DEE6E1]">
                    <div className="text-[#526259]">Accommodation</div>
                    <div className="font-semibold text-[#17211C] mt-0.5">{plan.estimatedExpenses.accommodationEstimate}</div>
                  </div>
                  <div className="p-2.5 rounded bg-[#FCFDFB] border border-[#DEE6E1]">
                    <div className="text-[#526259]">Entry</div>
                    <div className="font-semibold text-[#17211C] mt-0.5">{plan.estimatedExpenses.entryEstimate}</div>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#DEE6E1] flex items-center justify-between text-xs font-semibold text-[#153B2E]">
                  <span>Estimated Total Range</span>
                  <span>{plan.estimatedExpenses.totalEstimate}</span>
                </div>
              </div>

              {plan.hiddenGemSuggestions.length > 0 && (
                <div className="p-4 rounded-xl bg-white border border-[#DEE6E1]">
                  <h3 className="font-display text-base font-semibold text-[#153B2E] inline-flex items-center gap-1.5 mb-2">
                    <Sun className="w-4 h-4 text-[#B58932]" /> Discover Hidden Gems
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#526259] list-disc pl-4">
                    {plan.hiddenGemSuggestions.map((gem, idx) => (
                      <li key={idx}>{gem}</li>
                    ))}
                  </ul>
                </div>
              )}

              {plan.accommodationNotes.length > 0 && (
                <div className="p-4 rounded-xl bg-white border border-[#DEE6E1]">
                  <h3 className="font-display text-base font-semibold text-[#153B2E] mb-2">
                    Accommodation Guidance
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#526259] list-disc pl-4">
                    {plan.accommodationNotes.map((n, idx) => (
                      <li key={idx}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {selectedStop && (
            <div className="p-6 rounded-xl bg-white border border-[#DEE6E1]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-[#153B2E]">
                  Around {selectedStop.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedStop(null)}
                  className="text-xs font-semibold text-[#526259] hover:text-[#153B2E] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <NearbyIntelligence
                lat={selectedStop.lat}
                lng={selectedStop.lng}
                district={selectedStop.district}
                excludeName={selectedStop.name}
                lang={lang}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
