import React from 'react';
import { Instagram, Youtube, Mail } from 'lucide-react';
import type { Language, SiteSettings } from '../types';
import { getT } from '../i18n/translations';
import { BrandLogo } from '../components/MediaFrame';

interface AboutPageProps {
  lang: Language;
  settings: SiteSettings;
}

export const AboutPage: React.FC<AboutPageProps> = ({ lang, settings }) => {
  const t = getT(lang);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="flex items-center gap-4 mb-6">
        <BrandLogo size="lg" />
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#153B2E]">
            {t.brandFull}
          </h1>
          <p className="text-sm text-[#B58932] font-medium mt-1">{t.footerMotto}</p>
        </div>
      </div>

      <div className="space-y-5 text-base text-[#17211C] leading-relaxed border-t border-[#DEE6E1] pt-8">
        <p>
          {lang === 'en'
            ? 'Godavari Sithralu is a community-first digital tourism, culture, photography, and storytelling platform dedicated to the beauty of Andhra Pradesh’s Godavari districts—especially Konaseema, East Godavari, and West Godavari.'
            : 'గోదారి సిత్రాలు ఆంధ్రప్రదేశ్‌లోని కోనసీమ, తూర్పు గోదావరి మరియు పశ్చిమ గోదావరి జిల్లాల అందాలను, ఆలయాలను, రుచులను మరియు సంస్కృతిని ప్రపంచానికి చూపే కమ్యూనిటీ వేదిక.'}
        </p>
        <p className="text-[#526259]">
          {lang === 'en'
            ? 'Inspired by the Godavari Sithralu Instagram community, our mission is to help travelers discover scenic destinations, heritage temples, traditional dishes, and Sankranti celebrations while giving photographers and locals a trusted gallery to credit and share their work.'
            : 'పర్యాటకులకు సరైన సమాచారం అందిస్తూనే, స్థానిక ఫోటోగ్రాఫర్లు మరియు ప్రజలు తమ జ్ఞాపకాలను గౌరవప్రదమైన క్రెడిట్‌తో పంచుకునే వేదికను నిర్మించడం మా లక్ష్యం.'}
        </p>
        <p className="text-sm text-[#526259] bg-[#F2F6F4] p-4 rounded-xl border border-[#DEE6E1]">
          {t.common.demoNotice}
        </p>
      </div>

      <div className="mt-10 pt-8 border-t border-[#DEE6E1]">
        <h2 className="font-display text-2xl font-semibold text-[#153B2E] mb-4">
          {lang === 'en' ? 'Connect & Contact' : 'సంప్రదించండి'}
        </h2>
        <div className="flex flex-wrap gap-3">
          <a
            href={settings.instagram_url || 'https://www.instagram.com/'}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-md border border-[#DEE6E1] text-sm font-medium text-[#17211C] hover:bg-[#F2F6F4] inline-flex items-center gap-2"
          >
            <Instagram className="w-4 h-4 text-[#153B2E]" />
            <span>{settings.instagram_handle || '@godavarisithralu'}</span>
          </a>
          <a
            href={settings.youtube_url || 'https://www.youtube.com/'}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-md border border-[#DEE6E1] text-sm font-medium text-[#17211C] hover:bg-[#F2F6F4] inline-flex items-center gap-2"
          >
            <Youtube className="w-4 h-4 text-[#153B2E]" />
            <span>YouTube</span>
          </a>
          {settings.contact_email && (
            <a
              href={`mailto:${settings.contact_email}`}
              className="px-4 py-2.5 rounded-md border border-[#DEE6E1] text-sm font-medium text-[#17211C] hover:bg-[#F2F6F4] inline-flex items-center gap-2"
            >
              <Mail className="w-4 h-4 text-[#153B2E]" />
              <span>{settings.contact_email}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
