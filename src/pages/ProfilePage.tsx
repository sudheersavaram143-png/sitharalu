import React, { useEffect, useState } from 'react';
import { LogOut, User as UserIcon } from 'lucide-react';
import type { CommunityPhoto, CommunityStory, DbUser, Language } from '../types';
import { getT } from '../i18n/translations';
import { authFetch } from '../lib/firebase';
import { MediaFrame } from '../components/MediaFrame';

interface ProfilePageProps {
  lang: Language;
  user: DbUser | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onUserUpdated: (u: DbUser) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  lang,
  user,
  onSignIn,
  onSignOut,
  onNotify,
  onUserUpdated,
}) => {
  const t = getT(lang);
  const [myPhotos, setMyPhotos] = useState<CommunityPhoto[]>([]);
  const [myStories, setMyStories] = useState<CommunityStory[]>([]);
  const [likedCount, setLikedCount] = useState(0);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [village, setVillage] = useState(user?.village || '');
  const [district, setDistrict] = useState(user?.district || 'Konaseema');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName || '');
    setVillage(user.village || '');
    setDistrict(user.district || 'Konaseema');
    setBio(user.bio || '');
    authFetch('/api/me')
      .then((r) => r.json())
      .then((d) => {
        setMyPhotos(d.myPhotos ?? []);
        setMyStories(d.myStories ?? []);
        setLikedCount((d.likedPhotoIds ?? []).length);
      })
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <UserIcon className="w-10 h-10 mx-auto text-[#526259] mb-3" />
        <h1 className="font-display text-2xl font-semibold text-[#153B2E]">Sign in to manage your profile</h1>
        <p className="mt-2 text-sm text-[#526259]">Track uploaded photographs, submitted stories, and liked shots.</p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 px-6 py-2.5 rounded-md bg-[#153B2E] text-white text-sm font-semibold cursor-pointer"
        >
          {t.nav.signIn} with Google
        </button>
      </div>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify({ displayName, village, district, bio }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      onUserUpdated(data.user);
      onNotify('success', 'Profile updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DEE6E1]">
        <div className="flex items-center gap-4">
          {user.photoUrl ? (
            <img
              src={user.photoUrl}
              alt={user.displayName || 'Profile'}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-[#DEE6E1]"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#153B2E] text-white flex items-center justify-center font-semibold text-lg">
              {(user.displayName || user.email).slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#153B2E]">
              {user.displayName || user.email}
            </h1>
            <p className="text-xs text-[#526259]">
              {user.email} · Role: <span className="capitalize font-medium">{user.role}</span> ·{' '}
              <span className="tabular-nums">{likedCount}</span> liked photos
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="px-4 py-2 rounded-md border border-[#DEE6E1] text-xs font-medium text-[#17211C] hover:bg-[#F2F6F4] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t.nav.signOut}</span>
        </button>
      </div>

      <form onSubmit={save} className="bg-white border border-[#DEE6E1] rounded-2xl p-6 space-y-4 max-w-2xl">
        <h2 className="font-display text-xl font-semibold text-[#153B2E]">Profile Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Display name"
            className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
          />
          <input
            type="text"
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            placeholder="Village / Town"
            className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
          />
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            aria-label="District"
            className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
          >
            <option value="Konaseema">Konaseema</option>
            <option value="East Godavari">East Godavari</option>
            <option value="West Godavari">West Godavari</option>
          </select>
        </div>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Short bio (photography style, favorite places)..."
          className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-md bg-[#153B2E] text-white text-xs font-semibold cursor-pointer"
        >
          {saving ? 'Saving...' : t.common.save}
        </button>
      </form>

      <div>
        <h2 className="font-display text-xl font-semibold text-[#153B2E] mb-4">
          My Uploaded Photographs ({myPhotos.length})
        </h2>
        {myPhotos.length === 0 ? (
          <p className="text-sm text-[#526259]">You have not uploaded any photographs yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {myPhotos.map((p) => (
              <div key={p.id} className="border border-[#DEE6E1] rounded-xl overflow-hidden bg-white">
                <MediaFrame src={p.imageUrl} alt={p.title} />
                <div className="p-3">
                  <div className="text-sm font-semibold text-[#17211C] truncate">{p.title}</div>
                  <div className="text-xs text-[#526259] capitalize mt-0.5">
                    Status: {p.status} · {p.district}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="font-display text-xl font-semibold text-[#153B2E] mb-4">
          My Submitted Stories ({myStories.length})
        </h2>
        {myStories.length === 0 ? (
          <p className="text-sm text-[#526259]">You have not submitted any stories yet.</p>
        ) : (
          <div className="divide-y divide-[#DEE6E1] border-t border-b border-[#DEE6E1]">
            {myStories.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#17211C]">{s.title}</div>
                  <div className="text-xs text-[#526259]">{s.village} · {s.district}</div>
                </div>
                <span className="text-xs capitalize text-[#8E691E] font-medium">{s.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
