import React, { useState } from 'react';
import { FileText, X, ShieldCheck, MessageSquare, Highlighter } from 'lucide-react';

export default function PdfPreviewCard({
  pdfDoc,
  onRemove,
  onAskAboutPdf,
  onForgePassage,
}) {
  const [selectedPassage, setSelectedPassage] = useState('');

  if (!pdfDoc) return null;

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 12) {
      setSelectedPassage(sel.slice(0, 800));
    }
  };

  return (
    <div
      data-testid="pdf-preview-card"
      className="rounded-2xl border border-[#0F766E]/30 bg-white p-4 shadow-xs space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
            <FileText className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#1A1A18] truncate" title={pdfDoc.fileName}>
              {pdfDoc.fileName}
            </div>
            <div className="text-[11px] text-[#57534E]">
              {pdfDoc.pageCount} {pdfDoc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
              {pdfDoc.text.length.toLocaleString()} chars extracted
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="pdf-remove-btn"
          onClick={onRemove}
          className="inline-flex items-center gap-1 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#57534E] hover:text-[#1A1A18] shrink-0"
        >
          <X className="h-3 w-3" />
          Remove
        </button>
      </div>

      {/* Scrollable extracted text preview — user can highlight a passage */}
      <div
        data-testid="pdf-extracted-text"
        onMouseUp={handleTextSelection}
        onKeyUp={handleTextSelection}
        className="max-h-36 overflow-y-auto rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] p-3 text-xs text-[#1A1A18] leading-relaxed whitespace-pre-wrap select-text"
      >
        {pdfDoc.text}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="pdf-ask-btn"
            onClick={onAskAboutPdf}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Ask about this PDF
          </button>

          <button
            type="button"
            data-testid="pdf-forge-passage-btn"
            onClick={() =>
              onForgePassage(
                selectedPassage ||
                  pdfDoc.text
                    .split('\n')
                    .filter((l) => l.trim().length > 20)
                    .slice(0, 2)
                    .join(' ')
                    .slice(0, 400)
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A18] hover:border-[#0F766E]"
          >
            <Highlighter className="h-3.5 w-3.5 text-[#D97706]" />
            {selectedPassage ? 'Forge highlighted passage' : 'Forge key passage'}
          </button>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] text-[#57534E]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
          Session only — not stored permanently
        </span>
      </div>
    </div>
  );
}
