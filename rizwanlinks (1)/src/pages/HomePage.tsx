import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Globe, Link2, Mail, SearchX, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  copyTextToClipboard,
  isSafeHttpUrl,
  isValidEmailAddress,
} from '../lib/validation';
import type { ReferralLink, SiteSettings, ToastMessage } from '../types/referral';
import { Header } from '../components/Header';
import { HeroSection } from '../components/HeroSection';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { ReferralCard } from '../components/ReferralCard';
import { QrCodeModal } from '../components/QrCodeModal';

interface HomePageProps {
  settings: SiteSettings;
  onToast: (type: ToastMessage['type'], message: string) => void;
}

export function HomePage({ settings, onToast }: HomePageProps) {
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

  const socialLinks = useMemo(() => {
    type SocialKind =
      | 'whatsapp'
      | 'facebook'
      | 'email'
      | 'twitter'
      | 'youtube'
      | 'tiktok'
      | 'instagram'
      | 'telegram'
      | 'linkedin'
      | 'github'
      | 'custom';

    const items: Array<{
      id: string;
      kind: SocialKind;
      label: string;
      href: string;
      isExternal: boolean;
    }> = [];

    if (settings.whatsapp_url && isSafeHttpUrl(settings.whatsapp_url)) {
      items.push({
        id: 'whatsapp',
        kind: 'whatsapp',
        label: 'WhatsApp',
        href: settings.whatsapp_url,
        isExternal: true,
      });
    }
    if (settings.facebook_url && isSafeHttpUrl(settings.facebook_url)) {
      items.push({
        id: 'facebook',
        kind: 'facebook',
        label: 'Facebook',
        href: settings.facebook_url,
        isExternal: true,
      });
    }
    if (settings.contact_email && isValidEmailAddress(settings.contact_email)) {
      items.push({
        id: 'email',
        kind: 'email',
        label: 'Email',
        href: `mailto:${settings.contact_email.trim()}`,
        isExternal: false,
      });
    }
    if (settings.twitter_url && isSafeHttpUrl(settings.twitter_url)) {
      items.push({
        id: 'twitter',
        kind: 'twitter',
        label: 'X',
        href: settings.twitter_url,
        isExternal: true,
      });
    }
    if (settings.youtube_url && isSafeHttpUrl(settings.youtube_url)) {
      items.push({
        id: 'youtube',
        kind: 'youtube',
        label: 'YouTube',
        href: settings.youtube_url,
        isExternal: true,
      });
    }
    if (settings.tiktok_url && isSafeHttpUrl(settings.tiktok_url)) {
      items.push({
        id: 'tiktok',
        kind: 'tiktok',
        label: 'TikTok',
        href: settings.tiktok_url,
        isExternal: true,
      });
    }
    if (settings.instagram_url && isSafeHttpUrl(settings.instagram_url)) {
      items.push({
        id: 'instagram',
        kind: 'instagram',
        label: 'Instagram',
        href: settings.instagram_url,
        isExternal: true,
      });
    }
    if (settings.telegram_url && isSafeHttpUrl(settings.telegram_url)) {
      items.push({
        id: 'telegram',
        kind: 'telegram',
        label: 'Telegram',
        href: settings.telegram_url,
        isExternal: true,
      });
    }
    if (settings.linkedin_url && isSafeHttpUrl(settings.linkedin_url)) {
      items.push({
        id: 'linkedin',
        kind: 'linkedin',
        label: 'LinkedIn',
        href: settings.linkedin_url,
        isExternal: true,
      });
    }
    if (settings.github_url && isSafeHttpUrl(settings.github_url)) {
      items.push({
        id: 'github',
        kind: 'github',
        label: 'GitHub',
        href: settings.github_url,
        isExternal: true,
      });
    }

    for (const custom of settings.custom_social_links ?? []) {
      if (custom.label.trim() && isSafeHttpUrl(custom.url)) {
        items.push({
          id: `custom-${custom.id}`,
          kind: 'custom',
          label: custom.label.trim(),
          href: custom.url.trim(),
          isExternal: true,
        });
      }
    }

    return items;
  }, [
    settings.whatsapp_url,
    settings.facebook_url,
    settings.contact_email,
    settings.twitter_url,
    settings.youtube_url,
    settings.tiktok_url,
    settings.instagram_url,
    settings.telegram_url,
    settings.linkedin_url,
    settings.github_url,
    settings.custom_social_links,
  ]);

  return (
    <div className="min-h-screen flex flex-col text-white relative overflow-x-hidden">
      <Header
        logoUrl={settings.logo_url}
        onNavigateSection={handleNavigateSection}
      />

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
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A1A1AA]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
            <span>RizwanLinks – All My Links in One Place</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span className="tabular-nums">
              {links.length} {links.length === 1 ? 'link' : 'links'} available
            </span>
          </div>

          {socialLinks.length > 0 && (
            <nav
              aria-label="Admin social profiles"
              className="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-1.5"
            >
              {socialLinks.map((profile) => (
                <a
                  key={profile.id}
                  href={profile.href}
                  target={profile.isExternal ? '_blank' : undefined}
                  rel={profile.isExternal ? 'noopener noreferrer' : undefined}
                  aria-label={profile.label}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-2 py-1 rounded-lg text-[#A1A1AA] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  {profile.kind === 'whatsapp' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12.04 2a9.9 9.9 0 0 0-8.57 14.87L2 22l5.27-1.38A9.93 9.93 0 1 0 12.04 2m5.81 14.08c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.42-5.21-4.63-.15-.21-1.24-1.65-1.24-3.15s.78-2.24 1.06-2.55c.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.53.25.61.85 2.08.93 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.75-.17 1.43" />
                    </svg>
                  )}
                  {profile.kind === 'facebook' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z" />
                    </svg>
                  )}
                  {profile.kind === 'email' && (
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {profile.kind === 'twitter' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  )}
                  {profile.kind === 'youtube' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M23.498 6.186a3.02 3.02 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.02 3.02 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.02 3.02 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.02 3.02 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814M9.545 15.568V8.432L15.818 12z" />
                    </svg>
                  )}
                  {profile.kind === 'tiktok' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.3 6.3 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07" />
                    </svg>
                  )}
                  {profile.kind === 'instagram' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4zm9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3" />
                    </svg>
                  )}
                  {profile.kind === 'telegram' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm4.962 7.224c.1-.002.321.023.465.14a.5.5 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635" />
                    </svg>
                  )}
                  {profile.kind === 'linkedin' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37z" />
                    </svg>
                  )}
                  {profile.kind === 'github' && (
                    <svg
                      viewBox="0 0 24 24"
                      width="15"
                      height="15"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33s1.71.11 2.5.33c1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2" />
                    </svg>
                  )}
                  {profile.kind === 'custom' && (
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{profile.label}</span>
                </a>
              ))}
            </nav>
          )}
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
