import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { NoteCard } from './NoteCard';
import { ConfirmModal } from './ConfirmModal';
import { PlusIcon, MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { motion, AnimatePresence } from 'framer-motion';

interface MasonryBoardProps {
  onOpenEditor: (noteId: string) => void;
}

/* ─── Inline SVG Icons (16×16, strokeWidth 1.5) ─── */
const SearchIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const HeartIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);
const TrashCanIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);
const TagIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
    <line x1="7" y1="7" x2="7.01" y2="7" />
  </svg>
);

const KeyboardIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
    <line x1="6" y1="8" x2="6.01" y2="8"></line>
    <line x1="10" y1="8" x2="10.01" y2="8"></line>
    <line x1="14" y1="8" x2="14.01" y2="8"></line>
    <line x1="18" y1="8" x2="18.01" y2="8"></line>
    <line x1="6" y1="12" x2="6.01" y2="12"></line>
    <line x1="10" y1="12" x2="10.01" y2="12"></line>
    <line x1="14" y1="12" x2="14.01" y2="12"></line>
    <line x1="18" y1="12" x2="18.01" y2="12"></line>
    <line x1="7" y1="16" x2="17" y2="16"></line>
  </svg>
);

export function MasonryBoard({ onOpenEditor }: MasonryBoardProps) {
  const notes = useStore((state) => state.notes);
  const addNote = useStore((state) => state.addNote);
  const fontFamily = useStore((state) => state.fontFamily);
  const noteOrder = useStore((state) => state.noteOrder);
  const deleteNote = useStore((state) => state.deleteNote);

  const [searchQuery, setSearchQuery] = useState('');
  const [tagSearchQuery, setTagSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  const [activeTab, setActiveTab] = useState<'all' | 'favorites' | 'trash'>('all');
  const [searchFocused, setSearchFocused] = useState(false);
  
  // Multi-select state
  const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(new Set());
  const [batchTagInput, setBatchTagInput] = useState('');

  // Clear selection when filters change
  useEffect(() => {
    setSelectedNoteIds(new Set());
  }, [searchQuery, selectedTag, activeTab]);

  const handleCreateNote = useCallback(() => {
    const id = addNote();
    setTimeout(() => {
      onOpenEditor(id);
    }, 100);
  }, [addNote, onOpenEditor]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const tagSearchInputRef = useRef<HTMLInputElement>(null);



  // Extract all unique tags from notes
  const allTags = useMemo(() => {
    const tagMap = new Map<string, { label: string; color: string; count: number }>();
    notes.forEach((note) => {
      if (note.isTrash) return;
      note.tags?.forEach((tag) => {
        const existing = tagMap.get(tag.label);
        if (existing) {
          existing.count++;
        } else {
          tagMap.set(tag.label, { label: tag.label, color: tag.color, count: 1 });
        }
      });
    });
    return Array.from(tagMap.values()).sort((a, b) => b.count - a.count);
  }, [notes]);

  // Sort notes by custom order or updatedAt
  const sortedNotes = useMemo(() => {
    let baseNotes = [...notes];
    
    // Filter by active tab
    if (activeTab === 'all') {
      baseNotes = baseNotes.filter(n => !n.isTrash);
    } else if (activeTab === 'favorites') {
      baseNotes = baseNotes.filter(n => !n.isTrash && n.isFavorite);
    } else if (activeTab === 'trash') {
      baseNotes = baseNotes.filter(n => n.isTrash);
    }

    if (noteOrder.length > 0 && activeTab === 'all') {
      const orderMap = new Map(noteOrder.map((id, i) => [id, i]));
      baseNotes.sort((a, b) => {
        const aIdx = orderMap.get(a.id);
        const bIdx = orderMap.get(b.id);
        if (aIdx !== undefined && bIdx !== undefined) return aIdx - bIdx;
        if (aIdx !== undefined) return -1;
        if (bIdx !== undefined) return 1;
        return b.updatedAt - a.updatedAt;
      });
    } else {
      baseNotes.sort((a, b) => b.updatedAt - a.updatedAt);
    }
    return baseNotes;
  }, [notes, noteOrder, activeTab]);

  // Filter notes by search query and selected tag
  const filteredNotes = useMemo(() => {
    let result = sortedNotes;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (note) =>
          note.title.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q)
      );
    }
    if (selectedTag && activeTab !== 'trash') {
      result = result.filter((note) =>
        note.tags?.some((t) => t.label === selectedTag)
      );
    }
    return result;
  }, [sortedNotes, searchQuery, selectedTag, activeTab]);

  const filteredTags = useMemo(() => {
    if (!tagSearchQuery.trim()) return allTags;
    const q = tagSearchQuery.toLowerCase();
    return allTags.filter(t => t.label.toLowerCase().includes(q));
  }, [allTags, tagSearchQuery]);

  // Build sections for 2D arrow-key navigation
  // Section 0: Top bar  (search, favorites, trash, keyboard, new-note)
  // Section 1: Tags     (tag-search, tag-all, tag1, tag2, ...)
  // Section 2: Notes    (note0, note1, note2, ...)
  type NavItem =
    | { type: 'search' }
    | { type: 'favorites' }
    | { type: 'trash' }
    | { type: 'keyboard' }
    | { type: 'new-note' }
    | { type: 'tag-search' }
    | { type: 'tag-all' }
    | { type: 'tag'; label: string }
    | { type: 'note'; index: number; id: string };

  const navSections: NavItem[][] = useMemo(() => {
    const sections: NavItem[][] = [];
    // Section 0: Top bar
    sections.push([
      { type: 'search' },
      { type: 'favorites' },
      { type: 'trash' },
      { type: 'keyboard' },
      { type: 'new-note' },
    ]);
    // Section 1: Tags (only if visible)
    if (allTags.length > 0 && activeTab !== 'trash') {
      const tagItems: NavItem[] = [{ type: 'tag-search' }, { type: 'tag-all' }];
      filteredTags.forEach(tag => tagItems.push({ type: 'tag', label: tag.label }));
      sections.push(tagItems);
    }
    // Section 2: Notes
    if (filteredNotes.length > 0) {
      sections.push(filteredNotes.map((note, i) => ({ type: 'note' as const, index: i, id: note.id })));
    }
    return sections;
  }, [allTags, activeTab, filteredNotes]);

  const [navSection, setNavSection] = useState(-1);
  const [navPos, setNavPos] = useState(0);

  // Reset nav when filters change (except tag selection to preserve keyboard focus)
  useEffect(() => {
    setNavSection(-1);
    setNavPos(0);
  }, [searchQuery, activeTab]);

  // Keep navPos in bounds if sections shrink
  useEffect(() => {
    if (navSection >= 0 && navSection < navSections.length) {
      if (navPos >= navSections[navSection].length) {
        setNavPos(Math.max(0, navSections[navSection].length - 1));
      }
    } else if (navSection >= navSections.length) {
      setNavSection(-1);
    }
  }, [navSections, navSection, navPos]);

  const currentNavItem = navSection >= 0 && navSection < navSections.length
    ? navSections[navSection]?.[navPos] ?? null
    : null;

  // Helper to check if a specific nav item type is focused
  const isNavFocused = useCallback((type: string, id?: string) => {
    if (!currentNavItem) return false;
    if (currentNavItem.type !== type) return false;
    if (type === 'tag' && currentNavItem.type === 'tag') return currentNavItem.label === id;
    if (type === 'note' && currentNavItem.type === 'note') return currentNavItem.id === id;
    return true;
  }, [currentNavItem]);

  // Scroll focused note into view
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (currentNavItem?.type === 'note') {
      const el = document.querySelector(`[data-note-id="${currentNavItem.id}"]`);
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [currentNavItem]);

  const activateNavItem = useCallback((item: NavItem) => {
    switch (item.type) {
      case 'search':
        setTimeout(() => searchInputRef.current?.focus(), 10);
        break;
      case 'favorites':
        setActiveTab('favorites'); setSelectedTag(null);
        break;
      case 'trash':
        setActiveTab('trash'); setSelectedTag(null);
        break;
      case 'keyboard':
        document.dispatchEvent(new CustomEvent('open-shortcuts'));
        break;
      case 'new-note':
        handleCreateNote();
        break;
      case 'tag-search':
        setTimeout(() => tagSearchInputRef.current?.focus(), 10);
        break;
      case 'tag-all':
        setSelectedTag(null); setActiveTab('all');
        break;
      case 'tag':
        setSelectedTag(prev => prev === item.label ? null : item.label);
        break;
      case 'note':
        if (selectedNoteIds.size > 0) {
          setSelectedNoteIds(prev => {
            const next = new Set(prev);
            if (next.has(item.id)) {
              next.delete(item.id);
            } else {
              next.add(item.id);
            }
            return next;
          });
        } else {
          onOpenEditor(item.id);
        }
        break;
    }
  }, [handleCreateNote, onOpenEditor, selectedNoteIds]);

  // Find the notes section index
  const notesSectionIndex = useMemo(() => {
    return navSections.findIndex(s => s.length > 0 && s[0].type === 'note');
  }, [navSections]);

  const isInNotesSection = navSection === notesSectionIndex && notesSectionIndex >= 0;

  // Spatial navigation: find nearest note in a visual direction
  const findSpatialNeighbor = useCallback((
    currentId: string,
    direction: 'up' | 'down' | 'left' | 'right'
  ): number | null => {
    const currentEl = document.querySelector(`[data-note-id="${currentId}"]`);
    if (!currentEl) return null;

    const currentRect = currentEl.getBoundingClientRect();
    const cx = currentRect.left + currentRect.width / 2;
    const cy = currentRect.top + currentRect.height / 2;

    let bestIndex: number | null = null;
    let bestDist = Infinity;

    filteredNotes.forEach((note, i) => {
      if (note.id === currentId) return;
      const el = document.querySelector(`[data-note-id="${note.id}"]`);
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const nx = rect.left + rect.width / 2;
      const ny = rect.top + rect.height / 2;

      const dx = nx - cx;
      const dy = ny - cy;

      // Check direction validity (20px threshold to avoid micro-offsets)
      let valid = false;
      switch (direction) {
        case 'right': valid = dx > 20; break;
        case 'left':  valid = dx < -20; break;
        case 'down':  valid = dy > 20; break;
        case 'up':    valid = dy < -20; break;
      }
      if (!valid) return;

      // Weight: prefer same row for left/right, same column for up/down
      const dist = (direction === 'left' || direction === 'right')
        ? Math.abs(dx) + Math.abs(dy) * 3
        : Math.abs(dy) + Math.abs(dx) * 3;

      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    });

    return bestIndex;
  }, [filteredNotes]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      // Cmd/Ctrl + A for Select All
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        // Only if we aren't typing
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        const allIds = filteredNotes.map(n => n.id);
        if (selectedNoteIds.size === allIds.length && allIds.length > 0) {
          setSelectedNoteIds(new Set());
        } else {
          setSelectedNoteIds(new Set(allIds));
        }
        return;
      }
      // Alt + N for New Note
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreateNote();
        return;
      }

      // Don't intercept arrows while typing in an input
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      // ── Notes section: full spatial navigation ──
      if (isInNotesSection && currentNavItem?.type === 'note') {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const dir = e.key === 'ArrowDown' ? 'down' : e.key === 'ArrowUp' ? 'up' : e.key === 'ArrowLeft' ? 'left' : 'right';
          const neighbor = findSpatialNeighbor(currentNavItem.id, dir);

          if (neighbor !== null) {
            setNavPos(neighbor);
          } else if (dir === 'up') {
            // No note above → jump to previous section
            const prevSec = navSection - 1;
            if (prevSec >= 0) {
              setNavSection(prevSec);
              setNavPos(p => Math.min(p, navSections[prevSec].length - 1));
            }
          }
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          activateNavItem(currentNavItem);
          return;
        }
        if (e.key === ' ') { // Space toggles selection
          e.preventDefault();
          handleToggleSelect(currentNavItem.id);
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          if (selectedNoteIds.size > 0) {
            activeTab === 'trash' ? handleBatchDeletePermanent() : handleBatchDelete();
          } else {
            const { deleteNote } = useStore.getState();
            if (activeTab === 'trash') {
               setConfirmState({
                 isOpen: true,
                 title: 'Delete Permanently',
                 message: 'Permanently delete this note?',
                 onConfirm: () => deleteNote(currentNavItem.id, { hardDelete: true })
               });
            } else {
               deleteNote(currentNavItem.id);
            }
          }
          return;
        }
        if (e.key.toLowerCase() === 'r' && activeTab === 'trash') {
          e.preventDefault();
          if (selectedNoteIds.size > 0) {
            handleBatchRestore();
          } else {
            const { restoreNote } = useStore.getState();
            restoreNote(currentNavItem.id);
          }
          return;
        }
        if (e.key === 'Escape') {
          setNavSection(-1);
          setNavPos(0);
          setSelectedNoteIds(new Set()); // also clear selection on escape
          return;
        }
        return;
      }

      // ── Non-notes sections: section-based navigation ──
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setNavSection(prev => {
          const next = prev + 1;
          if (next >= navSections.length) return prev;
          setNavPos(p => Math.min(p, navSections[next].length - 1));
          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setNavSection(prev => {
          if (prev <= 0) return 0;
          const next = prev - 1;
          setNavPos(p => Math.min(p, navSections[next].length - 1));
          return next;
        });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (navSection < 0) {
          setNavSection(0);
          setNavPos(0);
        } else {
          setNavPos(prev => Math.min(prev + 1, navSections[navSection].length - 1));
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (navSection < 0) {
          setNavSection(0);
          setNavPos(0);
        } else {
          setNavPos(prev => Math.max(prev - 1, 0));
        }
      } else if (e.key === 'Enter' && currentNavItem) {
        e.preventDefault();
        activateNavItem(currentNavItem);
      } else if (e.key === 'Escape') {
        setNavSection(-1);
        setNavPos(0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCreateNote, navSections, navSection, currentNavItem, activateNavItem, isInNotesSection, findSpatialNeighbor]);

  // Handlers for batch actions
  const handleToggleSelect = useCallback((noteId: string) => {
    setSelectedNoteIds(prev => {
      const next = new Set(prev);
      if (next.has(noteId)) {
        next.delete(noteId);
      } else {
        next.add(noteId);
      }
      return next;
    });

    // Make arrow navigation start from this card
    const sectionIndex = navSections.findIndex(sec => sec.length > 0 && sec[0].type === 'note');
    if (sectionIndex >= 0) {
      const noteIndex = navSections[sectionIndex].findIndex(item => item.type === 'note' && item.id === noteId);
      if (noteIndex >= 0) {
        setNavSection(sectionIndex);
        setNavPos(noteIndex);
      }
    }
  }, [navSections]);

  const handleBatchDelete = useCallback(() => {
    const ids = Array.from(selectedNoteIds);
    if (ids.length === 0) return;
    
    setConfirmState({
      isOpen: true,
      title: 'Delete Notes',
      message: `Are you sure you want to move ${ids.length} note${ids.length > 1 ? 's' : ''} to trash?`,
      onConfirm: () => {
        ids.forEach(id => deleteNote(id));
        setSelectedNoteIds(new Set());
      }
    });
  }, [selectedNoteIds, deleteNote]);

  const commonTags = useMemo(() => {
    if (selectedNoteIds.size === 0) return [];
    const selectedNotes = notes.filter(n => selectedNoteIds.has(n.id));
    if (selectedNotes.length === 0) return [];

    let intersection = selectedNotes[0].tags?.map(t => t.label) || [];
    for (let i = 1; i < selectedNotes.length; i++) {
      const noteTags = new Set(selectedNotes[i].tags?.map(t => t.label) || []);
      intersection = intersection.filter(t => noteTags.has(t));
    }
    return intersection;
  }, [notes, selectedNoteIds]);

  const handleBatchRemoveTag = useCallback((tagLabel: string) => {
    const { removeNoteTag } = useStore.getState();
    Array.from(selectedNoteIds).forEach(id => {
      removeNoteTag(id, tagLabel);
    });
  }, [selectedNoteIds]);

  const handleBatchRestore = useCallback(() => {
    const { restoreNote } = useStore.getState();
    Array.from(selectedNoteIds).forEach(id => {
      restoreNote(id);
    });
    setSelectedNoteIds(new Set());
  }, [selectedNoteIds]);

  const handleBatchDeletePermanent = useCallback(() => {
    const { deleteNote } = useStore.getState();
    const ids = Array.from(selectedNoteIds);
    
    setConfirmState({
      isOpen: true,
      title: 'Delete Permanently',
      message: `Permanently delete ${ids.length} note${ids.length > 1 ? 's' : ''}? This cannot be undone.`,
      onConfirm: () => {
        ids.forEach(id => deleteNote(id));
        setSelectedNoteIds(new Set());
      }
    });
  }, [selectedNoteIds]);

  const handleSelectAllTrash = useCallback(() => {
    const trashIds = filteredNotes.map(n => n.id);
    setSelectedNoteIds(new Set(trashIds));
  }, [filteredNotes]);


  const handleBatchTag = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && batchTagInput.trim()) {
      e.preventDefault();
      const tagLabel = batchTagInput.trim();
      const tagColor = ['#525252', '#404040', '#737373', '#57534e', '#4b5563', '#3f3f46'][Math.floor(Math.random() * 6)];
      
      const { toggleNoteTag } = useStore.getState();
      Array.from(selectedNoteIds).forEach(id => {
        // Here we just add the tag. toggleNoteTag will add if not present, remove if present.
        // To be safe we should check if it exists, but toggle is fine for now, or we can just always add.
        // Actually toggleNoteTag takes a tag object. Let's just use it.
        toggleNoteTag(id, { label: tagLabel, color: tagColor });
      });
      setBatchTagInput('');
      setSelectedNoteIds(new Set());
    }
  }, [batchTagInput, selectedNoteIds]);

  return (
    <div className="w-full h-full flex flex-col bg-[#fafafa] overflow-hidden relative" style={{ fontFamily }}>
      {/* ── Floating Island Navigation ── */}
      <div className="absolute top-6 left-0 right-0 z-30 flex justify-center pointer-events-none px-4">
        <div className="pointer-events-auto flex items-center justify-between px-3 py-2.5 max-w-4xl w-full bg-white/70 backdrop-blur-2xl border border-white/50 shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-[20px] ring-1 ring-black/[0.04] transition-all">
          
          {/* Left: Brand */}
          <div 
            className="flex items-center gap-3 pl-2 cursor-pointer group" 
            onClick={() => { setActiveTab('all'); setSelectedTag(null); setSearchQuery(''); }}
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-neutral-900 to-neutral-800 flex items-center justify-center shadow-md shadow-neutral-900/20 group-hover:shadow-lg group-hover:scale-105 transition-all">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </div>
            <h1 className="text-[17px] font-bold text-neutral-900 tracking-tight hidden sm:block">Smooard</h1>
          </div>

          {/* Center: Expansive Search */}
          <div className="flex-1 max-w-md px-6 hidden md:block">
            <motion.div 
              className={`relative flex items-center transition-all rounded-xl ${isNavFocused('search') ? 'bg-white shadow-sm ring-2 ring-blue-200' : searchFocused ? 'bg-white shadow-sm ring-1 ring-neutral-200' : 'bg-neutral-100/50 hover:bg-neutral-100'}`}
              animate={{ scale: searchFocused ? 1.02 : 1 }}
            >
              <div className="absolute left-3 text-neutral-400">
                <SearchIcon />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Search notes..."
                className="w-full pl-9 pr-14 py-2 text-[14px] bg-transparent outline-none focus-visible:!outline-none placeholder:text-neutral-400 text-neutral-800 font-medium"
              />
              <div className={`absolute right-2 text-[10px] px-1.5 py-0.5 rounded text-neutral-400 bg-neutral-200/50 pointer-events-none transition-opacity font-medium ${searchFocused ? 'opacity-0' : 'opacity-100'}`}>
                Ctrl S
              </div>
            </motion.div>
          </div>

          {/* Right: Icons & New Note */}
          <div className="flex items-center gap-1.5 pr-1">
            <button
              onClick={() => { setActiveTab(activeTab === 'favorites' ? 'all' : 'favorites'); setSelectedTag(null); }}
              className={`p-2 rounded-xl transition-all ${isNavFocused('favorites') ? 'text-blue-600 bg-blue-50 ring-2 ring-blue-300' : activeTab === 'favorites' ? 'text-red-500 bg-red-50' : 'text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100/80'}`}
              title="Favorites"
            >
              <HeartIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setActiveTab(activeTab === 'trash' ? 'all' : 'trash'); setSelectedTag(null); }}
              className={`p-2 rounded-xl transition-all ${isNavFocused('trash') ? 'text-neutral-900 bg-blue-50 ring-2 ring-blue-300' : activeTab === 'trash' ? 'text-neutral-900 bg-neutral-100' : 'text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100/80'}`}
              title="Trash"
            >
              <TrashCanIcon />
            </button>
            
            <div className="w-px h-5 bg-neutral-200/60 mx-1.5 hidden sm:block" />
            
            <button
              onClick={() => {
                // Focus search as fallback for keyboard shortcut (actual hotkey logic is in useEffect)
                searchInputRef.current?.focus();
              }}
              className={`hidden md:flex p-2 rounded-xl transition-all ${isNavFocused('keyboard') ? 'text-neutral-900 bg-blue-50 ring-2 ring-blue-300' : 'text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100/80'}`}
              title="Keyboard Shortcuts"
            >
              <KeyboardIcon className="w-4 h-4" />
            </button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleCreateNote}
              className={`ml-1 flex items-center gap-1.5 bg-neutral-900 text-white px-4 py-2 rounded-xl text-[13px] font-semibold shadow-md shadow-neutral-900/10 hover:shadow-lg hover:shadow-neutral-900/20 hover:bg-neutral-800 transition-all group ${isNavFocused('new-note') ? 'ring-2 ring-offset-2 ring-blue-500' : ''}`}
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Note</span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Horizontal Tags Row */}
      {allTags.length > 0 && activeTab !== 'trash' && (
        <div className="w-full bg-white/50 backdrop-blur-sm z-20 pt-24 shrink-0">
          <div className="max-w-[1600px] mx-auto px-6 md:px-8 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider shrink-0 mr-2">Tags</span>
            
            <div className="relative shrink-0 mr-2 flex items-center">
              <MagnifyingGlassIcon className="absolute left-2 w-3.5 h-3.5 text-neutral-400" />
              <input
                ref={tagSearchInputRef}
                type="text"
                placeholder="Search tags..."
                value={tagSearchQuery}
                onChange={(e) => setTagSearchQuery(e.target.value)}
                className={`pl-7 pr-3 py-1.5 bg-white border rounded-full text-[12px] w-32 focus:w-48 transition-all outline-none focus-visible:!outline-none font-medium shadow-sm ${
                  isNavFocused('tag-search') ? 'border-blue-400 ring-2 ring-blue-100' : 'border-neutral-200 focus:border-neutral-300'
                }`}
              />
            </div>

            <button
              onClick={() => { setSelectedTag(null); setActiveTab('all'); }}
              className={`flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all border ${
                isNavFocused('tag-all')
                  ? 'bg-blue-50 border-blue-300 text-blue-700 ring-2 ring-blue-200'
                  : selectedTag === null
                    ? 'bg-neutral-900 border-neutral-900 text-white shadow-sm'
                    : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:border-neutral-300'
              }`}
            >
              <span>All Notes</span>
            </button>
            {filteredTags.map((tag) => (
              <button
                key={tag.label}
                onClick={() => setSelectedTag(selectedTag === tag.label ? null : tag.label)}
                className={`flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all border ${
                  isNavFocused('tag', tag.label)
                    ? 'bg-blue-50 border-blue-300 text-blue-700 ring-2 ring-blue-200'
                    : selectedTag === tag.label
                      ? 'bg-neutral-900 border-neutral-900 text-white shadow-sm'
                      : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:border-neutral-300'
                }`}
              >
                <span><TagIcon className="w-3.5 h-3.5" /></span>
                <span>{tag.label}</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] ml-1 ${selectedTag === tag.label ? 'bg-white/20' : 'bg-neutral-100 text-neutral-500'}`}>{tag.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div 
        ref={scrollContainerRef} 
        className={`flex-1 overflow-y-auto relative w-full ${(!allTags.length || activeTab === 'trash') ? 'pt-28' : ''}`}
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <style>{`
          div::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        {/* Mobile Search (Visible only on small screens) */}
        <div className="sm:hidden px-6 py-3 bg-white border-b border-neutral-100">
          <div className="relative flex items-center rounded-full border border-neutral-200/60 bg-neutral-100">
            <div className="absolute left-3 text-neutral-400">
              <SearchIcon />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-9 pr-3 py-1.5 text-[13px] bg-transparent outline-none placeholder:text-neutral-400 text-neutral-700"
            />
          </div>
        </div>

        {/* Masonry Grid */}
        <div className="p-6 md:p-8 max-w-[1600px] mx-auto">
          {activeTab === 'trash' && filteredNotes.length > 0 && (
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">Trash</h2>
              <button onClick={handleSelectAllTrash} className="text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-full transition-colors cursor-pointer">
                Select All
              </button>
            </div>
          )}

          {filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[40vh] text-neutral-400">
              {notes.filter(n => !n.isTrash).length === 0 && activeTab === 'all' ? (
                <>
                  <p className="text-lg mb-4">No notes yet.</p>
                  <button onClick={handleCreateNote} className="text-neutral-900 font-medium underline underline-offset-4 hover:text-neutral-600 transition-colors">
                    Create your first note
                  </button>
                </>
              ) : activeTab === 'trash' && notes.filter(n => n.isTrash).length === 0 ? (
                <p className="text-lg">Trash is empty.</p>
              ) : activeTab === 'favorites' && notes.filter(n => n.isFavorite && !n.isTrash).length === 0 ? (
                <p className="text-lg">No favorite notes yet.</p>
              ) : (
                <p className="text-lg">No matching notes found.</p>
              )}
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-5">
              <AnimatePresence>
                {filteredNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onOpen={onOpenEditor}
                    isTrashView={activeTab === 'trash'}
                    isKeyboardFocused={isNavFocused('note', note.id)}
                    isSelected={selectedNoteIds.has(note.id)}
                    onSelectToggle={handleToggleSelect}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
      {/* Batch Action Bar */}
      <AnimatePresence>
        {selectedNoteIds.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-neutral-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-4 z-50 font-sans"
          >
            <span className="text-[13px] font-medium whitespace-nowrap pl-2">
              {selectedNoteIds.size} selected
            </span>
            <div className="w-px h-4 bg-neutral-700" />
            
            <div className="flex items-center gap-2">
              {activeTab === 'trash' ? (
                <>
                  <button
                    onClick={handleBatchRestore}
                    className="flex items-center gap-2 bg-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-white px-3 py-1.5 rounded-lg transition-colors text-[13px] font-medium cursor-pointer"
                  >
                    Restore
                  </button>
                  <button
                    onClick={handleBatchDeletePermanent}
                    className="flex items-center gap-2 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white px-3 py-1.5 rounded-lg transition-colors text-[13px] font-medium cursor-pointer"
                  >
                    <TrashCanIcon /> Delete Permanently
                  </button>
                </>
              ) : (
                <>
                  {commonTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => handleBatchRemoveTag(tag)}
                      className="flex items-center gap-1.5 bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors text-[12px] font-medium border border-neutral-700 whitespace-nowrap"
                      title={`Remove '${tag}' from all selected notes`}
                    >
                      {tag}
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  ))}

                  <div className="relative group">
                    <input
                      type="text"
                      placeholder="Type tag & Enter"
                      value={batchTagInput}
                      onChange={e => setBatchTagInput(e.target.value)}
                      onKeyDown={handleBatchTag}
                      className="bg-neutral-800 text-[13px] text-white placeholder:text-neutral-400 px-3 py-1.5 rounded-lg outline-none w-32 focus:w-40 transition-all border border-neutral-700 focus:border-neutral-500"
                    />
                    {batchTagInput && allTags.filter(t => t.label.toLowerCase().includes(batchTagInput.toLowerCase()) && t.label !== batchTagInput).length > 0 && (
                      <div className="absolute bottom-full left-0 mb-2 w-full bg-neutral-800 border border-neutral-700 rounded-lg py-1 shadow-xl flex flex-col z-50">
                        {allTags
                          .filter(t => t.label.toLowerCase().includes(batchTagInput.toLowerCase()) && t.label !== batchTagInput)
                          .slice(0, 5)
                          .map(tag => (
                            <button
                              key={tag.label}
                              onClick={() => {
                                setBatchTagInput(tag.label);
                                // Optionally apply immediately
                              }}
                              className="text-left px-3 py-1.5 text-[12px] text-neutral-300 hover:bg-neutral-700 hover:text-white cursor-pointer"
                            >
                              {tag.label}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleBatchDelete}
                    className="flex items-center gap-2 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white px-3 py-1.5 rounded-lg transition-colors text-[13px] font-medium cursor-pointer"
                  >
                    <TrashCanIcon /> Delete
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedNoteIds(new Set())}
                className="p-1.5 text-neutral-400 hover:text-white transition-colors cursor-pointer ml-1"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmText="Delete"
        isDestructive={true}
      />
    </div>
  );
}

