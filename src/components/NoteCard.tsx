import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import type { Note } from '../store/useStore';
import { useStore } from '../store/useStore';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  DotsHorizontalIcon,
  Pencil1Icon,
  TrashIcon,
} from '@radix-ui/react-icons';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

const HeartOutline = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const HeartFilled = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const RestoreIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1 4 1 10 7 10" />
    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
  </svg>
);

interface NoteCardProps {
  note: Note;
  onOpen: (id: string) => void;
  isTrashView?: boolean;
  isKeyboardFocused?: boolean;
  isSelected?: boolean;
  onSelectToggle?: (id: string) => void;
}

export function NoteCard({ note, onOpen, isTrashView, isKeyboardFocused, isSelected, onSelectToggle }: NoteCardProps) {
  const [hovered, setHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(note.title);
  const deleteNote = useStore((state) => state.deleteNote);
  const updateNoteTitle = useStore((state) => state.updateNoteTitle);
  const restoreNote = useStore((state) => state.restoreNote);
  const toggleFavorite = useStore((state) => state.toggleFavorite);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEditTitle(note.title);
  }, [note.title]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);


  const coverImage = useMemo(() => {
    if (!note.content || !note.content.includes('<img')) return null;
    try {
      const doc = new DOMParser().parseFromString(note.content, 'text/html');
      const img = doc.querySelector('img');
      return img ? img.getAttribute('src') : null;
    } catch (e) {
      return null;
    }
  }, [note.content]);

  const previewContent = useMemo(() => {
    if (!note.content) return '';
    try {
      const doc = new DOMParser().parseFromString(note.content, 'text/html');
      doc.querySelectorAll('img, figure, video, iframe, [data-type="embed-block"]').forEach(el => el.remove());
      return doc.body.innerHTML;
    } catch {
      return note.content;
    }
  }, [note.content]);

  const emitEdit = useCallback(() => {
    onOpen(note.id);
  }, [onOpen, note.id]);

  const lastEdited = useMemo(() => {
    if (!note.updatedAt) return '';
    return formatDistanceToNow(note.updatedAt, { addSuffix: true });
  }, [note.updatedAt]);

  const handleTitleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  }, []);

  const handleTitleSave = useCallback(() => {
    setIsEditing(false);
    const trimmed = editTitle.trim();
    if (trimmed !== note.title) {
      updateNoteTitle(note.id, trimmed);
    }
  }, [editTitle, note.id, note.title, updateNoteTitle]);

  const handleTitleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleTitleSave();
    }
    if (e.key === 'Escape') {
      setEditTitle(note.title);
      setIsEditing(false);
    }
  }, [handleTitleSave, note.title]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onClick={() => onOpen(note.id)}
      onDoubleClick={() => onOpen(note.id)}
      className={`group relative bg-white rounded-xl overflow-hidden cursor-pointer transition-shadow mb-4 w-full inline-block break-inside-avoid ${
        isKeyboardFocused ? 'ring-2 ring-blue-400 shadow-md' : hovered ? 'shadow-lg' : 'shadow-sm border border-neutral-200/60'
      } ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50/10' : ''}`}
      data-note-id={note.id}
    >
      {/* Cover Image */}
      {coverImage && (
        <div className="w-full border-b border-neutral-100 overflow-hidden rounded-t-[10px]">
          <img src={coverImage} alt="Cover" className="w-full h-auto object-cover max-h-[300px]" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2 gap-2">
        <div className={`flex items-center gap-2 min-w-0 flex-1`}>
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={handleTitleKeyDown}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="text-[14px] font-semibold text-neutral-900 truncate leading-none bg-transparent border-none outline-none p-0 m-0 w-full"
              placeholder="Untitled"
            />
          ) : (
            <div className="flex items-center gap-1 group/title flex-1 min-w-0">
              <span
                className="text-[14px] font-semibold text-neutral-900 truncate leading-none cursor-text"
                onClick={handleTitleClick}
              >
                {note.title || 'Untitled'}
              </span>
              <button
                onClick={handleTitleClick}
                className="opacity-0 group-hover/title:opacity-100 p-1 text-neutral-400 hover:text-neutral-600 transition-opacity"
                title="Edit Title"
              >
                <Pencil1Icon width={12} height={12} />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          {!isTrashView && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => { e.stopPropagation(); toggleFavorite(note.id); }}
              className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors outline-none ${
                note.isFavorite ? 'text-red-500' : 'text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100'
              } ${!note.isFavorite && !hovered ? 'opacity-0' : 'opacity-100'}`}
            >
              {note.isFavorite ? <HeartFilled /> : <HeartOutline />}
            </motion.button>
          )}

          {/* Shadcn-style DropdownMenu */}
          <div className="relative">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors outline-none"
                >
                  <DotsHorizontalIcon width={15} height={15} />
                </motion.button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={4}
                  className="z-50 min-w-[160px] overflow-hidden rounded-md border border-neutral-200 bg-white p-1 text-neutral-950 shadow-md animate-in fade-in-80 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:zoom-out-95 font-sans"
                >
                  {isTrashView ? (
                    <>
                      <DropdownMenu.Item
                        onClick={(e) => { e.stopPropagation(); restoreNote(note.id); }}
                        className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        <RestoreIcon />
                        <span className="ml-2">Restore</span>
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-neutral-100" />
                      <DropdownMenu.Item
                        onClick={(e) => { e.stopPropagation(); deleteNote(note.id, { hardDelete: true }); }}
                        className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-red-50 hover:text-red-600 text-red-500"
                      >
                        <TrashIcon className="mr-2 h-3.5 w-3.5" />
                        Delete Permanently
                      </DropdownMenu.Item>
                    </>
                  ) : (
                    <>
                      <DropdownMenu.Item
                        onClick={(e) => { e.stopPropagation(); emitEdit(); }}
                        className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        <Pencil1Icon className="mr-2 h-3.5 w-3.5 text-neutral-500" />
                        Open
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-neutral-100" />
                      <DropdownMenu.Item
                        onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }}
                        className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-red-50 hover:text-red-600 text-red-500"
                      >
                        <TrashIcon className="mr-2 h-3.5 w-3.5" />
                        Move to Trash
                      </DropdownMenu.Item>
                    </>
                  )}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>
      </div>

      <div className="h-px bg-neutral-100 mx-4" />

      {/* Body */}
      <div className="px-4 pt-2.5 pb-3 relative">
        <div className="text-[12px] text-neutral-500 leading-relaxed max-h-[85px] overflow-hidden relative tiptap-wrapper preview-content pointer-events-none">
          <div 
            className="tiptap"
            dangerouslySetInnerHTML={{ __html: previewContent || '<span class="text-neutral-300">Empty — double-click to edit</span>' }}
          />
        </div>
        {note.content && <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white to-transparent pointer-events-none" />}
      </div>

      {/* Tags & Meta */}
      <div className="flex flex-col gap-2 px-4 pb-3">
        {note.tags && note.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {note.tags.map((tag, i) => (
              <motion.span
                key={tag.label}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.03, type: 'spring', stiffness: 400, damping: 20 }}
                className="inline-flex items-center px-2 py-[2px] text-[11px] font-medium rounded-sm bg-neutral-100 text-neutral-700"
              >
                {tag.label}
              </motion.span>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between mt-auto">
          <div className="text-[10px] text-neutral-400 min-h-[16px] flex items-center">
            {lastEdited ? `Edited ${lastEdited}` : ''}
          </div>
          {/* Checkbox for Multi-Select */}
          {(hovered || isSelected) && onSelectToggle && (
            <div 
              className="cursor-pointer flex items-center justify-center ml-2"
              onClick={(e) => {
                e.stopPropagation();
                onSelectToggle(note.id);
              }}
            >
              <div className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors ${isSelected ? 'bg-blue-500 border-blue-500 text-white' : 'border-neutral-300 bg-white hover:border-blue-400'}`}>
                {isSelected && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

