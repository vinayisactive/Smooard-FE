import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';

export interface DateMentionListProps {
  items: { id: string; label: string; date: Date }[];
  command: (item: { id: string; label: string }) => void;
}

export const DateMentionList = forwardRef((props: DateMentionListProps, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => setSelectedIndex(0), [props.items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }: { event: KeyboardEvent }) => {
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
        selectItem(selectedIndex);
        return true;
      }
      return false;
    },
  }));

  const selectItem = (index: number) => {
    const item = props.items[index];
    if (item) {
      props.command({ id: item.id, label: item.label });
    }
  };

  if (!props.items.length) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow-xl border border-neutral-200 overflow-hidden py-1 min-w-[160px] flex flex-col font-sans">
      {props.items.map((item, index) => (
        <button
          key={index}
          onClick={() => selectItem(index)}
          className={`flex flex-col text-left px-3 py-1.5 transition-colors cursor-pointer ${
            index === selectedIndex ? 'bg-blue-50/80 text-blue-900' : 'text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <span className="text-[13px] font-medium leading-none mb-1">{item.id}</span>
          <span className="text-[10px] text-neutral-400 leading-none">{item.label}</span>
        </button>
      ))}
    </div>
  );
});

DateMentionList.displayName = 'DateMentionList';
