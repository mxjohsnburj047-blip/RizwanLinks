import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  onNavigateSection?: (sectionId: string) => void;
}

export function Header({ onNavigateSection }: HeaderProps) {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#0D0B16]/85 backdrop-blur-xl border-b border-white/[0.07]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Title */}
        <Link
          to="/"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-lg"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="64" height="64" rx="16" fill="#191526" />
            <rect
              x="1.5"
              y="1.5"
              width="61"
              height="61"
              rx="14.5"
              stroke="#8B5CF6"
              strokeOpacity="0.45"
              strokeWidth="3"
            />
            <path
              d="M26 38L38 26M23 29L19 33C16.2386 35.7614 16.2386 40.2386 19 43C21.7614 45.7614 26.2386 45.7614 29 43L33 39M41 35L45 31C47.7614 28.2386 47.7614 23.7614 45 21C42.2386 18.2386 37.7614 18.2386 35 21L31 25"
              stroke="#A78BFA"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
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
