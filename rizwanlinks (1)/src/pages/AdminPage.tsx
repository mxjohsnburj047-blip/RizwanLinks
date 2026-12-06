import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  Layers,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  Palette,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { copyTextToClipboard, isSafeHttpUrl } from '../lib/validation';
import type {
  BackgroundImageItem,
  CategoryItem,
  ReferralLink,
  ReferralLinkInput,
  SiteSettings,
  ToastMessage,
} from '../types/referral';
import { Header } from '../components/Header';
import { BrandLogo } from '../components/BrandLogo';
import { PlatformLogo } from '../components/PlatformLogo';
import { LinkFormModal } from '../components/LinkFormModal';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { QrCodeModal } from '../components/QrCodeModal';
import { CategoryManager } from '../components/CategoryManager';
import { AppearanceManager } from '../components/AppearanceManager';

interface AdminPageProps {
  settings: SiteSettings;
  backgroundImages: BackgroundImageItem[];
  onRefreshAppearance: () => Promise<void>;
  onToast: (type: ToastMessage['type'], message: string) => void;
}

export function AdminPage({
  settings,
  backgroundImages,
  onRefreshAppearance,
  onToast,
}: AdminPageProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Email/password login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard data state
  const [links, setLinks] = useState<ReferralLink[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState<'links' | 'categories' | 'appearance'>('links');
  const [adminSearch, setAdminSearch] = useState('');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<ReferralLink | null>(null);
  const [deletingLink, setDeletingLink] = useState<ReferralLink | null>(null);
  const [qrLink, setQrLink] = useState<ReferralLink | null>(null);

  const verifyAdminRole = useCallback(async (currentSession: Session | null) => {
    if (!supabase || !currentSession?.user) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }

    setCheckingAdmin(true);
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', currentSession.user.id)
      .maybeSingle();

    setIsAdmin(!error && Boolean(data));
    setCheckingAdmin(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthReady(true);
      void verifyAdminRole(data.session);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);
        setAuthReady(true);
        void verifyAdminRole(nextSession);
      }
    );

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [verifyAdminRole]);

  const fetchAdminData = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setLoadingData(true);

    const [linksRes, catsRes] = await Promise.all([
      supabase
        .from('referral_links')
        .select(
          'id, platform_name, referral_url, description, category, logo_url, is_active, created_at, updated_at'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('categories')
        .select('id, name, created_at')
        .order('name', { ascending: true }),
    ]);

    if (linksRes.error) {
      onToast('error', 'Failed to load referral links.');
    } else {
      setLinks((linksRes.data as ReferralLink[]) ?? []);
    }

    if (!catsRes.error && catsRes.data) {
      setCategories(catsRes.data as CategoryItem[]);
    }

    setLoadingData(false);
  }, [isAdmin, onToast]);

  useEffect(() => {
    if (isAdmin) {
      void fetchAdminData();
    } else {
      setLinks([]);
      setCategories([]);
    }
  }, [isAdmin, fetchAdminData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError('Please enter both email and password.');
      return;
    }

    setAuthError(null);
    setSigningIn(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    setSigningIn(false);

    if (error) {
      setAuthError('Invalid email or password. Please try again.');
      return;
    }

    setPassword('');
    onToast('success', 'Signed in successfully.');
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setIsAdmin(false);
    onToast('info', 'Signed out of Admin Panel.');
  };

  const handleSaveLink = async (data: ReferralLinkInput, editingId?: string) => {
    if (!supabase || !isAdmin) return;

    // Ensure category exists in categories table if available
    await supabase
      .from('categories')
      .upsert({ name: data.category }, { onConflict: 'name' });

    if (editingId) {
      const { error } = await supabase
        .from('referral_links')
        .update({
          platform_name: data.platform_name,
          referral_url: data.referral_url,
          description: data.description,
          category: data.category,
          logo_url: data.logo_url || null,
        })
        .eq('id', editingId);

      if (error) {
        onToast('error', `Could not update link: ${error.message}`);
        return;
      }
      onToast('success', `${data.platform_name} updated.`);
    } else {
      const { error } = await supabase.from('referral_links').insert({
        platform_name: data.platform_name,
        referral_url: data.referral_url,
        description: data.description,
        category: data.category,
        logo_url: data.logo_url || null,
        is_active: true,
      });

      if (error) {
        onToast('error', `Could not add link: ${error.message}`);
        return;
      }
      onToast('success', `${data.platform_name} added to RizwanLinks.`);
    }

    await fetchAdminData();
  };

  const handleDeleteLink = async (link: ReferralLink) => {
    if (!supabase || !isAdmin) return;
    const { error } = await supabase
      .from('referral_links')
      .delete()
      .eq('id', link.id);

    if (error) {
      onToast('error', `Could not delete link: ${error.message}`);
      return;
    }
    onToast('success', `${link.platform_name} removed.`);
    await fetchAdminData();
  };

  const handleAddCategory = async (name: string) => {
    if (!supabase || !isAdmin) return;
    const { error } = await supabase
      .from('categories')
      .upsert({ name }, { onConflict: 'name' });

    if (error) {
      onToast('error', `Could not add category: ${error.message}`);
      return;
    }
    onToast('success', `Category "${name}" added.`);
    await fetchAdminData();
  };

  const handleRenameCategory = async (oldName: string, newName: string) => {
    if (!supabase || !isAdmin) return;

    const { error: linksErr } = await supabase
      .from('referral_links')
      .update({ category: newName })
      .eq('category', oldName);

    if (linksErr) {
      onToast('error', `Could not update links for category: ${linksErr.message}`);
      return;
    }

    await supabase.from('categories').upsert({ name: newName }, { onConflict: 'name' });
    await supabase.from('categories').delete().eq('name', oldName);

    onToast('success', `Renamed "${oldName}" to "${newName}".`);
    await fetchAdminData();
  };

  const handleDeleteCategory = async (name: string) => {
    if (!supabase || !isAdmin) return;
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('name', name);

    if (error) {
      onToast('error', `Could not delete category: ${error.message}`);
      return;
    }
    onToast('success', `Category "${name}" deleted.`);
    await fetchAdminData();
  };

  const handleCopy = async (link: ReferralLink): Promise<boolean> => {
    const ok = await copyTextToClipboard(link.referral_url);
    if (ok) {
      onToast('success', 'Link Copied Successfully!');
    } else {
      onToast('error', 'Could not copy automatically.');
    }
    return ok;
  };

  const distinctCategories = useMemo(() => {
    return Array.from(
      new Set([
        ...categories.map((c) => c.name.trim()),
        ...links.map((l) => l.category.trim()).filter(Boolean),
      ])
    ).sort((a, b) => a.localeCompare(b));
  }, [categories, links]);

  const filteredLinks = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return links;
    return links.filter(
      (item) =>
        item.platform_name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.referral_url.toLowerCase().includes(q)
    );
  }, [links, adminSearch]);

  const recentLinks = useMemo(() => links.slice(0, 3), [links]);

  return (
    <div className="min-h-screen flex flex-col text-white relative overflow-x-hidden">
      <Header logoUrl={settings.logo_url} />

      <main className="relative z-10 flex-1 pb-16">
        {!isSupabaseConfigured ? (
          <section className="max-w-lg mx-auto px-4 sm:px-6 py-14">
            <div className="bg-[#191526]/90 backdrop-blur-xl border border-[#8B5CF6]/30 rounded-3xl p-7 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center mx-auto text-[#A78BFA]">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h1 className="font-display font-bold text-2xl text-white">
                Supabase Configuration Needed
              </h1>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Set{' '}
                <code className="font-mono text-zinc-200">VITE_SUPABASE_URL</code>{' '}
                and{' '}
                <code className="font-mono text-zinc-200">
                  VITE_SUPABASE_ANON_KEY
                </code>{' '}
                in your environment variables (and Netlify site settings), run{' '}
                <code className="font-mono text-zinc-200">supabase/schema.sql</code>,
                and add your Supabase Auth user to{' '}
                <code className="font-mono text-zinc-200">admin_users</code>.
              </p>
              <Link
                to="/"
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-sm font-medium transition-colors"
              >
                Return to Public Directory
              </Link>
            </div>
          </section>
        ) : !authReady || checkingAdmin ? (
          <section className="max-w-md mx-auto px-4 sm:px-6 py-16">
            <div className="bg-[#191526]/85 border border-white/[0.08] rounded-3xl p-8 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-7 h-7 text-[#8B5CF6] animate-spin" />
              <p className="text-sm text-[#A1A1AA]">
                Checking administrator session...
              </p>
            </div>
          </section>
        ) : !session ? (
          /* A. Admin Email & Password Login */
          <section className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="bg-[#191526]/90 backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center mx-auto text-[#A78BFA]">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h1 className="font-display font-bold text-2xl text-white">
                  Admin Login
                </h1>
                <p className="text-sm text-[#A1A1AA]">
                  Sign in with your Supabase administrator credentials to manage
                  RizwanLinks.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-medium text-white"
                  >
                    Email Address
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none text-base sm:text-sm text-white placeholder:text-zinc-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-medium text-white"
                  >
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[48px] pl-3.5 pr-12 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none text-base sm:text-sm text-white placeholder:text-zinc-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#A1A1AA] hover:text-white cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={signingIn}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {signingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Sign In</span>
                    </>
                  )}
                </button>
              </form>

              <div className="text-center pt-1">
                <Link
                  to="/"
                  className="text-sm text-[#A1A1AA] hover:text-white transition-colors"
                >
                  Return to public RizwanLinks page
                </Link>
              </div>
            </div>
          </section>
        ) : !isAdmin ? (
          /* Authenticated user not in admin_users */
          <section className="max-w-md mx-auto px-4 sm:px-6 py-14">
            <div className="bg-[#191526]/90 backdrop-blur-xl border border-rose-500/25 rounded-3xl p-7 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display font-bold text-2xl text-white">
                  Access Restricted
                </h1>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Signed in as{' '}
                  <span className="text-white font-medium break-all">
                    {session.user.email}
                  </span>
                  . This user is not listed in the{' '}
                  <code className="font-mono text-zinc-200">admin_users</code>{' '}
                  table and cannot modify referral links.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </section>
        ) : (
          /* Protected Admin Dashboard */
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
            {/* Header Bar */}
            <div className="bg-[#191526]/90 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <BrandLogo logoUrl={settings.logo_url} size="md" />
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="font-display font-bold text-xl sm:text-2xl text-white truncate">
                      Admin Dashboard
                    </h1>
                  </div>
                  <p className="text-xs sm:text-sm text-[#A1A1AA] truncate">
                    Signed in as {session.user.email}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingLink(null);
                    setFormOpen(true);
                  }}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Link</span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/[0.08] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-[#A1A1AA]" />
                  <span>Logout</span>
                </button>
              </div>
            </div>

            {/* Dashboard Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#191526]/80 border border-white/[0.08] rounded-2xl p-5 space-y-1">
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span>Total Referral Links</span>
                  <Link2 className="w-4 h-4 text-[#A78BFA]" />
                </div>
                <p className="font-display font-bold text-3xl text-white tabular-nums">
                  {links.length}
                </p>
              </div>

              <div className="bg-[#191526]/80 border border-white/[0.08] rounded-2xl p-5 space-y-1">
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span>Total Categories</span>
                  <Layers className="w-4 h-4 text-[#A78BFA]" />
                </div>
                <p className="font-display font-bold text-3xl text-white tabular-nums">
                  {distinctCategories.length}
                </p>
              </div>

              <div className="bg-[#191526]/80 border border-white/[0.08] rounded-2xl p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span>Recently Added</span>
                  <FolderKanban className="w-4 h-4 text-[#A78BFA]" />
                </div>
                {recentLinks.length === 0 ? (
                  <p className="text-sm text-[#A1A1AA]">No links yet</p>
                ) : (
                  <p className="text-sm font-medium text-white truncate">
                    {recentLinks.map((r) => r.platform_name).join(' · ')}
                  </p>
                )}
              </div>
            </div>

            {/* Admin Tabs: Manage Links, Categories, and Appearance */}
            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3">
              <button
                type="button"
                onClick={() => setActiveTab('links')}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'links'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'bg-[#191526]/80 text-[#A1A1AA] hover:text-white border border-white/[0.08]'
                }`}
              >
                Manage Links ({links.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('categories')}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'categories'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'bg-[#191526]/80 text-[#A1A1AA] hover:text-white border border-white/[0.08]'
                }`}
              >
                Categories ({distinctCategories.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('appearance')}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'appearance'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'bg-[#191526]/80 text-[#A1A1AA] hover:text-white border border-white/[0.08]'
                }`}
              >
                <Palette className="w-4 h-4 shrink-0" />
                <span>Appearance</span>
              </button>
            </div>

            {activeTab === 'appearance' ? (
              <AppearanceManager
                settings={settings}
                images={backgroundImages}
                onSaved={onRefreshAppearance}
                onToast={onToast}
              />
            ) : activeTab === 'categories' ? (
              <CategoryManager
                categories={categories}
                links={links}
                onAddCategory={handleAddCategory}
                onRenameCategory={handleRenameCategory}
                onDeleteCategory={handleDeleteCategory}
              />
            ) : (
              <div className="space-y-4">
                <div className="relative flex items-center bg-[#191526]/90 border border-white/[0.08] focus-within:border-[#8B5CF6] rounded-2xl">
                  <Search className="w-5 h-5 text-[#A1A1AA] ml-4 shrink-0 pointer-events-none" />
                  <input
                    type="search"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="Search saved links by platform, category, or URL..."
                    aria-label="Search saved links in admin dashboard"
                    className="w-full min-h-[48px] bg-transparent px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-[#A1A1AA]/75 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                  />
                  {adminSearch.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAdminSearch('')}
                      aria-label="Clear admin search"
                      className="min-w-[44px] min-h-[44px] mr-1 flex items-center justify-center rounded-xl text-[#A1A1AA] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {loadingData ? (
                  <div className="bg-[#191526]/70 border border-white/[0.08] rounded-2xl p-10 flex items-center justify-center gap-3 text-sm text-[#A1A1AA]">
                    <Loader2 className="w-5 h-5 animate-spin text-[#8B5CF6]" />
                    <span>Loading saved links...</span>
                  </div>
                ) : links.length === 0 ? (
                  <div className="bg-[#191526]/70 border border-white/[0.08] rounded-3xl p-10 text-center space-y-4">
                    <h2 className="font-display font-semibold text-xl text-white">
                      No referral links added yet
                    </h2>
                    <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
                      Add your first platform referral link. Changes immediately
                      sync to the public homepage without redeploying.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLink(null);
                        setFormOpen(true);
                      }}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add First Link</span>
                    </button>
                  </div>
                ) : filteredLinks.length === 0 ? (
                  <div className="bg-[#191526]/70 border border-white/[0.08] rounded-3xl p-8 text-center space-y-3">
                    <p className="text-base font-medium text-white">
                      No saved links match &ldquo;{adminSearch}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => setAdminSearch('')}
                      className="text-sm text-[#A78BFA] hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      Clear search
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredLinks.map((link) => {
                      const safeHref = isSafeHttpUrl(link.referral_url)
                        ? link.referral_url
                        : '#';
                      return (
                        <div
                          key={link.id}
                          className="bg-[#191526]/85 border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5 min-w-0 flex-1">
                            <PlatformLogo
                              name={link.platform_name}
                              logoUrl={link.logo_url ?? undefined}
                              size="md"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <h3 className="font-display font-semibold text-base sm:text-lg text-white truncate">
                                  {link.platform_name}
                                </h3>
                                <span className="text-xs font-medium text-[#A78BFA]">
                                  {link.category}
                                </span>
                              </div>
                              <p className="text-sm text-[#A1A1AA] line-clamp-2">
                                {link.description}
                              </p>
                              <p className="font-mono text-xs text-zinc-400 truncate">
                                {link.referral_url}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.06] shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopy(link)}
                              aria-label={`Copy ${link.platform_name} link`}
                              className="min-h-[42px] px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5 text-[#A78BFA]" />
                              <span>Copy</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setQrLink(link)}
                              aria-label={`Show QR code for ${link.platform_name}`}
                              className="min-h-[42px] px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#A78BFA]" />
                              <span>QR</span>
                            </button>

                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Visit ${link.platform_name}`}
                              className="min-h-[42px] px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-[#A78BFA]" />
                              <span>Visit</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingLink(link);
                                setFormOpen(true);
                              }}
                              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/35 text-[#A78BFA] hover:text-white border border-[#8B5CF6]/30 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeletingLink(link)}
                              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/25 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      <LinkFormModal
        isOpen={formOpen}
        editingLink={editingLink}
        existingCategories={distinctCategories}
        onClose={() => {
          setFormOpen(false);
          setEditingLink(null);
        }}
        onSubmit={handleSaveLink}
      />

      <ConfirmDeleteModal
        link={deletingLink}
        onCancel={() => setDeletingLink(null)}
        onConfirm={handleDeleteLink}
      />

      <QrCodeModal
        link={qrLink}
        onClose={() => setQrLink(null)}
        onCopy={handleCopy}
      />
    </div>
  );
}
