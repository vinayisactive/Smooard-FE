import { ReactRenderer } from '@tiptap/react';
import tippy from 'tippy.js';
import { DateMentionList } from './DateMentionList';
import { format, addDays, subDays } from 'date-fns';

export const dateSuggestion = {
  items: ({ query }: { query: string }) => {
    const today = new Date();
    const suggestions = [
      { id: 'Today', label: format(today, 'MMM d, yyyy'), date: today },
      { id: 'Tomorrow', label: format(addDays(today, 1), 'MMM d, yyyy'), date: addDays(today, 1) },
      { id: 'Yesterday', label: format(subDays(today, 1), 'MMM d, yyyy'), date: subDays(today, 1) },
    ];

    return suggestions.filter((item) => item.id.toLowerCase().startsWith(query.toLowerCase()));
  },

  render: () => {
    let component: ReactRenderer;
    let popup: any;

    return {
      onStart: (props: any) => {
        component = new ReactRenderer(DateMentionList, {
          props,
          editor: props.editor,
        });

        if (!props.clientRect) {
          return;
        }

        popup = tippy('body', {
          getReferenceClientRect: props.clientRect,
          appendTo: () => document.body,
          content: component.element,
          showOnCreate: true,
          interactive: true,
          trigger: 'manual',
          placement: 'bottom-start',
        });
      },

      onUpdate(props: any) {
        component.updateProps(props);

        if (!props.clientRect) {
          return;
        }

        popup[0].setProps({
          getReferenceClientRect: props.clientRect,
        });
      },

      onKeyDown(props: any) {
        if (props.event.key === 'Escape') {
          popup[0].hide();
          return true;
        }

        return (component.ref as any)?.onKeyDown(props);
      },

      onExit() {
        popup[0].destroy();
        component.destroy();
      },
    };
  },
};
