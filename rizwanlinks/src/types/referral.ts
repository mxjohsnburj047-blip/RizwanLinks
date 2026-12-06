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

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
