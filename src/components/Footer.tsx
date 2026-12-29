import React, { useState } from 'react';
import { Instagram, Youtube, Mail, X } from 'lucide-react';
import type { Language, PageRoute, SiteSettings } from '../types';
import { getT } from '../i18n/translations';
import { BrandLogo } from './MediaFrame';

interface FooterProps {
  lang: Language;
  settings: SiteSettings;
  onNavigate: (r: PageRoute) => void;
}

type PolicyModal = 'privacy' | 'terms' | 'guidelines' | null;

export const Footer: React.FC<FooterProps> = ({ lang, settings, onNavigate }) => {
  const t = getT(lang);
  const [policy, setPolicy] = useState<PolicyModal>(null);

  const go = (r: PageRoute) => {
    onNavigate(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <footer className="bg-[#153B2E] text-white/90 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3 mb-4">
                <BrandLogo size="md" className="border-white/25" />
                <div>
                  <div className="font-display text-xl font-semibold text-white">{t.brandFull}</div>
                  <div className="text-xs text-[#DFC686] tracking-wide mt-0.5">{t.footerMotto}</div>
                </div>
              </div>
              <p className="text-sm text-white/75 leading-relaxed max-w-md">{t.tagline}</p>
              <div className="flex items-center gap-4 mt-6">
                <a
                  href={settings.instagram_url || 'https://www.instagram.com/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-white/85 hover:text-[#DFC686] transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                  <span>{settings.instagram_handle || '@godavarisithralu'}</span>
                </a>
                <a
                  href={settings.youtube_url || 'https://www.youtube.com/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-white/85 hover:text-[#DFC686] transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                  <span>YouTube</span>
                </a>
                {settings.contact_email && (
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="inline-flex items-center gap-2 text-xs text-white/85 hover:text-[#DFC686] transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span className="truncate max-w-[180px]">{settings.contact_email}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-semibold text-[#DFC686] tracking-wider mb-3">
                {lang === 'en' ? 'Explore' : 'అన్వేషణ'}
              </h3>
              <ul className="space-y-2 text-sm text-white/75">
                {(['places', 'temples', 'planner', 'knowledge', 'map', 'roadmaps', 'food'] as PageRoute[]).map((r) => (
                  <li key={r}>
                    <button
                      type="button"
                      onClick={() => go(r)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {t.nav[r as keyof typeof t.nav]}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-semibold text-[#DFC686] tracking-wider mb-3">
                {lang === 'en' ? 'Community' : 'కమ్యూనిటీ'}
              </h3>
              <ul className="space-y-2 text-sm text-white/75">
                {(['gallery', 'photomap', 'experiences', 'stories', 'sankranti', 'events', 'about'] as PageRoute[]).map((r) => (
                  <li key={r}>
                    <button
                      type="button"
                      onClick={() => go(r)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {t.nav[r as keyof typeof t.nav]}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold text-[#DFC686] tracking-wider mb-3">
                {lang === 'en' ? 'Trust & Policies' : 'విధానాలు & నిబంధనలు'}
              </h3>
              <ul className="space-y-2 text-sm text-white/75">
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicy('guidelines')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Community Upload Guidelines' : 'ఫోటో అప్‌లోడ్ నియమాలు'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicy('privacy')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Privacy Policy' : 'గోప్యతా విధానం'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicy('terms')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Terms of Use' : 'వినియోగ నిబంధనలు'}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/60">
            <p>© {new Date().getFullYear()} {t.brandFull}. All rights reserved.</p>
            <p>{t.common.demoNotice}</p>
          </div>
        </div>
      </footer>

      {policy && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPolicy(null)}
        >
          <div
            className="bg-white text-[#17211C] max-w-lg w-full rounded-xl p-6 shadow-2xl border border-[#DEE6E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DEE6E1]">
              <h3 className="font-display text-xl font-semibold text-[#153B2E]">
                {policy === 'privacy'
                  ? 'Privacy Policy'
                  : policy === 'terms'
                  ? 'Terms of Use'
                  : 'Community Upload Guidelines'}
              </h3>
              <button
                type="button"
                onClick={() => setPolicy(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-md hover:bg-[#F2F6F4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-[#526259] leading-relaxed">
              {policy === 'privacy' && (
                <>
                  <p>
                    We store your Google Sign-In profile name, email, and any optional village/bio
                    details solely to credit community photographs, stories, likes, and moderation
                    workflows on Godavari Sithralu.
                  </p>
                  <p>
                    This site integrates Google Maps Platform features, which are subject to Google
                    Maps End User Additional Terms and the Google Privacy Policy.
                  </p>
                </>
              )}
              {policy === 'terms' && (
                <>
                  <p>
                    Sample and demo tourism listings are provided for demonstration until verified
                    by administrators. Always verify temple timings, route distances, local prices,
                    and festival schedules before traveling.
                  </p>
                  <p>
                    Users retain ownership of their original photographs and grant Godavari Sithralu
                    non-exclusive permission to display approved submissions with photographer credit.
                  </p>
                </>
              )}
              {policy === 'guidelines' && (
                <>
                  <p>1. Only upload original photographs taken by you in Konaseema, East Godavari, or West Godavari.</p>
                  <p>2. Include accurate village, district, and category details so visitors can discover the place.</p>
                  <p>3. Every submission is reviewed by administrators before appearing publicly.</p>
                  <p>4. Do not upload copyrighted, offensive, or privacy-violating images. Anyone may submit a removal request from the photo viewer.</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
