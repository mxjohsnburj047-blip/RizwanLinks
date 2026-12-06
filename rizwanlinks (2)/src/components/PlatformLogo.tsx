import { useEffect, useState } from 'react';
import { Link2 } from 'lucide-react';

interface PlatformLogoProps {
  name: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function PlatformLogo({ name, logoUrl, size = 'md' }: PlatformLogoProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [logoUrl]);

  const sizeClasses =
    size === 'sm'
      ? 'w-10 h-10 rounded-xl text-sm'
      : size === 'lg'
      ? 'w-14 h-14 rounded-2xl text-lg'
      : 'w-12 h-12 rounded-xl text-base';

  const trimmedUrl = logoUrl?.trim();
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (trimmedUrl && !hasError) {
    return (
      <div
        className={`${sizeClasses} shrink-0 overflow-hidden bg-white/[0.04] border border-white/[0.08] flex items-center justify-center`}
      >
        <img
          src={trimmedUrl}
          alt={`${name} logo`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClasses} shrink-0 bg-gradient-to-br from-[#8B5CF6]/25 to-[#A78BFA]/10 border border-[#8B5CF6]/30 flex items-center justify-center font-display font-bold text-[#A78BFA] select-none`}
    >
      {initials || <Link2 className="w-5 h-5" />}
    </div>
  );
}
