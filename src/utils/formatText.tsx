import React from 'react';

interface RichTextProps {
  text: string;
  className?: string;
}

function renderInlineSegments(segment: string, keyPrefix: string): React.ReactNode[] {
  const parts = segment.split(/(`[^`\n]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={`${keyPrefix}-inline-${idx}`}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.875em] font-medium text-slate-900 border border-slate-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={`${keyPrefix}-txt-${idx}`}>{part}</React.Fragment>;
  });
}

export function RichText({ text, className = '' }: RichTextProps) {
  const blocks = text.split(/(```[\s\S]*?```)/g);

  return (
    <span className={className}>
      {blocks.map((block, blockIdx) => {
        if (block.startsWith('```') && block.endsWith('```') && block.length >= 6) {
          const inner = block.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const codeContent =
            firstNewline !== -1 && /^[a-zA-Z0-9_-]+$/.test(inner.slice(0, firstNewline).trim())
              ? inner.slice(firstNewline + 1).trim()
              : inner.trim();

          return (
            <pre
              key={`block-${blockIdx}`}
              className="my-2.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2.5 font-mono text-[13px] leading-relaxed text-slate-100"
            >
              <code>{codeContent}</code>
            </pre>
          );
        }

        const lines = block.split('\n');
        return (
          <React.Fragment key={`seg-${blockIdx}`}>
            {lines.map((line, lineIdx) => (
              <React.Fragment key={`line-${blockIdx}-${lineIdx}`}>
                {renderInlineSegments(line, `${blockIdx}-${lineIdx}`)}
                {lineIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </React.Fragment>
        );
      })}
    </span>
  );
}
