import React, { useEffect, useState } from 'react';
import { Shield, Check, X, Star, Trash2 } from 'lucide-react';
import type {
  CommunityPhoto,
  CommunityStory,
  ContentReport,
  DbUser,
  FoodPlace,
  GodavariEvent,
  PhotoComment,
  Place,
  SiteSettings,
  Temple,
} from '../types';
import { authFetch } from '../lib/firebase';
import { ArchiveAdminPanel } from '../components/ArchiveAdminPanel';
import { KnowledgeAdminPanel } from '../components/KnowledgeAdminPanel';
import { ExperiencesAdminPanel } from '../components/ExperiencesAdminPanel';

type AdminTab =
  | 'photos'
  | 'archive'
  | 'knowledge'
  | 'experiences'
  | 'stories'
  | 'reports'
  | 'places'
  | 'temples'
  | 'events'
  | 'users'
  | 'settings';

interface AdminPageProps {
  user: DbUser | null;
  onSignIn: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onGlobalRefresh: () => Promise<void>;
}

interface AdminData {
  photos: CommunityPhoto[];
  stories: CommunityStory[];
  reports: ContentReport[];
  comments: PhotoComment[];
  users: DbUser[];
  places: Place[];
  temples: Temple[];
  food: FoodPlace[];
  events: GodavariEvent[];
  settings: SiteSettings;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  onSignIn,
  onNotify,
  onGlobalRefresh,
}) => {
  const [tab, setTab] = useState<AdminTab>('photos');
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);

  // Forms
  const [newPlace, setNewPlace] = useState({
    titleEn: '',
    titleTe: '',
    category: 'backwaters',
    district: 'Konaseema',
    village: '',
    descriptionEn: '',
    descriptionTe: '',
    facilities: '',
    travelTips: '',
    lat: '',
    lng: '',
  });
  const [newTemple, setNewTemple] = useState({
    nameEn: '',
    nameTe: '',
    deityEn: '',
    deityTe: '',
    district: 'Konaseema',
    village: '',
    historyEn: '',
    historyTe: '',
    significanceEn: '',
    significanceTe: '',
    timingsNote: '',
  });
  const [newEvent, setNewEvent] = useState({
    titleEn: '',
    titleTe: '',
    eventType: 'sankranti',
    sankrantiDay: 'Sankranti',
    district: 'Konaseema',
    place: '',
    dateNote: '',
    descriptionEn: '',
    descriptionTe: '',
  });
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/overview');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Access denied.');
      setData(json);
      setSettingsDraft(json.settings ?? {});
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load admin panel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      void load();
    }
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <Shield className="w-10 h-10 mx-auto text-[#B58932] mb-3" />
        <h1 className="font-display text-2xl font-semibold text-[#153B2E]">Administrator Access Required</h1>
        <p className="mt-2 text-sm text-[#526259]">
          This moderation console is restricted to verified administrator accounts.
        </p>
        {!user && (
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 px-6 py-2.5 rounded-md bg-[#153B2E] text-white text-sm font-semibold cursor-pointer"
          >
            Sign In with Google
          </button>
        )}
      </div>
    );
  }

  const refreshAll = async () => {
    await Promise.all([load(), onGlobalRefresh()]);
  };

  const updatePhoto = async (id: number, body: { status?: string; isPhotoOfWeek?: boolean }) => {
    const res = await authFetch(`/api/admin/photos/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    if (res.ok) {
      onNotify('success', 'Photo updated.');
      await refreshAll();
    } else onNotify('error', 'Failed to update photo.');
  };

  const deletePhoto = async (id: number) => {
    const res = await authFetch(`/api/admin/photos/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('success', 'Photo deleted.');
      await refreshAll();
    }
  };

  const updateStory = async (id: number, status: 'approved' | 'rejected') => {
    const res = await authFetch(`/api/admin/stories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onNotify('success', `Story ${status}.`);
      await refreshAll();
    }
  };

  const updateReport = async (id: number, status: 'resolved' | 'dismissed') => {
    const res = await authFetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onNotify('success', `Report marked ${status}.`);
      await load();
    }
  };

  const toggleUserRole = async (u: DbUser) => {
    const next = u.role === 'admin' ? 'member' : 'admin';
    const res = await authFetch(`/api/admin/users/${u.id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: next }),
    });
    if (res.ok) {
      onNotify('success', `Updated role to ${next}.`);
      await load();
    }
  };

  const addPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/places', {
      method: 'POST',
      body: JSON.stringify({
        ...newPlace,
        lat: newPlace.lat ? Number(newPlace.lat) : null,
        lng: newPlace.lng ? Number(newPlace.lng) : null,
      }),
    });
    if (res.ok) {
      onNotify('success', 'Place published.');
      setNewPlace({ titleEn: '', titleTe: '', category: 'backwaters', district: 'Konaseema', village: '', descriptionEn: '', descriptionTe: '', facilities: '', travelTips: '', lat: '', lng: '' });
      await refreshAll();
    } else onNotify('error', 'Check required fields.');
  };

  const addTemple = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/temples', {
      method: 'POST',
      body: JSON.stringify(newTemple),
    });
    if (res.ok) {
      onNotify('success', 'Temple published.');
      setNewTemple({ nameEn: '', nameTe: '', deityEn: '', deityTe: '', district: 'Konaseema', village: '', historyEn: '', historyTe: '', significanceEn: '', significanceTe: '', timingsNote: '' });
      await refreshAll();
    } else onNotify('error', 'Check required fields.');
  };

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify({
        ...newEvent,
        sankrantiDay: newEvent.eventType === 'sankranti' ? newEvent.sankrantiDay : null,
      }),
    });
    if (res.ok) {
      onNotify('success', 'Event update published.');
      setNewEvent({ titleEn: '', titleTe: '', eventType: 'sankranti', sankrantiDay: 'Sankranti', district: 'Konaseema', place: '', dateNote: '', descriptionEn: '', descriptionTe: '' });
      await refreshAll();
    } else onNotify('error', 'Check required fields.');
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      onNotify('success', 'Site settings updated.');
      await refreshAll();
    }
  };

  const pendingPhotos = data?.photos.filter((p) => p.status === 'pending').length ?? 0;
  const pendingStories = data?.stories.filter((s) => s.status === 'pending').length ?? 0;
  const openReports = data?.reports.filter((r) => r.status === 'open').length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#DEE6E1] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#153B2E]">Admin Dashboard</h1>
          <p className="mt-1 text-xs text-[#526259] tabular-nums">
            Pending Photos: {pendingPhotos} · Pending Stories: {pendingStories} · Open Reports: {openReports}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5 border-b border-[#DEE6E1] pb-4">
        {(
          [
            'photos',
            'archive',
            'knowledge',
            'experiences',
            'stories',
            'reports',
            'places',
            'temples',
            'events',
            'users',
            'settings',
          ] as AdminTab[]
        ).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md capitalize cursor-pointer ${
              tab === k ? 'bg-[#153B2E] text-white' : 'bg-[#F2F6F4] text-[#17211C] hover:bg-[#E2EBE7]'
            }`}
          >
            {k === 'archive' ? 'Digital Archive' : k}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <p className="py-12 text-sm text-[#526259]">Loading dashboard data...</p>
      ) : (
        <div className="mt-8">
          {tab === 'archive' && <ArchiveAdminPanel onNotify={onNotify} />}
          {tab === 'knowledge' && <KnowledgeAdminPanel onNotify={onNotify} />}
          {tab === 'experiences' && <ExperiencesAdminPanel onNotify={onNotify} />}

          {/* PHOTOS */}
          {data && tab === 'photos' && (
            <div className="space-y-4">
              {data.photos.map((p) => (
                <div
                  key={p.id}
                  className="p-4 border border-[#DEE6E1] rounded-xl bg-white flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      className="w-20 h-16 object-cover rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#17211C] truncate">
                        {p.title} {p.isPhotoOfWeek ? '· ★ Photo of the Week' : ''}
                      </div>
                      <div className="text-xs text-[#526259] capitalize">
                        {p.status} · {p.photographerName} · {p.district}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updatePhoto(p.id, { status: 'approved' })}
                      className="px-2.5 py-1.5 text-xs font-medium bg-[#153B2E] text-white rounded inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePhoto(p.id, { status: 'rejected' })}
                      className="px-2.5 py-1.5 text-xs font-medium border border-[#DEE6E1] rounded inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePhoto(p.id, { status: 'approved', isPhotoOfWeek: true })}
                      className="px-2.5 py-1.5 text-xs font-medium bg-[#B58932] text-white rounded inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" /> Feature
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePhoto(p.id)}
                      className="p-1.5 text-[#991B1B] hover:bg-red-50 rounded cursor-pointer"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* STORIES */}
          {data && tab === 'stories' && (
            <div className="space-y-4">
              {data.stories.map((s) => (
                <div key={s.id} className="p-5 border border-[#DEE6E1] rounded-xl bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#526259] capitalize">
                        {s.status} · {s.authorName} · {s.district}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#17211C]">{s.title}</h3>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => updateStory(s.id, 'approved')}
                        className="px-3 py-1.5 text-xs font-medium bg-[#153B2E] text-white rounded cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStory(s.id, 'rejected')}
                        className="px-3 py-1.5 text-xs font-medium border border-[#DEE6E1] rounded cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#526259] line-clamp-3">{s.content}</p>
                </div>
              ))}
            </div>
          )}

          {/* REPORTS & COMMENTS */}
          {data && tab === 'reports' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#153B2E] mb-3">
                  Content Reports ({data.reports.length})
                </h2>
                {data.reports.length === 0 ? (
                  <p className="text-sm text-[#526259]">No reports submitted.</p>
                ) : (
                  <div className="space-y-3">
                    {data.reports.map((r) => (
                      <div key={r.id} className="p-4 border border-[#DEE6E1] rounded-xl bg-white flex flex-wrap justify-between gap-3">
                        <div>
                          <div className="text-xs font-medium capitalize text-[#8E691E]">
                            {r.reportType} · {r.status}
                          </div>
                          <p className="text-sm text-[#17211C] mt-1">{r.reason}</p>
                          {r.reporterEmail && <p className="text-xs text-[#526259] mt-0.5">{r.reporterEmail}</p>}
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateReport(r.id, 'resolved')}
                            className="px-3 py-1.5 text-xs bg-[#153B2E] text-white rounded cursor-pointer"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateReport(r.id, 'dismissed')}
                            className="px-3 py-1.5 text-xs border border-[#DEE6E1] rounded cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[#153B2E] mb-3">
                  Recent Comments ({data.comments.length})
                </h2>
                <div className="divide-y divide-[#DEE6E1] border border-[#DEE6E1] rounded-xl bg-white">
                  {data.comments.map((c) => (
                    <div key={c.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-semibold">{c.authorName}:</span> {c.body}{' '}
                        <span className="text-[#526259]">({c.status})</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/comments/${c.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: c.status === 'visible' ? 'hidden' : 'visible' }),
                          });
                          await load();
                        }}
                        className="text-[#0F5C7E] font-medium cursor-pointer"
                      >
                        {c.status === 'visible' ? 'Hide' : 'Restore'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PLACES */}
          {data && tab === 'places' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={addPlace} className="lg:col-span-5 bg-white border border-[#DEE6E1] rounded-xl p-5 space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#153B2E]">Add Verified Destination</h2>
                <input required placeholder="Title (English)" value={newPlace.titleEn} onChange={(e) => setNewPlace({ ...newPlace, titleEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Title (Telugu)" value={newPlace.titleTe} onChange={(e) => setNewPlace({ ...newPlace, titleTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={newPlace.district} onChange={(e) => setNewPlace({ ...newPlace, district: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white">
                    <option value="Konaseema">Konaseema</option>
                    <option value="East Godavari">East Godavari</option>
                    <option value="West Godavari">West Godavari</option>
                  </select>
                  <input required placeholder="Category" value={newPlace.category} onChange={(e) => setNewPlace({ ...newPlace, category: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                </div>
                <input required placeholder="Village / Town" value={newPlace.village} onChange={(e) => setNewPlace({ ...newPlace, village: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <textarea required rows={2} placeholder="Description (English)" value={newPlace.descriptionEn} onChange={(e) => setNewPlace({ ...newPlace, descriptionEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <textarea required rows={2} placeholder="Description (Telugu)" value={newPlace.descriptionTe} onChange={(e) => setNewPlace({ ...newPlace, descriptionTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Verified Lat (optional)" value={newPlace.lat} onChange={(e) => setNewPlace({ ...newPlace, lat: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                  <input placeholder="Verified Lng (optional)" value={newPlace.lng} onChange={(e) => setNewPlace({ ...newPlace, lng: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                </div>
                <button type="submit" className="w-full py-2.5 text-xs font-semibold bg-[#153B2E] text-white rounded-md cursor-pointer">
                  Publish Place
                </button>
              </form>
              <div className="lg:col-span-7 space-y-2">
                {data.places.map((p) => (
                  <div key={p.id} className="p-4 border border-[#DEE6E1] rounded-lg bg-white flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">{p.titleEn}</div>
                      <div className="text-xs text-[#526259]">{p.district} · {p.isVerified ? 'Verified' : 'Demo'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/places/${p.id}`, { method: 'DELETE' });
                        await refreshAll();
                      }}
                      className="text-[#991B1B] p-1 cursor-pointer"
                      aria-label="Delete place"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TEMPLES */}
          {data && tab === 'temples' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={addTemple} className="lg:col-span-5 bg-white border border-[#DEE6E1] rounded-xl p-5 space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#153B2E]">Add Verified Temple</h2>
                <input required placeholder="Temple Name (English)" value={newTemple.nameEn} onChange={(e) => setNewTemple({ ...newTemple, nameEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Temple Name (Telugu)" value={newTemple.nameTe} onChange={(e) => setNewTemple({ ...newTemple, nameTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Deity (English)" value={newTemple.deityEn} onChange={(e) => setNewTemple({ ...newTemple, deityEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Deity (Telugu)" value={newTemple.deityTe} onChange={(e) => setNewTemple({ ...newTemple, deityTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={newTemple.district} onChange={(e) => setNewTemple({ ...newTemple, district: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white">
                    <option value="Konaseema">Konaseema</option>
                    <option value="East Godavari">East Godavari</option>
                    <option value="West Godavari">West Godavari</option>
                  </select>
                  <input required placeholder="Village" value={newTemple.village} onChange={(e) => setNewTemple({ ...newTemple, village: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                </div>
                <input placeholder="Verified timings" value={newTemple.timingsNote} onChange={(e) => setNewTemple({ ...newTemple, timingsNote: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <textarea required rows={2} placeholder="History (English)" value={newTemple.historyEn} onChange={(e) => setNewTemple({ ...newTemple, historyEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <textarea required rows={2} placeholder="History (Telugu)" value={newTemple.historyTe} onChange={(e) => setNewTemple({ ...newTemple, historyTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Significance (English)" value={newTemple.significanceEn} onChange={(e) => setNewTemple({ ...newTemple, significanceEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Significance (Telugu)" value={newTemple.significanceTe} onChange={(e) => setNewTemple({ ...newTemple, significanceTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <button type="submit" className="w-full py-2.5 text-xs font-semibold bg-[#153B2E] text-white rounded-md cursor-pointer">
                  Publish Temple
                </button>
              </form>
              <div className="lg:col-span-7 space-y-2">
                {data.temples.map((tp) => (
                  <div key={tp.id} className="p-4 border border-[#DEE6E1] rounded-lg bg-white flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">{tp.nameEn}</div>
                      <div className="text-xs text-[#526259]">{tp.district} · {tp.isVerified ? 'Verified' : 'Demo'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/temples/${tp.id}`, { method: 'DELETE' });
                        await refreshAll();
                      }}
                      className="text-[#991B1B] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EVENTS */}
          {data && tab === 'events' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={addEvent} className="lg:col-span-5 bg-white border border-[#DEE6E1] rounded-xl p-5 space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#153B2E]">Publish Festival / Event</h2>
                <input required placeholder="Title (English)" value={newEvent.titleEn} onChange={(e) => setNewEvent({ ...newEvent, titleEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Title (Telugu)" value={newEvent.titleTe} onChange={(e) => setNewEvent({ ...newEvent, titleTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={newEvent.eventType} onChange={(e) => setNewEvent({ ...newEvent, eventType: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white">
                    <option value="sankranti">Sankranti</option>
                    <option value="festival">Festival</option>
                    <option value="cultural">Cultural</option>
                    <option value="tourism">Tourism</option>
                    <option value="photography">Photography</option>
                  </select>
                  <select value={newEvent.district} onChange={(e) => setNewEvent({ ...newEvent, district: e.target.value })} className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white">
                    <option value="Konaseema">Konaseema</option>
                    <option value="East Godavari">East Godavari</option>
                    <option value="West Godavari">West Godavari</option>
                  </select>
                </div>
                {newEvent.eventType === 'sankranti' && (
                  <select value={newEvent.sankrantiDay} onChange={(e) => setNewEvent({ ...newEvent, sankrantiDay: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white">
                    <option value="Bhogi">Bhogi</option>
                    <option value="Sankranti">Sankranti</option>
                    <option value="Kanuma">Kanuma</option>
                  </select>
                )}
                <input required placeholder="Place / Venue" value={newEvent.place} onChange={(e) => setNewEvent({ ...newEvent, place: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <input required placeholder="Date / Schedule note" value={newEvent.dateNote} onChange={(e) => setNewEvent({ ...newEvent, dateNote: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <textarea required rows={2} placeholder="Description (English)" value={newEvent.descriptionEn} onChange={(e) => setNewEvent({ ...newEvent, descriptionEn: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <textarea required rows={2} placeholder="Description (Telugu)" value={newEvent.descriptionTe} onChange={(e) => setNewEvent({ ...newEvent, descriptionTe: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md" />
                <button type="submit" className="w-full py-2.5 text-xs font-semibold bg-[#153B2E] text-white rounded-md cursor-pointer">
                  Publish Update
                </button>
              </form>
              <div className="lg:col-span-7 space-y-2">
                {data.events.map((ev) => (
                  <div key={ev.id} className="p-4 border border-[#DEE6E1] rounded-lg bg-white flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">{ev.titleEn}</div>
                      <div className="text-xs text-[#526259]">{ev.eventType} · {ev.district} · {ev.dateNote}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/events/${ev.id}`, { method: 'DELETE' });
                        await refreshAll();
                      }}
                      className="text-[#991B1B] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* USERS */}
          {data && tab === 'users' && (
            <div className="overflow-x-auto border border-[#DEE6E1] rounded-xl bg-white">
              <table className="w-full text-sm">
                <thead className="bg-[#F2F6F4] text-left text-xs text-[#526259]">
                  <tr>
                    <th className="p-3">User</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Role</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEE6E1]">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3 font-medium">{u.displayName || 'Member'}</td>
                      <td className="p-3 text-xs text-[#526259]">{u.email}</td>
                      <td className="p-3 capitalize text-xs">{u.role}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleUserRole(u)}
                          className="text-xs font-semibold text-[#0F5C7E] hover:underline cursor-pointer"
                        >
                          Make {u.role === 'admin' ? 'Member' : 'Admin'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* SETTINGS */}
          {data && tab === 'settings' && (
            <form onSubmit={saveSettings} className="max-w-xl bg-white border border-[#DEE6E1] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#153B2E]">Site & Social Configuration</h2>
              {[
                { key: 'instagram_handle', label: 'Instagram Handle' },
                { key: 'instagram_url', label: 'Instagram URL' },
                { key: 'youtube_url', label: 'YouTube URL' },
                { key: 'contact_email', label: 'Contact Email' },
                { key: 'announcement', label: 'Homepage Announcement Banner' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-semibold text-[#526259] mb-1">{field.label}</label>
                  <input
                    type="text"
                    value={settingsDraft[field.key] ?? ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, [field.key]: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
                  />
                </div>
              ))}
              <button type="submit" className="px-5 py-2.5 text-xs font-semibold bg-[#153B2E] text-white rounded-md cursor-pointer">
                Save Settings
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
