import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Heart,
  MessageSquare,
  Search,
  Share2,
  Flag,
  X,
  Upload,
  MapPin,
} from 'lucide-react';
import type { ArchiveItem, CommunityPhoto, DbUser, Language, PageRoute, PhotoComment } from '../types';
import { DISTRICTS, PHOTO_CATEGORIES, getT } from '../i18n/translations';
import { MediaFrame } from '../components/MediaFrame';
import { authFetch } from '../lib/firebase';

interface GalleryPageProps {
  lang: Language;
  photos: CommunityPhoto[];
  likedIds: number[];
  user: DbUser | null;
  onSignIn: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onRefresh: () => Promise<void>;
  onNavigate: (r: PageRoute) => void;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable.'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const GalleryPage: React.FC<GalleryPageProps> = ({
  lang,
  photos,
  likedIds,
  user,
  onSignIn,
  onNotify,
  onRefresh,
  onNavigate,
}) => {
  const t = getT(lang);
  const [category, setCategory] = useState('all');
  const [district, setDistrict] = useState('all');
  const [query, setQuery] = useState('');
  const [activePhoto, setActivePhoto] = useState<CommunityPhoto | null>(null);
  const [comments, setComments] = useState<PhotoComment[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [localLikes, setLocalLikes] = useState<number[]>(likedIds);
  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({});

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [photographerName, setPhotographerName] = useState(user?.displayName || '');
  const [village, setVillage] = useState(user?.village || '');
  const [uploadDistrict, setUploadDistrict] = useState<'Konaseema' | 'East Godavari' | 'West Godavari'>('Konaseema');
  const [locationName, setLocationName] = useState('');
  const [uploadCat, setUploadCat] = useState('nature');
  const [description, setDescription] = useState('');
  const [copyrightOk, setCopyrightOk] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [uploadLat, setUploadLat] = useState('');
  const [uploadLng, setUploadLng] = useState('');
  const [uploadYear, setUploadYear] = useState(String(new Date().getFullYear()));

  // Public Archive Collections view
  const [viewMode, setViewMode] = useState<'community' | 'collections'>('community');
  const [archiveItems, setArchiveItems] = useState<ArchiveItem[]>([]);
  const [archiveTag, setArchiveTag] = useState('all');
  const [archiveYear, setArchiveYear] = useState('all');

  // Report modal state
  const [reportPhoto, setReportPhoto] = useState<CommunityPhoto | null>(null);
  const [reportType, setReportType] = useState<'inappropriate' | 'copyright' | 'removal' | 'inaccuracy'>('copyright');
  const [reportReason, setReportReason] = useState('');
  const [reportEmail, setReportEmail] = useState(user?.email || '');

  useEffect(() => {
    setLocalLikes(likedIds);
  }, [likedIds]);

  useEffect(() => {
    if (user?.displayName && !photographerName) {
      setPhotographerName(user.displayName);
    }
  }, [user, photographerName]);

  useEffect(() => {
    if (!activePhoto) {
      setComments([]);
      return;
    }
    fetch(`/api/photos/${activePhoto.id}/comments`)
      .then((r) => r.json())
      .then((d) => setComments(d.comments ?? []))
      .catch(() => setComments([]));
  }, [activePhoto]);

  useEffect(() => {
    if (viewMode !== 'collections') return;
    const params = new URLSearchParams();
    if (archiveTag !== 'all') params.set('tag', archiveTag);
    if (district !== 'all') params.set('district', district);
    if (archiveYear !== 'all') params.set('year', archiveYear);
    if (query.trim()) params.set('q', query.trim());
    fetch(`/api/archive/public?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setArchiveItems(d.items ?? []))
      .catch(() => setArchiveItems([]));
  }, [viewMode, archiveTag, district, archiveYear, query]);

  const photoOfWeek = photos.find((p) => p.isPhotoOfWeek) ?? photos[0] ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return photos.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (district !== 'all' && p.district !== district) return false;
      if (q) {
        return (
          p.title.toLowerCase().includes(q) ||
          p.photographerName.toLowerCase().includes(q) ||
          p.village.toLowerCase().includes(q) ||
          p.locationName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [photos, category, district, query]);

  const getLikeCount = (p: CommunityPhoto) => likeCounts[p.id] ?? p.likesCount;

  const toggleLike = async (p: CommunityPhoto) => {
    if (!user) {
      onNotify('error', t.common.signInRequired);
      onSignIn();
      return;
    }
    try {
      const res = await authFetch(`/api/photos/${p.id}/like`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update like');
      setLocalLikes((prev) => (data.liked ? [...new Set([...prev, p.id])] : prev.filter((id) => id !== p.id)));
      setLikeCounts((prev) => ({ ...prev, [p.id]: data.likesCount }));
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to like photo.');
    }
  };

  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePhoto) return;
    if (!user) {
      onNotify('error', t.common.signInRequired);
      onSignIn();
      return;
    }
    if (commentBody.trim().length < 2) return;
    try {
      const res = await authFetch(`/api/photos/${activePhoto.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: commentBody.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Comment failed');
      setComments((prev) => [data.comment, ...prev]);
      setCommentBody('');
      onNotify('success', 'Comment posted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not post comment.');
    }
  };

  const sharePhoto = async (p: CommunityPhoto) => {
    const shareText = `${p.title} by ${p.photographerName} — ${p.locationName}, ${p.district} (Godavari Sithralu)`;
    try {
      if (navigator.share) {
        await navigator.share({ title: p.title, text: shareText, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(`${shareText} ${window.location.href}`);
        onNotify('success', 'Photo details copied for sharing.');
      }
    } catch {
      // User canceled share dialog
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 5);
    if (files.length === 0) return;
    try {
      const compressed: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          onNotify('error', 'Please select valid image files (JPEG, PNG, WebP).');
          return;
        }
        compressed.push(await compressImageFile(file));
      }
      setSelectedImages(compressed);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Image processing failed.');
    }
  };

  const submitUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (selectedImages.length === 0) {
      onNotify('error', 'Please choose at least one photograph to upload.');
      return;
    }
    if (!copyrightOk) {
      onNotify('error', 'Please confirm the copyright declaration before submitting.');
      return;
    }
    setUploading(true);
    try {
      const res = await authFetch('/api/photos', {
        method: 'POST',
        body: JSON.stringify({
          title,
          photographerName,
          village,
          district: uploadDistrict,
          locationName,
          category: uploadCat,
          description,
          copyrightAccepted: true,
          images: selectedImages,
          lat: uploadLat ? Number(uploadLat) : null,
          lng: uploadLng ? Number(uploadLng) : null,
          year: uploadYear ? Number(uploadYear) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onNotify('success', data.message || 'Submitted for administrator approval.');
      setUploadOpen(false);
      setTitle('');
      setLocationName('');
      setDescription('');
      setSelectedImages([]);
      setCopyrightOk(false);
      setUploadLat('');
      setUploadLng('');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportPhoto) return;
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photoId: reportPhoto.id,
          reportType,
          reason: reportReason,
          reporterEmail: reportEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit report.');
      onNotify('success', data.message || 'Report submitted.');
      setReportPhoto(null);
      setReportReason('');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Report submission failed.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header + Sub-nav */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#DEE6E1]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Godavari Community Photo Gallery' : 'గోదావరి కమ్యూనిటీ ఫోటో గ్యాలరీ'}
          </h1>
          <p className="mt-2 text-sm text-[#526259] max-w-2xl">
            {lang === 'en'
              ? 'Share your favorite moments from Konaseema, East Godavari, and West Godavari. All uploads are reviewed by administrators before public display.'
              : 'మీ గోదావరి ఫోటోలను పంచుకోండి. అడ్మిన్ ఆమోదం తర్వాత అన్ని చిత్రాలు గ్యాలరీలో ప్రదర్శించబడతాయి.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('community')}
              className={`px-3 py-1.5 text-xs rounded-md cursor-pointer ${
                viewMode === 'community'
                  ? 'font-semibold bg-white text-[#153B2E] shadow-xs'
                  : 'font-medium text-[#526259] hover:text-[#153B2E]'
              }`}
            >
              {t.nav.gallery}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('collections')}
              className={`px-3 py-1.5 text-xs rounded-md cursor-pointer ${
                viewMode === 'collections'
                  ? 'font-semibold bg-white text-[#153B2E] shadow-xs'
                  : 'font-medium text-[#526259] hover:text-[#153B2E]'
              }`}
            >
              {lang === 'en' ? 'Collections' : 'సేకరణలు'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('photomap')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
            >
              {t.nav.photomap}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stories')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-[#526259] hover:text-[#153B2E] cursor-pointer"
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
              setUploadOpen(true);
            }}
            className="px-4 py-2 rounded-md bg-[#153B2E] hover:bg-[#1F5140] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t.nav.upload}</span>
          </button>
        </div>
      </div>

      {/* Photo of the Week spotlight */}
      {photoOfWeek && (
        <section className="mt-10 grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-[#DFC686] bg-white">
          <div
            className="lg:col-span-7 cursor-pointer"
            onClick={() => setActivePhoto(photoOfWeek)}
          >
            <MediaFrame
              src={photoOfWeek.imageUrl}
              alt={photoOfWeek.title}
              aspectClass="aspect-[16/10] lg:h-full"
            />
          </div>
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#B58932]">
              {t.home.photoWeekTitle}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#153B2E]">
              {photoOfWeek.title}
            </h2>
            <p className="mt-3 text-sm text-[#526259] leading-relaxed">{photoOfWeek.description}</p>
            <div className="mt-5 pt-4 border-t border-[#DEE6E1] text-xs text-[#526259] space-y-1">
              <div className="font-semibold text-[#17211C]">{photoOfWeek.photographerName}</div>
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0F5C7E]" />
                <span>
                  {photoOfWeek.locationName} · {photoOfWeek.village} · {photoOfWeek.district}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <div className="mt-10 flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#526259] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, photographer, or village..."
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#DEE6E1] rounded-md"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            aria-label="Filter gallery by district"
            className="px-3 py-2 text-xs font-medium bg-white border border-[#DEE6E1] rounded-md cursor-pointer"
          >
            {DISTRICTS.map((d) => (
              <option key={d.key} value={d.key}>
                {lang === 'en' ? d.en : d.te}
              </option>
            ))}
          </select>
          {viewMode === 'community' ? (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter gallery by category"
              className="px-3 py-2 text-xs font-medium bg-white border border-[#DEE6E1] rounded-md cursor-pointer"
            >
              {PHOTO_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {lang === 'en' ? c.en : c.te}
                </option>
              ))}
            </select>
          ) : (
            <>
              <select
                value={archiveTag}
                onChange={(e) => setArchiveTag(e.target.value)}
                aria-label="Filter collection by category"
                className="px-3 py-2 text-xs font-medium bg-white border border-[#DEE6E1] rounded-md cursor-pointer"
              >
                <option value="all">All Categories</option>
                {[
                  'Konaseema',
                  'East Godavari',
                  'West Godavari',
                  'Famous Temples',
                  'Beaches',
                  'Godavari River',
                  'Backwaters',
                  'Nature and Greenery',
                  'Coconut Farms',
                  'Village Life',
                  'Food and Restaurants',
                  'Sankranti',
                  'Bhogi',
                  'Kanuma',
                  'Festivals',
                  'Cultural Events',
                  'Sunrise and Sunsets',
                  'Photography Spots',
                  'Tourism',
                  'Travel Reels',
                  'Historical Places',
                ].map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={archiveYear === 'all' ? '' : archiveYear}
                onChange={(e) => setArchiveYear(e.target.value.trim() || 'all')}
                placeholder="Year"
                className="w-20 px-2.5 py-2 text-xs bg-white border border-[#DEE6E1] rounded-md tabular-nums"
              />
            </>
          )}
        </div>
      </div>

      {/* Photo Grid / Published Archive Collections */}
      {viewMode === 'collections' ? (
        archiveItems.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#526259]">
            <Camera className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p>No published archive collections yet. Administrators can import and publish items from the Digital Archive.</p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {archiveItems.map((item) => (
              <article key={item.id} className="border border-[#DEE6E1] rounded-xl overflow-hidden bg-white flex flex-col">
                <div className="aspect-[4/3] bg-[#0E1713] overflow-hidden">
                  {item.mediaType === 'video' ? (
                    <video src={item.mediaUrl} controls className="w-full h-full object-cover" />
                  ) : (
                    <img src={item.mediaUrl} alt={item.caption || item.originalFilename} className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-xs text-[#526259]">
                    {item.district || 'Godavari'} {item.year ? `· ${item.year}` : ''}
                  </div>
                  <h3 className="mt-1 font-display text-lg font-semibold text-[#17211C] line-clamp-1">
                    {item.caption || item.originalFilename}
                  </h3>
                  <p className="mt-1 text-xs text-[#526259] line-clamp-2 flex-1">
                    {lang === 'te' && item.descTe ? item.descTe : item.descEn}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-sm text-[#526259]">
          <Camera className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p>{t.common.noResults}</p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((p) => {
            const isLiked = localLikes.includes(p.id);
            return (
              <article key={p.id} className="group border border-[#DEE6E1] rounded-xl overflow-hidden bg-white flex flex-col">
                <div className="cursor-pointer" onClick={() => setActivePhoto(p)}>
                  <MediaFrame src={p.imageUrl} alt={p.title} />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-xs text-[#526259] capitalize">
                    {p.category.replace('_', ' ')} · {p.district}
                    {p.isDemo ? ' · Demo' : ''}
                  </div>
                  <h3
                    onClick={() => setActivePhoto(p)}
                    className="mt-1 font-display text-lg font-semibold text-[#17211C] hover:text-[#0F5C7E] cursor-pointer line-clamp-1"
                  >
                    {p.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#526259] line-clamp-1">
                    {p.photographerName} · {p.village}
                  </p>
                  <div className="mt-3 pt-3 border-t border-[#DEE6E1] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleLike(p)}
                        className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          isLiked ? 'text-[#9A3412] font-semibold' : 'text-[#526259] hover:text-[#153B2E]'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                        <span className="tabular-nums">{getLikeCount(p)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePhoto(p)}
                        className="inline-flex items-center gap-1 text-[#526259] hover:text-[#153B2E] cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Comment</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => sharePhoto(p)}
                        aria-label="Share photo"
                        className="p-1 text-[#526259] hover:text-[#0F5C7E] cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportPhoto(p)}
                        aria-label="Report or request removal"
                        className="p-1 text-[#526259] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Lightbox & Comments Modal */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActivePhoto(null)}
        >
          <div
            className="bg-white max-w-5xl w-full rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lg:col-span-7 bg-[#0E1713] flex items-center justify-center relative">
              <img
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[60vh] lg:max-h-[92vh] object-contain"
              />
              <button
                type="button"
                onClick={() => setActivePhoto(null)}
                aria-label="Close lightbox"
                className="lg:hidden absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="lg:col-span-5 p-6 flex flex-col max-h-[92vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#DEE6E1]">
                <div>
                  <div className="text-xs text-[#526259] capitalize">
                    {activePhoto.category.replace('_', ' ')} · {activePhoto.district}
                  </div>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#153B2E]">
                    {activePhoto.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePhoto(null)}
                  aria-label="Close viewer"
                  className="hidden lg:block p-1.5 rounded-md hover:bg-[#F2F6F4] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="mt-3 text-sm text-[#17211C] leading-relaxed">{activePhoto.description}</p>
              <div className="mt-3 text-xs text-[#526259]">
                Photo by <span className="font-semibold text-[#17211C]">{activePhoto.photographerName}</span> · {activePhoto.locationName}, {activePhoto.village}
              </div>

              <div className="mt-4 pt-3 border-t border-[#DEE6E1] flex items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => toggleLike(activePhoto)}
                  className={`inline-flex items-center gap-1 cursor-pointer ${
                    localLikes.includes(activePhoto.id) ? 'text-[#9A3412] font-semibold' : 'text-[#526259]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${localLikes.includes(activePhoto.id) ? 'fill-current' : ''}`} />
                  <span className="tabular-nums">{getLikeCount(activePhoto)} likes</span>
                </button>
                <button
                  type="button"
                  onClick={() => sharePhoto(activePhoto)}
                  className="inline-flex items-center gap-1 text-[#0F5C7E] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportPhoto(activePhoto)}
                  className="inline-flex items-center gap-1 text-[#991B1B] cursor-pointer ml-auto"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              </div>

              <div className="mt-5 pt-4 border-t border-[#DEE6E1] flex-1 flex flex-col">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#526259] mb-3">
                  Comments ({comments.length})
                </h3>
                <form onSubmit={postComment} className="flex gap-2 mb-4">
                  <input
                    type="text"
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder={user ? 'Write a comment...' : 'Sign in to comment...'}
                    className="flex-1 px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 text-xs font-semibold bg-[#153B2E] text-white rounded-md cursor-pointer"
                  >
                    Post
                  </button>
                </form>
                <div className="space-y-3">
                  {comments.length === 0 ? (
                    <p className="text-xs text-[#526259]">No comments yet.</p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="text-xs border-b border-[#DEE6E1]/70 pb-2">
                        <span className="font-semibold text-[#17211C]">{c.authorName}: </span>
                        <span className="text-[#526259]">{c.body}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multi-photo Upload Modal */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setUploadOpen(false)}
        >
          <form
            onSubmit={submitUpload}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-xl w-full rounded-2xl p-6 sm:p-7 shadow-2xl border border-[#DEE6E1] max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DEE6E1]">
              <h2 className="font-display text-xl font-semibold text-[#153B2E]">
                Upload Godavari Photographs
              </h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="Close upload form"
                className="p-1.5 rounded-md hover:bg-[#F2F6F4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#526259]">
              Select up to 5 original photographs (auto-optimized). Submissions appear publicly after administrator approval.
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#17211C] mb-1">
                Photographs (1–5) *
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFilesSelected}
                className="w-full text-xs border border-[#DEE6E1] rounded-md p-2 cursor-pointer"
              />
              {selectedImages.length > 0 && (
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {selectedImages.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt={`Preview ${i + 1}`}
                      className="w-full aspect-square object-cover rounded-md border border-[#DEE6E1]"
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Photo title *"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <input
                required
                type="text"
                value={photographerName}
                onChange={(e) => setPhotographerName(e.target.value)}
                placeholder="Photographer name *"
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
                value={uploadDistrict}
                onChange={(e) =>
                  setUploadDistrict(e.target.value as 'Konaseema' | 'East Godavari' | 'West Godavari')
                }
                aria-label="District"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
              >
                <option value="Konaseema">Konaseema</option>
                <option value="East Godavari">East Godavari</option>
                <option value="West Godavari">West Godavari</option>
              </select>
              <input
                required
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Specific location *"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <select
                value={uploadCat}
                onChange={(e) => setUploadCat(e.target.value)}
                aria-label="Category"
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
              >
                {PHOTO_CATEGORIES.filter((c) => c.key !== 'all').map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.en}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={uploadLat}
                onChange={(e) => setUploadLat(e.target.value)}
                placeholder="Lat (optional)"
                className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
              />
              <input
                type="text"
                value={uploadLng}
                onChange={(e) => setUploadLng(e.target.value)}
                placeholder="Lng (optional)"
                className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
              />
              <input
                type="number"
                value={uploadYear}
                onChange={(e) => setUploadYear(e.target.value)}
                placeholder="Year"
                className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md tabular-nums"
              />
            </div>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell the story behind this photograph..."
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <label className="flex items-start gap-2 text-xs text-[#526259] cursor-pointer">
              <input
                type="checkbox"
                checked={copyrightOk}
                onChange={(e) => setCopyrightOk(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I declare that I own the rights to these photographs and grant Godavari Sithralu permission to publish them with my credit after admin approval.
              </span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="px-4 py-2 text-sm border border-[#DEE6E1] rounded-md cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-5 py-2 text-sm font-semibold bg-[#153B2E] text-white rounded-md disabled:opacity-60 cursor-pointer"
              >
                {uploading ? 'Submitting...' : 'Submit for Approval'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report / Removal Modal */}
      {reportPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReportPhoto(null)}
        >
          <form
            onSubmit={submitReport}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-md w-full rounded-2xl p-6 shadow-2xl border border-[#DEE6E1] space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#DEE6E1]">
              <h2 className="font-display text-lg font-semibold text-[#153B2E]">
                Report / Removal Request
              </h2>
              <button type="button" onClick={() => setReportPhoto(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#526259]">Photo: {reportPhoto.title}</p>
            <select
              value={reportType}
              onChange={(e) =>
                setReportType(e.target.value as 'inappropriate' | 'copyright' | 'removal' | 'inaccuracy')
              }
              aria-label="Report type"
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
            >
              <option value="copyright">Copyright Concern</option>
              <option value="removal">Photo Removal Request</option>
              <option value="inappropriate">Inappropriate Content</option>
              <option value="inaccuracy">Location Inaccuracy</option>
            </select>
            <input
              type="email"
              value={reportEmail}
              onChange={(e) => setReportEmail(e.target.value)}
              placeholder="Your email (optional, for follow-up)"
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <textarea
              required
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Explain your report or removal request..."
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportPhoto(null)}
                className="px-4 py-2 text-xs border border-[#DEE6E1] rounded-md cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#991B1B] text-white rounded-md cursor-pointer"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
