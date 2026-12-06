import type { ReferralLinkInput } from '../types/referral';

export const FIELD_LIMITS = {
  platform_name: { min: 1, max: 80 },
  referral_url: { min: 8, max: 1000, pattern: /^https?:\/\/.+/i },
  description: { min: 1, max: 300 },
  category: { min: 1, max: 40 },
  logo_url: { min: 0, max: 1000, pattern: /^https?:\/\/.+/i },
} as const;

export interface ValidationErrors {
  platform_name?: string;
  referral_url?: string;
  description?: string;
  category?: string;
  logo_url?: string;
}

export function validateReferralInput(input: ReferralLinkInput): {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: ReferralLinkInput;
} {
  const platform_name = input.platform_name.trim();
  // Preserve exact referral URL parameters; only trim accidental leading/trailing spaces
  const referral_url = input.referral_url.trim();
  const description = input.description.trim();
  const category = input.category.trim();
  const logo_url = input.logo_url.trim();

  const errors: ValidationErrors = {};

  if (
    platform_name.length < FIELD_LIMITS.platform_name.min ||
    platform_name.length > FIELD_LIMITS.platform_name.max
  ) {
    errors.platform_name = `Platform name must be between ${FIELD_LIMITS.platform_name.min} and ${FIELD_LIMITS.platform_name.max} characters.`;
  }

  if (
    referral_url.length < FIELD_LIMITS.referral_url.min ||
    referral_url.length > FIELD_LIMITS.referral_url.max
  ) {
    errors.referral_url = `Referral URL must be between ${FIELD_LIMITS.referral_url.min} and ${FIELD_LIMITS.referral_url.max} characters.`;
  } else if (!FIELD_LIMITS.referral_url.pattern.test(referral_url)) {
    errors.referral_url = 'Referral URL must start with http:// or https://.';
  } else {
    try {
      new URL(referral_url);
    } catch {
      errors.referral_url = 'Please enter a valid URL.';
    }
  }

  if (
    description.length < FIELD_LIMITS.description.min ||
    description.length > FIELD_LIMITS.description.max
  ) {
    errors.description = `Description must be between ${FIELD_LIMITS.description.min} and ${FIELD_LIMITS.description.max} characters.`;
  }

  if (
    category.length < FIELD_LIMITS.category.min ||
    category.length > FIELD_LIMITS.category.max
  ) {
    errors.category = `Category must be between ${FIELD_LIMITS.category.min} and ${FIELD_LIMITS.category.max} characters.`;
  }

  if (logo_url.length > FIELD_LIMITS.logo_url.max) {
    errors.logo_url = `Logo URL must be ${FIELD_LIMITS.logo_url.max} characters or fewer.`;
  } else if (logo_url.length > 0 && !FIELD_LIMITS.logo_url.pattern.test(logo_url)) {
    errors.logo_url = 'Logo URL must start with http:// or https://.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      platform_name,
      referral_url,
      description,
      category,
      logo_url,
    },
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\/.+/i.test(url.trim());
}

const ALLOWED_BG_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_LOGO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

export async function validateImageUpload(
  file: File,
  kind: 'background' | 'logo'
): Promise<{ valid: boolean; error?: string }> {
  const maxBytes = kind === 'logo' ? 2 * 1024 * 1024 : 5 * 1024 * 1024;
  const maxLabel = kind === 'logo' ? '2 MB' : '5 MB';
  const allowed = kind === 'logo' ? ALLOWED_LOGO_MIME_TYPES : ALLOWED_BG_MIME_TYPES;

  if (!allowed.has(file.type)) {
    return {
      valid: false,
      error:
        kind === 'logo'
          ? 'Logo must be a PNG, SVG, WEBP, or JPG image.'
          : 'Background images must be JPG, PNG, WEBP, or GIF.',
    };
  }

  if (file.size <= 0 || file.size > maxBytes) {
    return {
      valid: false,
      error: `File "${file.name}" exceeds the ${maxLabel} size limit.`,
    };
  }

  if (file.type === 'image/svg+xml') {
    try {
      const content = await file.text();
      if (
        /<script\b/i.test(content) ||
        /\bon[a-z]+\s*=/i.test(content) ||
        /javascript:/i.test(content)
      ) {
        return {
          valid: false,
          error: 'SVG files containing scripts or inline event handlers are not allowed.',
        };
      }
    } catch {
      return { valid: false, error: 'Could not read SVG file.' };
    }
  }

  return { valid: true };
}

export function validateOptionalSocialUrl(
  rawUrl: string,
  label: string
): { valid: boolean; sanitized: string | null; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, sanitized: null };
  }
  if (trimmed.length > 300) {
    return {
      valid: false,
      sanitized: null,
      error: `${label} URL must be 300 characters or fewer.`,
    };
  }
  if (!/^https?:\/\/.+/i.test(trimmed)) {
    return {
      valid: false,
      sanitized: null,
      error: `${label} URL must start with http:// or https://.`,
    };
  }
  try {
    new URL(trimmed);
    return { valid: true, sanitized: trimmed };
  } catch {
    return {
      valid: false,
      sanitized: null,
      error: `Please enter a valid ${label} URL.`,
    };
  }
}

export function validateOptionalEmail(rawEmail: string): {
  valid: boolean;
  sanitized: string | null;
  error?: string;
} {
  const trimmed = rawEmail.trim().replace(/^mailto:/i, '');
  if (!trimmed) {
    return { valid: true, sanitized: null };
  }
  if (trimmed.length > 160) {
    return {
      valid: false,
      sanitized: null,
      error: 'Email address must be 160 characters or fewer.',
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return {
      valid: false,
      sanitized: null,
      error: 'Please enter a valid email address.',
    };
  }
  return { valid: true, sanitized: trimmed };
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

