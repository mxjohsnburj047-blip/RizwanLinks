import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  logoUrl?: string | null;
  onNavigateSection?: (sectionId: string) => void;
}

export function Header({ logoUrl, onNavigateSection }: HeaderProps) {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#0D0B16]/80 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Title */}
        <Link
          to="/"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-lg"
        >
          <BrandLogo logoUrl={logoUrl} size="md" />
          <span>RizwanLinks</span>
        </Link>

        {/* Zone 2: Minimal Navigation */}
        {!isAdminRoute ? (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]"
          >
            <button
              type="button"
              onClick={() => onNavigateSection?.('search-section')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection?.('recent-links')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              Recent
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection?.('all-links')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              All Links
            </button>
          </nav>
        ) : (
          <div className="hidden md:flex items-center text-sm text-[#A1A1AA] whitespace-nowrap">
            Admin Panel
          </div>
        )}

        {/* Zone 3: Admin Login / Public Return Action */}
        <div className="flex items-center shrink-0">
          {isAdminRoute ? (
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Public Site</span>
            </Link>
          ) : (
            <Link
              to="/admin"
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 text-[#A78BFA] hover:text-white border border-[#8B5CF6]/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Admin Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
