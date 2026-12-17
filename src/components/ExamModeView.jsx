import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, XCircle, ArrowRight, RotateCcw } from 'lucide-react';
import { EXAM_SUBJECTS, getExamQuestionsForSubject } from '../data/examQuestions';
import { verifyTransferAnswer } from '../engine/gate';
import InlineText from './InlineText';

export default function ExamModeView({ onCompleteExam, onExit }) {
  const [selectedSubject, setSelectedSubject] = useState('Mixed');
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [confidence, setConfidence] = useState(null);
  const [confError, setConfError] = useState('');
  const [responses, setResponses] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(600); // 10 minutes
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!started || finished) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(id);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [started, finished]);

  useEffect(() => {
    if (started && !finished && secondsLeft === 0) {
      finishExam(responses);
    }
  }, [secondsLeft, started, finished]);

  const startExam = (subj) => {
    const qs = getExamQuestionsForSubject(subj);
    setQuestions(qs);
    setCurrentIdx(0);
    setAnswerText('');
    setConfidence(null);
    setConfError('');
    setResponses([]);
    setSecondsLeft(600);
    setFinished(false);
    setStarted(true);
  };

  const finishExam = (finalResponses) => {
    setFinished(true);
    onCompleteExam(finalResponses, selectedSubject);
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    if (confidence === null) {
      setConfError('Tap your confidence rating (1–5) before submitting.');
      return;
    }
    setConfError('');

    const q = questions[currentIdx];
    const { passed: correct } = verifyTransferAnswer(answerText, {
      acceptedKeywords: q.acceptedKeywords,
      answer: q.answer,
    });

    const nextResponses = [
      ...responses,
      {
        questionObj: q,
        userAnswer: answerText.trim(),
        confidence,
        correct,
      },
    ];
    setResponses(nextResponses);
    setAnswerText('');
    setConfidence(null);

    if (currentIdx + 1 >= questions.length) {
      finishExam(nextResponses);
    } else {
      setCurrentIdx((i) => i + 1);
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (!started) {
    return (
      <div data-testid="exam-setup-card" className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
              Exam Mode · Unassisted
            </span>
            <h2 className="text-lg font-bold text-[#1A1A18] mt-0.5">
              5 Questions · 10 Minutes · No Hints
            </h2>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#57534E]"
          >
            Exit
          </button>
        </div>

        <p className="text-xs text-[#57534E] leading-relaxed">
          No Socratic nudges, no Teach-First, and no hints. Submit your own answer + confidence (1–5) per question.
          Independence points are awarded only for unassisted correct answers.
        </p>

        <div>
          <div className="text-xs font-semibold text-[#1A1A18] mb-2">Pick Subject</div>
          <div className="flex flex-wrap gap-2">
            {EXAM_SUBJECTS.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                  selectedSubject === subj
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-[#FAF7F2] text-[#57534E] border-[#E7E2D8] hover:border-[#0F766E]'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          data-testid="exam-start-btn"
          onClick={() => startExam(selectedSubject)}
          className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
        >
          Start Exam ({selectedSubject})
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (finished) {
    const correctCount = responses.filter((r) => r.correct).length;
    const overconfidentItems = responses.filter((r) => !r.correct && r.confidence >= 4);
    const pointsEarned = correctCount * 5;
    const elapsedSeconds = Math.max(0, 600 - secondsLeft);
    const usedMins = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
    const usedSecs = String(elapsedSeconds % 60).padStart(2, '0');

    return (
      <div data-testid="exam-results-card" className="space-y-4">
        <div className="rounded-2xl border border-[#0F766E]/30 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                Exam Complete · {selectedSubject} · Time used: {usedMins}:{usedSecs}
              </span>
              <h2 className="text-xl font-bold text-[#1A1A18] mt-0.5">
                Score: {correctCount} / {questions.length} ({pointsEarned > 0 ? `+${pointsEarned}` : '0'} Independence pts)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startExam(selectedSubject)}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1A1A18]"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
              <button
                type="button"
                onClick={onExit}
                className="rounded-full bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>

          {/* Calibration summary */}
          <div className="rounded-xl bg-[#FAF7F2] border border-[#E7E2D8] p-3.5 text-xs">
            <div className="font-semibold text-[#1A1A18] mb-1">Confidence Calibration Summary</div>
            {overconfidentItems.length > 0 ? (
              <p className="text-[#D97706]">
                Overconfident (rated 4–5/5 but missed) on {overconfidentItems.length}{' '}
                {overconfidentItems.length === 1 ? 'question' : 'questions'}:{' '}
                {overconfidentItems
                  .map((item) => `Q${responses.indexOf(item) + 1}`)
                  .join(', ')}
                . Missed items were added to your Mistake Journal.
              </p>
            ) : (
              <p className="text-[#0F766E]">
                Well-calibrated! No high-confidence misses during this exam.
              </p>
            )}
          </div>

          {/* Per-question breakdown */}
          <div className="space-y-2.5">
            {responses.map((r, i) => (
              <div
                key={r.questionObj.id}
                className="rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1A1A18]">
                    Q{i + 1}: <InlineText text={r.questionObj.question} />
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                      r.correct ? 'text-[#0F766E]' : 'text-[#DC2626]'
                    }`}
                  >
                    {r.correct ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" /> Wrong
                      </>
                    )}
                  </span>
                </div>
                <div className="text-[#57534E]">
                  Your answer: <strong>{r.userAnswer}</strong> · Confidence: {r.confidence}/5 · Expected:{' '}
                  <strong>{r.questionObj.answer}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const q = questions[currentIdx];

  return (
    <div data-testid="exam-active-card" className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E7E2D8]">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#18181B] px-3 py-1 text-xs font-semibold text-white">
            Question {currentIdx + 1} of {questions.length}
          </span>
          <span className="text-xs text-[#57534E]">{q.subject}</span>
        </div>
        <div className="flex items-center gap-3">
          <span
            data-testid="exam-timer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706]/10 px-3 py-1 text-xs font-mono font-semibold text-[#B45309]"
          >
            <Clock className="h-3.5 w-3.5" />
            {mins}:{secs}
          </span>
          <button
            type="button"
            onClick={onExit}
            className="text-xs text-[#57534E] hover:text-[#1A1A18]"
          >
            Exit
          </button>
        </div>
      </div>

      <p className="text-sm sm:text-base font-medium text-[#1A1A18] leading-relaxed">
        <InlineText text={q.question} />
      </p>

      <form onSubmit={handleNext} className="space-y-3">
        <div>
          <div className="text-xs font-semibold text-[#1A1A18] mb-1.5">
            Confidence (required, 1–5):
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((val) => (
              <button
                key={val}
                type="button"
                data-testid={`exam-confidence-${val}`}
                onClick={() => {
                  setConfError('');
                  setConfidence(val);
                }}
                className={`h-9 w-9 rounded-xl text-xs font-semibold border transition-colors ${
                  confidence === val
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-[#FAF7F2] text-[#1A1A18] border-[#E7E2D8] hover:border-[#0F766E]'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
          {confError && <p className="text-xs text-[#D97706] mt-1">{confError}</p>}
        </div>

        <input
          type="text"
          data-testid="exam-answer-input"
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          placeholder="Your unassisted answer (no hints)..."
          className="w-full rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1A1A18] placeholder:text-[#57534E] focus:border-[#0F766E] focus:outline-none"
        />

        <button
          type="submit"
          data-testid="exam-submit-btn"
          disabled={!answerText.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white disabled:opacity-40 hover:bg-[#0D655E]"
        >
          {currentIdx + 1 >= questions.length ? 'Finish Exam' : 'Next Question'}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
