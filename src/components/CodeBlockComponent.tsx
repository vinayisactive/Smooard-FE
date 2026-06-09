import { NodeViewContent, NodeViewWrapper } from '@tiptap/react';

export default function CodeBlockComponent({
  node: {
    attrs: { language: defaultLanguage },
  },
  updateAttributes,
  extension,
}: any) {
  const languages = extension.options.lowlight.listLanguages();

  return (
    <NodeViewWrapper className="relative group my-6 font-sans">
      <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <select
          contentEditable={false}
          className="text-[11px] bg-white/80 backdrop-blur-sm border border-neutral-200 text-neutral-600 rounded-md px-2 py-1 outline-none cursor-pointer hover:bg-white"
          value={defaultLanguage || 'null'}
          onChange={event => updateAttributes({ language: event.target.value })}
        >
          <option value="null">auto</option>
          <option disabled>—</option>
          {languages.map((lang: string, index: number) => (
            <option key={index} value={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>
      <pre className="rounded-lg bg-neutral-100 text-neutral-800 font-mono text-[13px] p-4 overflow-x-auto border border-neutral-200/60 shadow-sm">
        <code className={defaultLanguage ? `language-${defaultLanguage}` : ''}>
          <NodeViewContent />
        </code>
      </pre>
    </NodeViewWrapper>
  );
}
