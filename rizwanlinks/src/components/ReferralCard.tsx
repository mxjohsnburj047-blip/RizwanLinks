import { useState } from 'react';
import { Check, Copy, ExternalLink, QrCode } from 'lucide-react';
import type { ReferralLink } from '../types/referral';
import { isSafeHttpUrl } from '../lib/validation';
import { PlatformLogo } from './PlatformLogo';

interface ReferralCardProps {
  link: ReferralLink;
  onCopy: (link: ReferralLink) => Promise<boolean>;
  onOpenQr: (link: ReferralLink) => void;
  compact?: boolean;
}

function formatDate(isoDate: string): string {
  if (!isoDate) return '';
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function ReferralCard({
  link,
  onCopy,
  onOpenQr,
  compact = false,
}: ReferralCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyClick = async () => {
    const ok = await onCopy(link);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const formattedDate = formatDate(link.created_at);
  const safeHref = isSafeHttpUrl(link.referral_url) ? link.referral_url : '#';

  return (
    <article className="group flex flex-col justify-between bg-[#191526]/85 backdrop-blur-md border border-white/[0.08] hover:border-[#8B5CF6]/45 rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5">
      <div className="space-y-3.5">
        <div className="flex items-start gap-3.5">
          <PlatformLogo
            name={link.platform_name}
            logoUrl={link.logo_url ?? undefined}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-semibold text-lg text-white truncate">
              {link.platform_name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A1A1AA] mt-0.5">
              <span className="text-[#A78BFA] font-medium truncate">
                {link.category}
              </span>
              {formattedDate && (
                <>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="tabular-nums whitespace-nowrap">
                    {formattedDate}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <p
          className={`text-sm text-[#A1A1AA] leading-relaxed ${
            compact ? 'line-clamp-2' : 'line-clamp-3'
          }`}
        >
          {link.description}
        </p>

        <div
          title={link.referral_url}
          className="font-mono text-xs text-zinc-400/90 bg-[#0D0B16]/70 border border-white/[0.06] rounded-xl px-3 py-2 truncate"
        >
          {link.referral_url}
        </div>
      </div>

      <div className="pt-4 mt-4 border-t border-white/[0.06] grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={handleCopyClick}
          className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${
            copied
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 shrink-0" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" />
              <span>Copy Link</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOpenQr(link)}
          className="min-h-[44px] px-2.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/[0.08] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <QrCode className="w-4 h-4 text-[#A78BFA] shrink-0" />
          <span>QR Code</span>
        </button>

        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-2.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/[0.08] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <ExternalLink className="w-4 h-4 text-[#A78BFA] shrink-0" />
          <span>Visit</span>
        </a>
      </div>
    </article>
  );
}
