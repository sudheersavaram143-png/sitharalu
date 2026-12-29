import React, { useCallback, useEffect, useState } from 'react';
import { Check, FileSpreadsheet, Trash2, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { KnowledgeEntry, KnowledgeSuggestion } from '../types';
import { authFetch } from '../lib/firebase';

interface KnowledgeAdminPanelProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const KnowledgeAdminPanel: React.FC<KnowledgeAdminPanelProps> = ({ onNotify }) => {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [suggestions, setSuggestions] = useState<KnowledgeSuggestion[]>([]);
  const [importing, setImporting] = useState(false);

  const [form, setForm] = useState({
    district: 'Konaseema',
    mandal: '',
    village: '',
    nameEn: '',
    nameTe: '',
    category: 'Tourism',
    descriptionEn: '',
    descriptionTe: '',
    lat: '',
    lng: '',
    visitingInfo: '',
    facilities: '',
    sourceRef: '',
    verificationStatus: 'Needs Review',
    isHiddenGem: false,
  });

  const load = useCallback(async () => {
    const [eRes, sRes] = await Promise.all([
      fetch('/api/knowledge?pageSize=50'),
      authFetch('/api/admin/knowledge/suggestions'),
    ]);
    if (eRes.ok) {
      const ej = await eRes.json();
      setEntries(ej.entries ?? []);
    }
    if (sRes.ok) {
      const sj = await sRes.json();
      setSuggestions(sj.suggestions ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/knowledge', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        lat: form.lat ? Number(form.lat) : null,
        lng: form.lng ? Number(form.lng) : null,
      }),
    });
    if (res.ok) {
      onNotify('success', 'Knowledge entry added.');
      setForm({
        district: 'Konaseema',
        mandal: '',
        village: '',
        nameEn: '',
        nameTe: '',
        category: 'Tourism',
        descriptionEn: '',
        descriptionTe: '',
        lat: '',
        lng: '',
        visitingInfo: '',
        facilities: '',
        sourceRef: '',
        verificationStatus: 'Needs Review',
        isHiddenGem: false,
      });
      await load();
    } else onNotify('error', 'Check required fields.');
  };

  const handleBulkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet);
      const res = await authFetch('/api/admin/knowledge/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed.');
      onNotify('success', `Imported ${data.imported} row(s), skipped ${data.skipped}.`);
      await load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to parse spreadsheet.');
    } finally {
      setImporting(false);
    }
  };

  const setStatus = async (id: number, verificationStatus: string) => {
    await authFetch(`/api/admin/knowledge/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    });
    onNotify('success', `Marked ${verificationStatus}.`);
    await load();
  };

  const reviewSuggestion = async (id: number, status: 'approved' | 'rejected') => {
    await authFetch(`/api/admin/knowledge/suggestions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    onNotify('success', `Suggestion ${status}.`);
    await load();
  };

  return (
    <div className="space-y-8">
      {/* Bulk Excel / CSV Import */}
      <div className="p-5 bg-[#F2F6F4] border border-[#DEE6E1] rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#153B2E]">
            Bulk Import via Excel / CSV
          </h3>
          <p className="text-xs text-[#526259]">
            Columns supported: <code>district</code>, <code>mandal</code>, <code>village</code>,{' '}
            <code>nameEn</code>, <code>nameTe</code>, <code>category</code>, <code>descriptionEn</code>,{' '}
            <code>lat</code>, <code>lng</code>, <code>visitingInfo</code>, <code>facilities</code>,{' '}
            <code>sourceRef</code>. Imported rows default to <strong>Needs Review</strong>.
          </p>
        </div>
        <label className="px-4 py-2 bg-[#153B2E] text-white text-xs font-semibold rounded-md inline-flex items-center gap-2 cursor-pointer">
          <FileSpreadsheet className="w-4 h-4" />
          <span>{importing ? 'Importing...' : 'Upload .xlsx / .csv'}</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            disabled={importing}
            onChange={handleBulkFile}
          />
        </label>
      </div>

      {/* Add Entry + List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white border border-[#DEE6E1] rounded-xl p-5 space-y-3"
        >
          <h3 className="font-display text-lg font-semibold text-[#153B2E]">Add Knowledge Entry</h3>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md bg-white"
            >
              <option value="Konaseema">Konaseema</option>
              <option value="East Godavari">East Godavari</option>
              <option value="West Godavari">West Godavari</option>
            </select>
            <input
              placeholder="Mandal"
              value={form.mandal}
              onChange={(e) => setForm({ ...form, mandal: e.target.value })}
              className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Village"
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
              className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
            />
            <input
              required
              placeholder="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
            />
          </div>
          <input
            required
            placeholder="Name (English)"
            value={form.nameEn}
            onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
          />
          <input
            placeholder="Name (Telugu)"
            value={form.nameTe}
            onChange={(e) => setForm({ ...form, nameTe: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
          />
          <textarea
            required
            rows={2}
            placeholder="Description (English)"
            value={form.descriptionEn}
            onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Verified Lat"
              value={form.lat}
              onChange={(e) => setForm({ ...form, lat: e.target.value })}
              className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
            />
            <input
              placeholder="Verified Lng"
              value={form.lng}
              onChange={(e) => setForm({ ...form, lng: e.target.value })}
              className="px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
            />
          </div>
          <input
            placeholder="Source reference"
            value={form.sourceRef}
            onChange={(e) => setForm({ ...form, sourceRef: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-[#DEE6E1] rounded-md"
          />
          <div className="flex items-center justify-between gap-2 text-xs">
            <select
              value={form.verificationStatus}
              onChange={(e) => setForm({ ...form, verificationStatus: e.target.value })}
              className="px-2 py-1.5 border border-[#DEE6E1] rounded bg-white"
            >
              <option value="Needs Review">Needs Review</option>
              <option value="Verified">Verified</option>
              <option value="Community Submitted">Community Submitted</option>
            </select>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isHiddenGem}
                onChange={(e) => setForm({ ...form, isHiddenGem: e.target.checked })}
              />
              <span>Hidden Gem</span>
            </label>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-[#153B2E] text-white text-xs font-semibold rounded-md cursor-pointer"
          >
            Save Entry
          </button>
        </form>

        <div className="lg:col-span-7 space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {entries.map((item) => (
            <div
              key={item.id}
              className="p-3.5 bg-white border border-[#DEE6E1] rounded-lg flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#17211C] truncate">{item.nameEn}</div>
                <div className="text-[11px] text-[#526259]">
                  {item.district} · {item.village} · {item.verificationStatus}
                  {item.isHiddenGem ? ' · Hidden Gem' : ''}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void setStatus(item.id, 'Verified')}
                  className="px-2 py-1 text-[11px] bg-[#153B2E] text-white rounded cursor-pointer"
                >
                  Verify
                </button>
                <button
                  type="button"
                  onClick={() => void setStatus(item.id, 'Needs Review')}
                  className="px-2 py-1 text-[11px] border border-[#DEE6E1] rounded cursor-pointer"
                >
                  Review
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await authFetch(`/api/admin/knowledge/${item.id}`, { method: 'DELETE' });
                    await load();
                  }}
                  className="p-1 text-[#991B1B] cursor-pointer"
                  aria-label="Delete entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Community Suggestions Queue */}
      <div>
        <h3 className="font-display text-xl font-semibold text-[#153B2E] mb-3">
          Community Suggestions ({suggestions.filter((s) => s.status === 'pending').length} pending)
        </h3>
        {suggestions.length === 0 ? (
          <p className="text-xs text-[#526259]">No community suggestions yet.</p>
        ) : (
          <div className="space-y-2.5">
            {suggestions.map((sug) => (
              <div
                key={sug.id}
                className="p-4 bg-white border border-[#DEE6E1] rounded-lg flex flex-wrap justify-between gap-3"
              >
                <div className="text-xs">
                  <div className="font-semibold text-[#153B2E]">
                    {sug.suggestionType} · {sug.status} · by {sug.submitterName}
                  </div>
                  <p className="text-[#526259] mt-1">{sug.note}</p>
                </div>
                {sug.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void reviewSuggestion(sug.id, 'approved')}
                      className="px-3 py-1.5 bg-[#153B2E] text-white text-xs rounded inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void reviewSuggestion(sug.id, 'rejected')}
                      className="px-3 py-1.5 border border-[#DEE6E1] text-xs rounded inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
