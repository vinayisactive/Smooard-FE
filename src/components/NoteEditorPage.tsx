import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SmoothEditor } from './SmoothEditor';
import { AnimatedCaretInput } from './AnimatedCaretInput';
import { ConfirmModal } from './ConfirmModal';
import { useStore } from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';
import {
  ArrowLeftIcon,
} from '@radix-ui/react-icons';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { QuickSwitcher } from './QuickSwitcher';


interface NoteEditorPageProps {
  noteId: string | null;
  onBack: () => void;
  onSwitchNote?: (id: string) => void;
}

export function NoteEditorPage({ noteId, onBack, onSwitchNote }: NoteEditorPageProps) {
  const updateNoteContent = useStore((state) => state.updateNoteContent);
  const updateNoteTitle = useStore((state) => state.updateNoteTitle);
  const toggleNoteTag = useStore((state) => state.toggleNoteTag);
  const removeNoteTag = useStore((state) => state.removeNoteTag);
  const deleteNote = useStore((state) => state.deleteNote);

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

  const getNote = useCallback(() => useStore.getState().notes.find(n => n.id === noteId), [noteId]);

  const contentRef = useRef('');
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState<{ label: string; color: string }[]>([]);
  const [fontSize, setFontSize] = useState<'small' | 'default' | 'large'>('default');
  const [updatedAt, setUpdatedAt] = useState<number>(Date.now());
  const [newTag, setNewTag] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [allTags, setAllTags] = useState<{ label: string; color: string; count: number }[]>([]);

  // Editor Features state
  const [quickSwitcherOpen, setQuickSwitcherOpen] = useState(false);

  // Typewriter animation state
  const [titlePlaceholder, setTitlePlaceholder] = useState('');
  const [titleFocused, setTitleFocused] = useState(false);
  const [tagPlaceholder, setTagPlaceholder] = useState('');
  const [tagFocused, setTagFocused] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  // Section navigation: 0=back, 1=title, 2=tags, 3=editor
  const [editorNav, setEditorNav] = useState(1);

  const titleInputRef = useRef<HTMLDivElement>(null);
  const tagInputRef = useRef<HTMLDivElement>(null);
  const editorAreaRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Initialize smooth scroll
  useEffect(() => {
    if (!scrollAreaRef.current) return;
    
    const wrapper = scrollAreaRef.current;
    const content = wrapper.firstElementChild as HTMLElement;
    if (!content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      lerp: 0.1,
      wheelMultiplier: 1,
      gestureOrientation: 'vertical',
    });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  // Focus title and scroll to top on mount
  useEffect(() => {
    setTimeout(() => {
      const input = titleInputRef.current?.querySelector('input');
      input?.focus();
    }, 300);
    scrollAreaRef.current?.scrollTo(0, 0);
  }, [noteId]);

  // Sync initial state from the currently fetched note
  useEffect(() => {
    const n = getNote();
    if (n) {
      contentRef.current = n.content || '';
      setTitle(n.title || '');
      setTags(n.tags || []);
      setFontSize(n.fontSize || 'default');
      setUpdatedAt(n.updatedAt || Date.now());
    }
  }, [noteId, getNote]); // Only run when noteId changes, we don't want to overwrite local state while typing

  // Title Placeholder Animation
  useEffect(() => {
    if (title || titleFocused) return;
    let i = 0;
    const target = 'Untitled';
    const interval = setInterval(() => {
      setTitlePlaceholder(target.slice(0, i + 1));
      i++;
      if (i >= target.length) clearInterval(interval);
    }, 80);
    return () => clearInterval(interval);
  }, [title, titleFocused]);

  // Tag Placeholder Animation
  useEffect(() => {
    if (newTag || tagFocused) return;
    let i = 0;
    const target = '+ Add tag...';
    const interval = setInterval(() => {
      setTagPlaceholder(target.slice(0, i + 1));
      i++;
      if (i >= target.length) clearInterval(interval);
    }, 80);
    return () => clearInterval(interval);
  }, [newTag, tagFocused]);

  // Debounced Autosave Simulation for Status
  const dbTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null);
  const titleDbTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null);
  const saveStatusTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!noteId) return;
    setIsSaving(true);
    
    if (titleDbTimeoutRef.current) clearTimeout(titleDbTimeoutRef.current);
    titleDbTimeoutRef.current = setTimeout(() => {
      updateNoteTitle(noteId, val);
      if (saveStatusTimeoutRef.current) clearTimeout(saveStatusTimeoutRef.current);
      saveStatusTimeoutRef.current = setTimeout(() => setIsSaving(false), 500);
    }, 400);
  };

  const handleContentChange = (val: string) => {
    contentRef.current = val;
    if (!noteId) return;
    setIsSaving(true);
    
    if (dbTimeoutRef.current) clearTimeout(dbTimeoutRef.current);
    dbTimeoutRef.current = setTimeout(() => {
      updateNoteContent(noteId, val);
      setUpdatedAt(Date.now());
      if (saveStatusTimeoutRef.current) clearTimeout(saveStatusTimeoutRef.current);
      saveStatusTimeoutRef.current = setTimeout(() => setIsSaving(false), 500);
    }, 400);
  };

  const handleBack = useCallback(() => {
    if (noteId) {
      const isTitleEmpty = title.trim() === '';
      const isContentEmpty = contentRef.current.trim() === '' || contentRef.current === '<p></p>';
      if (isTitleEmpty && isContentEmpty) {
        deleteNote(noteId, { hardDelete: true });
      }
    }
    onBack();
  }, [noteId, title, deleteNote, onBack]);

  const focusSection = useCallback((section: number) => {
    if (section === -1) {
      const activeEl = document.activeElement as HTMLElement;
      if (activeEl) activeEl.blur();
    } else {
      switch (section) {
        case 0: break;
        case 1: {
          const input = titleInputRef.current?.querySelector('input');
          input?.focus();
          break;
        }
        case 2: {
          const input = tagInputRef.current?.querySelector('input');
          input?.focus();
          break;
        }
        case 3: {
          const editor = editorAreaRef.current?.querySelector('[contenteditable="true"]') as HTMLElement | null;
          editor?.focus();
          break;
        }
      }
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ae = document.activeElement as HTMLElement | null;
      const isInputActive = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.getAttribute('contenteditable') === 'true');

      // Ctrl+K toggle quick switcher
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSwitcherOpen(true);
        return;
      }

      if (quickSwitcherOpen) return;

      // Escape: blur active element → nav mode, or go back
      if (e.key === 'Escape') {
        const ae = document.activeElement as HTMLElement | null;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.getAttribute('contenteditable') === 'true')) {
          e.preventDefault();
          ae.blur();
          return;
        }
        e.preventDefault();
        handleBack();
        return;
      }

      // Only handle arrows globally when no input is actively focused
      if (isInputActive) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setEditorNav(prev => {
          const next = Math.min(prev + 1, 3);
          setTimeout(() => focusSection(next), 10);
          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setEditorNav(prev => {
          const next = prev <= 0 ? 0 : prev - 1;
          if (next > 0) setTimeout(() => focusSection(next), 10);
          return next;
        });
      }

      // Enter: activate current section
      if (e.key === 'Enter' && editorNav >= 0) {
        e.preventDefault();
        if (editorNav === 0) {
          handleBack();
        } else {
          focusSection(editorNav);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleBack, editorNav, onSwitchNote, focusSection, quickSwitcherOpen]);

  // Minimal grey palette
  const TAG_COLORS = ['#525252', '#404040', '#737373', '#57534e', '#4b5563', '#3f3f46'];
  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      if (suggestedTags.length > 0 && tagFocused) {
        e.preventDefault();
        setSelectedSuggestionIndex(prev => Math.min(prev + 1, suggestedTags.length - 1));
      } else {
        // Jump down to editor
        e.preventDefault();
        setEditorNav(3);
        const editor = editorAreaRef.current?.querySelector('[contenteditable="true"]') as HTMLElement | null;
        editor?.focus();
      }
    } else if (e.key === 'ArrowUp') {
      if (selectedSuggestionIndex >= 0) {
        e.preventDefault();
        setSelectedSuggestionIndex(prev => Math.max(prev - 1, -1));
      } else {
        // Jump up to title
        e.preventDefault();
        setEditorNav(1);
        const input = titleInputRef.current?.querySelector('input');
        input?.focus();
      }
    } else if (e.key === 'Enter' && newTag.trim() && noteId) {
      e.preventDefault();
      if (selectedSuggestionIndex >= 0 && suggestedTags.length > 0 && selectedSuggestionIndex < suggestedTags.length) {
        const tag = suggestedTags[selectedSuggestionIndex];
        toggleNoteTag(noteId, tag);
        setTags(prev => [...prev, tag]);
      } else {
        const tagColor = TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];
        toggleNoteTag(noteId, { label: newTag.trim(), color: tagColor });
        setTags((prev) => [...prev, { label: newTag.trim(), color: tagColor }]);
      }
      setNewTag('');
      setSelectedSuggestionIndex(-1);
    } else if (e.key === 'Backspace' && newTag === '' && tags.length > 0 && noteId) {
      e.preventDefault();
      const lastTag = tags[tags.length - 1];
      removeNoteTag(noteId, lastTag.label);
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleRemoveTag = (label: string) => {
    if (noteId) {
      removeNoteTag(noteId, label);
      setTags((prev) => prev.filter((t) => t.label !== label));
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setEditorNav(2);
      tagInputRef.current?.querySelector('input')?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setEditorNav(0);
      (document.activeElement as HTMLElement)?.blur();
    }
  };


  // allTags is now managed by local state and updated on focus

  const suggestedTags = useMemo(() => {
    if (!newTag.trim()) return [];
    const query = newTag.toLowerCase().trim();
    return allTags.filter(
      (tag) => 
        tag.label.toLowerCase().includes(query) && 
        !tags.some((t) => t.label === tag.label)
    ).slice(0, 5);
  }, [allTags, newTag, tags]);



  const lastEditedText = useMemo(() => {
    try {
      return formatDistanceToNow(updatedAt, { addSuffix: true });
    } catch {
      return 'just now';
    }
  }, [updatedAt]);

  if (!noteId) return null;

  return (
    <div className="w-full h-full flex flex-col bg-[#fafafa] overflow-hidden transition-all relative">
      {/* ── Top Navigation Bar ── */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="flex items-center justify-between px-6 md:px-12 pt-8 pb-4 w-full bg-[#fafafa] z-40 shrink-0"
      >
        <div className="flex-1 flex items-center justify-start gap-4">
          <motion.button
            whileHover={{ x: -4 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleBack}
            className={`flex items-center gap-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100/80 px-4 py-1.5 rounded-xl transition-all font-medium text-[13px] cursor-pointer group outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${editorNav === 0 ? 'text-neutral-900 bg-neutral-200 border-neutral-300 ring-2 ring-neutral-100' : 'bg-transparent border-transparent'}`}
          >
            <ArrowLeftIcon width={16} height={16} />
            Back
            <span className="ml-1 px-1.5 py-0.5 rounded text-neutral-400 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity bg-white border border-neutral-200 shadow-sm">
              Esc
            </span>
          </motion.button>
        </div>

        <div className="flex-1 flex justify-center px-4">
          <button
            onClick={() => setQuickSwitcherOpen(true)}
            className="flex items-center justify-between w-full max-w-[240px] bg-transparent hover:bg-neutral-100/80 px-3 py-1.5 rounded-lg transition-colors text-neutral-400 hover:text-neutral-600 cursor-pointer group outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span className="text-[12px] font-medium hidden sm:inline">Search notes...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 bg-transparent text-[10px] font-medium text-neutral-400 group-hover:text-neutral-500 transition-colors">
              Ctrl K
            </kbd>
          </button>
        </div>

        <div className="flex-1 flex justify-end items-center gap-4 text-[12px] text-neutral-400">
          <AnimatePresence mode="wait">
            {isSaving ? (
              <motion.span
                key="saving"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-neutral-900"
              >
                Saving...
              </motion.span>
            ) : (
              <motion.span
                key="saved"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                Saved {lastEditedText}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ── Main Layout (Editor) ── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Editor Area */}
        <div 
          ref={scrollAreaRef} 
          className="flex-1 overflow-y-auto px-6 md:px-12 pb-32" 
          style={{ 
            scrollbarWidth: 'none', 
            msOverflowStyle: 'none' 
          }}
        >
          <style>{`
            div::-webkit-scrollbar {
              display: none;
            }
          `}</style>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-3xl mx-auto w-full pt-12"
          >
            {/* Title */}
            <div ref={titleInputRef}>
              <AnimatedCaretInput
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                onFocus={() => { setTitleFocused(true); setEditorNav(1); }}
                onBlur={() => setTitleFocused(false)}
                onKeyDown={handleTitleKeyDown}
                placeholder={titlePlaceholder || ' '}
                wrapperClassName="w-full mb-0 block"
                className="w-full text-4xl md:text-5xl font-bold bg-transparent outline-none focus-visible:!outline-none placeholder:text-neutral-200 text-neutral-900 font-sans"
              />
            </div>
            <div className="mb-8" />

            {/* Tags (Monospace) */}
            <div ref={tagInputRef} className="flex flex-wrap items-center gap-2 mb-10 ">
              {tags.map((tag) => (
                <motion.span
                  layout
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  key={tag.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium rounded-md transition-all group bg-neutral-100 text-neutral-700"
                >
                  {tag.label}
                  <button
                    onClick={() => handleRemoveTag(tag.label)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-neutral-900 cursor-pointer"
                  >
                    <svg width="10" height="10" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path>
                    </svg>
                  </button>
                </motion.span>
              ))}
              <div className="relative inline-block">
                <AnimatedCaretInput
                  type="text"
                  placeholder={tagPlaceholder || ' '}
                  value={newTag}
                  onChange={(e) => {
                    setNewTag(e.target.value);
                    setSelectedSuggestionIndex(-1);
                  }}
                  onFocus={() => { 
                    setTagFocused(true); 
                    setEditorNav(2); 
                    const tagsMap = new Map<string, { label: string; color: string; count: number }>();
                    useStore.getState().notes.filter(n => !n.isTrash).forEach((n) => {
                      n.tags?.forEach((t) => {
                        if (tagsMap.has(t.label)) {
                          tagsMap.get(t.label)!.count += 1;
                        } else {
                          tagsMap.set(t.label, { ...t, count: 1 });
                        }
                      });
                    });
                    setAllTags(Array.from(tagsMap.values()).sort((a, b) => b.count - a.count));
                  }}
                  onBlur={() => {
                    setTimeout(() => setTagFocused(false), 200);
                  }}
                  onKeyDown={handleAddTag}
                  wrapperClassName="inline-block"
                  className="text-[11px] bg-transparent outline-none focus-visible:!outline-none placeholder:text-neutral-400 w-24 focus:w-32 transition-all px-2 py-1 text-neutral-600"
                />
                <AnimatePresence>
                  {tagFocused && suggestedTags.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="absolute left-0 top-full mt-1 bg-white border border-neutral-200 rounded-md shadow-lg z-50 flex flex-col overflow-hidden min-w-[120px]"
                    >
                      {suggestedTags.map((tag, i) => (
                        <button
                          key={tag.label}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setTags([...tags, tag]);
                            setNewTag('');
                          }}
                          className={`px-3 py-2 text-left text-[11px] hover:bg-neutral-100 transition-colors flex items-center gap-2 ${i === selectedSuggestionIndex ? 'bg-neutral-100' : ''}`}
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tag.color }} />
                          {tag.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* TipTap Editor */}
            <div ref={editorAreaRef} onFocus={() => setEditorNav(3)}>
              <SmoothEditor
                key={noteId}
                value={contentRef.current}
                onChange={handleContentChange}
                placeholder={contentRef.current || editorNav === 3 ? "Just start typing... ('/' for commands)" : ''}
                autoFocus={false}
                fontSize={fontSize}
                onEditorReady={(editor) => {
                  if (editorNav === 3) editor.commands.focus();
                }}
                onArrowUpAtTop={() => {
                  setEditorNav(2);
                  tagInputRef.current?.querySelector('input')?.focus();
                }}
              />
            </div>
          </motion.div>
        </div>
      </div>
      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmText="Delete"
        isDestructive={true}
      />

      <QuickSwitcher
        isOpen={quickSwitcherOpen}
        onClose={() => setQuickSwitcherOpen(false)}
        onSelectNote={(id) => {
          if (onSwitchNote) onSwitchNote(id);
        }}
      />
    </div>
  );
}
