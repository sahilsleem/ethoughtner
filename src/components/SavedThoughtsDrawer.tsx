import { useEffect, useMemo, useRef, useState } from 'react';
import type { BookPage } from '../types';
import { formatAttribution } from './BookReaderPage';
import { CloseIcon, SearchIcon } from './Icons';

interface SavedThoughtsDrawerProps {
  isOpen: boolean;
  savedPages: BookPage[];
  currentPageId?: string;
  onClose: () => void;
  onSelectPage: (page: BookPage) => void;
  onRemoveSaved: (pageId: string) => void;
}

function matchesWords(page: BookPage, query: string): boolean {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (terms.length === 0) return true;

  const haystack = `${page.content} ${page.author ?? 'anonymous'}`.toLowerCase();
  const words = haystack.match(/[\p{L}\p{N}']+/gu) ?? [];

  return terms.every((term) => {
    const cleanTerm = term.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '');
    if (!cleanTerm) return haystack.includes(term);
    return words.some((word) => word.startsWith(cleanTerm));
  });
}

export function SavedThoughtsDrawer({
  isOpen,
  savedPages,
  currentPageId,
  onClose,
  onSelectPage,
  onRemoveSaved,
}: SavedThoughtsDrawerProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDissolving, setIsDissolving] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dissolveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (dissolveTimerRef.current !== null) {
        window.clearTimeout(dissolveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setIsSearchOpen(false);
      setSearchQuery('');
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isSearchOpen) {
          setIsSearchOpen(false);
          setSearchQuery('');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSearchOpen, onClose]);

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  const filteredPages = useMemo(
    () => savedPages.filter((page) => matchesWords(page, searchQuery)),
    [savedPages, searchQuery]
  );

  if (!isOpen) return null;

  const trimmedQuery = searchQuery.trim();

  return (
    <div
      className="saved-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Saved thoughts"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="saved-drawer">
        <div className="saved-header">
          <h2 className="saved-title">Saved</h2>
          <div className="saved-header-actions">
            {savedPages.length > 0 && (
              <button
                type="button"
                className={`desk-pill desk-pill--icon${isSearchOpen ? ' is-active' : ''}`}
                onClick={() => {
                  setIsSearchOpen((prev) => {
                    if (prev) setSearchQuery('');
                    return !prev;
                  });
                }}
                aria-expanded={isSearchOpen}
                aria-label="Search saved thoughts"
                title="Search saved"
              >
                <SearchIcon />
              </button>
            )}
            <button
              type="button"
              className="desk-pill desk-pill--icon"
              onClick={onClose}
              aria-label="Close saved thoughts"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {isSearchOpen && (
          <div className="saved-search-row motion-dropdown-morph">
            <input
              ref={searchInputRef}
              type="text"
              className={`saved-search-input${isDissolving ? ' is-dissolving' : ''}`}
              value={searchQuery}
              onChange={(event) => {
                setIsDissolving(false);
                setSearchQuery(event.target.value);
              }}
              placeholder="Search matching words…"
              aria-label="Search saved thoughts by matching words"
            />
            {searchQuery && (
              <button
                type="button"
                className={`saved-search-clear${isDissolving ? ' is-clearing' : ''}`}
                onClick={() => {
                  setIsDissolving(true);
                  if (dissolveTimerRef.current !== null) {
                    window.clearTimeout(dissolveTimerRef.current);
                  }
                  dissolveTimerRef.current = window.setTimeout(() => {
                    setSearchQuery('');
                    setIsDissolving(false);
                    dissolveTimerRef.current = null;
                    searchInputRef.current?.focus();
                  }, 150);
                }}
                aria-label="Clear search"
              >
                Clear
              </button>
            )}
          </div>
        )}

        <div className="saved-list">
          {savedPages.length === 0 ? (
            <p className="saved-empty">
              No entries saved yet. Use Save while reading to keep lines you
              want to revisit.
            </p>
          ) : filteredPages.length === 0 ? (
            <p className="saved-empty">
              No saved thoughts match &ldquo;{trimmedQuery}&rdquo;.
            </p>
          ) : (
            filteredPages.map((saved, idx) => {
              const isCurrent = saved.id === currentPageId;
              return (
                <div
                  key={saved.id}
                  className={`saved-item motion-skeleton-reveal${isCurrent ? ' is-current' : ''}`}
                  style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
                >
                  <button
                    type="button"
                    className="saved-item-open"
                    onClick={() => onSelectPage(saved)}
                  >
                    {saved.content}
                  </button>
                  <div className="saved-item-meta">
                    <span>{formatAttribution(saved.author)}</span>
                    <button
                      type="button"
                      className="saved-remove"
                      onClick={() => onRemoveSaved(saved.id)}
                      aria-label="Remove from saved"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
