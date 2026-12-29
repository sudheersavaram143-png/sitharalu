import React, { useState } from 'react';
import { PenLine, X } from 'lucide-react';
import type { CommunityStory, DbUser, Language, PageRoute } from '../types';
import { getT } from '../i18n/translations';
import { MediaFrame } from '../components/MediaFrame';
import { authFetch } from '../lib/firebase';

interface StoriesPageProps {
  lang: Language;
  stories: CommunityStory[];
  user: DbUser | null;
  onSignIn: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onNavigate: (r: PageRoute) => void;
}

export const StoriesPage: React.FC<StoriesPageProps> = ({
  lang,
  stories,
  user,
  onSignIn,
  onNotify,
  onNavigate,
}) => {
  const t = getT(lang);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState(user?.displayName || '');
  const [village, setVillage] = useState(user?.village || '');
  const [district, setDistrict] = useState<'Konaseema' | 'East Godavari' | 'West Godavari'>('Konaseema');
  const [category, setCategory] = useState('Travel Experience');
  const [content, setContent] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch('/api/stories', {
        method: 'POST',
        body: JSON.stringify({ title, authorName, village, district, category, content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit story.');
      onNotify('success', data.message || 'Story submitted for review.');
      setOpen(false);
      setTitle('');
      setContent('');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Story submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#DEE6E1]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Godavari Stories' : 'గోదావరి కథలు'}
          </h1>
          <p className="mt-2 text-sm text-[#526259] max-w-2xl">
            {lang === 'en'
              ? 'Travel experiences, village histories, local traditions, and memories published after administrator review.'
              : 'ప్రయాణ అనుభవాలు, గ్రామ చరిత్రలు మరియు సంప్రదాయ గాథలను పంచుకోండి.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] rounded-lg">
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
            >
              {t.nav.gallery}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stories')}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-white text-[#153B2E] shadow-xs cursor-pointer"
            >
              {t.nav.stories}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
            >
              {t.nav.events}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                onNotify('error', t.common.signInRequired);
                onSignIn();
                return;
              }
              setOpen(true);
            }}
            className="px-4 py-2 rounded-md bg-[#153B2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Submit a Story</span>
          </button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        {stories.map((s) => (
          <article key={s.id} className="border border-[#DEE6E1] rounded-2xl overflow-hidden bg-white flex flex-col">
            <MediaFrame src={s.imageUrl} alt={s.title} aspectClass="aspect-[16/9]" />
            <div className="p-6 flex-1 flex flex-col">
              <div className="text-xs text-[#526259]">
                {s.category} · {s.village} · {s.district}
                {s.isDemo ? ' · Demo' : ''}
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[#153B2E]">{s.title}</h2>
              <p className="mt-3 text-sm text-[#17211C] leading-relaxed whitespace-pre-line flex-1">
                {s.content}
              </p>
              <div className="mt-5 pt-3 border-t border-[#DEE6E1] text-xs text-[#526259]">
                By <span className="font-semibold text-[#17211C]">{s.authorName}</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-xl w-full rounded-2xl p-6 shadow-2xl border border-[#DEE6E1] space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#DEE6E1]">
              <h2 className="font-display text-xl font-semibold text-[#153B2E]">Share Your Godavari Story</h2>
              <button type="button" onClick={() => setOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Story title *"
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Author name *"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <input
                required
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Village *"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <select
                value={district}
                onChange={(e) =>
                  setDistrict(e.target.value as 'Konaseema' | 'East Godavari' | 'West Godavari')
                }
                aria-label="District"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
              >
                <option value="Konaseema">Konaseema</option>
                <option value="East Godavari">East Godavari</option>
                <option value="West Godavari">West Godavari</option>
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Category"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
              >
                <option>Travel Experience</option>
                <option>Village History</option>
                <option>Traditions & Culture</option>
                <option>Food & Craft</option>
              </select>
            </div>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your experience or village story..."
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 text-sm border border-[#DEE6E1] rounded-md cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-semibold bg-[#153B2E] text-white rounded-md cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Story'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
