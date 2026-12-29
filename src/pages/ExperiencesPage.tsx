import React, { useCallback, useEffect, useState } from 'react';
import { Compass, PlusCircle, ShieldCheck, X } from 'lucide-react';
import type { Language, LocalExperience } from '../types';
import { MediaFrame } from '../components/MediaFrame';

const SERVICE_TYPES = [
  { key: 'all', en: 'All Services', te: 'అన్ని సేవలు' },
  { key: 'guide', en: 'Local Guides', te: 'స్థానిక గైడ్లు' },
  { key: 'boat_operator', en: 'Boat Operators', te: 'బోట్ ఆపరేటర్లు' },
  { key: 'homestay', en: 'Homestays', te: 'హోమ్‌స్టేలు' },
  { key: 'restaurant', en: 'Restaurants', te: 'రెస్టారెంట్లు' },
  { key: 'photographer', en: 'Photographers', te: 'ఫోటోగ్రాఫర్లు' },
  { key: 'travel_service', en: 'Travel Services', te: 'ప్రయాణ సేవలు' },
  { key: 'market', en: 'Local Markets', te: 'స్థానిక మార్కెట్లు' },
  { key: 'cultural_experience', en: 'Cultural Experiences', te: 'సాంస్కృతిక అనుభవాలు' },
] as const;

interface ExperiencesPageProps {
  lang: Language;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const ExperiencesPage: React.FC<ExperiencesPageProps> = ({ lang, onNotify }) => {
  const [items, setItems] = useState<LocalExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [serviceType, setServiceType] = useState('all');
  const [district, setDistrict] = useState('all');
  const [includePending, setIncludePending] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    serviceType: 'guide',
    nameEn: '',
    nameTe: '',
    district: 'Konaseema',
    village: '',
    description: '',
    contactInfo: '',
    hoursNote: '',
    priceNote: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (serviceType !== 'all') params.set('serviceType', serviceType);
      if (district !== 'all') params.set('district', district);
      if (includePending) params.set('includePending', 'true');
      const res = await fetch(`/api/experiences?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load local experiences.');
      setItems(data.experiences ?? []);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load directory.');
    } finally {
      setLoading(false);
    }
  }, [serviceType, district, includePending, onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/experiences/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed.');
      onNotify('success', data.message || 'Submitted for administrator verification.');
      setModalOpen(false);
      setForm({
        serviceType: 'guide',
        nameEn: '',
        nameTe: '',
        district: 'Konaseema',
        village: '',
        description: '',
        contactInfo: '',
        hoursNote: '',
        priceNote: '',
      });
      void load();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to submit listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-8 border-b border-[#DEE6E1] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F5C7E] mb-2">
            <Compass className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Local Service Providers' : 'స్థానిక సేవల డైరెక్టరీ'}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {lang === 'en' ? 'Godavari Local Experience Directory' : 'గోదావరి స్థానిక అనుభవాల మార్గదర్శి'}
          </h1>
          <p className="mt-2 text-sm text-[#526259]">
            {lang === 'en'
              ? 'Discover guides, boat operators, homestays, restaurants, photographers, travel services, markets, and cultural experiences. Verified listings are clearly distinguished from pending community submissions.'
              : 'స్థానిక గైడ్లు, బోట్ ఆపరేటర్లు, హోమ్‌స్టేలు, ఫోటోగ్రాఫర్లు మరియు సాంస్కృతిక సేవలను కనుగొనండి.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 rounded-md bg-[#153B2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{lang === 'en' ? 'List Your Service' : 'మీ సేవను నమోదు చేయండి'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <select
          value={serviceType}
          onChange={(e) => setServiceType(e.target.value)}
          className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
        >
          {SERVICE_TYPES.map((st) => (
            <option key={st.key} value={st.key}>
              {lang === 'en' ? st.en : st.te}
            </option>
          ))}
        </select>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
        >
          <option value="all">{lang === 'en' ? 'All Districts' : 'అన్ని జిల్లాలు'}</option>
          <option value="Konaseema">Konaseema</option>
          <option value="East Godavari">East Godavari</option>
          <option value="West Godavari">West Godavari</option>
        </select>
        <label className="inline-flex items-center gap-2 text-xs text-[#17211C] cursor-pointer ml-auto">
          <input
            type="checkbox"
            checked={includePending}
            onChange={(e) => setIncludePending(e.target.checked)}
          />
          <span>Show pending community submissions</span>
        </label>
      </div>

      {/* Listings */}
      <div className="mt-8">
        {loading ? (
          <p className="text-sm text-[#526259] py-12 text-center">Loading local experiences...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-[#526259] py-12 text-center">
            No matching local experiences found.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const typeMeta = SERVICE_TYPES.find((s) => s.key === item.serviceType);
              const isVerified = item.verificationStatus === 'verified';
              return (
                <article
                  key={item.id}
                  className="bg-white border border-[#DEE6E1] rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-[#F2F6F4] overflow-hidden">
                    <MediaFrame
                      src={item.imageUrl}
                      alt={item.nameEn}
                      aspectClass="aspect-[16/10]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#526259] truncate">
                        {(lang === 'en' ? typeMeta?.en : typeMeta?.te) || item.serviceType} ·{' '}
                        {item.district}
                      </span>
                      <span
                        className={`font-semibold inline-flex items-center gap-1 shrink-0 ${
                          isVerified ? 'text-[#153B2E]' : 'text-[#8E691E]'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>{isVerified ? 'Verified' : 'Pending Verification'}</span>
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-lg font-semibold text-[#153B2E]">
                      {lang === 'te' && item.nameTe ? item.nameTe : item.nameEn}
                    </h2>
                    <div className="text-xs text-[#0F5C7E] mt-0.5">{item.village}</div>
                    <p className="mt-2 text-xs text-[#526259] leading-relaxed flex-1">
                      {item.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#DEE6E1] space-y-1 text-[11px] text-[#526259]">
                      <div>
                        <strong className="text-[#17211C]">Contact:</strong> {item.contactInfo}
                      </div>
                      <div>
                        <strong className="text-[#17211C]">Hours:</strong> {item.hoursNote}
                      </div>
                      <div>
                        <strong className="text-[#17211C]">Price Note:</strong> {item.priceNote}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Submit Service Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 shadow-2xl border border-[#DEE6E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DEE6E1]">
              <h3 className="font-display text-xl font-semibold text-[#153B2E]">
                Submit Local Service Listing
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded hover:bg-[#F2F6F4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#526259]">
              New listings start as Pending Verification until reviewed by an administrator.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.serviceType}
                onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
              >
                {SERVICE_TYPES.filter((s) => s.key !== 'all').map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.en}
                  </option>
                ))}
              </select>
              <select
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md bg-white"
              >
                <option value="Konaseema">Konaseema</option>
                <option value="East Godavari">East Godavari</option>
                <option value="West Godavari">West Godavari</option>
              </select>
            </div>
            <input
              required
              placeholder="Service / Business Name (English)"
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <input
              placeholder="Name in Telugu (optional)"
              value={form.nameTe}
              onChange={(e) => setForm({ ...form, nameTe: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <input
              required
              placeholder="Village / Town"
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <textarea
              required
              rows={3}
              placeholder="Describe the experience, boat/guide services, or specialty"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <input
              required
              placeholder="Contact details (phone, email, or website)"
              value={form.contactInfo}
              onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Operating hours (optional)"
                value={form.hoursNote}
                onChange={(e) => setForm({ ...form, hoursNote: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
              <input
                placeholder="Price note (optional)"
                value={form.priceNote}
                onChange={(e) => setForm({ ...form, priceNote: e.target.value })}
                className="px-3 py-2 text-sm border border-[#DEE6E1] rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[#153B2E] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit for Verification'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
