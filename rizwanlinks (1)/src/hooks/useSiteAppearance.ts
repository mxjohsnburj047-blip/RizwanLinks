import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { isSafeHttpUrl } from '../lib/validation';
import type {
  BackgroundImageItem,
  CustomSocialLink,
  SiteSettings,
  SlideshowInterval,
} from '../types/referral';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  logo_url: null,
  slideshow_enabled: true,
  slideshow_interval_seconds: 4,
  background_opacity: 35,
  background_blur: 6,
  twitter_url: null,
  linkedin_url: null,
  github_url: null,
  whatsapp_url: null,
  facebook_url: null,
  contact_email: null,
  youtube_url: null,
  tiktok_url: null,
  instagram_url: null,
  telegram_url: null,
  custom_social_links: [],
  updated_at: '',
};

function normalizeInterval(val: unknown): SlideshowInterval {
  if (val === 2 || val === 3 || val === 4 || val === 5) return val;
  return 4;
}

function normalizeOptionalUrl(val: unknown): string | null {
  return typeof val === 'string' && val.trim() ? val.trim() : null;
}

function normalizeCustomLinks(val: unknown): CustomSocialLink[] {
  if (!Array.isArray(val)) return [];
  const results: CustomSocialLink[] = [];
  val.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const obj = entry as Record<string, unknown>;
    const label = typeof obj.label === 'string' ? obj.label.trim() : '';
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `custom-${idx}`;
    if (label && isSafeHttpUrl(url)) {
      results.push({ id, label: label.slice(0, 40), url: url.slice(0, 300) });
    }
  });
  return results.slice(0, 15);
}

export function useSiteAppearance() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [backgroundImages, setBackgroundImages] = useState<
    BackgroundImageItem[]
  >([]);
  const [loadingAppearance, setLoadingAppearance] = useState(true);

  const refreshAppearance = useCallback(async () => {
    if (!supabase) {
      setLoadingAppearance(false);
      return;
    }

    const [settingsRes, imagesRes] = await Promise.all([
      supabase
        .from('site_settings')
        .select(
          'id, logo_url, slideshow_enabled, slideshow_interval_seconds, background_opacity, background_blur, twitter_url, linkedin_url, github_url, whatsapp_url, facebook_url, contact_email, youtube_url, tiktok_url, instagram_url, telegram_url, custom_social_links, updated_at'
        )
        .eq('id', 'default')
        .maybeSingle(),
      supabase
        .from('background_images')
        .select(
          'id, image_url, storage_path, file_name, sort_order, is_enabled, created_at'
        )
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
    ]);

    if (!settingsRes.error && settingsRes.data) {
      const row = settingsRes.data as Record<string, unknown>;
      setSettings({
        id: 'default',
        logo_url: normalizeOptionalUrl(row.logo_url),
        slideshow_enabled:
          typeof row.slideshow_enabled === 'boolean'
            ? row.slideshow_enabled
            : true,
        slideshow_interval_seconds: normalizeInterval(
          row.slideshow_interval_seconds
        ),
        background_opacity:
          typeof row.background_opacity === 'number'
            ? row.background_opacity
            : 35,
        background_blur:
          typeof row.background_blur === 'number' ? row.background_blur : 6,
        twitter_url: normalizeOptionalUrl(row.twitter_url),
        linkedin_url: normalizeOptionalUrl(row.linkedin_url),
        github_url: normalizeOptionalUrl(row.github_url),
        whatsapp_url: normalizeOptionalUrl(row.whatsapp_url),
        facebook_url: normalizeOptionalUrl(row.facebook_url),
        contact_email: normalizeOptionalUrl(row.contact_email),
        youtube_url: normalizeOptionalUrl(row.youtube_url),
        tiktok_url: normalizeOptionalUrl(row.tiktok_url),
        instagram_url: normalizeOptionalUrl(row.instagram_url),
        telegram_url: normalizeOptionalUrl(row.telegram_url),
        custom_social_links: normalizeCustomLinks(row.custom_social_links),
        updated_at: typeof row.updated_at === 'string' ? row.updated_at : '',
      });
    }

    if (!imagesRes.error && imagesRes.data) {
      setBackgroundImages(imagesRes.data as BackgroundImageItem[]);
    }

    setLoadingAppearance(false);
  }, []);

  useEffect(() => {
    void refreshAppearance();

    const client = supabase;
    if (!client) return;

    const channel = client
      .channel('public-site-appearance')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        () => {
          void refreshAppearance();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'background_images' },
        () => {
          void refreshAppearance();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [refreshAppearance]);

  return {
    settings,
    backgroundImages,
    loadingAppearance,
    refreshAppearance,
  };
}
