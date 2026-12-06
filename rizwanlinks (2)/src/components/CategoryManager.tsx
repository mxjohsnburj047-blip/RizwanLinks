import { useState, type FormEvent } from 'react';
import { Check, Edit3, FolderPlus, Loader2, Trash2, X } from 'lucide-react';
import type { CategoryItem, ReferralLink } from '../types/referral';

interface CategoryManagerProps {
  categories: CategoryItem[];
  links: ReferralLink[];
  onAddCategory: (name: string) => Promise<void>;
  onRenameCategory: (oldName: string, newName: string) => Promise<void>;
  onDeleteCategory: (name: string) => Promise<void>;
}

export function CategoryManager({
  categories,
  links,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
}: CategoryManagerProps) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [savingRename, setSavingRename] = useState(false);
  const [deletingName, setDeletingName] = useState<string | null>(null);

  // Combine managed categories table with any categories present on links
  const mergedNames = Array.from(
    new Set([
      ...categories.map((c) => c.name.trim()),
      ...links.map((l) => l.category.trim()).filter(Boolean),
    ])
  ).sort((a, b) => a.localeCompare(b));

  const getUsageCount = (catName: string) =>
    links.filter(
      (link) => link.category.trim().toLowerCase() === catName.toLowerCase()
    ).length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed || trimmed.length > 40) return;
    setAdding(true);
    try {
      await onAddCategory(trimmed);
      setNewCategoryName('');
    } finally {
      setAdding(false);
    }
  };

  const handleConfirmRename = async (oldName: string) => {
    const trimmed = editValue.trim();
    if (!trimmed || trimmed.length > 40 || trimmed === oldName) {
      setEditingName(null);
      return;
    }
    setSavingRename(true);
    try {
      await onRenameCategory(oldName, trimmed);
      setEditingName(null);
    } finally {
      setSavingRename(false);
    }
  };

  const handleDelete = async (name: string) => {
    setDeletingName(name);
    try {
      await onDeleteCategory(name);
    } finally {
      setDeletingName(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Add Category Form */}
      <form
        onSubmit={handleAdd}
        className="bg-[#191526]/85 border border-white/[0.08] rounded-2xl p-5 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          maxLength={40}
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="New category name (e.g., Crypto, Freelance)"
          aria-label="New category name"
          className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0D0B16] border border-white/10 focus:border-[#8B5CF6] focus:outline-none text-base sm:text-sm text-white placeholder:text-zinc-500"
        />
        <button
          type="submit"
          disabled={adding || newCategoryName.trim().length === 0}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          {adding ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FolderPlus className="w-4 h-4" />
          )}
          <span>Add Category</span>
        </button>
      </form>

      {/* Category List */}
      {mergedNames.length === 0 ? (
        <div className="bg-[#191526]/70 border border-white/[0.08] rounded-2xl p-8 text-center text-sm text-[#A1A1AA]">
          No categories created yet. Add one above or when creating a referral
          link.
        </div>
      ) : (
        <div className="space-y-2.5">
          {mergedNames.map((name) => {
            const count = getUsageCount(name);
            const isEditing = editingName === name;
            const isDeleting = deletingName === name;

            return (
              <div
                key={name}
                className="bg-[#191526]/85 border border-white/[0.08] rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                {isEditing ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={40}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      aria-label={`Rename category ${name}`}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#0D0B16] border border-[#8B5CF6] focus:outline-none text-sm text-white"
                      autoFocus
                    />
                    <button
                      type="button"
                      disabled={savingRename}
                      onClick={() => handleConfirmRename(name)}
                      aria-label="Save category rename"
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex items-center justify-center cursor-pointer"
                    >
                      {savingRename ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={savingRename}
                      onClick={() => setEditingName(null)}
                      aria-label="Cancel rename"
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] text-[#A1A1AA] hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-display font-semibold text-base text-white truncate">
                      {name}
                    </span>
                    <span className="text-xs text-[#A1A1AA] tabular-nums whitespace-nowrap">
                      {count} {count === 1 ? 'link' : 'links'}
                    </span>
                  </div>
                )}

                {!isEditing && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingName(name);
                        setEditValue(name);
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/30 text-[#A78BFA] hover:text-white border border-[#8B5CF6]/25 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Rename</span>
                    </button>

                    <button
                      type="button"
                      disabled={isDeleting || count > 0}
                      title={
                        count > 0
                          ? 'Reassign or delete links in this category first'
                          : 'Delete category'
                      }
                      onClick={() => handleDelete(name)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/25 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
