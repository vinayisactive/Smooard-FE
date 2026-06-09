import { useState, useEffect, useRef } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Extension, textInputRule } from '@tiptap/core';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { Link } from '@tiptap/extension-link';
import { Color } from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';

import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { playTypingSound, initAudio } from '../utils/audio';
import { useStore } from '../store/useStore';
import { SlashCommand } from './SlashCommand';
import { suggestion } from './suggestion';

import { ResizableImage } from './ResizableImage';
import { LinkBookmark } from './LinkBookmark';
import { EmbedBlock } from './EmbedBlock';
import { PasteMenu } from './PasteMenu';
import { getEmbedInfo, getPasteOptions } from '../utils/embedUtils';
import type { PasteOption } from '../utils/embedUtils';

const CustomLink = Link.extend({
  inclusive: false,
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('smooardAutoLink'),
        appendTransaction(transactions, _oldState, newState) {
          const docChanges = transactions.some(tr => tr.docChanged);
          if (!docChanges) return;

          const tr = newState.tr;
          let modified = false;

          newState.doc.descendants((node, pos) => {
            if (node.isTextblock) {
              const text = node.textContent;
              const urlRegex = /(https?:\/\/[^\s<]+[^<.,:;"')\]\s])/gi;
              let match;
              while ((match = urlRegex.exec(text)) !== null) {
                const url = match[0];
                const start = pos + 1 + match.index;
                const end = start + url.length;

                let hasExactMark = true;
                newState.doc.nodesBetween(start, end, (child, _childPos) => {
                  if (child.isText) {
                    const linkMark = child.marks.find(m => m.type.name === 'link');
                    if (!linkMark || linkMark.attrs.href !== url) {
                      hasExactMark = false;
                    }
                  }
                });

                if (!hasExactMark) {
                  // Ensure we do not strip other marks like bold/italic.
                  // We just replace the link mark with the unified one.
                  tr.removeMark(start, end, newState.schema.marks.link);
                  tr.addMark(start, end, newState.schema.marks.link.create({ href: url }));
                  modified = true;
                }
              }
            }
          });

          if (modified) return tr;
        }
      })
    ];
  }
});

const ArrowReplacement = Extension.create({
  name: 'arrowReplacement',

  addInputRules() {
    return [
      textInputRule({
        find: /->$/,
        replace: '→',
      }),
      textInputRule({
        find: /<-$/,
        replace: '←',
      }),
      textInputRule({
        find: /=>$/,
        replace: '⇒',
      }),
    ]
  },
});

import { all, createLowlight } from 'lowlight';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Mention from '@tiptap/extension-mention';
import { dateSuggestion } from './dateSuggestion';
import CodeBlockComponent from './CodeBlockComponent';
import { ReactNodeViewRenderer } from '@tiptap/react';
import 'highlight.js/styles/github.css'; // Add syntax highlighting theme

const lowlight = createLowlight(all);

const CustomCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockComponent);
  },
}).configure({
  lowlight,
});

interface SmoothEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onEditorReady?: (editor: Editor) => void;
  fontSize?: 'small' | 'default' | 'large';
  onArrowUpAtTop?: () => void;
}

import { motion } from 'framer-motion';

function TipTapCaret({ editor, wrapperRef }: { editor: Editor; wrapperRef: React.RefObject<HTMLDivElement | null> }) {
  const [caretPos, setCaretPos] = useState({ x: 0, y: 0, h: 24, opacity: 0 });

  useEffect(() => {
    let frameId: number;
    const updateCaret = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        if (!wrapperRef.current || !editor.isFocused) {
          setCaretPos(p => ({ ...p, opacity: 0 }));
          return;
        }
        const { view, state } = editor;
        const { selection } = state;
        try {
          const coords = view.coordsAtPos(selection.from);
          const wr = wrapperRef.current.getBoundingClientRect();
          
          let height = coords.bottom - coords.top;
          if (height <= 0 || height > 100) height = 24; // Fallback for weird nodes

          setCaretPos({
            x: coords.left - wr.left,
            y: coords.top - wr.top,
            h: height,
            opacity: 1
          });
        } catch (e) {
          // Fallback or ignore if coords fail
        }
      });
    };

    editor.on('selectionUpdate', updateCaret);
    editor.on('update', updateCaret);
    editor.on('focus', updateCaret);
    editor.on('blur', updateCaret);

    updateCaret();

    return () => {
      cancelAnimationFrame(frameId);
      editor.off('selectionUpdate', updateCaret);
      editor.off('update', updateCaret);
      editor.off('focus', updateCaret);
      editor.off('blur', updateCaret);
    };
  }, [editor, wrapperRef]);

  if (!caretPos.opacity) return null;

  return (
    <motion.div
      className="absolute w-[2px] bg-neutral-900 pointer-events-none rounded-full z-10"
      animate={{ 
        x: caretPos.x, 
        y: caretPos.y, 
        height: caretPos.h, 
        opacity: caretPos.opacity 
      }}
      transition={{ 
        type: 'spring', stiffness: 1000, damping: 40, mass: 0.4,
        opacity: { duration: 0.15 }
      }}
    />
  );
}

export function SmoothEditor({ value, onChange, placeholder, autoFocus, onEditorReady, fontSize = 'default', onArrowUpAtTop }: SmoothEditorProps) {
  const soundEnabled = useStore((state) => state.soundEnabled);
  const fontFamily = useStore((state) => state.fontFamily);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Paste menu state
  const [pasteMenu, setPasteMenu] = useState<{
    url: string;
    options: PasteOption[];
    position: { x: number; y: number };
  } | null>(null);

  // Bubble menu state
  const [linkInputVisible, setLinkInputVisible] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [savedSelection, setSavedSelection] = useState<any>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: { HTMLAttributes: { class: 'smooard-bullet-list' } },
        orderedList: { HTMLAttributes: { class: 'smooard-ordered-list' } },
        code: { HTMLAttributes: { class: 'smooard-inline-code' } },
        codeBlock: false,
        blockquote: { HTMLAttributes: { class: 'smooard-blockquote' } },
      }),
      CustomCodeBlock,
      ResizableImage.configure({ allowBase64: true, HTMLAttributes: { class: 'smooard-image' } }),
      LinkBookmark,
      EmbedBlock,
      CustomLink.configure({ 
        openOnClick: false, 
        HTMLAttributes: { class: 'smooard-link-pill' },
        autolink: false
      }),
      Color,
      TextStyle,
      TaskList.configure({ HTMLAttributes: { class: 'smooard-task-list' } }),
      TaskItem.configure({ nested: true, HTMLAttributes: { class: 'smooard-task-item' } }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({
        placeholder: placeholder || 'Start typing...',
        emptyEditorClass: 'is-editor-empty',
      }),
      SlashCommand.configure({ suggestion }),
      Mention.configure({
        HTMLAttributes: {
          class: 'smooard-mention text-blue-600 bg-blue-50 px-1 py-0.5 rounded-md font-medium text-[13px]',
        },
        suggestion: dateSuggestion,
      }),
      ArrowReplacement,
    ],
    content: value,
    autofocus: autoFocus ? 'end' : false,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    onSelectionUpdate: () => {},
    editorProps: {
      attributes: {
        class: 'outline-none focus-visible:outline-none caret-transparent min-h-[60vh] w-full',
      },
      handleKeyDown: (view, event) => {
        if (soundEnabled) { initAudio(); playTypingSound(); }
        
        if (event.key === 'ArrowUp') {
          const { state } = view;
          const { selection } = state;
          // Check if we are in the first block of the document
          if (selection.$from.index(0) === 0) {
            // Check if we are at the top edge of this block
            if (view.endOfTextblock("up")) {
              if (onArrowUpAtTop) {
                onArrowUpAtTop();
                return true;
              }
              const scrollContainer = view.dom.closest('.overflow-y-auto');
              if (scrollContainer && scrollContainer.scrollTop > 0) {
                scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }
          }
        }

        return false;
      },
      handleClick: (_view, _pos, event) => {
        const target = event.target as HTMLElement;
        const link = target.closest('a');
        if (link) {
          const href = link.getAttribute('href');
          if (href) {
            navigator.clipboard.writeText(href);
            // Don't return true, because we still want the user to be able to place their cursor in the link
            return false;
          }
        }
        return false;
      },
      handleDoubleClickOn: (_view, _pos, _node, _nodePos, event, _direct) => {
        const target = event.target as HTMLElement;
        const link = target.closest('a');
        if (link) {
          const href = link.getAttribute('href');
          if (href) {
            window.open(href, '_blank', 'noopener,noreferrer');
            return true;
          }
        }
        return false;
      },
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData('text/plain');
        if (text) {
          const trimmed = text.trim();
          const isImageUrl = /^https?:\/\/.*\.(jpeg|jpg|gif|png|webp|svg)(\?.*)?$/i.test(trimmed) || 
                             /unsplash\.com\/photo-/i.test(trimmed) || 
                             /(format|fm)=(jpeg|jpg|png|webp|gif)/i.test(trimmed);
          const isGeneralUrl = /^https?:\/\//i.test(trimmed);

          if (isImageUrl) {
            event.preventDefault();
            view.dispatch(view.state.tr.replaceSelectionWith(view.state.schema.nodes.image.create({ src: trimmed })));
            return true;
          } else if (isGeneralUrl) {
            event.preventDefault();
            // Get caret position from ProseMirror view for accurate placement
            const coords = view.coordsAtPos(view.state.selection.from);
            const menuX = coords.left;
            const menuY = coords.bottom + 8;
            const options = getPasteOptions(trimmed);
            setPasteMenu({ url: trimmed, options, position: { x: menuX, y: menuY } });
            return true;
          }
        }

        const items = event.clipboardData?.items;
        if (!items) return false;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.type.startsWith('image/')) {
            event.preventDefault();
            const file = item.getAsFile();
            if (!file) return false;
            const reader = new FileReader();
            reader.onload = (e) => {
              const src = e.target?.result as string;
              if (src) view.dispatch(view.state.tr.replaceSelectionWith(view.state.schema.nodes.image.create({ src })));
            };
            reader.readAsDataURL(file);
            return true;
          }
        }
        return false;
      },
      handleDrop: (view, event) => {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          if (file.type.startsWith('image/')) {
            event.preventDefault();
            const reader = new FileReader();
            reader.onload = (e) => {
              const src = e.target?.result as string;
              if (src) {
                const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
                if (pos) view.dispatch(view.state.tr.insert(pos.pos, view.state.schema.nodes.image.create({ src })));
              }
            };
            reader.readAsDataURL(file);
            return true;
          }
        }
        return false;
      },
    },
  });

  // Make handlePasteSelect reference the editor
  // We need to access editor inside handlePasteSelect, so use a ref
  const editorRef = useRef(editor);
  useEffect(() => { editorRef.current = editor; }, [editor]);

  useEffect(() => { if (editor && onEditorReady) onEditorReady(editor); }, [editor, onEditorReady]);

  useEffect(() => {
    if (editor && value && value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) return null;

  const fontClass = fontSize === 'small' ? 'text-[14px]' : fontSize === 'large' ? 'text-[18px]' : 'text-[16px]';

  return (
    <div className={`relative w-full h-full ${fontClass} leading-[1.7] text-neutral-900 tiptap-wrapper`} style={{ fontFamily }} ref={wrapperRef}>

      <TipTapCaret editor={editor} wrapperRef={wrapperRef} />

      <EditorContent editor={editor} className="w-full h-full overflow-y-auto pb-48" />
      {editor && (
        <BubbleMenu
          editor={editor}
          className="flex items-center gap-1 bg-white border border-neutral-200 shadow-sm rounded-md px-1.5 py-1 text-[13px] font-sans"
        >
          {linkInputVisible ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                placeholder="Paste URL..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (linkUrl) {
                      let formattedUrl = linkUrl.trim();
                      if (!/^https?:\/\//i.test(formattedUrl) && !/^mailto:/i.test(formattedUrl)) {
                        formattedUrl = 'https://' + formattedUrl;
                      }
                      const chain = editor.chain().focus();
                      if (savedSelection) {
                        chain.setTextSelection({ from: savedSelection.from, to: savedSelection.to });
                      }
                      chain.setLink({ href: formattedUrl }).run();
                    }
                    setLinkInputVisible(false);
                    setLinkUrl('');
                    setSavedSelection(null);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setLinkInputVisible(false);
                    setLinkUrl('');
                    setSavedSelection(null);
                  }
                }}
                className="w-40 text-[12px] bg-neutral-100 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-neutral-300"
              />
              <button
                onClick={() => {
                  if (linkUrl) {
                    let formattedUrl = linkUrl.trim();
                    if (!/^https?:\/\//i.test(formattedUrl) && !/^mailto:/i.test(formattedUrl)) {
                      formattedUrl = 'https://' + formattedUrl;
                    }
                    const chain = editor.chain().focus();
                    if (savedSelection) {
                      chain.setTextSelection({ from: savedSelection.from, to: savedSelection.to });
                    }
                    chain.setLink({ href: formattedUrl }).run();
                  }
                  setLinkInputVisible(false);
                  setLinkUrl('');
                  setSavedSelection(null);
                }}
                className="text-neutral-500 hover:text-blue-600 transition-colors ml-1"
                title="Apply Link"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </button>
              <button
                onClick={() => { setLinkInputVisible(false); setLinkUrl(''); setSavedSelection(null); }}
                className="text-neutral-500 hover:text-red-500 transition-colors"
                title="Cancel"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={`p-1.5 rounded hover:bg-neutral-100 transition-colors ${editor.isActive('bold') ? 'text-neutral-900 font-bold' : 'text-neutral-500'}`}
                title="Bold"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"></path><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"></path></svg>
              </button>
              <button
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={`p-1.5 rounded hover:bg-neutral-100 transition-colors ${editor.isActive('italic') ? 'text-neutral-900 font-bold' : 'text-neutral-500'}`}
                title="Italic"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="4" x2="10" y2="4"></line><line x1="14" y1="20" x2="5" y2="20"></line><line x1="15" y1="4" x2="9" y2="20"></line></svg>
              </button>
              <button
                onClick={() => editor.chain().focus().toggleStrike().run()}
                className={`p-1.5 rounded hover:bg-neutral-100 transition-colors ${editor.isActive('strike') ? 'text-neutral-900 font-bold' : 'text-neutral-500'}`}
                title="Strikethrough"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><path d="M16 6C16 6 14.74 4 12 4 9.26 4 8 6 8 8s2.74 4 4 4c1.26 0 4 .26 4 3 0 2-1.26 4-4 4-2.74 0-4-2-4-2"></path></svg>
              </button>
              <button
                onClick={() => editor.chain().focus().toggleCode().run()}
                className={`p-1.5 rounded hover:bg-neutral-100 transition-colors ${editor.isActive('code') ? 'text-neutral-900 font-bold' : 'text-neutral-500'}`}
                title="Code"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
              </button>
              
              <div className="w-px h-4 bg-neutral-200 mx-1" />

              <button
                onClick={() => {
                  const { from, to } = editor.state.selection;
                  setSavedSelection({ from, to });
                  setLinkInputVisible(true);
                }}
                className={`p-1.5 rounded hover:bg-neutral-100 transition-colors ${editor.isActive('link') ? 'text-neutral-900 font-bold' : 'text-neutral-500'}`}
                title="Add Link"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
              </button>

              <div className="w-px h-4 bg-neutral-200 mx-1" />
              
              <div className="flex items-center gap-1">
                {['#171717', '#ef4444', '#f97316', '#3b82f6', '#8b5cf6', '#22c55e'].map((color) => (
                  <button
                    key={color}
                    onClick={() => editor.chain().focus().setColor(color).run()}
                    className={`w-4 h-4 rounded-full border border-neutral-200 hover:scale-110 transition-transform ${editor.isActive('textStyle', { color }) ? 'ring-2 ring-neutral-300 ring-offset-1' : ''}`}
                    style={{ backgroundColor: color }}
                    title={`Color: ${color}`}
                  />
                ))}
              </div>
            </>
          )}
        </BubbleMenu>
      )}

      {/* Paste-as menu */}
      {pasteMenu && (
        <PasteMenu
          options={pasteMenu.options}
          position={pasteMenu.position}
          onSelect={(action) => {
            const url = pasteMenu.url;
            setPasteMenu(null);

            if (action === 'embed') {
              const info = getEmbedInfo(url);
              if (info) {
                editor.chain().focus().insertContent({
                  type: 'embedBlock',
                  attrs: {
                    src: info.embedUrl,
                    originalUrl: url,
                    platform: info.platform,
                    aspectRatio: info.aspectRatio,
                  },
                }).run();
              }
            } else if (action === 'bookmark') {
              editor.chain().focus().insertContent({
                type: 'linkBookmark',
                attrs: { href: url },
              }).run();
            } else if (action === 'image') {
              editor.chain().focus().insertContent({
                type: 'image',
                attrs: { src: url },
              }).run();
            } else {
              editor.chain().focus().insertContent(`<a href="${url}">${url}</a>`).run();
            }
          }}
          onClose={() => setPasteMenu(null)}
        />
      )}
    </div>
  );
}

