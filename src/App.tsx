import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type {
  CommunityPhoto,
  CommunityStory,
  DbUser,
  FoodPlace,
  GodavariEvent,
  Itinerary,
  Language,
  PageRoute,
  Place,
  SiteSettings,
  Temple,
} from './types';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Toast, type ToastMessage } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { PlacesPage } from './pages/PlacesPage';
import { TemplesPage } from './pages/TemplesPage';
import { MapPage } from './pages/MapPage';
import { RoadmapsPage } from './pages/RoadmapsPage';
import { FoodPage } from './pages/FoodPage';
import { SankrantiPage } from './pages/SankrantiPage';
import { GalleryPage } from './pages/GalleryPage';
import { StoriesPage } from './pages/StoriesPage';
import { EventsPage } from './pages/EventsPage';
import { AboutPage } from './pages/AboutPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { KnowledgeHubPage } from './pages/KnowledgeHubPage';
import { PhotoMapPage } from './pages/PhotoMapPage';
import { ExperiencesPage } from './pages/ExperiencesPage';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('gs_lang');
    return saved === 'te' ? 'te' : 'en';
  });
  const [route, setRoute] = useState<PageRoute>('home');
  const [mapSearchPreset, setMapSearchPreset] = useState('');
  const [user, setUser] = useState<DbUser | null>(null);
  const [likedIds, setLikedIds] = useState<number[]>([]);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [places, setPlaces] = useState<Place[]>([]);
  const [temples, setTemples] = useState<Temple[]>([]);
  const [food, setFood] = useState<FoodPlace[]>([]);
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [photos, setPhotos] = useState<CommunityPhoto[]>([]);
  const [stories, setStories] = useState<CommunityStory[]>([]);
  const [events, setEvents] = useState<GodavariEvent[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4500);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('gs_lang', lang);
  }, [lang]);

  // Listen for Google Maps Platform Demo Key quota errors
  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  const fetchAllPublic = useCallback(async () => {
    setLoadError(null);
    try {
      const [plR, tpR, fdR, itR, phR, stR, evR, setR] = await Promise.all([
        fetch('/api/places'),
        fetch('/api/temples'),
        fetch('/api/food'),
        fetch('/api/itineraries'),
        auth.currentUser ? authFetch('/api/photos') : fetch('/api/photos'),
        fetch('/api/stories'),
        fetch('/api/events'),
        fetch('/api/settings'),
      ]);

      if (!plR.ok || !tpR.ok || !phR.ok) {
        throw new Error('Could not load Godavari directory data.');
      }

      const [pl, tp, fd, it, ph, st, ev, ss] = await Promise.all([
        plR.json(),
        tpR.json(),
        fdR.json(),
        itR.json(),
        phR.json(),
        stR.json(),
        evR.json(),
        setR.json(),
      ]);

      setPlaces(pl.places ?? []);
      setTemples(tp.temples ?? []);
      setFood(fd.food ?? []);
      setItineraries(it.itineraries ?? []);
      setPhotos(ph.photos ?? []);
      setLikedIds(ph.likedIds ?? []);
      setStories(st.stories ?? []);
      setEvents(ev.events ?? []);
      setSettings(ss.settings ?? {});
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAllPublic();
  }, [fetchAllPublic]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLikedIds([]);
        return;
      }
      try {
        const res = await authFetch('/api/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user ?? null);
          setLikedIds(data.likedPhotoIds ?? []);
        }
      } catch {
        setUser(null);
      }
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      notify('success', 'Signed in successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Sign-in was canceled or failed.');
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      setUser(null);
      setLikedIds([]);
      if (route === 'admin' || route === 'profile') setRoute('home');
      notify('success', 'Signed out.');
    } catch {
      notify('error', 'Could not sign out.');
    }
  };

  const navigate = (nextRoute: PageRoute, searchPreset?: string) => {
    if (nextRoute === 'map' && searchPreset) {
      setMapSearchPreset(searchPreset);
    } else if (nextRoute === 'map') {
      setMapSearchPreset('');
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FCFDFB] text-[#17211C]">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'te' : 'en'))}
        route={route}
        onNavigate={navigate}
        user={user}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {loadError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-900 flex items-center justify-between gap-4">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void fetchAllPublic()}
                className="px-3 py-1.5 rounded-md bg-red-900 text-white text-xs font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center text-sm text-[#526259]">
            Loading Godavari Sithralu...
          </div>
        ) : route === 'home' ? (
          <HomePage
            lang={lang}
            places={places}
            temples={temples}
            food={food}
            itineraries={itineraries}
            photos={photos}
            stories={stories}
            events={events}
            settings={settings}
            onNavigate={navigate}
          />
        ) : route === 'places' ? (
          <PlacesPage lang={lang} places={places} onNavigate={navigate} />
        ) : route === 'temples' ? (
          <TemplesPage lang={lang} temples={temples} onNavigate={navigate} />
        ) : route === 'map' ? (
          <MapPage
            key={mapSearchPreset || 'default-map'}
            lang={lang}
            places={places}
            temples={temples}
            food={food}
            initialSearch={mapSearchPreset}
          />
        ) : route === 'planner' ? (
          <TripPlannerPage
            lang={lang}
            user={user}
            onSignIn={handleSignIn}
            onNotify={notify}
          />
        ) : route === 'knowledge' ? (
          <KnowledgeHubPage lang={lang} onNotify={notify} />
        ) : route === 'photomap' ? (
          <PhotoMapPage lang={lang} onNavigate={navigate} />
        ) : route === 'experiences' ? (
          <ExperiencesPage lang={lang} onNotify={notify} />
        ) : route === 'roadmaps' ? (
          <RoadmapsPage lang={lang} itineraries={itineraries} onNavigate={navigate} />
        ) : route === 'food' ? (
          <FoodPage lang={lang} food={food} onNavigate={navigate} />
        ) : route === 'sankranti' ? (
          <SankrantiPage lang={lang} events={events} onNavigate={navigate} />
        ) : route === 'gallery' ? (
          <GalleryPage
            lang={lang}
            photos={photos}
            likedIds={likedIds}
            user={user}
            onSignIn={handleSignIn}
            onNotify={notify}
            onRefresh={fetchAllPublic}
            onNavigate={navigate}
          />
        ) : route === 'stories' ? (
          <StoriesPage
            lang={lang}
            stories={stories}
            user={user}
            onSignIn={handleSignIn}
            onNotify={notify}
            onNavigate={navigate}
          />
        ) : route === 'events' ? (
          <EventsPage lang={lang} events={events} onNavigate={navigate} />
        ) : route === 'about' ? (
          <AboutPage lang={lang} settings={settings} />
        ) : route === 'profile' ? (
          <ProfilePage
            lang={lang}
            user={user}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onNotify={notify}
            onUserUpdated={(u) => setUser(u)}
          />
        ) : (
          <AdminPage
            user={user}
            onSignIn={handleSignIn}
            onNotify={notify}
            onGlobalRefresh={fetchAllPublic}
          />
        )}
      </main>

      <Footer lang={lang} settings={settings} onNavigate={navigate} />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
