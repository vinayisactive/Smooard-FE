import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { LinkBookmarkNodeView } from './LinkBookmarkNodeView';

export const LinkBookmark = Node.create({
  name: 'linkBookmark',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      href: { default: null },
      asLink: { default: false },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="link-bookmark"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'link-bookmark' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(LinkBookmarkNodeView);
  },
});
