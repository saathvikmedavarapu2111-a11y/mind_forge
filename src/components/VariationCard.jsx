import React, { useState } from 'react';
import { ShieldOff, CheckCircle2, ArrowRight } from 'lucide-react';
import { verifyTransferAnswer } from '../engine/gate';
import InlineText from './InlineText';

export default function VariationCard({ variation, onPassVariation }) {
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState(null); // null | { passed: boolean }

  if (!variation) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!answer.trim()) return;
    const { passed } = verifyTransferAnswer(answer, variation);
    setResult({ passed });
    onPassVariation(passed, answer.trim());
  };

  return (
    <div
      data-testid="variation-card"
      className="rounded-2xl border-2 border-[#0F766E]/25 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
          Now Alone — Transfer Proof
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2] border border-[#E7E2D8] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E]">
          <ShieldOff className="h-3 w-3 text-[#D97706]" />
          Hints disabled
        </span>
      </div>

      <p className="text-sm font-medium text-[#1A1A18] leading-relaxed">
        <InlineText text={variation.question} />
      </p>

      {!result ? (
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Solve without hints..."
            className="flex-1 rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1A1A18] placeholder:text-[#57534E] focus:border-[#0F766E] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!answer.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40 hover:bg-[#0D655E] transition-colors min-h-[42px]"
          >
            Verify Transfer
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      ) : (
        <div
          className={`mt-3 rounded-xl border p-3.5 text-xs leading-relaxed ${
            result.passed
              ? 'border-[#0F766E]/30 bg-[#0F766E]/8 text-[#1A1A18]'
              : 'border-[#D97706]/30 bg-[#D97706]/10 text-[#1A1A18]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold mb-1">
            <CheckCircle2
              className={`h-4 w-4 ${result.passed ? 'text-[#0F766E]' : 'text-[#D97706]'}`}
            />
            <span>
              {result.passed
                ? 'Transfer verified (+10 Independence Score)'
                : `Expected: ${variation.answer} — saved for review`}
            </span>
          </div>
          <p className="text-[#57534E]">
            <InlineText text={variation.explanation} />
          </p>
        </div>
      )}
    </div>
  );
}
