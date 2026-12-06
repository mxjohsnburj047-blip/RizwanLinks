import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  validateImageUpload,
  validateOptionalEmail,
  validateOptionalSocialUrl,
} from '../lib/validation';
import type {
  BackgroundImageItem,
  CustomSocialLink,
  SiteSettings,
  SlideshowInterval,
  ToastMessage,
} from '../types/referral';
import { BrandLogo } from './BrandLogo';

interface AppearanceManagerProps {
  settings: SiteSettings;
  images: BackgroundImageItem[];
  onSaved: () => Promise<void>;
  onToast: (type: ToastMessage['type'], message: string) => void;
}

const INTERVAL_OPTIONS: SlideshowInterval[] = [2, 3, 4, 5];
const STORAGE_BUCKET = 'site-assets';

function sanitizeFileName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 80);
}

export function AppearanceManager({
  settings,
  images,
  onSaved,
  onToast,
}: AppearanceManagerProps) {
  const [draftLogoUrl, setDraftLogoUrl] = useState<string | null>(
    settings.logo_url
  );
  const [draftEnabled, setDraftEnabled] = useState<boolean>(
    settings.slideshow_enabled
  );
  const [draftInterval, setDraftInterval] = useState<SlideshowInterval>(
    settings.slideshow_interval_seconds
  );
  const [draftOpacity, setDraftOpacity] = useState<number>(
    settings.background_opacity
  );
  const [draftBlur, setDraftBlur] = useState<number>(settings.background_blur);
  const [draftWhatsappUrl, setDraftWhatsappUrl] = useState<string>(
    settings.whatsapp_url ?? ''
  );
  const [draftFacebookUrl, setDraftFacebookUrl] = useState<string>(
    settings.facebook_url ?? ''
  );
  const [draftContactEmail, setDraftContactEmail] = useState<string>(
    settings.contact_email ?? ''
  );
  const [draftTwitterUrl, setDraftTwitterUrl] = useState<string>(
    settings.twitter_url ?? ''
  );
  const [draftYoutubeUrl, setDraftYoutubeUrl] = useState<string>(
    settings.youtube_url ?? ''
  );
  const [draftTiktokUrl, setDraftTiktokUrl] = useState<string>(
    settings.tiktok_url ?? ''
  );
  const [draftInstagramUrl, setDraftInstagramUrl] = useState<string>(
    settings.instagram_url ?? ''
  );
  const [draftTelegramUrl, setDraftTelegramUrl] = useState<string>(
    settings.telegram_url ?? ''
  );
  const [draftLinkedinUrl, setDraftLinkedinUrl] = useState<string>(
    settings.linkedin_url ?? ''
  );
  const [draftGithubUrl, setDraftGithubUrl] = useState<string>(
    settings.github_url ?? ''
  );
  const [draftCustomLinks, setDraftCustomLinks] = useState<CustomSocialLink[]>(
    settings.custom_social_links ?? []
  );
  const [socialErrors, setSocialErrors] = useState<Record<string, string>>({});
  const [draftImages, setDraftImages] = useState<BackgroundImageItem[]>(images);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftLogoUrl(settings.logo_url);
    setDraftEnabled(settings.slideshow_enabled);
    setDraftInterval(settings.slideshow_interval_seconds);
    setDraftOpacity(settings.background_opacity);
    setDraftBlur(settings.background_blur);
    setDraftWhatsappUrl(settings.whatsapp_url ?? '');
    setDraftFacebookUrl(settings.facebook_url ?? '');
    setDraftContactEmail(settings.contact_email ?? '');
    setDraftTwitterUrl(settings.twitter_url ?? '');
    setDraftYoutubeUrl(settings.youtube_url ?? '');
    setDraftTiktokUrl(settings.tiktok_url ?? '');
    setDraftInstagramUrl(settings.instagram_url ?? '');
    setDraftTelegramUrl(settings.telegram_url ?? '');
    setDraftLinkedinUrl(settings.linkedin_url ?? '');
    setDraftGithubUrl(settings.github_url ?? '');
    setDraftCustomLinks(settings.custom_social_links ?? []);
    setSocialErrors({});
  }, [settings]);

  useEffect(() => {
    setDraftImages(images);
  }, [images]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !supabase) return;

    const validation = await validateImageUpload(file, 'logo');
    if (!validation.valid) {
      onToast('error', validation.error || 'Invalid logo file.');
      return;
    }

    setUploadingLogo(true);
    try {
      const storagePath = `logos/${Date.now()}-${sanitizeFileName(file.name)}`;
      const { error: uploadErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file, {
          cacheControl: '3600',
          contentType: file.type,
          upsert: false,
        });

      if (uploadErr) {
        onToast('error', `Logo upload failed: ${uploadErr.message}`);
        return;
      }

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(storagePath);

      setDraftLogoUrl(urlData.publicUrl);
      onToast(
        'info',
        'Logo uploaded. Click "Save Changes" to apply it across the site.'
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleBackgroundUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0 || !supabase) return;

    setUploadingBg(true);
    let uploadedCount = 0;

    try {
      let nextOrder =
        draftImages.length > 0
          ? Math.max(...draftImages.map((item) => item.sort_order)) + 1
          : 0;

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const validation = await validateImageUpload(file, 'background');
        if (!validation.valid) {
          onToast('error', validation.error || `Skipped ${file.name}.`);
          continue;
        }

        const storagePath = `backgrounds/${Date.now()}-${i}-${sanitizeFileName(
          file.name
        )}`;

        const { error: uploadErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, file, {
            cacheControl: '3600',
            contentType: file.type,
            upsert: false,
          });

        if (uploadErr) {
          onToast(
            'error',
            `Upload failed for "${file.name}": ${uploadErr.message}`
          );
          continue;
        }

        const { data: urlData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(storagePath);

        const { error: insertErr } = await supabase
          .from('background_images')
          .insert({
            image_url: urlData.publicUrl,
            storage_path: storagePath,
            file_name: file.name,
            sort_order: nextOrder++,
            is_enabled: true,
          });

        if (insertErr) {
          onToast(
            'error',
            `Could not save "${file.name}": ${insertErr.message}`
          );
          continue;
        }

        uploadedCount++;
      }

      if (uploadedCount > 0) {
        await onSaved();
        onToast(
          'success',
          `Uploaded ${uploadedCount} background ${
            uploadedCount === 1 ? 'image' : 'images'
          }.`
        );
      }
    } finally {
      setUploadingBg(false);
    }
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draftImages.length) return;
    const next = [...draftImages];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setDraftImages(next.map((item, idx) => ({ ...item, sort_order: idx })));
  };

  const handleToggleImage = (id: string) => {
    setDraftImages((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_enabled: !item.is_enabled } : item
      )
    );
  };

  const handleRemoveImage = async (item: BackgroundImageItem) => {
    if (!supabase) return;
    setRemovingId(item.id);
    try {
      const { error: dbErr } = await supabase
        .from('background_images')
        .delete()
        .eq('id', item.id);

      if (dbErr) {
        onToast('error', `Could not remove image: ${dbErr.message}`);
        return;
      }

      if (item.storage_path) {
        await supabase.storage.from(STORAGE_BUCKET).remove([item.storage_path]);
      }

      setDraftImages((prev) => prev.filter((img) => img.id !== item.id));
      await onSaved();
      onToast('success', 'Background image removed.');
    } finally {
      setRemovingId(null);
    }
  };

  const handleAddCustomLink = () => {
    if (draftCustomLinks.length >= 15) {
      onToast('error', 'You can add up to 15 custom social links.');
      return;
    }
    setDraftCustomLinks((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: '',
        url: '',
      },
    ]);
  };

  const handleUpdateCustomLink = (
    id: string,
    field: 'label' | 'url',
    value: string
  ) => {
    setDraftCustomLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveCustomLink = (id: string) => {
    setDraftCustomLinks((prev) => prev.filter((item) => item.id !== id));
    setSocialErrors((prev) => {
      const next = { ...prev };
      delete next[`custom_${id}_label`];
      delete next[`custom_${id}_url`];
      return next;
    });
  };

  const handleSaveAll = async () => {
    if (!supabase) return;

    const nextErrors: Record<string, string> = {};

    const whatsappCheck = validateOptionalSocialUrl(draftWhatsappUrl, 'WhatsApp');
    if (!whatsappCheck.valid && whatsappCheck.error) {
      nextErrors.whatsapp = whatsappCheck.error;
    }

    const facebookCheck = validateOptionalSocialUrl(draftFacebookUrl, 'Facebook');
    if (!facebookCheck.valid && facebookCheck.error) {
      nextErrors.facebook = facebookCheck.error;
    }

    const emailCheck = validateOptionalEmail(draftContactEmail);
    if (!emailCheck.valid && emailCheck.error) {
      nextErrors.email = emailCheck.error;
    }

    const twitterCheck = validateOptionalSocialUrl(draftTwitterUrl, 'X (Twitter)');
    if (!twitterCheck.valid && twitterCheck.error) {
      nextErrors.twitter = twitterCheck.error;
    }

    const youtubeCheck = validateOptionalSocialUrl(draftYoutubeUrl, 'YouTube');
    if (!youtubeCheck.valid && youtubeCheck.error) {
      nextErrors.youtube = youtubeCheck.error;
    }

    const tiktokCheck = validateOptionalSocialUrl(draftTiktokUrl, 'TikTok');
    if (!tiktokCheck.valid && tiktokCheck.error) {
      nextErrors.tiktok = tiktokCheck.error;
    }

    const instagramCheck = validateOptionalSocialUrl(draftInstagramUrl, 'Instagram');
    if (!instagramCheck.valid && instagramCheck.error) {
      nextErrors.instagram = instagramCheck.error;
    }

    const telegramCheck = validateOptionalSocialUrl(draftTelegramUrl, 'Telegram');
    if (!telegramCheck.valid && telegramCheck.error) {
      nextErrors.telegram = telegramCheck.error;
    }

    const linkedinCheck = validateOptionalSocialUrl(draftLinkedinUrl, 'LinkedIn');
    if (!linkedinCheck.valid && linkedinCheck.error) {
      nextErrors.linkedin = linkedinCheck.error;
    }

    const githubCheck = validateOptionalSocialUrl(draftGithubUrl, 'GitHub');
    if (!githubCheck.valid && githubCheck.error) {
      nextErrors.github = githubCheck.error;
    }

    const sanitizedCustomLinks: CustomSocialLink[] = [];
    for (const row of draftCustomLinks) {
      const labelTrimmed = row.label.trim();
      const urlTrimmed = row.url.trim();
      if (!labelTrimmed && !urlTrimmed) {
        continue;
      }
      if (!labelTrimmed) {
        nextErrors[`custom_${row.id}_label`] = 'Platform name is required.';
      } else if (labelTrimmed.length > 40) {
        nextErrors[`custom_${row.id}_label`] = 'Platform name must be 40 characters or fewer.';
      }

      const customUrlCheck = validateOptionalSocialUrl(
        urlTrimmed,
        labelTrimmed || 'Custom link'
      );
      if (!urlTrimmed) {
        nextErrors[`custom_${row.id}_url`] = 'URL is required.';
      } else if (!customUrlCheck.valid && customUrlCheck.error) {
        nextErrors[`custom_${row.id}_url`] = customUrlCheck.error;
      }

      if (labelTrimmed && labelTrimmed.length <= 40 && customUrlCheck.valid && customUrlCheck.sanitized) {
        sanitizedCustomLinks.push({
          id: row.id,
          label: labelTrimmed,
          url: customUrlCheck.sanitized,
        });
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setSocialErrors(nextErrors);
      onToast('error', 'Please fix the invalid social or contact links.');
      return;
    }

    setSocialErrors({});
    setSaving(true);
    try {
      const { error: settingsErr } = await supabase
        .from('site_settings')
        .upsert(
          {
            id: 'default',
            logo_url: draftLogoUrl || null,
            slideshow_enabled: draftEnabled,
            slideshow_interval_seconds: draftInterval,
            background_opacity: draftOpacity,
            background_blur: draftBlur,
            whatsapp_url: whatsappCheck.sanitized,
            facebook_url: facebookCheck.sanitized,
            contact_email: emailCheck.sanitized,
            twitter_url: twitterCheck.sanitized,
            youtube_url: youtubeCheck.sanitized,
            tiktok_url: tiktokCheck.sanitized,
            instagram_url: instagramCheck.sanitized,
            telegram_url: telegramCheck.sanitized,
            linkedin_url: linkedinCheck.sanitized,
            github_url: githubCheck.sanitized,
            custom_social_links: sanitizedCustomLinks,
          },
          { onConflict: 'id' }
        );

      if (settingsErr) {
        onToast(
          'error',
          `Could not save appearance settings: ${settingsErr.message}`
        );
        return;
      }

      for (let i = 0; i < draftImages.length; i++) {
        const img = draftImages[i];
        const { error: imgErr } = await supabase
          .from('background_images')
          .update({
            sort_order: i,
            is_enabled: img.is_enabled,
          })
          .eq('id', img.id);

        if (imgErr) {
          onToast(
            'error',
            `Could not update image order for "${img.file_name}": ${imgErr.message}`
          );
          return;
        }
      }

      await onSaved();
      onToast('success', 'Appearance settings saved!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Website Logo Management */}
      <div className="bg-[#191526]/85 border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display font-semibold text-lg text-white">
            Website Logo
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Upload a transparent PNG or SVG logo. Displayed in the header and
            admin panel while preserving aspect ratio.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 bg-[#0D0B16]/85 border border-white/[0.08] rounded-2xl px-5 py-4 min-h-[76px]">
            <BrandLogo logoUrl={draftLogoUrl} size="lg" />
            <div className="min-w-0">
              <p className="font-display font-bold text-base text-white truncate">
                RizwanLinks
              </p>
              <p className="text-xs text-[#A1A1AA]">
                {draftLogoUrl ? 'Custom uploaded logo' : 'Default emblem'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/svg+xml,image/webp,image/jpeg"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {uploadingLogo ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>{draftLogoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                </>
              )}
            </button>

            {draftLogoUrl && (
              <button
                type="button"
                onClick={() => setDraftLogoUrl(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/[0.08] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#A1A1AA]" />
                <span>Use Default</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Background Slideshow Controls */}
      <div className="bg-[#191526]/85 border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#A78BFA]" />
              <h2 className="font-display font-semibold text-lg text-white">
                Background Slideshow
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              Full-screen blurred background slideshow with readability overlay
              across the website.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={draftEnabled}
            onClick={() => setDraftEnabled((prev) => !prev)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              draftEnabled
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                : 'bg-white/[0.06] text-[#A1A1AA] border-white/[0.1]'
            }`}
          >
            {draftEnabled ? (
              <>
                <Eye className="w-4 h-4" />
                <span>Slideshow Enabled</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Slideshow Disabled</span>
              </>
            )}
          </button>
        </div>

        {/* Interval & Readability Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Interval Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-white">
              Rotation Interval
            </span>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#0D0B16] border border-white/[0.08] rounded-xl">
              {INTERVAL_OPTIONS.map((sec) => {
                const active = draftInterval === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDraftInterval(sec)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8B5CF6] text-white'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                );
              })}
            </div>
          </div>

          {/* Opacity Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="bg-opacity-slider" className="font-medium text-white">
                Background Opacity
              </label>
              <span className="font-mono text-[#A78BFA] tabular-nums">
                {draftOpacity}%
              </span>
            </div>
            <input
              id="bg-opacity-slider"
              type="range"
              min={5}
              max={85}
              step={5}
              value={draftOpacity}
              onChange={(e) => setDraftOpacity(Number(e.target.value))}
              className="w-full accent-[#8B5CF6] cursor-pointer h-2 bg-[#0D0B16] rounded-lg"
            />
            <p className="text-[11px] text-[#A1A1AA]">
              Kept under 85% with a dark scrim so cards stay readable.
            </p>
          </div>

          {/* Blur Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="bg-blur-slider" className="font-medium text-white">
                Background Blur
              </label>
              <span className="font-mono text-[#A78BFA] tabular-nums">
                {draftBlur}px
              </span>
            </div>
            <input
              id="bg-blur-slider"
              type="range"
              min={0}
              max={24}
              step={1}
              value={draftBlur}
              onChange={(e) => setDraftBlur(Number(e.target.value))}
              className="w-full accent-[#8B5CF6] cursor-pointer h-2 bg-[#0D0B16] rounded-lg"
            />
            <p className="text-[11px] text-[#A1A1AA]">
              Softens background detail behind glassmorphism cards.
            </p>
          </div>
        </div>

        {/* Multi-Image Upload */}
        <div className="pt-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-base text-white">
                Slideshow Images ({draftImages.length})
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Upload one or multiple JPG, PNG, WEBP, or GIF images (up to 5 MB
                each).
              </p>
            </div>

            <div>
              <input
                ref={bgInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleBackgroundUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingBg}
                onClick={() => bgInputRef.current?.click()}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/[0.12] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {uploadingBg ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#A78BFA]" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-4 h-4 text-[#A78BFA]" />
                    <span>Upload Background Images</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {draftImages.length === 0 ? (
            <div className="bg-[#0D0B16]/70 border border-dashed border-white/[0.12] rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-white">
                No background images uploaded yet
              </p>
              <p className="text-xs text-[#A1A1AA]">
                Upload multiple photos or abstract textures to activate the
                animated background slideshow.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {draftImages.map((img, idx) => (
                <div
                  key={img.id}
                  className="bg-[#0D0B16]/80 border border-white/[0.08] rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 h-12 rounded-xl overflow-hidden bg-[#191526] border border-white/10 shrink-0">
                      <img
                        src={img.image_url}
                        alt={img.file_name || `Background ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium text-white truncate">
                        {img.file_name || `Background Image ${idx + 1}`}
                      </p>
                      <p className="text-xs text-[#A1A1AA] tabular-nums">
                        Slide {idx + 1} ·{' '}
                        <span
                          className={
                            img.is_enabled
                              ? 'text-emerald-300'
                              : 'text-zinc-400'
                          }
                        >
                          {img.is_enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveImage(idx, -1)}
                      aria-label="Move image up"
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={idx === draftImages.length - 1}
                      onClick={() => handleMoveImage(idx, 1)}
                      aria-label="Move image down"
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleImage(img.id)}
                      className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                        img.is_enabled
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-white/[0.06] text-[#A1A1AA] border-white/[0.08] hover:text-white'
                      }`}
                    >
                      {img.is_enabled ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Enabled</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Disabled</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={removingId === img.id}
                      onClick={() => handleRemoveImage(img)}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/25 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {removingId === img.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Admin Social Profiles */}
      <div className="bg-[#191526]/85 border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#A78BFA]" />
            <h2 className="font-display font-semibold text-lg text-white">
              Admin Social Profiles
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Add links to your social profiles and contact channels displayed in
            the public website footer. Leave any field empty to hide it.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="social-whatsapp"
              className="block text-xs font-medium text-white"
            >
              WhatsApp URL
            </label>
            <input
              id="social-whatsapp"
              type="url"
              maxLength={300}
              value={draftWhatsappUrl}
              onChange={(e) => setDraftWhatsappUrl(e.target.value)}
              placeholder="https://wa.me/1234567890"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.whatsapp && (
              <p className="text-xs text-rose-400">{socialErrors.whatsapp}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-facebook"
              className="block text-xs font-medium text-white"
            >
              Facebook URL
            </label>
            <input
              id="social-facebook"
              type="url"
              maxLength={300}
              value={draftFacebookUrl}
              onChange={(e) => setDraftFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/username"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.facebook && (
              <p className="text-xs text-rose-400">{socialErrors.facebook}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-email"
              className="block text-xs font-medium text-white"
            >
              Email Address
            </label>
            <input
              id="social-email"
              type="email"
              maxLength={160}
              value={draftContactEmail}
              onChange={(e) => setDraftContactEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.email && (
              <p className="text-xs text-rose-400">{socialErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-twitter"
              className="block text-xs font-medium text-white"
            >
              X (Twitter) URL
            </label>
            <input
              id="social-twitter"
              type="url"
              maxLength={300}
              value={draftTwitterUrl}
              onChange={(e) => setDraftTwitterUrl(e.target.value)}
              placeholder="https://x.com/username"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.twitter && (
              <p className="text-xs text-rose-400">{socialErrors.twitter}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-youtube"
              className="block text-xs font-medium text-white"
            >
              YouTube URL
            </label>
            <input
              id="social-youtube"
              type="url"
              maxLength={300}
              value={draftYoutubeUrl}
              onChange={(e) => setDraftYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/@channel"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.youtube && (
              <p className="text-xs text-rose-400">{socialErrors.youtube}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-tiktok"
              className="block text-xs font-medium text-white"
            >
              TikTok URL
            </label>
            <input
              id="social-tiktok"
              type="url"
              maxLength={300}
              value={draftTiktokUrl}
              onChange={(e) => setDraftTiktokUrl(e.target.value)}
              placeholder="https://tiktok.com/@username"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.tiktok && (
              <p className="text-xs text-rose-400">{socialErrors.tiktok}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-instagram"
              className="block text-xs font-medium text-white"
            >
              Instagram URL
            </label>
            <input
              id="social-instagram"
              type="url"
              maxLength={300}
              value={draftInstagramUrl}
              onChange={(e) => setDraftInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/username"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.instagram && (
              <p className="text-xs text-rose-400">{socialErrors.instagram}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-telegram"
              className="block text-xs font-medium text-white"
            >
              Telegram URL
            </label>
            <input
              id="social-telegram"
              type="url"
              maxLength={300}
              value={draftTelegramUrl}
              onChange={(e) => setDraftTelegramUrl(e.target.value)}
              placeholder="https://t.me/username"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.telegram && (
              <p className="text-xs text-rose-400">{socialErrors.telegram}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-linkedin"
              className="block text-xs font-medium text-white"
            >
              LinkedIn URL
            </label>
            <input
              id="social-linkedin"
              type="url"
              maxLength={300}
              value={draftLinkedinUrl}
              onChange={(e) => setDraftLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.linkedin && (
              <p className="text-xs text-rose-400">{socialErrors.linkedin}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="social-github"
              className="block text-xs font-medium text-white"
            >
              GitHub URL
            </label>
            <input
              id="social-github"
              type="url"
              maxLength={300}
              value={draftGithubUrl}
              onChange={(e) => setDraftGithubUrl(e.target.value)}
              placeholder="https://github.com/username"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {socialErrors.github && (
              <p className="text-xs text-rose-400">{socialErrors.github}</p>
            )}
          </div>
        </div>

        {/* Custom / Other Social & Contact Links */}
        <div className="border-t border-white/[0.07] pt-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-base text-white">
                Other Social &amp; Contact Links{' '}
                <span className="text-xs font-normal text-[#A1A1AA] tabular-nums">
                  ({draftCustomLinks.length}/15)
                </span>
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Add any other platforms such as Discord, Snapchat, Threads,
                Pinterest, or your personal website.
              </p>
            </div>

            <button
              type="button"
              disabled={draftCustomLinks.length >= 15}
              onClick={handleAddCustomLink}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/[0.12] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4 text-[#A78BFA]" />
              <span>Add Other Link</span>
            </button>
          </div>

          {draftCustomLinks.length === 0 ? (
            <div className="bg-[#0D0B16]/60 border border-dashed border-white/[0.1] rounded-xl px-4 py-4 text-xs text-[#A1A1AA]">
              No extra links added yet. Click &ldquo;Add Other Link&rdquo; to
              include additional platforms in the footer.
            </div>
          ) : (
            <div className="space-y-3">
              {draftCustomLinks.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#0D0B16]/80 border border-white/[0.08] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-start gap-3"
                >
                  <div className="w-full sm:w-48 shrink-0 space-y-1">
                    <input
                      type="text"
                      maxLength={40}
                      value={item.label}
                      onChange={(e) =>
                        handleUpdateCustomLink(item.id, 'label', e.target.value)
                      }
                      placeholder="Platform name (e.g. Discord)"
                      aria-label="Custom platform name"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#191526] border border-white/10 focus:border-[#8B5CF6] focus:outline-none text-sm text-white placeholder:text-zinc-500"
                    />
                    {socialErrors[`custom_${item.id}_label`] && (
                      <p className="text-xs text-rose-400">
                        {socialErrors[`custom_${item.id}_label`]}
                      </p>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <input
                      type="url"
                      maxLength={300}
                      value={item.url}
                      onChange={(e) =>
                        handleUpdateCustomLink(item.id, 'url', e.target.value)
                      }
                      placeholder="https://..."
                      aria-label="Custom platform URL"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#191526] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
                    />
                    {socialErrors[`custom_${item.id}_url`] && (
                      <p className="text-xs text-rose-400">
                        {socialErrors[`custom_${item.id}_url`]}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveCustomLink(item.id)}
                    aria-label="Remove custom link"
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/25 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Save Changes Action Bar */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveAll}
          className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving Changes...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
