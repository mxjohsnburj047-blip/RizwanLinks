interface HeroSectionProps {
  totalLinks: number;
  totalCategories: number;
  loading: boolean;
}

export function HeroSection({
  totalLinks,
  totalCategories,
  loading,
}: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative pt-10 pb-8 sm:pt-14 sm:pb-10 px-4 sm:px-6 text-center"
    >
      <div className="max-w-3xl mx-auto space-y-4">
        <h1 className="font-display font-bold tracking-tight text-white text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.08] [text-wrap:balance]">
          RizwanLinks
        </h1>

        <p className="text-lg sm:text-xl font-medium text-[#A78BFA] [text-wrap:balance]">
          All My Links in One Place
        </p>

        <p className="text-sm sm:text-base text-[#A1A1AA] max-w-xl mx-auto leading-relaxed">
          Find, search, copy and scan all my referral links from one place.
        </p>

        {!loading && (
          <div className="pt-1 flex items-center justify-center gap-2.5 text-xs sm:text-sm text-[#A1A1AA] tabular-nums">
            <span>
              <strong className="text-white font-semibold">{totalLinks}</strong>{' '}
              {totalLinks === 1 ? 'Link' : 'Links'} Available
            </span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span>
              <strong className="text-white font-semibold">{totalCategories}</strong>{' '}
              {totalCategories === 1 ? 'Category' : 'Categories'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
