import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckSquare,
  Download,
  Eye,
  EyeOff,
  FolderPlus,
  Instagram,
  Loader2,
  Sparkles,
  Square,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import type { ArchiveAlbum, ArchiveItem } from '../types';
import { authFetch } from '../lib/firebase';

const DEFAULT_ARCHIVE_CATEGORIES = [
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
  'Uncategorized',
];

function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      if (!file.type.startsWith('image/')) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

interface ArchiveAdminPanelProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const ArchiveAdminPanel: React.FC<ArchiveAdminPanelProps> = ({ onNotify }) => {
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [albums, setAlbums] = useState<ArchiveAlbum[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_ARCHIVE_CATEGORIES);
  const [counts, setCounts] = useState({ imported: 0, reviewed: 0, published: 0, featured: 0 });
  const [loading, setLoading] = useState(true);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [filterCat, setFilterCat] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [search, setSearch] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [zipBusy, setZipBusy] = useState(false);
  const [igBusy, setIgBusy] = useState(false);
  const [classifyingId, setClassifyingId] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [bulkTag, setBulkTag] = useState('');
  const [bulkAlbumId, setBulkAlbumId] = useState('');
  const [newAlbumName, setNewAlbumName] = useState('');

  const [editing, setEditing] = useState<ArchiveItem | null>(null);
  const [editDraft, setEditDraft] = useState({
    caption: '',
    descEn: '',
    descTe: '',
    village: '',
    mandal: '',
    district: 'Konaseema',
    lat: '',
    lng: '',
    albumId: '',
    tags: [] as string[],
    isFeatured: false,
    isPublished: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/archive');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load archive.');
      setItems(data.items ?? []);
      setAlbums(data.albums ?? []);
      setCounts(data.counts ?? { imported: 0, reviewed: 0, published: 0, featured: 0 });
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load archive.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleBulkFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, 20);
    setUploading(true);
    try {
      const prepared: Array<{
        filename: string;
        mediaType: 'image' | 'video';
        dataUrl: string;
      }> = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setUploadProgress(`Preparing ${i + 1}/${files.length}: ${f.name}`);
        const mediaType = f.type.startsWith('video/') ? 'video' : 'image';
        const dataUrl = await compressImageFile(f);
        if (dataUrl.length > 4_900_000) {
          onNotify('error', `Skipped ${f.name}: exceeds 3.5 MB compressed limit.`);
          continue;
        }
        prepared.push({ filename: f.name, mediaType, dataUrl });
      }
      if (prepared.length === 0) {
        setUploading(false);
        setUploadProgress(null);
        return;
      }
      setUploadProgress(`Uploading ${prepared.length} file(s) to private archive...`);
      const res = await authFetch('/api/admin/archive/upload', {
        method: 'POST',
        body: JSON.stringify({ files: prepared }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onNotify(
        'success',
        `Imported ${data.added} item(s). Duplicates skipped: ${data.duplicates}.`,
      );
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Bulk upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleZipImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onNotify('error', 'ZIP exceeds 25 MB limit. Split exports or use Bulk Media Upload.');
      return;
    }
    setZipBusy(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read ZIP file.'));
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(file);
      });
      const res = await authFetch('/api/admin/archive/import-zip', {
        method: 'POST',
        body: JSON.stringify({ zipBase64: base64 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ZIP import failed.');
      onNotify(
        'success',
        `ZIP imported: ${data.added} added, ${data.duplicates} duplicates, ${data.metadataMatched} captions matched.`,
      );
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'ZIP import failed.');
    } finally {
      setZipBusy(false);
    }
  };

  const handleInstagramSync = async () => {
    setIgBusy(true);
    try {
      const res = await authFetch('/api/admin/archive/instagram-sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Instagram sync unavailable.');
      onNotify('success', `Synced ${data.added} item(s). Duplicates skipped: ${data.duplicates}.`);
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Instagram sync unavailable.');
    } finally {
      setIgBusy(false);
    }
  };

  const handleClassify = async (id: number) => {
    setClassifyingId(id);
    try {
      const res = await authFetch(`/api/admin/archive/${id}/classify`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI classification failed.');
      onNotify(
        'success',
        `AI suggested: ${(data.suggestion?.tags ?? []).join(', ')} (review before publishing).`,
      );
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'AI classification failed.');
    } finally {
      setClassifyingId(null);
    }
  };

  const runBulkAction = async (payload: Record<string, unknown>, msg: string) => {
    if (selectedIds.length === 0) return;
    const res = await authFetch('/api/admin/archive/bulk', {
      method: 'PATCH',
      body: JSON.stringify({ ids: selectedIds, ...payload }),
    });
    if (res.ok) {
      onNotify('success', msg);
      setSelectedIds([]);
      await load();
    } else onNotify('error', 'Bulk update failed.');
  };

  const createAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlbumName.trim()) return;
    const res = await authFetch('/api/admin/archive/albums', {
      method: 'POST',
      body: JSON.stringify({ titleEn: newAlbumName.trim() }),
    });
    if (res.ok) {
      setNewAlbumName('');
      onNotify('success', 'Album created.');
      await load();
    }
  };

  const exportMetadata = async (format: 'json' | 'xlsx') => {
    const res = await authFetch('/api/admin/archive/export');
    const data = await res.json();
    if (!res.ok) {
      onNotify('error', 'Export failed.');
      return;
    }
    if (format === 'json') {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'godavari-sithralu-archive-metadata.json';
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const ws = XLSX.utils.json_to_sheet(data.rows ?? []);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Archive');
      XLSX.writeFile(wb, 'godavari-sithralu-archive-metadata.xlsx');
    }
    onNotify('success', `Exported archive metadata (${format.toUpperCase()}).`);
  };

  const openEdit = (item: ArchiveItem) => {
    setEditing(item);
    setEditDraft({
      caption: item.caption || '',
      descEn: item.descEn || '',
      descTe: item.descTe || '',
      village: item.village || '',
      mandal: item.mandal || '',
      district: item.district || 'Konaseema',
      lat: item.lat != null ? String(item.lat) : '',
      lng: item.lng != null ? String(item.lng) : '',
      albumId: item.albumId != null ? String(item.albumId) : '',
      tags: parseTags(item.tagsJson),
      isFeatured: item.isFeatured,
      isPublished: item.isPublished,
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await authFetch(`/api/admin/archive/${editing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...editDraft,
        lat: editDraft.lat === '' ? null : Number(editDraft.lat),
        lng: editDraft.lng === '' ? null : Number(editDraft.lng),
        albumId: editDraft.albumId === '' ? null : Number(editDraft.albumId),
      }),
    });
    if (res.ok) {
      onNotify('success', 'Archive item saved.');
      setEditing(null);
      await load();
    } else onNotify('error', 'Could not save changes.');
  };

  const years = Array.from(new Set(items.map((i) => i.year).filter((y): y is number => y != null))).sort(
    (a, b) => b - a,
  );

  const filtered = items.filter((item) => {
    if (filterStatus === 'published' && !item.isPublished) return false;
    if (filterStatus === 'private' && item.isPublished) return false;
    if (filterStatus === 'featured' && !item.isFeatured) return false;
    if (filterYear !== 'all' && String(item.year ?? '') !== filterYear) return false;
    if (filterCat !== 'all' && !parseTags(item.tagsJson).includes(filterCat)) return false;
    if (search.trim()) {
      const hay = `${item.originalFilename} ${item.caption} ${item.village} ${item.district}`.toLowerCase();
      if (!hay.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      {/* Banner & KPIs */}
      <div className="bg-[#153B2E] text-white rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#DFC686] font-semibold inline-flex items-center gap-1.5">
            <Archive className="w-3.5 h-3.5" />
            <span>PRIVATE ADMIN-ONLY MODULE</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-semibold">
            Godavari Sithralu Digital Archive
          </h2>
          <p className="mt-1 text-xs text-white/75">
            All imported media stays private until you explicitly publish selected items to the public gallery collections.
          </p>
        </div>
        <div className="grid grid-cols-4 gap-4 text-center tabular-nums">
          <div>
            <div className="text-2xl font-semibold">{counts.imported}</div>
            <div className="text-[10px] text-white/70">Imported</div>
          </div>
          <div>
            <div className="text-2xl font-semibold">{counts.reviewed}</div>
            <div className="text-[10px] text-white/70">Reviewed</div>
          </div>
          <div>
            <div className="text-2xl font-semibold text-[#DFC686]">{counts.published}</div>
            <div className="text-[10px] text-white/70">Published</div>
          </div>
          <div>
            <div className="text-2xl font-semibold">{counts.featured}</div>
            <div className="text-[10px] text-white/70">Featured</div>
          </div>
        </div>
      </div>

      {/* 3 Import Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* A: Instagram Export ZIP */}
        <div className="p-4 bg-white border border-[#DEE6E1] rounded-xl space-y-2.5">
          <div className="text-xs font-semibold text-[#153B2E]">A. Official Instagram Export ZIP</div>
          <p className="text-[11px] text-[#526259]">
            Upload the ZIP downloaded from Instagram Accounts Center (max 25 MB per batch). Parses captions, dates, and skips duplicates by SHA-256 hash.
          </p>
          <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold bg-[#153B2E] text-white rounded-md cursor-pointer">
            {zipBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{zipBusy ? 'Importing ZIP...' : 'Select Instagram ZIP'}</span>
            <input type="file" accept=".zip" className="hidden" disabled={zipBusy} onChange={handleZipImport} />
          </label>
        </div>

        {/* B: Bulk Drag & Drop */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleBulkFiles(e.dataTransfer.files);
          }}
          className={`p-4 border-2 border-dashed rounded-xl space-y-2 transition-colors ${
            dragOver ? 'border-[#0F5C7E] bg-[#F2F6F4]' : 'border-[#DEE6E1] bg-white'
          }`}
        >
          <div className="text-xs font-semibold text-[#153B2E]">B. Bulk Photo & Video Upload</div>
          <p className="text-[11px] text-[#526259]">
            Drag and drop up to 20 images/videos here. Images are compressed automatically before upload.
          </p>
          <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold bg-[#0F5C7E] text-white rounded-md cursor-pointer">
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{uploading ? 'Uploading...' : 'Choose Files'}</span>
            <input
              type="file"
              accept="image/*,video/mp4"
              multiple
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                void handleBulkFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
          {uploadProgress && <div className="text-[11px] text-[#0F5C7E]">{uploadProgress}</div>}
        </div>

        {/* C: Optional Meta Graph API Sync */}
        <div className="p-4 bg-white border border-[#DEE6E1] rounded-xl space-y-2.5">
          <div className="text-xs font-semibold text-[#153B2E]">C. Official Instagram Graph API</div>
          <p className="text-[11px] text-[#526259]">
            Sync recent media from a Meta-approved Creator/Business account using server env <code>INSTAGRAM_ACCESS_TOKEN</code>. No passwords or scraping.
          </p>
          <button
            type="button"
            disabled={igBusy}
            onClick={handleInstagramSync}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold border border-[#153B2E] text-[#153B2E] rounded-md hover:bg-[#F2F6F4] cursor-pointer"
          >
            {igBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Instagram className="w-3.5 h-3.5" />}
            <span>{igBusy ? 'Syncing...' : 'Sync via Graph API'}</span>
          </button>
        </div>
      </div>

      {/* Albums & Export Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F2F6F4] p-4 rounded-xl border border-[#DEE6E1]">
        <form onSubmit={createAlbum} className="flex items-center gap-2">
          <input
            placeholder="New album title..."
            value={newAlbumName}
            onChange={(e) => setNewAlbumName(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[#DEE6E1] rounded-md bg-white"
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold bg-[#153B2E] text-white rounded-md inline-flex items-center gap-1 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Add Album
          </button>
        </form>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void exportMetadata('xlsx')}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#DEE6E1] rounded-md inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => void exportMetadata('json')}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#DEE6E1] rounded-md inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input
          placeholder="Search filename, caption, village..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
        />
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
        >
          <option value="all">All 22 Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
        >
          <option value="all">All Visibility</option>
          <option value="private">Private Only</option>
          <option value="published">Published</option>
          <option value="featured">Featured</option>
        </select>
        <select
          value={filterYear}
          onChange={(e) => setFilterYear(e.target.value)}
          className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
        >
          <option value="all">All Years</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3 bg-[#FCFDFB] border border-[#153B2E] rounded-lg flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#153B2E] mr-2">{selectedIds.length} selected</span>
          <button
            type="button"
            onClick={() => void runBulkAction({ isPublished: true }, 'Published selected items.')}
            className="px-2.5 py-1.5 bg-[#153B2E] text-white rounded inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Publish
          </button>
          <button
            type="button"
            onClick={() => void runBulkAction({ isPublished: false }, 'Moved selected items to private.')}
            className="px-2.5 py-1.5 border border-[#DEE6E1] rounded inline-flex items-center gap-1 cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" /> Unpublish
          </button>
          <button
            type="button"
            onClick={() => void runBulkAction({ isFeatured: true }, 'Marked selected as featured.')}
            className="px-2.5 py-1.5 bg-[#B58932] text-white rounded inline-flex items-center gap-1 cursor-pointer"
          >
            <Star className="w-3.5 h-3.5" /> Feature
          </button>
          <select
            value={bulkTag}
            onChange={(e) => setBulkTag(e.target.value)}
            className="px-2 py-1.5 border border-[#DEE6E1] rounded bg-white"
          >
            <option value="">Assign category...</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {bulkTag && (
            <button
              type="button"
              onClick={() => void runBulkAction({ tags: [bulkTag] }, `Tagged selected as ${bulkTag}.`)}
              className="px-2.5 py-1.5 bg-[#0F5C7E] text-white rounded cursor-pointer"
            >
              Apply Tag
            </button>
          )}
          <select
            value={bulkAlbumId}
            onChange={(e) => setBulkAlbumId(e.target.value)}
            className="px-2 py-1.5 border border-[#DEE6E1] rounded bg-white"
          >
            <option value="">Move to album...</option>
            {albums.map((a) => (
              <option key={a.id} value={String(a.id)}>
                {a.titleEn}
              </option>
            ))}
          </select>
          {bulkAlbumId && (
            <button
              type="button"
              onClick={() =>
                void runBulkAction({ albumId: Number(bulkAlbumId) }, 'Moved selected items to album.')
              }
              className="px-2.5 py-1.5 bg-[#0F5C7E] text-white rounded cursor-pointer"
            >
              Apply Album
            </button>
          )}
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <p className="text-sm text-[#526259] py-8 text-center">Loading Digital Archive...</p>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center border border-[#DEE6E1] rounded-xl bg-white text-sm text-[#526259]">
          Your private archive has no matching items yet. Import an Instagram ZIP, drop photos/videos above, or sync via the official Graph API.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const tags = parseTags(item.tagsJson);
            const checked = selectedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`border rounded-xl overflow-hidden bg-white flex flex-col ${
                  checked ? 'border-[#153B2E] ring-1 ring-[#153B2E]' : 'border-[#DEE6E1]'
                }`}
              >
                <div className="aspect-[16/10] bg-[#153B2E]/5 relative">
                  {item.mediaType === 'video' ? (
                    <video
                      src={item.mediaUrl}
                      className="w-full h-full object-cover"
                      controls
                      muted
                    />
                  ) : (
                    <img
                      src={item.mediaUrl}
                      alt={item.caption || item.originalFilename}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    aria-label="Select item"
                    className="absolute top-2 left-2 p-1 rounded bg-white/90 text-[#153B2E] shadow cursor-pointer"
                  >
                    {checked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </button>
                </div>
                <div className="p-3.5 flex-1 flex flex-col space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#526259]">
                    <span>
                      {item.isPublished ? 'Published' : 'Private'}
                      {item.isFeatured ? ' · Featured' : ''}
                    </span>
                    <span className="tabular-nums">{item.year ?? ''}</span>
                  </div>
                  <div className="text-xs font-semibold text-[#17211C] truncate">
                    {item.caption || item.originalFilename}
                  </div>
                  <div className="text-[11px] text-[#0F5C7E] truncate">{tags.join(' · ')}</div>
                  {item.aiConfidenceNote && (
                    <div className="text-[10px] text-[#8E691E] line-clamp-2">{item.aiConfidenceNote}</div>
                  )}
                  <div className="pt-2 mt-auto border-t border-[#DEE6E1] flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={classifyingId === item.id}
                      onClick={() => void handleClassify(item.id)}
                      className="px-2 py-1 text-[11px] font-medium bg-[#F2F6F4] text-[#153B2E] rounded inline-flex items-center gap-1 cursor-pointer"
                    >
                      {classifyingId === item.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      AI Tag
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="px-2 py-1 text-[11px] font-medium border border-[#DEE6E1] rounded cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/archive/${item.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isPublished: !item.isPublished }),
                        });
                        await load();
                      }}
                      className="px-2 py-1 text-[11px] font-medium bg-[#153B2E] text-white rounded cursor-pointer"
                    >
                      {item.isPublished ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await authFetch(`/api/admin/archive/${item.id}`, { method: 'DELETE' });
                        onNotify('success', 'Item removed.');
                        await load();
                      }}
                      className="p-1 text-[#991B1B] ml-auto cursor-pointer"
                      aria-label="Delete item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={saveEdit}
            className="bg-white rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 shadow-2xl border border-[#DEE6E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DEE6E1]">
              <h3 className="font-display text-xl font-semibold text-[#153B2E]">Edit Archive Item</h3>
              <button type="button" onClick={() => setEditing(null)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              placeholder="Caption"
              value={editDraft.caption}
              onChange={(e) => setEditDraft({ ...editDraft, caption: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <textarea
              rows={2}
              placeholder="Description (English)"
              value={editDraft.descEn}
              onChange={(e) => setEditDraft({ ...editDraft, descEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <textarea
              rows={2}
              placeholder="Description (Telugu)"
              value={editDraft.descTe}
              onChange={(e) => setEditDraft({ ...editDraft, descTe: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={editDraft.district}
                onChange={(e) => setEditDraft({ ...editDraft, district: e.target.value })}
                className="px-2 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
              >
                <option value="Konaseema">Konaseema</option>
                <option value="East Godavari">East Godavari</option>
                <option value="West Godavari">West Godavari</option>
              </select>
              <input
                placeholder="Mandal"
                value={editDraft.mandal}
                onChange={(e) => setEditDraft({ ...editDraft, mandal: e.target.value })}
                className="px-2 py-2 text-xs border border-[#DEE6E1] rounded-md"
              />
              <input
                placeholder="Village"
                value={editDraft.village}
                onChange={(e) => setEditDraft({ ...editDraft, village: e.target.value })}
                className="px-2 py-2 text-xs border border-[#DEE6E1] rounded-md"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                placeholder="Verified Lat"
                value={editDraft.lat}
                onChange={(e) => setEditDraft({ ...editDraft, lat: e.target.value })}
                className="px-2 py-2 text-xs border border-[#DEE6E1] rounded-md"
              />
              <input
                placeholder="Verified Lng"
                value={editDraft.lng}
                onChange={(e) => setEditDraft({ ...editDraft, lng: e.target.value })}
                className="px-2 py-2 text-xs border border-[#DEE6E1] rounded-md"
              />
              <select
                value={editDraft.albumId}
                onChange={(e) => setEditDraft({ ...editDraft, albumId: e.target.value })}
                className="px-2 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
              >
                <option value="">No Album</option>
                {albums.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.titleEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#526259] mb-1.5">Categories (multi-tag)</div>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border border-[#DEE6E1] rounded-md">
                {categories.map((cat) => {
                  const active = editDraft.tags.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setEditDraft((prev) => ({
                          ...prev,
                          tags: active
                            ? prev.tags.filter((t) => t !== cat)
                            : [...prev.tags, cat],
                        }))
                      }
                      className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                        active
                          ? 'bg-[#153B2E] text-white border-[#153B2E]'
                          : 'bg-white text-[#526259] border-[#DEE6E1]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-6 text-xs pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editDraft.isPublished}
                  onChange={(e) => setEditDraft({ ...editDraft, isPublished: e.target.checked })}
                />
                <span>Publish publicly</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editDraft.isFeatured}
                  onChange={(e) => setEditDraft({ ...editDraft, isFeatured: e.target.checked })}
                />
                <span>Mark as featured</span>
              </label>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#153B2E] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
