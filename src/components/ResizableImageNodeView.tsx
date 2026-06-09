import { NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { useState, useCallback, useRef } from 'react';

export function ResizableImageNodeView({ node, updateAttributes, selected }: NodeViewProps) {
  const [isResizing, setIsResizing] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    const startX = e.pageX;
    const startWidth = imgRef.current?.offsetWidth || 0;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const diff = moveEvent.pageX - startX;
      const newWidth = Math.max(100, startWidth + diff);
      updateAttributes({ width: `${newWidth}px` });
    };

    const onMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [updateAttributes]);

  return (
    <NodeViewWrapper className="relative inline-block max-w-full" style={{ width: node.attrs.width }}>
      <div className={`relative inline-block group ${selected || isResizing ? 'ring-2 ring-neutral-400 rounded-md' : ''}`}>
        <img
          ref={imgRef}
          src={node.attrs.src}
          alt={node.attrs.alt}
          style={{ width: '100%', height: node.attrs.height || 'auto' }}
          className="rounded-md object-contain"
        />
        {(selected || isResizing) && (
          <div
            className="absolute right-0 bottom-0 w-4 h-4 bg-neutral-900 rounded-full cursor-nwse-resize transform translate-x-1/2 translate-y-1/2 shadow-sm border-2 border-white z-20"
            onMouseDown={handleMouseDown}
          />
        )}
      </div>
    </NodeViewWrapper>
  );
}

