import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';

interface CommandItem {
  title: string;
  description?: string;
  command: ({ editor, range }: any) => void;
}

interface CommandListProps {
  items: CommandItem[];
  command: (item: CommandItem) => void;
}

export const CommandList = forwardRef((props: CommandListProps, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [props.items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }: any) => {
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelectedIndex((selectedIndex + props.items.length - 1) % props.items.length);
        return true;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelectedIndex((selectedIndex + 1) % props.items.length);
        return true;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const item = props.items[selectedIndex];
        if (item) props.command(item);
        return true;
      }
      return false;
    },
  }));

  if (props.items.length === 0) return null;

  return (
    <div className="bg-white border border-neutral-200 rounded-lg shadow-xl overflow-hidden py-1 min-w-[200px]">
      {props.items.map((item, index) => (
        <button
          key={index}
          onClick={() => props.command(item)}
          className={`flex flex-col w-full px-3 py-2 text-left transition-colors ${
            index === selectedIndex ? 'bg-neutral-100' : 'hover:bg-neutral-50'
          }`}
        >
          <span className="text-[13px] font-medium text-neutral-800">{item.title}</span>
          {item.description && (
            <span className="text-[11px] text-neutral-400">{item.description}</span>
          )}
        </button>
      ))}
    </div>
  );
});

CommandList.displayName = 'CommandList';

