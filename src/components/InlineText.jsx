import React from 'react';

export default function InlineText({ text, dark = false }) {
  if (!text) return null;
  const parts = String(text).split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className={`font-mono text-[0.9em] px-1.5 py-0.5 rounded-md ${
                dark ? 'bg-white/15 text-white' : 'bg-[#F3EFE6] text-[#1A1A18]'
              }`}
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}
