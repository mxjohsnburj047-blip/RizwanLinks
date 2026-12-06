import { Search, X } from 'lucide-react';

interface SearchFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  totalResults: number;
  totalLinks: number;
}

export function SearchFilterBar({
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  totalResults,
  totalLinks,
}: SearchFilterBarProps) {
  const hasActiveFilter =
    searchQuery.trim().length > 0 || selectedCategory !== 'All';

  return (
    <section
      id="search-section"
      aria-label="Search and filter referral links"
      className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 space-y-4"
    >
      {/* Prominent Mobile-First Search Input */}
      <div className="max-w-2xl mx-auto">
        <div className="relative flex items-center bg-[#191526]/90 backdrop-blur-xl border border-white/[0.1] focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/25 rounded-2xl transition-all duration-150">
          <Search
            className="w-5 h-5 text-[#A1A1AA] ml-4 shrink-0 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by platform, category, or description..."
            aria-label="Search referral links"
            className="w-full min-h-[52px] bg-transparent px-3.5 py-3 text-base text-white placeholder:text-[#A1A1AA]/75 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="min-w-[44px] min-h-[44px] mr-1.5 flex items-center justify-center rounded-xl text-[#A1A1AA] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Buttons */}
      {categories.length > 1 && (
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {categories.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${
                  isActive
                    ? 'bg-[#8B5CF6] text-white shadow-sm shadow-[#8B5CF6]/25'
                    : 'bg-[#191526]/80 text-[#A1A1AA] hover:text-white border border-white/[0.08] hover:border-white/15'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Filter Summary */}
      {hasActiveFilter && totalLinks > 0 && (
        <div className="flex items-center justify-between max-w-2xl mx-auto text-xs sm:text-sm text-[#A1A1AA] px-1 tabular-nums">
          <span>
            Showing <strong className="text-white">{totalResults}</strong> of{' '}
            <strong className="text-white">{totalLinks}</strong>{' '}
            {totalLinks === 1 ? 'link' : 'links'}
          </span>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('All');
            }}
            className="text-[#A78BFA] hover:text-white font-medium underline underline-offset-4 cursor-pointer py-1"
          >
            Reset filters
          </button>
        </div>
      )}
    </section>
  );
}
