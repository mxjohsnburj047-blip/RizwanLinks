import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import type { ReferralLink } from '../types/referral';

interface ConfirmDeleteModalProps {
  link: ReferralLink | null;
  onCancel: () => void;
  onConfirm: (link: ReferralLink) => Promise<void>;
}

export function ConfirmDeleteModal({
  link,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setDeleting(false);
    if (!link) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [link, deleting, onCancel]);

  if (!link) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm(link);
      onCancel();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-[#191526] border border-white/10 rounded-3xl p-6 shadow-2xl shadow-black/70 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <h2
              id="delete-modal-title"
              className="font-display font-semibold text-lg text-white"
            >
              Delete Referral Link?
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              This will permanently remove{' '}
              <strong className="text-white">{link.platform_name}</strong> from
              RizwanLinks. Visitors will no longer see it.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            {deleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Delete Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
