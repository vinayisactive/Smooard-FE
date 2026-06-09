import { NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { useState } from 'react';

export function EmbedNodeView({ node, selected }: NodeViewProps) {
  const [loaded, setLoaded] = useState(false);
  const { src, platform, aspectRatio } = node.attrs;

  return (
    <NodeViewWrapper className={`relative my-4 ${selected ? 'ring-2 ring-neutral-300' : ''}`}>
      <div
        className="relative w-full bg-neutral-50 overflow-hidden"
        style={{ aspectRatio: aspectRatio || '16/9' }}
      >
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-neutral-50">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-2 border-neutral-300 border-t-neutral-600 rounded-full animate-spin" />
              <span className="text-[11px] text-neutral-400 ">Loading {platform}...</span>
            </div>
          </div>
        )}
        <iframe
          src={src}
          className="absolute inset-0 w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          onLoad={() => setLoaded(true)}
          style={{ opacity: loaded ? 1 : 0, transition: 'opacity 0.3s ease' }}
        />
      </div>
      {platform && (
        <div className="flex items-center gap-1.5 mt-1.5 px-0.5">
          <span className="text-[10px] text-neutral-400 ">{platform}</span>
        </div>
      )}
    </NodeViewWrapper>
  );
}

