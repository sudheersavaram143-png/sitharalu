import React, { useCallback, useEffect, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import type { LocalExperience } from '../types';
import { authFetch } from '../lib/firebase';

interface ExperiencesAdminPanelProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const ExperiencesAdminPanel: React.FC<ExperiencesAdminPanelProps> = ({ onNotify }) => {
  const [items, setItems] = useState<LocalExperience[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await authFetch('/api/admin/experiences');
    if (res.ok) {
      const data = await res.json();
      setItems(data.experiences ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (id: number, verificationStatus: 'verified' | 'pending' | 'rejected') => {
    const res = await authFetch(`/api/admin/experiences/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    });
    if (res.ok) {
      onNotify('success', `Listing marked ${verificationStatus}.`);
      await load();
    } else onNotify('error', 'Failed to update status.');
  };

  return (
    <div className="space-y-4">
      <div className="text-xs text-[#526259]">
        Verify genuine local guides, boat operators, homestays, restaurants, photographers, markets, and cultural experiences before marking them verified.
      </div>
      {loading ? (
        <p className="text-sm text-[#526259] py-6">Loading local experience listings...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#526259] py-6">No service listings submitted yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-4 bg-white border border-[#DEE6E1] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#17211C]">{item.nameEn}</div>
                <div className="text-xs text-[#526259] capitalize">
                  {item.serviceType.replace('_', ' ')} · {item.district} · {item.village} ·{' '}
                  <strong>{item.verificationStatus}</strong>
                </div>
                <div className="text-xs text-[#526259] mt-1">{item.contactInfo}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void setStatus(item.id, 'verified')}
                  className="px-2.5 py-1.5 bg-[#153B2E] text-white text-xs rounded inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Verify
                </button>
                <button
                  type="button"
                  onClick={() => void setStatus(item.id, 'rejected')}
                  className="px-2.5 py-1.5 border border-[#DEE6E1] text-xs rounded inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await authFetch(`/api/admin/experiences/${item.id}`, { method: 'DELETE' });
                    onNotify('success', 'Listing removed.');
                    await load();
                  }}
                  className="p-1.5 text-[#991B1B] hover:bg-red-50 rounded cursor-pointer"
                  aria-label="Delete listing"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
