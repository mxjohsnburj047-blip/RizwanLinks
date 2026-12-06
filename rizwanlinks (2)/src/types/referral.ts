export interface ReferralLink {
  id: string;
  platform_name: string;
  referral_url: string;
  description: string;
  category: string;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReferralLinkInput {
  platform_name: string;
  referral_url: string;
  description: string;
  category: string;
  logo_url: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  created_at: string;
}

export type SlideshowInterval = 2 | 3 | 4 | 5;

export interface CustomSocialLink {
  id: string;
  label: string;
  url: string;
}

export interface SiteSettings {
  id: string;
  logo_url: string | null;
  slideshow_enabled: boolean;
  slideshow_interval_seconds: SlideshowInterval;
  background_opacity: number;
  background_blur: number;
  twitter_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  whatsapp_url: string | null;
  facebook_url: string | null;
  contact_email: string | null;
  youtube_url: string | null;
  tiktok_url: string | null;
  instagram_url: string | null;
  telegram_url: string | null;
  custom_social_links: CustomSocialLink[];
  updated_at: string;
}

export interface BackgroundImageItem {
  id: string;
  image_url: string;
  storage_path: string;
  file_name: string;
  sort_order: number;
  is_enabled: boolean;
  created_at: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
