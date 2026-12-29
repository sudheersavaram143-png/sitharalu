import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Search, Sparkles, X, PlusCircle, ShieldCheck } from 'lucide-react';
import type { KnowledgeEntry, Language } from '../types';
import { NearbyIntelligence } from '../components/NearbyIntelligence';
import { MediaFrame } from '../components/MediaFrame';

interface KnowledgeHubPageProps {
  lang: Language;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const KnowledgeHubPage: React.FC<KnowledgeHubPageProps> = ({ lang, onNotify }) => {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [district, setDistrict] = useState('all');
  const [status, setStatus] = useState('all');
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [q, setQ] = useState('');

  const [selected, setSelected] = useState<KnowledgeEntry | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestTarget, setSuggestTarget] = useState<KnowledgeEntry | null>(null);

  const [form, setForm] = useState({
    submitterName: '',
    submitterEmail: '',
    district: 'Konaseema',
    mandal: '',
    village: '',
    nameEn: '',
    nameTe: '',
    category: 'Tourism',
    descriptionEn: '',
    visitingInfo: '',
    facilities: '',
    sourceRef: '',
    note: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '18' });
      if (district !== 'all') params.set('district', district);
      if (status !== 'all') params.set('status', status);
      if (hiddenOnly) params.set('hiddenGem', 'true');
      if (q.trim()) params.set('q', q.trim());

      const res = await fetch(`/api/knowledge?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load Knowledge Hub');
      setEntries(data.entries ?? []);
      setTotal(Number(data.total ?? 0));
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load Knowledge Hub.');
    } finally {
      setLoading(false);
    }
  }, [page, district, status, hiddenOnly, q, onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const openSuggest = (entry?: KnowledgeEntry) => {
    setSuggestTarget(entry ?? null);
    setForm({
      submitterName: '',
      submitterEmail: '',
      district: (entry?.district as string) || 'Konaseema',
      mandal: entry?.mandal || '',
      village: entry?.village || '',
      nameEn: entry?.nameEn || '',
      nameTe: entry?.nameTe || '',
      category: entry?.category || 'Tourism',
      descriptionEn: entry?.descriptionEn || '',
      visitingInfo: entry?.visitingInfo === 'Information not verified' ? '' : entry?.visitingInfo || '',
      facilities: entry?.facilities === 'Information not verified' ? '' : entry?.facilities || '',
      sourceRef: '',
      note: entry ? `Suggested update for ${entry.nameEn}` : '',
    });
    setSuggestOpen(true);
  };

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/knowledge/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryId: suggestTarget?.id ?? null,
          submitterName: form.submitterName,
          submitterEmail: form.submitterEmail,
          suggestionType: suggestTarget ? 'correction' : 'new_entry',
          note: form.note || 'Community contribution',
          payload: {
            district: form.district,
            mandal: form.mandal,
            village: form.village,
            nameEn: form.nameEn,
            nameTe: form.nameTe,
            category: form.category,
            descriptionEn: form.descriptionEn,
            visitingInfo: form.visitingInfo,
            facilities: form.facilities,
            sourceRef: form.sourceRef,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit suggestion.');
      onNotify('success', data.message || 'Submitted for admin review.');
      setSuggestOpen(false);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / 18));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-8 border-b border-[#DEE6E1] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F5C7E] mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Structured Regional Directory' : 'ప్రాంతీయ సమాచార భాండాగారం'}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Godavari Knowledge Hub' : 'గోదావరి నాలెడ్జ్ హబ్'}
          </h1>
          <p className="mt-2 text-sm text-[#526259]">
            {lang === 'en'
              ? 'Central source-tracked database across Konaseema, East Godavari, and West Godavari with verification statuses (Verified, Needs Review, Community Submitted).'
              : 'కోనసీమ, తూర్పు మరియు పశ్చిమ గోదావరి జిల్లాల మూలాల ఆధారిత సమాచార నిధి.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openSuggest()}
          className="px-4 py-2.5 rounded-md bg-[#153B2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{lang === 'en' ? 'Contribute / Suggest Entry' : 'సమాచారం సూచించండి'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-[#526259] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder={lang === 'en' ? 'Search attraction, village, mandal...' : 'ప్రదేశం, గ్రామం, మండలం...'}
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
          />
        </div>
        <select
          value={district}
          onChange={(e) => {
            setPage(1);
            setDistrict(e.target.value);
          }}
          className="md:col-span-3 px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
        >
          <option value="all">{lang === 'en' ? 'All Districts' : 'అన్ని జిల్లాలు'}</option>
          <option value="Konaseema">Konaseema</option>
          <option value="East Godavari">East Godavari</option>
          <option value="West Godavari">West Godavari</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="md:col-span-3 px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
        >
          <option value="all">{lang === 'en' ? 'All Statuses' : 'అన్ని స్థితులు'}</option>
          <option value="Verified">Verified</option>
          <option value="Needs Review">Needs Review</option>
          <option value="Community Submitted">Community Submitted</option>
        </select>
        <label className="md:col-span-2 flex items-center gap-2 text-xs font-medium text-[#17211C] cursor-pointer">
          <input
            type="checkbox"
            checked={hiddenOnly}
            onChange={(e) => {
              setPage(1);
              setHiddenOnly(e.target.checked);
            }}
          />
          <Sparkles className="w-3.5 h-3.5 text-[#B58932]" />
          <span>Hidden Gems</span>
        </label>
      </div>

      {/* Results */}
      <div className="mt-8">
        {loading ? (
          <p className="text-sm text-[#526259] py-12 text-center">Loading Knowledge Hub...</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-[#526259] py-12 text-center">
            No matching Knowledge Hub records found.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {entries.map((entry) => (
              <article
                key={entry.id}
                onClick={() => setSelected(entry)}
                className="group bg-white border border-[#DEE6E1] rounded-xl overflow-hidden cursor-pointer hover:border-[#153B2E] transition-colors flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#F2F6F4] overflow-hidden">
                  <MediaFrame
                    src={entry.imageUrl}
                    alt={entry.nameEn}
                    aspectClass="aspect-[16/10]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-[11px] font-medium text-[#526259] flex items-center justify-between gap-2">
                    <span className="truncate">
                      {entry.district} · {entry.village}
                    </span>
                    <span
                      className={`font-semibold shrink-0 ${
                        entry.verificationStatus === 'Verified'
                          ? 'text-[#153B2E]'
                          : entry.verificationStatus === 'Community Submitted'
                          ? 'text-[#0F5C7E]'
                          : 'text-[#8E691E]'
                      }`}
                    >
                      {entry.verificationStatus}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-[#153B2E]">
                    {lang === 'te' && entry.nameTe ? entry.nameTe : entry.nameEn}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#526259] line-clamp-2 flex-1">
                    {lang === 'te' && entry.descriptionTe ? entry.descriptionTe : entry.descriptionEn}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#DEE6E1] flex items-center justify-between text-[11px] text-[#526259]">
                    <span>{entry.category}{entry.isHiddenGem ? ' · Hidden Gem' : ''}</span>
                    <span className="font-semibold text-[#0F5C7E]">View record →</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3 text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 border border-[#DEE6E1] rounded disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="tabular-nums text-[#526259]">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 border border-[#DEE6E1] rounded disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Entry Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-[#DEE6E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DEE6E1]">
              <div>
                <div className="text-xs font-medium text-[#8E691E] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {selected.verificationStatus} · {selected.district} · {selected.mandal}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#153B2E]">
                  {selected.nameEn}
                  {selected.nameTe ? ` / ${selected.nameTe}` : ''}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded hover:bg-[#F2F6F4] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#17211C]">
              <p className="leading-relaxed">{selected.descriptionEn}</p>
              {selected.descriptionTe && (
                <p className="text-xs text-[#526259] leading-relaxed">{selected.descriptionTe}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#DEE6E1] text-xs">
                <div>
                  <div className="font-semibold text-[#153B2E]">Village & Address</div>
                  <div className="text-[#526259] mt-0.5">{selected.village} · {selected.address}</div>
                </div>
                <div>
                  <div className="font-semibold text-[#153B2E]">Visiting Info</div>
                  <div className="text-[#526259] mt-0.5">{selected.visitingInfo}</div>
                </div>
                <div>
                  <div className="font-semibold text-[#153B2E]">Facilities</div>
                  <div className="text-[#526259] mt-0.5">{selected.facilities}</div>
                </div>
                <div>
                  <div className="font-semibold text-[#153B2E]">Transport</div>
                  <div className="text-[#526259] mt-0.5">{selected.transportDetails}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="font-semibold text-[#153B2E]">History</div>
                  <div className="text-[#526259] mt-0.5">{selected.history}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="font-semibold text-[#153B2E]">Source Reference & Last Updated</div>
                  <div className="text-[#526259] mt-0.5">
                    {selected.sourceRef} ·{' '}
                    {selected.lastUpdatedAt
                      ? new Date(selected.lastUpdatedAt).toLocaleDateString()
                      : 'Pending date'}
                  </div>
                </div>
              </div>

              <NearbyIntelligence
                lat={selected.lat}
                lng={selected.lng}
                district={selected.district}
                excludeName={selected.nameEn}
                lang={lang}
              />

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const target = selected;
                    setSelected(null);
                    openSuggest(target);
                  }}
                  className="px-4 py-2 text-xs font-semibold border border-[#153B2E] text-[#153B2E] rounded-md hover:bg-[#F2F6F4] cursor-pointer"
                >
                  Suggest Correction
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suggest / Contribute Modal */}
      {suggestOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSuggestOpen(false)}
        >
          <form
            onSubmit={handleSuggestSubmit}
            className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 shadow-2xl border border-[#DEE6E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DEE6E1]">
              <h3 className="font-display text-xl font-semibold text-[#153B2E]">
                {suggestTarget ? 'Suggest Correction' : 'Submit New Knowledge Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setSuggestOpen(false)}
                className="p-1 rounded hover:bg-[#F2F6F4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#526259]">
              All community submissions are reviewed by an administrator before being marked public or verified.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Your Name"
                value={form.submitterName}
                onChange={(e) => setForm({ ...form, submitterName: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={form.submitterEmail}
                onChange={(e) => setForm({ ...form, submitterEmail: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
              >
                <option value="Konaseema">Konaseema</option>
                <option value="East Godavari">East Godavari</option>
                <option value="West Godavari">West Godavari</option>
              </select>
              <input
                placeholder="Mandal"
                value={form.mandal}
                onChange={(e) => setForm({ ...form, mandal: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Village / Town"
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <input
                required
                placeholder="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
            </div>
            <input
              required
              placeholder="Attraction Name (English)"
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <input
              placeholder="Attraction Name (Telugu, optional)"
              value={form.nameTe}
              onChange={(e) => setForm({ ...form, nameTe: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <textarea
              required
              rows={3}
              placeholder="Accurate description"
              value={form.descriptionEn}
              onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <input
              placeholder="Visiting info / timings (only if verified)"
              value={form.visitingInfo}
              onChange={(e) => setForm({ ...form, visitingInfo: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <input
              placeholder="Facilities (parking, restrooms, etc.)"
              value={form.facilities}
              onChange={(e) => setForm({ ...form, facilities: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <input
              placeholder="Source reference (official board, local link, etc.)"
              value={form.sourceRef}
              onChange={(e) => setForm({ ...form, sourceRef: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <textarea
              required
              rows={2}
              placeholder="What should our admin review or update?"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[#153B2E] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit for Admin Review'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
