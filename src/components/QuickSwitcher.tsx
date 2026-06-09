import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';

interface QuickSwitcherProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectNote: (id: string) => void;
}

const MagnifyingGlassIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const FileIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

export function QuickSwitcher({ isOpen, onClose, onSelectNote }: QuickSwitcherProps) {
  const notes = useStore(state => state.notes);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const activeNotes = useMemo(() => {
    return notes
      .filter(n => !n.isTrash)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    if (!query.trim()) return activeNotes;
    const lowerQuery = query.toLowerCase();
    return activeNotes.filter(n => 
      n.title.toLowerCase().includes(lowerQuery) || 
      n.content.toLowerCase().includes(lowerQuery)
    );
  }, [activeNotes, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current && isOpen) {
      const activeEl = listRef.current.children[selectedIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex, isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, filteredNotes.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selectedNote = filteredNotes[selectedIndex];
      if (selectedNote) {
        onSelectNote(selectedNote.id);
        onClose();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-neutral-900/20 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="relative w-full max-w-[600px] bg-white/90 backdrop-blur-xl rounded-[20px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] border border-neutral-200/50 overflow-hidden mx-4"
          >
            {/* Search Input Area */}
            <div className="flex items-center px-4 py-4 border-b border-neutral-200/50">
              <MagnifyingGlassIcon className="w-5 h-5 text-neutral-400 mr-3 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search notes or type a command..."
                className="w-full bg-transparent outline-none text-[18px] text-neutral-800 placeholder:text-neutral-400 font-medium"
              />
              <div className="shrink-0 flex gap-1 ml-2">
                <kbd className="px-2 py-1 bg-neutral-100 rounded text-[10px] font-medium text-neutral-500 border border-neutral-200/50">esc</kbd>
              </div>
            </div>

            {/* Results List */}
            <div 
              ref={listRef}
              className="max-h-[360px] overflow-y-auto p-2 scroll-smooth"
            >
              {filteredNotes.length === 0 ? (
                <div className="px-4 py-8 text-center text-[13px] text-neutral-500 font-medium">
                  No notes found matching "{query}"
                </div>
              ) : (
                filteredNotes.map((note, index) => {
                  const isSelected = index === selectedIndex;
                  return (
                    <div
                      key={note.id}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                        isSelected ? 'bg-neutral-800 text-white shadow-sm' : 'hover:bg-neutral-100/50 text-neutral-700'
                      }`}
                      onClick={() => {
                        onSelectNote(note.id);
                        onClose();
                      }}
                      onMouseEnter={() => setSelectedIndex(index)}
                    >
                      <div className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${isSelected ? 'bg-white/20' : 'bg-neutral-100'}`}>
                        <FileIcon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-neutral-500'}`} />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <div className="text-[14px] font-semibold truncate leading-tight">
                          {note.title || 'Untitled Note'}
                        </div>
                        <div className={`text-[12px] truncate ${isSelected ? 'text-white/70' : 'text-neutral-500'}`}>
                          {note.content ? note.content.replace(/<[^>]*>?/gm, '').slice(0, 60) : 'No content'}...
                        </div>
                      </div>
                      <div className={`text-[11px] font-medium shrink-0 whitespace-nowrap pl-4 ${isSelected ? 'text-white/70' : 'text-neutral-400'}`}>
                        {formatDistanceToNow(note.updatedAt, { addSuffix: true })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
