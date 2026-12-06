import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Link2, SearchX, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { copyTextToClipboard } from '../lib/validation';
import type { ReferralLink, ToastMessage } from '../types/referral';
import { Header } from '../components/Header';
import { HeroSection } from '../components/HeroSection';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { ReferralCard } from '../components/ReferralCard';
import { QrCodeModal } from '../components/QrCodeModal';

interface HomePageProps {
  onToast: (type: ToastMessage['type'], message: string) => void;
}

export function HomePage({ onToast }: HomePageProps) {
  const [links, setLinks] = useState<ReferralLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [qrLink, setQrLink] = useState<ReferralLink | null>(null);

  const fetchLinks = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('referral_links')
      .select(
        'id, platform_name, referral_url, description, category, logo_url, is_active, created_at, updated_at'
      )
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      setLoadError('Unable to load referral links right now. Please try again.');
    } else {
      setLoadError(null);
      setLinks((data as ReferralLink[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchLinks();

    const client = supabase;
    if (!client) return;

    const channel = client
      .channel('public-referral-links')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'referral_links' },
        () => {
          void fetchLinks();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [fetchLinks]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        links
          .map((item) => item.category.trim())
          .filter((cat) => cat.length > 0)
      )
    ).sort((a, b) => a.localeCompare(b));
    return ['All', ...unique];
  }, [links]);

  useEffect(() => {
    if (selectedCategory !== 'All' && !categories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [categories, selectedCategory]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((link) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        link.category.toLowerCase() === selectedCategory.toLowerCase();
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        link.platform_name.toLowerCase().includes(q) ||
        link.category.toLowerCase().includes(q) ||
        link.description.toLowerCase().includes(q)
      );
    });
  }, [links, searchQuery, selectedCategory]);

  const recentLinks = useMemo(() => links.slice(0, 3), [links]);

  const showRecentSection =
    !loading &&
    !loadError &&
    links.length > 0 &&
    searchQuery.trim().length === 0 &&
    selectedCategory === 'All';

  const handleCopyLink = useCallback(
    async (link: ReferralLink): Promise<boolean> => {
      const ok = await copyTextToClipboard(link.referral_url);
      if (ok) {
        onToast('success', 'Link Copied Successfully!');
      } else {
        onToast(
          'error',
          'Could not copy automatically. Use QR Code or Visit instead.'
        );
      }
      return ok;
    },
    [onToast]
  );

  const handleNavigateSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0B16] text-white relative overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-[#8B5CF6]/15 blur-[130px]" />
        <div className="absolute top-[45%] -right-40 w-[440px] h-[440px] rounded-full bg-[#A78BFA]/[0.07] blur-[140px]" />
      </div>

      <Header onNavigateSection={handleNavigateSection} />

      <main className="relative z-10 flex-1 pb-16">
        <HeroSection
          totalLinks={links.length}
          totalCategories={Math.max(0, categories.length - 1)}
          loading={loading}
        />

        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          totalResults={filteredLinks.length}
          totalLinks={links.length}
        />

        {/* Supabase Setup Notice when env vars are not yet provided */}
        {!isSupabaseConfigured && (
          <section className="max-w-xl mx-auto px-4 sm:px-6 pt-2">
            <div className="bg-[#191526]/90 backdrop-blur-md border border-[#8B5CF6]/30 rounded-3xl p-7 sm:p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center mx-auto text-[#A78BFA]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="font-display font-semibold text-xl text-white">
                Connect Supabase to Load Referral Links
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                This deployment does not have{' '}
                <code className="font-mono text-zinc-200">VITE_SUPABASE_URL</code>{' '}
                and{' '}
                <code className="font-mono text-zinc-200">
                  VITE_SUPABASE_ANON_KEY
                </code>{' '}
                configured yet. Once connected and the SQL schema is applied, all
                published links appear here automatically.
              </p>
              <Link
                to="/admin"
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold transition-colors"
              >
                Open Admin Login
              </Link>
            </div>
          </section>
        )}

        {/* Loading Skeleton */}
        {isSupabaseConfigured && loading && (
          <section
            aria-label="Loading referral links"
            className="max-w-6xl mx-auto px-4 sm:px-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#191526]/70 border border-white/[0.06] rounded-2xl p-5 space-y-4 animate-pulse"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-white/[0.06]" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-28 bg-white/[0.08] rounded" />
                      <div className="h-3 w-20 bg-white/[0.05] rounded" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3.5 w-full bg-white/[0.06] rounded" />
                    <div className="h-3.5 w-4/5 bg-white/[0.05] rounded" />
                  </div>
                  <div className="h-9 w-full bg-white/[0.04] rounded-xl" />
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <div className="h-11 bg-white/[0.08] rounded-xl" />
                    <div className="h-11 bg-white/[0.05] rounded-xl" />
                    <div className="h-11 bg-white/[0.05] rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Query Error State */}
        {isSupabaseConfigured && !loading && loadError && (
          <section className="max-w-lg mx-auto px-4 sm:px-6 pt-4">
            <div className="bg-[#191526]/85 border border-rose-500/30 rounded-3xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h2 className="font-display font-semibold text-lg text-white">
                {loadError}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void fetchLinks();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          </section>
        )}

        {/* Empty State */}
        {isSupabaseConfigured && !loading && !loadError && links.length === 0 && (
          <section className="max-w-lg mx-auto px-4 sm:px-6 pt-4">
            <div className="bg-[#191526]/85 backdrop-blur-md border border-white/[0.08] rounded-3xl p-8 sm:p-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center mx-auto text-[#A78BFA]">
                <Link2 className="w-7 h-7" />
              </div>
              <h2 className="font-display font-semibold text-xl text-white">
                No referral links published yet
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Referral links added by the owner in the Admin Panel will appear
                here automatically for easy searching, copying, and QR scanning.
              </p>
            </div>
          </section>
        )}

        {/* Recently Added Links */}
        {showRecentSection && (
          <section
            id="recent-links"
            className="max-w-6xl mx-auto px-4 sm:px-6 pb-10 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.07] pb-3">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-white">
                Recently Added
              </h2>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                Latest {recentLinks.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {recentLinks.map((link) => (
                <ReferralCard
                  key={`recent-${link.id}`}
                  link={link}
                  onCopy={handleCopyLink}
                  onOpenQr={(item) => setQrLink(item)}
                  compact
                />
              ))}
            </div>
          </section>
        )}

        {/* All Referral Links / Search Results */}
        {isSupabaseConfigured && !loading && !loadError && links.length > 0 && (
          <section
            id="all-links"
            className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.07] pb-3">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-white">
                {searchQuery.trim() || selectedCategory !== 'All'
                  ? 'Matching Links'
                  : 'All Referral Links'}
              </h2>
              <span className="text-xs sm:text-sm text-[#A1A1AA] tabular-nums">
                {filteredLinks.length}{' '}
                {filteredLinks.length === 1 ? 'link' : 'links'}
              </span>
            </div>

            {filteredLinks.length === 0 ? (
              <div className="bg-[#191526]/80 border border-white/[0.08] rounded-3xl p-8 sm:p-10 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto text-[#A1A1AA]">
                  <SearchX className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display font-semibold text-lg text-white">
                    No matching referral links found
                  </h3>
                  <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
                    Try searching with a different platform name, category, or
                    keyword.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Clear Search & Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredLinks.map((link) => (
                  <ReferralCard
                    key={link.id}
                    link={link}
                    onCopy={handleCopyLink}
                    onOpenQr={(item) => setQrLink(item)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="relative z-10 border-t border-white/[0.06] py-6 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A1A1AA]">
          <span>RizwanLinks – All My Links in One Place</span>
          <span className="tabular-nums">
            {links.length} {links.length === 1 ? 'link' : 'links'} available
          </span>
        </div>
      </footer>

      <QrCodeModal
        link={qrLink}
        onClose={() => setQrLink(null)}
        onCopy={handleCopyLink}
      />
    </div>
  );
}
