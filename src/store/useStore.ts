import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { get, set, del } from 'idb-keyval';

export type Note = {
  id: string;
  title: string;
  content: string;
  tags: { label: string; color: string }[];
  updatedAt: number;
  isFavorite?: boolean;
  isTrash?: boolean;
  fontSize?: 'small' | 'default' | 'large';
};

interface AppState {
  notes: Note[];
  noteOrder: string[];
  soundEnabled: boolean;
  fontFamily: string;
  addNote: () => string; // Returns the new note ID
  updateNoteTitle: (id: string, title: string) => void;
  updateNoteContent: (id: string, content: string) => void;
  updateNoteFontSize: (id: string, fontSize: 'small' | 'default' | 'large') => void;
  toggleNoteTag: (id: string, tag: { label: string; color: string }) => void;
  removeNoteTag: (id: string, tagLabel: string) => void;
  deleteNote: (id: string, options?: { hardDelete?: boolean }) => void;
  restoreNote: (id: string) => void;
  toggleFavorite: (id: string) => void;
  reorderNotes: (fromId: string, toId: string) => void;
  toggleSound: () => void;
  setFontFamily: (font: string) => void;
}

// Custom IndexedDB storage with debouncing for high performance
const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: (() => {
    let timeoutId: number;
    return (name: string, value: string): void => {
      clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        set(name, value);
      }, 800); // 800ms debounce
    };
  })(),
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};

export const useStore = create<AppState>()(
  persist(
    (setFn, getFn) => ({
      notes: [],
      noteOrder: [],
      soundEnabled: true,
      fontFamily: 'Inter',
      addNote: () => {
        const id = uuidv4();
        const newNote: Note = {
          id,
          title: '',
          content: '',
          tags: [],
          updatedAt: Date.now(),
        };
        // Add to top of list
        setFn({ notes: [newNote, ...getFn().notes] });
        return id;
      },
      updateNoteTitle: (id, title) => {
        setFn({
          notes: getFn().notes.map((note) =>
            note.id === id ? { ...note, title, updatedAt: Date.now() } : note
          ),
        });
      },
      updateNoteContent: (id, content) => {
        setFn({
          notes: getFn().notes.map((note) =>
            note.id === id ? { ...note, content, updatedAt: Date.now() } : note
          ),
        });
      },
      updateNoteFontSize: (id, fontSize) => {
        setFn({
          notes: getFn().notes.map((note) =>
            note.id === id ? { ...note, fontSize, updatedAt: Date.now() } : note
          ),
        });
      },
      toggleNoteTag: (id, tag) => {
        setFn({
          notes: getFn().notes.map((note) => {
            if (note.id === id) {
              const hasTag = note.tags.some((t) => t.label === tag.label);
              const newTags = hasTag
                ? note.tags.filter((t) => t.label !== tag.label)
                : [...note.tags, tag];
              return { ...note, tags: newTags, updatedAt: Date.now() };
            }
            return note;
          }),
        });
      },
      removeNoteTag: (id, tagLabel) => {
        setFn({
          notes: getFn().notes.map((note) => {
            if (note.id === id) {
              return { ...note, tags: note.tags.filter(t => t.label !== tagLabel), updatedAt: Date.now() };
            }
            return note;
          }),
        });
      },
      deleteNote: (id, options) => {
        const note = getFn().notes.find(n => n.id === id);
        if (!note) return;

        if (options?.hardDelete || note.isTrash) {
          setFn({
            notes: getFn().notes.filter((n) => n.id !== id),
            noteOrder: getFn().noteOrder.filter((nid) => nid !== id),
          });
        } else {
          setFn({
            notes: getFn().notes.map((n) => n.id === id ? { ...n, isTrash: true, updatedAt: Date.now() } : n),
          });
        }
      },
      restoreNote: (id) => {
        setFn({
          notes: getFn().notes.map((n) => n.id === id ? { ...n, isTrash: false, updatedAt: Date.now() } : n),
        });
      },
      toggleFavorite: (id) => {
        setFn({
          notes: getFn().notes.map((n) => n.id === id ? { ...n, isFavorite: !n.isFavorite, updatedAt: Date.now() } : n),
        });
      },
      reorderNotes: (fromId, toId) => {
        const state = getFn();
        // Build full order: start from noteOrder, add any missing IDs sorted by updatedAt
        const existingIds = new Set(state.noteOrder);
        const missingNotes = state.notes
          .filter((n) => !existingIds.has(n.id))
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .map((n) => n.id);
        const fullOrder = [...state.noteOrder, ...missingNotes];
        const fromIndex = fullOrder.indexOf(fromId);
        const toIndex = fullOrder.indexOf(toId);
        if (fromIndex === -1 || toIndex === -1) return;
        // Remove the dragged item and insert at target position
        fullOrder.splice(fromIndex, 1);
        fullOrder.splice(toIndex, 0, fromId);
        setFn({ noteOrder: fullOrder });
      },
      toggleSound: () => setFn({ soundEnabled: !getFn().soundEnabled }),
      setFontFamily: (fontFamily) => setFn({ fontFamily }),
    }),
    {
      name: 'smooard-storage',
      storage: createJSONStorage(() => idbStorage),
      // Automatically map old "nodes" array to "notes" to prevent data loss for the user!
      migrate: (persistedState: any, _version: number) => {
        if (persistedState && persistedState.nodes && !persistedState.notes) {
          persistedState.notes = persistedState.nodes.map((node: any) => ({
            id: node.id,
            title: node.data?.title || '',
            content: node.data?.content || '',
            tags: node.data?.tags || [],
            updatedAt: node.data?.updatedAt || Date.now(),
          }));
          delete persistedState.nodes;
        }
        return persistedState;
      },
      version: 1, // trigger migration
    }
  )
);
