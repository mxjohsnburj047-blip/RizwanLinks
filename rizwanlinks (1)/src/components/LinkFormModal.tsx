import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Save, X } from 'lucide-react';
import type { ReferralLink, ReferralLinkInput } from '../types/referral';
import {
  FIELD_LIMITS,
  validateReferralInput,
  type ValidationErrors,
} from '../lib/validation';
import { PlatformLogo } from './PlatformLogo';

interface LinkFormModalProps {
  isOpen: boolean;
  editingLink: ReferralLink | null;
  existingCategories: string[];
  onClose: () => void;
  onSubmit: (data: ReferralLinkInput, editingId?: string) => Promise<void>;
}

const DEFAULT_CATEGORY_SUGGESTIONS = [
  'Finance',
  'Crypto',
  'Freelance',
  'Passive Income',
  'Shopping',
  'Tools',
];

export function LinkFormModal({
  isOpen,
  editingLink,
  existingCategories,
  onClose,
  onSubmit,
}: LinkFormModalProps) {
  const [platformName, setPlatformName] = useState('');
  const [referralUrl, setReferralUrl] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingLink) {
      setPlatformName(editingLink.platform_name);
      setReferralUrl(editingLink.referral_url);
      setCategory(editingLink.category);
      setDescription(editingLink.description);
      setLogoUrl(editingLink.logo_url ?? '');
    } else {
      setPlatformName('');
      setReferralUrl('');
      setCategory('');
      setDescription('');
      setLogoUrl('');
    }
    setErrors({});
    setSubmitting(false);
  }, [isOpen, editingLink]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const categoryChoices = Array.from(
    new Set([...existingCategories, ...DEFAULT_CATEGORY_SUGGESTIONS])
  ).slice(0, 10);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = validateReferralInput({
      platform_name: platformName,
      referral_url: referralUrl,
      category,
      description,
      logo_url: logoUrl,
    });

    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(result.sanitized, editingLink?.id);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-form-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-lg bg-[#191526] border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl shadow-black/70 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="w-10 h-1.5 rounded-full bg-white/15 mx-auto mb-4 sm:hidden"
        />

        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3 min-w-0">
            <PlatformLogo
              name={platformName || 'RL'}
              logoUrl={logoUrl}
              size="sm"
            />
            <h2
              id="link-form-title"
              className="font-display font-semibold text-xl text-white truncate"
            >
              {editingLink ? 'Edit Referral Link' : 'Add New Referral Link'}
            </h2>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close form"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#A1A1AA] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="pt-5 space-y-4" noValidate>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="platform-name" className="font-medium text-white">
                Platform Name *
              </label>
              <span className="text-[#A1A1AA] tabular-nums">
                {platformName.length}/{FIELD_LIMITS.platform_name.max}
              </span>
            </div>
            <input
              id="platform-name"
              type="text"
              required
              maxLength={FIELD_LIMITS.platform_name.max}
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              placeholder="e.g., Honeygain, Fiverr, Binance"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none text-base sm:text-sm text-white placeholder:text-zinc-500"
            />
            {errors.platform_name && (
              <p className="text-xs text-rose-400">{errors.platform_name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="referral-url" className="font-medium text-white">
                Referral URL *
              </label>
              <span className="text-[#A1A1AA] tabular-nums">
                {referralUrl.length}/{FIELD_LIMITS.referral_url.max}
              </span>
            </div>
            <input
              id="referral-url"
              type="url"
              required
              maxLength={FIELD_LIMITS.referral_url.max}
              value={referralUrl}
              onChange={(e) => setReferralUrl(e.target.value)}
              placeholder="https://example.com/?ref=yourcode"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            <p className="text-xs text-[#A1A1AA]">
              Saved verbatim—all referral and tracking parameters are preserved.
            </p>
            {errors.referral_url && (
              <p className="text-xs text-rose-400">{errors.referral_url}</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="category" className="font-medium text-white">
                Category *
              </label>
              <span className="text-[#A1A1AA] tabular-nums">
                {category.length}/{FIELD_LIMITS.category.max}
              </span>
            </div>
            <input
              id="category"
              type="text"
              required
              maxLength={FIELD_LIMITS.category.max}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Passive Income, Freelance, Crypto"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none text-base sm:text-sm text-white placeholder:text-zinc-500"
            />
            <div className="flex flex-wrap gap-1.5">
              {categoryChoices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setCategory(choice)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    category.toLowerCase() === choice.toLowerCase()
                      ? 'bg-[#8B5CF6] text-white'
                      : 'bg-white/[0.05] hover:bg-white/[0.1] text-[#A1A1AA] hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
            {errors.category && (
              <p className="text-xs text-rose-400">{errors.category}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="description" className="font-medium text-white">
                Description *
              </label>
              <span className="text-[#A1A1AA] tabular-nums">
                {description.length}/{FIELD_LIMITS.description.max}
              </span>
            </div>
            <textarea
              id="description"
              required
              rows={3}
              maxLength={FIELD_LIMITS.description.max}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the platform or referral sign-up reward."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none text-base sm:text-sm text-white placeholder:text-zinc-500 resize-none"
            />
            {errors.description && (
              <p className="text-xs text-rose-400">{errors.description}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="logo-url" className="font-medium text-white">
                Platform Logo URL (Optional)
              </label>
              <span className="text-[#A1A1AA] tabular-nums">
                {logoUrl.length}/{FIELD_LIMITS.logo_url.max}
              </span>
            </div>
            <input
              id="logo-url"
              type="url"
              maxLength={FIELD_LIMITS.logo_url.max}
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none font-mono text-sm text-white placeholder:text-zinc-500"
            />
            {errors.logo_url && (
              <p className="text-xs text-rose-400">{errors.logo_url}</p>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{editingLink ? 'Save Changes' : 'Add Link'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
