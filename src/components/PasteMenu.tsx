import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { PasteOption } from '../utils/embedUtils';

/* Minimal monoline SVG icons — gray, thin strokes, no fill */
const Icons = {
  embed: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  ),
  bookmark: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  ),
  url: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  ),
} as const;

const iconMap: Record<string, React.ReactNode> = {
  embed: Icons.embed,
  bookmark: Icons.bookmark,
  url: Icons.url,
};

interface PasteMenuProps {
  options: PasteOption[];
  position: { x: number; y: number };
  onSelect: (action: 'embed' | 'bookmark' | 'url' | 'image') => void;
  onClose: () => void;
}

export function PasteMenu({ options, position, onSelect, onClose }: PasteMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + options.length) % options.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onSelect(options[activeIndex].action as 'embed' | 'bookmark' | 'url' | 'image');
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose, onSelect, options, activeIndex]);

  return (
    <AnimatePresence>
      <motion.div
        ref={menuRef}
        initial={{ opacity: 0, y: 4, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 4, scale: 0.97 }}
        transition={{ duration: 0.1 }}
        className="fixed z-[9999] bg-white border border-neutral-200 py-1 min-w-[170px] font-sans"
        style={{
          left: position.x,
          top: position.y,
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        }}
      >
        <div className="px-3 py-1.5 text-[10px] text-neutral-400 font-medium tracking-wide uppercase select-none">
          Paste as
        </div>
        {options.map((option, i) => (
          <button
            key={option.action}
            onMouseEnter={() => setActiveIndex(i)}
            onClick={() => onSelect(option.action as 'embed' | 'bookmark' | 'url' | 'image')}
            className={`w-full text-left px-3 py-[7px] text-[13px] flex items-center gap-2.5 transition-colors ${
              i === activeIndex ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600'
            }`}
          >
            <span className="text-neutral-400 shrink-0">{iconMap[option.action] || Icons.url}</span>
            <span>{option.label}</span>
          </button>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}

