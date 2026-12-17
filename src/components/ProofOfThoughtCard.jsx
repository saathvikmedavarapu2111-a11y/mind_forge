import React from 'react';
import { Lock, Unlock, ShieldCheck, AlertTriangle } from 'lucide-react';
import InlineText from './InlineText';

export default function ProofOfThoughtCard({
  unlocked,
  shake,
  frictionLevel,
  titleLocked = 'Proof-of-Thought Lock',
  subLocked = 'Unlocks after your reasoning attempt + confidence check.',
  solutionSteps = [],
  finalAnswer = '',
  confidence,
  attemptQuality,
  isPreview = false,
}) {
  if (!unlocked) {
    return (
      <div
        data-testid="proof-lock-card"
        data-state="locked"
        className={`rounded-2xl bg-[#18181B] text-[#FAFAFA] p-5 border border-[#27272A] shadow-sm transition-all ${
          shake ? 'animate-lock-shake' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#D97706]/20 text-[#D97706]">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-white">{titleLocked}</h3>
              <p className="text-xs text-zinc-400">{subLocked}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#D97706]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F59E0B] shrink-0">
            {frictionLevel > 1 ? `2-Step Gate` : `Locked`}
          </span>
        </div>

        {/* Frosted skeleton placeholder — real solution is never in the DOM pre-unlock */}
        <div className="mt-4 space-y-2.5 select-none" aria-hidden="true">
          <div className="h-3 w-11/12 rounded-full bg-zinc-800" />
          <div className="h-3 w-4/5 rounded-full bg-zinc-800/80" />
          <div className="h-3 w-3/5 rounded-full bg-zinc-800/60" />
        </div>

        {isPreview && (
          <p className="mt-3 text-[11px] text-zinc-400">
            Pick a card above or ask a question below to start a gated reasoning round.
          </p>
        )}
      </div>
    );
  }

  // Calibration feedback
  const expectedHigh = attemptQuality === 'strong';
  let calibrationMsg = 'Confidence matched your reasoning depth.';
  if (confidence >= 4 && !expectedHigh) {
    calibrationMsg = `Confidence ${confidence}/5 was high relative to a brief initial step — watch for blind spots on the variation.`;
  } else if (confidence <= 2 && expectedHigh) {
    calibrationMsg = `Confidence ${confidence}/5 underestimated your solid reasoning — trust your concrete steps more.`;
  } else if (confidence) {
    calibrationMsg = `Confidence ${confidence}/5 well-calibrated with your ${attemptQuality || 'solid'} attempt.`;
  }

  return (
    <div
      data-testid="proof-lock-card"
      data-state="unlocked"
      className="rounded-2xl bg-white text-[#1A1A18] p-5 border border-[#0F766E]/30 shadow-xs transition-all"
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
            <Unlock className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#1A1A18]">Solution Unlocked</h3>
            <p className="text-xs text-[#57534E]">Verified reasoning attempt</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#0F766E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Unlocked
        </span>
      </div>

      <ol className="space-y-2 text-sm text-[#1A1A18] leading-relaxed">
        {solutionSteps.map((step, i) => (
          <li key={i} className="rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 border border-[#E7E2D8]">
            <InlineText text={step} />
          </li>
        ))}
      </ol>

      {finalAnswer && (
        <div className="mt-3 rounded-xl bg-[#0F766E]/8 border border-[#0F766E]/20 px-3.5 py-2.5 text-sm font-medium text-[#0F766E]">
          Final Answer: <InlineText text={finalAnswer} />
        </div>
      )}

      {confidence && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs text-[#57534E]">
          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-[#D97706] shrink-0" />
          <span>
            <strong className="text-[#1A1A18]">Calibration:</strong> {calibrationMsg}
          </span>
        </div>
      )}
    </div>
  );
}
