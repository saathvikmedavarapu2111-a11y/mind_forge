import React, { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import InlineText from './InlineText';

export default function SpotTheFlawCard({ flawDraft, unlocked = false, onSubmitFlaw }) {
  const [selectedStep, setSelectedStep] = useState(null);
  const [correctionText, setCorrectionText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  if (!flawDraft) return null;

  const isLockedDone = submitted || unlocked;

  const handleCheck = (e) => {
    e.preventDefault();
    if (isLockedDone || selectedStep === null || correctionText.trim().length < 5) return;
    const caught = selectedStep === flawDraft.flawStep;
    setIsCorrect(caught);
    setSubmitted(true);
    onSubmitFlaw({
      caught,
      selectedStep,
      correctionText: correctionText.trim(),
      flawDraft,
    });
  };

  return (
    <div
      data-testid="spot-flaw-card"
      className="rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
            Spot-the-Flaw Peer Draft
          </span>
          <h4 className="text-sm font-semibold text-[#1A1A18] mt-0.5">
            Tap the one flawed step and explain the fix
          </h4>
        </div>
      </div>

      <div className="space-y-2">
        {flawDraft.steps.map((step, idx) => {
          const isPlantedFlaw = idx === flawDraft.flawStep;
          const isPicked = selectedStep === idx;

          let stepClasses =
            'w-full text-left rounded-xl border px-3.5 py-2.5 text-sm transition-colors ';
          if (submitted && isPlantedFlaw) {
            // Red reserved strictly for planted flaw reveal
            stepClasses += 'border-[#DC2626] bg-[#DC2626]/8 text-[#1A1A18] font-medium';
          } else if (isPicked) {
            stepClasses += 'border-[#0F766E] bg-[#0F766E]/8 text-[#1A1A18] font-medium';
          } else {
            stepClasses += 'border-[#E7E2D8] bg-[#FAF7F2] text-[#1A1A18] hover:border-[#D97706]';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={isLockedDone}
              onClick={() => setSelectedStep(idx)}
              data-testid={`flaw-step-${idx}`}
              className={stepClasses}
            >
              <InlineText text={step} />
            </button>
          );
        })}
      </div>

      {!isLockedDone ? (
        <form onSubmit={handleCheck} className="mt-3 space-y-2.5">
          <input
            type="text"
            disabled={isLockedDone}
            value={correctionText}
            onChange={(e) => setCorrectionText(e.target.value)}
            placeholder="Why is that step wrong, and what should it be?"
            className="w-full rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1A1A18] placeholder:text-[#57534E] focus:border-[#0F766E] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isLockedDone || selectedStep === null || correctionText.trim().length < 5}
            className="inline-flex items-center justify-center rounded-full bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 hover:bg-[#0D655E] transition-colors min-h-[40px]"
          >
            Check Flaw & Unlock
          </button>
        </form>
      ) : submitted ? (
        <div
          className={`mt-3 rounded-xl border p-3.5 text-xs leading-relaxed ${
            isCorrect
              ? 'border-[#0F766E]/30 bg-[#0F766E]/8 text-[#1A1A18]'
              : 'border-[#DC2626]/30 bg-[#DC2626]/8 text-[#1A1A18]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold mb-1">
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                <span className="text-[#0F766E]">Flaw caught (+10 Independence Score)</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-[#DC2626]" />
                <span className="text-[#DC2626]">
                  Missed planted flaw (Step {flawDraft.flawStep + 1}) — saved to Mistake Journal
                </span>
              </>
            )}
          </div>
          <p className="text-[#57534E]">
            <InlineText text={flawDraft.correction} />
          </p>
        </div>
      ) : null}
    </div>
  );
}
