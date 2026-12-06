import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import type { ReferralLink } from '../types/referral';
import { isSafeHttpUrl } from '../lib/validation';
import { PlatformLogo } from './PlatformLogo';

interface QrCodeModalProps {
  link: ReferralLink | null;
  onClose: () => void;
  onCopy: (link: ReferralLink) => Promise<boolean>;
}

export function QrCodeModal({ link, onClose, onCopy }: QrCodeModalProps) {
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!link) return;
    setCopied(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [link, onClose]);

  if (!link) return null;

  const safeHref = isSafeHttpUrl(link.referral_url) ? link.referral_url : '#';

  const handleDownloadQr = () => {
    const canvas = canvasWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    const slug = link.platform_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    anchor.href = pngUrl;
    anchor.download = `${slug || 'referral'}-rizwanlinks-qr.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleCopy = async () => {
    const ok = await onCopy(link);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#191526] border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl shadow-black/70 space-y-5 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="w-10 h-1.5 rounded-full bg-white/15 mx-auto sm:hidden"
        />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <PlatformLogo
              name={link.platform_name}
              logoUrl={link.logo_url ?? undefined}
              size="sm"
            />
            <div className="min-w-0">
              <h2
                id="qr-modal-title"
                className="font-display font-semibold text-xl text-white truncate"
              >
                {link.platform_name}
              </h2>
              <p className="text-xs text-[#A78BFA] font-medium truncate">
                {link.category}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR code modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#A1A1AA] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col items-center space-y-3">
          <div
            ref={canvasWrapperRef}
            className="p-4 rounded-2xl bg-white shadow-inner inline-flex items-center justify-center"
          >
            <QRCodeCanvas
              value={link.referral_url}
              size={224}
              bgColor="#FFFFFF"
              fgColor="#0D0B16"
              level="H"
              includeMargin={true}
            />
          </div>
          <p className="text-xs text-[#A1A1AA] text-center">
            Point your mobile camera at this QR code to open the referral link.
          </p>
        </div>

        <div className="bg-[#0D0B16] border border-white/[0.08] rounded-xl p-3 font-mono text-xs text-zinc-300 break-all max-h-24 overflow-y-auto select-all">
          {link.referral_url}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleDownloadQr}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download QR Code</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/[0.08] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#A78BFA] shrink-0" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/[0.08] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-[#A78BFA] shrink-0" />
              <span>Visit Platform</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
