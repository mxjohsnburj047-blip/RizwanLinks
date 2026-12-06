import { useEffect, useState } from 'react';
import { isSafeHttpUrl } from '../lib/validation';

interface BrandLogoProps {
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ logoUrl, size = 'md' }: BrandLogoProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [logoUrl]);

  const trimmed = logoUrl?.trim() ?? '';
  const showCustom = Boolean(trimmed) && isSafeHttpUrl(trimmed) && !hasError;

  const imgHeightClass =
    size === 'lg'
      ? 'h-12 max-w-[180px]'
      : size === 'sm'
      ? 'h-7 max-w-[110px]'
      : 'h-8 sm:h-9 max-w-[140px]';

  const svgDim = size === 'lg' ? 44 : size === 'sm' ? 28 : 30;

  if (showCustom) {
    return (
      <img
        src={trimmed}
        alt="RizwanLinks logo"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`${imgHeightClass} w-auto object-contain shrink-0 select-none`}
      />
    );
  }

  return (
    <svg
      width={svgDim}
      height={svgDim}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill="#191526" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke="#8B5CF6"
        strokeOpacity="0.45"
        strokeWidth="3"
      />
      <path
        d="M26 38L38 26M23 29L19 33C16.2386 35.7614 16.2386 40.2386 19 43C21.7614 45.7614 26.2386 45.7614 29 43L33 39M41 35L45 31C47.7614 28.2386 47.7614 23.7614 45 21C42.2386 18.2386 37.7614 18.2386 35 21L31 25"
        stroke="#A78BFA"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
