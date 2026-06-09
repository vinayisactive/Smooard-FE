import { NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GlobeIcon, Link1Icon } from '@radix-ui/react-icons';

import { fetchLinkMeta } from '../utils/linkMeta';

export function LinkBookmarkNodeView({ editor, node, getPos, selected }: NodeViewProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const href = node.attrs.href;

  useEffect(() => {
    if (node.attrs.asLink) {
      // Auto-migrate old 'asLink' nodes to real text links so they are editable
      if (typeof getPos === 'function') {
        setTimeout(() => {
          try {
            const pos = getPos();
            if (typeof pos !== 'number') return;
            const textNode = editor.schema.text(href, [editor.schema.marks.link.create({ href })]);
            editor.view.dispatch(editor.state.tr.replaceWith(pos, pos + node.nodeSize, textNode));
          } catch (e) {
            // ignore if already destroyed
          }
        }, 0);
      }
      return;
    }
    
    // Check if we already have it cached locally
    const cacheKey = `meta_${href}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      setData(JSON.parse(cached));
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchLinkMeta(href).then((metaData) => {
      setData(metaData);
      sessionStorage.setItem(cacheKey, JSON.stringify(metaData));
      setLoading(false);
    });
  }, [href, node.attrs.asLink]);

  if (node.attrs.asLink) {
    // Return an empty placeholder while it converts to text
    return <NodeViewWrapper className="hidden" />;
  }

  return (
    <NodeViewWrapper className={`relative my-4 group ${selected ? 'ring-2 ring-neutral-400' : ''}`}>
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof getPos === 'function') {
              const pos = getPos();
              if (typeof pos !== 'number') return;
              const textNode = editor.schema.text(href, [editor.schema.marks.link.create({ href })]);
              editor.view.dispatch(editor.state.tr.replaceWith(pos, pos + node.nodeSize, textNode));
            }
          }}
          className="bg-white/90 backdrop-blur-sm p-1.5 px-2 rounded-md shadow-sm border border-neutral-200 text-[11px] font-medium text-neutral-600 hover:text-neutral-900 flex items-center gap-1 transition-colors"
        >
          <Link1Icon /> Disable preview
        </button>
      </div>

      {loading ? (
        <div className="w-full h-[120px] bg-neutral-50 border border-neutral-200 animate-pulse flex items-center justify-center">
          <GlobeIcon className="w-6 h-6 text-neutral-300 animate-spin" />
        </div>
      ) : data ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="block group/card decoration-transparent">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex border border-neutral-200 overflow-hidden bg-white h-[120px]"
          >
            <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
              <div>
                <h3 className="font-medium text-[14px] text-neutral-900 truncate leading-tight">{data.title || new URL(href).hostname}</h3>
                {data.description && (
                  <p className="text-[12px] text-neutral-500 mt-1 line-clamp-2 leading-relaxed">{data.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2 mt-3">
                {data.logo?.url ? (
                  <img src={data.logo.url} alt="Logo" className="w-3.5 h-3.5 object-contain bg-transparent" onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.style.display = 'none';
                  }} />
                ) : (
                  <GlobeIcon className="w-3.5 h-3.5 text-neutral-400" />
                )}
                <span className="text-[11px] text-neutral-900 truncate">
                  {data.publisher || new URL(href).hostname}
                </span>
                <span className="text-[11px] text-neutral-400 truncate ml-auto hidden sm:block">{href}</span>
              </div>
            </div>
            {data.image?.url && (
              <div className="w-[180px] shrink-0 border-l border-neutral-100 hidden sm:block bg-neutral-50 overflow-hidden relative">
                <img src={data.image.url} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
              </div>
            )}
          </motion.div>
        </a>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" className="block border border-neutral-200 p-4 bg-white">
          <div className="flex items-center gap-3">
            <GlobeIcon className="w-5 h-5 text-neutral-400" />
            <span className="text-[14px] text-blue-600 underline truncate">{href}</span>
          </div>
        </a>
      )}
    </NodeViewWrapper>
  );
}

