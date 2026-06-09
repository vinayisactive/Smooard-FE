import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MasonryBoard } from './components/MasonryBoard';
import { NoteEditorPage } from './components/NoteEditorPage';
import { ShortcutsModal } from './components/ShortcutsModal';
import { useStore } from './store/useStore';

function App() {
  const [view, setView] = useState<'canvas' | 'editor'>('canvas');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const fontFamily = useStore((state) => state.fontFamily);
  const setFontFamily = useStore((state) => state.setFontFamily);

  useEffect(() => {
    // Auto-migrate to Inter
    if (fontFamily !== 'Inter') {
      setFontFamily('Inter');
    }
  }, [fontFamily, setFontFamily]);

  const openEditor = useCallback((noteId: string) => {
    setEditingNoteId(noteId);
    setView('editor');
  }, []);

  const closeEditor = useCallback(() => {
    setView('canvas');
    // Small delay before clearing id so exit animation plays with content
    setTimeout(() => setEditingNoteId(null), 400);
  }, []);

  return (
    <div className="w-full h-screen overflow-hidden bg-[#fafafa]">
      <ShortcutsModal />
      <AnimatePresence mode="wait">
        {view === 'canvas' ? (
          <motion.div
            key="canvas"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
            className="w-full h-full"
          >
            <MasonryBoard onOpenEditor={openEditor} />
          </motion.div>
        ) : (
          <motion.div
            key="editor"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
            className="w-full h-full"
          >
            <NoteEditorPage noteId={editingNoteId} onBack={closeEditor} onSwitchNote={setEditingNoteId} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;

