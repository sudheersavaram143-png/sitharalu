import React, { useState } from 'react';
import { Menu, X, User, Shield, LogOut } from 'lucide-react';
import type { DbUser, Language, PageRoute } from '../types';
import { getT } from '../i18n/translations';
import { BrandLogo } from './MediaFrame';

interface HeaderProps {
  lang: Language;
  onToggleLang: () => void;
  route: PageRoute;
  onNavigate: (r: PageRoute) => void;
  user: DbUser | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onToggleLang,
  route,
  onNavigate,
  user,
  onSignIn,
  onSignOut,
}) => {
  const t = getT(lang);
  const [menuOpen, setMenuOpen] = useState(false);

  const primaryNav: Array<{ id: PageRoute; label: string }> = [
    { id: 'places', label: t.nav.places },
    { id: 'temples', label: t.nav.temples },
    { id: 'planner', label: t.nav.planner },
    { id: 'map', label: t.nav.map },
    { id: 'gallery', label: t.nav.gallery },
  ];

  const allDrawerLinks: Array<{ id: PageRoute; label: string }> = [
    ...primaryNav,
    { id: 'knowledge', label: t.nav.knowledge },
    { id: 'photomap', label: t.nav.photomap },
    { id: 'experiences', label: t.nav.experiences },
    { id: 'sankranti', label: t.nav.sankranti },
    { id: 'food', label: t.nav.food },
    { id: 'roadmaps', label: t.nav.roadmaps },
    { id: 'stories', label: t.nav.stories },
    { id: 'events', label: t.nav.events },
    { id: 'about', label: t.nav.about },
  ];

  const go = (r: PageRoute) => {
    setMenuOpen(false);
    onNavigate(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FCFDFB]/95 backdrop-blur-md border-b border-[#DEE6E1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo + Single-Line Wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group cursor-pointer"
        >
          <BrandLogo size="sm" />
          <span className="font-display text-lg font-semibold tracking-tight text-[#153B2E] group-hover:text-[#0F5C7E] transition-colors">
            {t.brand}
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {primaryNav.map((item) => {
            const active =
              route === item.id ||
              (item.id === 'places' && (route === 'food' || route === 'roadmaps' || route === 'knowledge' || route === 'experiences')) ||
              (item.id === 'map' && route === 'photomap') ||
              (item.id === 'gallery' && (route === 'stories' || route === 'events' || route === 'sankranti'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#153B2E]' : 'text-[#526259] hover:text-[#153B2E]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#B58932]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch + Primary Account / Upload Control */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="px-2.5 py-1.5 text-xs font-semibold text-[#153B2E] hover:bg-[#F2F6F4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border border-[#DEE6E1]"
            aria-label="Switch language between English and Telugu"
          >
            {lang === 'en' ? 'తెలుగు' : 'English'}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              {user.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                    route === 'admin'
                      ? 'bg-[#B58932] text-white'
                      : 'text-[#153B2E] hover:bg-[#F2F6F4]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>{t.nav.admin}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => go('profile')}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#153B2E] hover:bg-[#1F5140] rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                <span className="max-w-[96px] truncate">{user.displayName || t.nav.profile}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#153B2E] hover:bg-[#1F5140] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.signIn}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden p-2 rounded-md text-[#153B2E] hover:bg-[#F2F6F4] cursor-pointer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="lg:hidden border-t border-[#DEE6E1] bg-[#FCFDFB] px-4 py-4">
          <div className="grid grid-cols-2 gap-1.5">
            {allDrawerLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  route === item.id
                    ? 'bg-[#153B2E] text-white'
                    : 'text-[#17211C] hover:bg-[#F2F6F4]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-[#DEE6E1] flex flex-wrap gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => go('profile')}
                  className="flex-1 px-4 py-2.5 text-sm font-medium bg-[#153B2E] text-white rounded-md"
                >
                  {t.nav.profile}
                </button>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => go('admin')}
                    className="px-4 py-2.5 text-sm font-medium bg-[#B58932] text-white rounded-md"
                  >
                    {t.nav.admin}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="px-3 py-2.5 text-sm font-medium border border-[#DEE6E1] rounded-md text-[#17211C] flex items-center gap-1"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.nav.signOut}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSignIn();
                }}
                className="w-full px-4 py-2.5 text-sm font-semibold bg-[#153B2E] text-white rounded-md"
              >
                {t.nav.signIn}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
