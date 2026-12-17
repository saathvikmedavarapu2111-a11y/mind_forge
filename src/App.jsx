import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Dumbbell,
  BookOpen,
  Award,
  Settings,
  Paperclip,
  Mic,
  Send,
  ArrowUpRight,
  Menu,
  X,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Trash2,
  GraduationCap,
  Lightbulb,
  Flame,
  Share2,
  Copy,
  Timer,
} from 'lucide-react';
import {
  PRACTICE_MODULES,
  PRACTICE_CATEGORIES,
  SAMPLE_PROBLEMS,
  UI_STRINGS,
  getTeachFirstForModule,
  getHintsForModule,
} from './data/samples';
import {
  classifyQuestionLocal,
  detectShortcutSignals,
  evaluateAttemptLocal,
  isTeachRequest,
  getForgeRank,
  computeNextStreak,
  isJournalEntryDue,
  getNextSpacedInterval,
  classifyErrorType,
  getTopErrorPattern,
} from './engine/gate';
import {
  SAMPLE_PHYSICS_PDF,
  extractPdfText,
  selectRelevantPdfChunk,
} from './engine/pdf';
import { buildSessionSummaryText, generateSessionSharePng } from './engine/shareCard';
import { loadState, saveState, clearState, DEFAULT_STATE } from './engine/storage';
import RightRail from './components/RightRail';
import ProofOfThoughtCard from './components/ProofOfThoughtCard';
import SpotTheFlawCard from './components/SpotTheFlawCard';
import VariationCard from './components/VariationCard';
import PdfPreviewCard from './components/PdfPreviewCard';
import ExamModeView from './components/ExamModeView';
import InlineText from './components/InlineText';

function MindForgeLogo() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="7" fill="#0F766E" />
      <path
        d="M6.5 14.5H17.5L15.8 17.5H8.2L6.5 14.5ZM8 9.5H16V12.5H8V9.5ZM11 6.5H13V8.5H11V6.5Z"
        fill="#FAF7F2"
      />
    </svg>
  );
}

export default function App() {
  const [persisted, setPersisted] = useState(() => loadState());
  const [nav, setNav] = useState('home'); // home | practice | journal | rank | settings
  const [practiceCategory, setPracticeCategory] = useState('All');
  const confidenceCheckEnabled = persisted.confidenceCheckEnabled !== false;
  const setConfidenceCheckEnabled = (updater) => {
    setPersisted((prev) => {
      const current = prev.confidenceCheckEnabled !== false;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, confidenceCheckEnabled: next };
    });
  };
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  const [activeSession, setActiveSession] = useState(null);
  const [examMode, setExamMode] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [sharePreviewUrl, setSharePreviewUrl] = useState('');
  const [shareDownloadedToast, setShareDownloadedToast] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [confidenceError, setConfidenceError] = useState('');
  const [scoreDeltaToast, setScoreDeltaToast] = useState(null);
  const [comingSoonToast, setComingSoonToast] = useState('');
  const [lockShake, setLockShake] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [apiStatus, setApiStatus] = useState('offline-ready'); // 'offline-ready' | 'live' | 'fallback'

  // PDF session-only state (not persisted)
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pdfProgress, setPdfProgress] = useState(null); // { page, total } | null
  const [pdfError, setPdfError] = useState('');

  // Telemetry refs — typingStartRef tracks real elapsed typing time, not idle time
  const typingStartRef = useRef(null);
  const pasteInfoRef = useRef({ length: 0, durationMs: 9999 });
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const composerInputRef = useRef(null);

  useEffect(() => {
    saveState(persisted);
  }, [persisted]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'mindforge_state_v1') {
        setPersisted(loadState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [
    activeSession?.messages?.length,
    activeSession?.unlocked,
    activeSession?.variationDone,
    activeSession?.teachFirstData,
    activeSession?.hintLevel,
  ]);

  const strings = UI_STRINGS.en;
  const rank = getForgeRank(persisted.score);
  const dueRevisions = persisted.mistakeJournal.filter((e) => isJournalEntryDue(e));
  const topErrorPattern = getTopErrorPattern(persisted.mistakeJournal);
  const calibrationAccurateCount = persisted.sessionStats.calibrationHistory.filter((c) => c.accurate).length;
  const calibrationVerdict =
    persisted.sessionStats.calibrationHistory.length === 0
      ? 'No calibration checks yet'
      : `${calibrationAccurateCount}/${persisted.sessionStats.calibrationHistory.length} calibrated`;

  const updateScore = (delta, reason) => {
    if (!delta) return;
    setPersisted((prev) => ({
      ...prev,
      score: Math.max(0, Math.min(100, prev.score + delta)),
    }));
    setScoreDeltaToast({ delta, reason });
    setTimeout(() => setScoreDeltaToast(null), 3500);
  };

  const addTelemetry = (label, kind = 'info') => {
    setPersisted((prev) => ({
      ...prev,
      telemetryLog: [{ label, kind, ts: Date.now() }, ...prev.telemetryLog].slice(0, 20),
    }));
  };

  const recordSubjectStat = (rawSubject, field) => {
    const subject = (rawSubject || '').replace(/\s*\(Revision\)$/i, '').trim();
    if (!subject) return;
    setPersisted((prev) => {
      const prevSub = prev.sessionStats.subjectStats[subject] || {
        unlocked: 0,
        flawsCaught: 0,
        mistakes: 0,
      };
      return {
        ...prev,
        sessionStats: {
          ...prev.sessionStats,
          subjectStats: {
            ...prev.sessionStats.subjectStats,
            [subject]: {
              ...prevSub,
              [field]: (prevSub[field] || 0) + 1,
            },
          },
        },
      };
    });
  };

  const logMistake = ({ subject, question, flawType, wrongReasoning, correctReasoning, sessionRef }) => {
    const errorType = classifyErrorType({ flawType, wrongReasoning, question });
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      subject: subject || 'General',
      question,
      flawType,
      errorType,
      wrongReasoning,
      correctReasoning,
      intervalDays: 1,
      nextDueAt: Date.now() + 86400000, // due after 1 day
      resolved: false,
      flawDraft: sessionRef?.flawDraft || null,
      solutionSteps: sessionRef?.solutionSteps || [correctReasoning],
      finalAnswer: sessionRef?.finalAnswer || correctReasoning,
      variation: sessionRef?.variation || null,
    };
    setPersisted((prev) => ({
      ...prev,
      mistakeJournal: [entry, ...prev.mistakeJournal],
    }));
    recordSubjectStat(subject, 'mistakes');
  };

  const triggerShake = () => {
    setLockShake(true);
    setTimeout(() => setLockShake(false), 450);
  };

  const showComingSoon = (feature) => {
    setComingSoonToast(`${feature} is planned for P1 — type your reasoning below for now.`);
    setTimeout(() => setComingSoonToast(''), 3000);
  };

  const resetComposerTelemetry = () => {
    typingStartRef.current = null;
    pasteInfoRef.current = { length: 0, durationMs: 9999 };
  };

  const detachPdf = () => {
    setPdfDoc(null);
    setPdfError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setActiveSession((prev) => (prev ? { ...prev, pdfContext: '' } : prev));
    addTelemetry('PDF detached — context cleared', 'info');
  };

  const handleOpenShareModal = () => {
    const dataUrl = generateSessionSharePng({
      score: persisted.score,
      rankName: rank.name,
      streakCount: persisted.streak?.count || 0,
      flawsCaught: persisted.sessionStats.flawsCaught,
      calibrationVerdict,
      topPattern: topErrorPattern,
    });
    if (!dataUrl) return;
    setSharePreviewUrl(dataUrl);
  };

  const handleConfirmShareDownload = () => {
    if (!sharePreviewUrl) return;
    const link = document.createElement('a');
    link.href = sharePreviewUrl;
    link.download = 'mindforge-session-card.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShareDownloadedToast(true);
    setTimeout(() => setShareDownloadedToast(false), 3000);
  };

  const handleCopySummary = async () => {
    const text = buildSessionSummaryText({
      score: persisted.score,
      rankName: rank.name,
      streakCount: persisted.streak?.count || 0,
      flawsCaught: persisted.sessionStats.flawsCaught,
      gatesCompleted: persisted.sessionStats.gatesCompleted,
      calibrationVerdict,
    });
    try {
      await navigator.clipboard.writeText(text);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCompleteExam = (responses, subject) => {
    const correctCount = responses.filter((r) => r.correct).length;
    const points = correctCount * 5;
    if (points > 0) {
      updateScore(points, `Exam (${correctCount}/${responses.length})`);
    }
    addTelemetry(`Exam finished (${subject}): ${correctCount}/${responses.length}`, 'info');

    const newCalibs = responses.map((r) => ({
      confidence: r.confidence,
      accurate: (r.correct && r.confidence >= 3) || (!r.correct && r.confidence <= 2),
      topic: r.questionObj.subject,
      ts: Date.now(),
    }));

    const missedEntries = responses
      .filter((r) => !r.correct)
      .map((r) => ({
        id: `${Date.now()}-${r.questionObj.id}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        subject: r.questionObj.subject,
        question: r.questionObj.question,
        flawType: 'Exam miss',
        errorType: r.questionObj.errorType || 'concept gap',
        wrongReasoning: r.userAnswer,
        correctReasoning: r.questionObj.explanation,
        intervalDays: 1,
        nextDueAt: Date.now() + 86400000,
        resolved: false,
        flawDraft: null,
        solutionSteps: [r.questionObj.explanation],
        finalAnswer: r.questionObj.answer,
        variation: null,
      }));

    setPersisted((prev) => ({
      ...prev,
      mistakeJournal: [...missedEntries, ...prev.mistakeJournal],
      sessionStats: {
        ...prev.sessionStats,
        calibrationHistory: [...prev.sessionStats.calibrationHistory, ...newCalibs],
      },
    }));
  };

  const handlePdfFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfError('');
    setPdfProgress({ page: 1, total: 1 });
    const result = await extractPdfText(file, (prog) => setPdfProgress(prog));
    setPdfProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (!result.ok) {
      setPdfDoc(null);
      setPdfError(result.error);
      addTelemetry(
        result.scanned ? 'Scanned PDF detected — manual entry offered' : `PDF rejected: ${result.error}`,
        'warn'
      );
      return;
    }

    setPdfDoc({
      fileName: result.fileName,
      pageCount: result.pageCount,
      text: result.text,
      isSample: false,
    });
    addTelemetry(`PDF loaded: ${result.fileName} (${result.pageCount}p)`, 'info');
  };

  const handleLoadSamplePdf = () => {
    setPdfError('');
    setPdfDoc({
      fileName: SAMPLE_PHYSICS_PDF.fileName,
      pageCount: SAMPLE_PHYSICS_PDF.pageCount,
      text: SAMPLE_PHYSICS_PDF.text,
      isSample: true,
    });
    addTelemetry(`Sample PDF loaded: ${SAMPLE_PHYSICS_PDF.fileName}`, 'info');
  };

  const startSample = (sample, overrideMode = null, sourceView = 'home') => {
    const modeToUse = overrideMode || persisted.mode;
    setNav(sourceView);
    setMobileNavOpen(false);
    setComposerText('');
    setConfidenceError('');
    resetComposerTelemetry();
    setActiveSession({
      sampleId: sample.id,
      subject: sample.subject,
      question: sample.question,
      pdfContext: pdfDoc ? selectRelevantPdfChunk(pdfDoc.text, sample.question, 2400) : '',
      concepts: sample.concepts,
      mode: modeToUse,
      gated: true,
      unlocked: false,
      confidence: null, // No pre-selected default
      frictionLevel: 1,
      stepCount: 0,
      failedAttempts: 0,
      hintLevel: 0,
      hints: getHintsForModule(sample),
      teachFirstData: null,
      attemptQuality: null,
      socraticNudge: sample.socraticNudge,
      flawDraft: sample.flawDraft,
      flawLoadedForCustom: true,
      solutionSteps: sample.solutionSteps,
      finalAnswer: sample.finalAnswer,
      variation: sample.variation,
      variationDone: false,
      messages: [
        {
          role: 'coach',
          text:
            modeToUse === 'flaw'
              ? 'Spot-the-Flaw mode: inspect the peer draft below, tap the wrong step, and explain the correction to unlock.'
              : 'Proof-of-Thought Lock active. Rate your confidence (1–5), then share your first step or best guess below.',
        },
      ],
    });
  };

  const startCustomQuestion = async (questionText, explicitPassage = '') => {
    const now = Date.now();
    const paste = pasteInfoRef.current;
    const draftingMs = typingStartRef.current ? now - typingStartRef.current : 0;
    const signals = detectShortcutSignals({
      text: questionText,
      pasteLength: paste.length,
      pasteDurationMs: paste.durationMs,
      draftingTimeMs: draftingMs,
    });
    let frictionLevel = 1;
    signals.forEach((s) => {
      frictionLevel += s.frictionDelta;
      addTelemetry(s.label, s.frictionDelta > 0 ? 'warn' : 'info');
    });

    const pdfChunk = pdfDoc
      ? selectRelevantPdfChunk(pdfDoc.text, explicitPassage || questionText, 2400)
      : '';

    const localClass = classifyQuestionLocal(questionText);
    if (!localClass.gated) {
      setActiveSession({
        sampleId: null,
        subject: 'General Question',
        question: questionText,
        concepts: [],
        mode: persisted.mode,
        gated: false,
        unlocked: true,
        confidence: null,
        frictionLevel: 1,
        solutionSteps: [localClass.directAnswer],
        finalAnswer: '',
        variation: null,
        variationDone: true,
        messages: [{ role: 'coach', text: localClass.directAnswer }],
      });
      return;
    }

    let detectedSubject = 'Open Topic';
    let detectedConcepts = [];
    let openingPrompt =
      frictionLevel > 1
        ? 'Fast shortcut signal noticed — 2-step Proof-of-Thought Lock active. Rate confidence (1–5) and share your first step.'
        : 'Proof-of-Thought Lock active. Rate your confidence (1–5), then write your first step or best guess.';
    let flawDraft = {
      steps: [
        '1. Identify the given facts and what the question is asking.',
        '2. Apply a surface rule or assumption without checking edge cases.',
        '3. Derive the intermediate result.',
        '4. State the conclusion.',
      ],
      flawStep: 1,
      flawType: 'Unchecked assumption (offline fallback)',
      correction:
        'Step 2 applies a rule without verifying its assumptions or boundary conditions.',
    };

    setIsSending(true);
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: persisted.mode === 'flaw' ? 'flaw_generate' : 'classify_and_evaluate',
          question: questionText,
          attempt: '',
          mode: persisted.mode,
          frictionLevel,
          pdfContext: pdfChunk,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setApiStatus('live');
        if (data.subject) detectedSubject = data.subject;
        if (Array.isArray(data.concepts)) detectedConcepts = data.concepts;
        if (data.opening_prompt) openingPrompt = data.opening_prompt;
        if (persisted.mode === 'flaw' && Array.isArray(data.steps)) {
          flawDraft = data;
        } else if (data.gated === false && data.direct_answer) {
          setIsSending(false);
          setActiveSession({
            sampleId: null,
            subject: data.subject || 'General Question',
            question: questionText,
            concepts: [],
            mode: persisted.mode,
            gated: false,
            unlocked: true,
            solutionSteps: [data.direct_answer],
            finalAnswer: '',
            variation: null,
            variationDone: true,
            messages: [{ role: 'coach', text: data.direct_answer }],
          });
          return;
        }
      } else {
        setApiStatus('fallback');
      }
    } catch {
      setApiStatus('fallback');
    } finally {
      setIsSending(false);
    }

    setConfidenceError('');
    setActiveSession({
      sampleId: null,
      subject: detectedSubject,
      question: questionText,
      pdfContext: pdfChunk,
      concepts: detectedConcepts,
      mode: persisted.mode,
      gated: true,
      unlocked: false,
      confidence: null, // No pre-selected default
      frictionLevel,
      stepCount: 0,
      failedAttempts: 0,
      hintLevel: 0,
      hints: getHintsForModule(null),
      teachFirstData: null,
      attemptQuality: null,
      socraticNudge:
        'What is the core principle, mechanism, or first step behind this? Explain your reasoning before unlocking.',
      flawDraft,
      flawLoadedForCustom: persisted.mode === 'flaw',
      solutionSteps: [
        'Offline mode: no NVIDIA_API_KEY configured in .env, so a full live solution cannot be generated for custom questions.',
        'Add NVIDIA_API_KEY in .env to unlock full dynamic solutions, Socratic follow-ups, and custom Spot-the-Flaw rounds.',
      ],
      finalAnswer: 'Your reasoning attempt was verified.',
      variation: {
        question:
          'Now Alone (hints off): In one sentence, state the key assumption or edge case that would change the outcome of your question.',
        acceptedKeywords: [],
        answer: 'Any concrete boundary condition or assumption.',
        explanation: 'Transfer verified: identifying boundary conditions prevents blind rule use.',
      },
      variationDone: false,
      messages: [{ role: 'coach', text: openingPrompt }],
    });
  };

  const handleTeachFirst = async (userMessage = null) => {
    if (!activeSession || activeSession.unlocked) return;
    addTelemetry('Teach-First mini-lesson requested', 'info');

    let teachData = null;
    let customHints = activeSession.hints;

    if (activeSession.sampleId) {
      const mod = PRACTICE_MODULES.find((m) => m.id === activeSession.sampleId);
      teachData = getTeachFirstForModule(mod);
    } else {
      setIsSending(true);
      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'teach_first',
            question: activeSession.question,
            pdfContext: activeSession.pdfContext || '',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setApiStatus('live');
          if (Array.isArray(data.lesson) && data.workedExample) {
            teachData = {
              lesson: data.lesson.slice(0, 3),
              workedExample: data.workedExample,
              prompt: data.prompt || 'Now share your first step for your problem.',
            };
            if (Array.isArray(data.hints) && data.hints.length > 0) {
              customHints = data.hints;
            }
          }
        } else {
          setApiStatus('fallback');
        }
      } catch {
        setApiStatus('fallback');
      } finally {
        setIsSending(false);
      }
      if (!teachData) {
        teachData = getTeachFirstForModule(null);
      }
    }

    setActiveSession((prev) => ({
      ...prev,
      teachFirstData: teachData,
      hints: customHints,
      messages: [
        ...prev.messages,
        ...(userMessage ? [{ role: 'user', text: userMessage }] : []),
        {
          role: 'coach',
          text: "No penalty—here's a 3-line primer and a worked example with different numbers. Once you've read it, try your first step below.",
        },
      ],
    }));
  };

  const unlockActiveSession = async (attemptText, attemptQuality, stepScoreDelta = 5) => {
    let solutionSteps = activeSession.solutionSteps;
    let finalAnswer = activeSession.finalAnswer;
    let variation = activeSession.variation;

    if (!activeSession.sampleId) {
      setIsSending(true);
      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'unlock_solution',
            question: activeSession.question,
            attempt: attemptText,
            pdfContext: activeSession.pdfContext || '',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setApiStatus('live');
          if (Array.isArray(data.solution_steps) && data.solution_steps.length > 0) {
            solutionSteps = data.solution_steps;
            finalAnswer = data.final_answer || finalAnswer;
            if (data.variation_question) {
              variation = {
                question: data.variation_question,
                acceptedKeywords: data.variation_hint_keywords || [],
                answer: data.variation_answer || '',
                explanation: 'Transfer verified on unassisted variation.',
              };
            }
          }
        } else {
          setApiStatus('fallback');
        }
      } catch {
        setApiStatus('fallback');
      } finally {
        setIsSending(false);
      }
    }

    // Score economy: +5 attempt + +5 unlock (total +10 on 1-step unlock, or +5 on step 2 unlock)
    const totalDelta = stepScoreDelta + 5;
    updateScore(totalDelta, 'Solution unlocked');
    addTelemetry(`Proof-of-Thought unlocked (+${totalDelta})`, 'info');
    recordSubjectStat(activeSession.subject, 'unlocked');

    const conf = activeSession.confidence;
    const accurateCalibration =
      conf === null
        ? true
        : (conf >= 3 && attemptQuality === 'strong') || (conf <= 3 && attemptQuality !== 'strong');

    setPersisted((prev) => ({
      ...prev,
      streak: computeNextStreak(prev.streak),
      sessionStats: {
        ...prev.sessionStats,
        gatesCompleted: prev.sessionStats.gatesCompleted + 1,
        conceptsPracticed: Array.from(
          new Set([...prev.sessionStats.conceptsPracticed, ...(activeSession.concepts || [])])
        ),
        calibrationHistory:
          conf !== null
            ? [
                ...prev.sessionStats.calibrationHistory,
                {
                  confidence: conf,
                  accurate: accurateCalibration,
                  topic: activeSession.subject,
                  ts: Date.now(),
                },
              ]
            : prev.sessionStats.calibrationHistory,
      },
    }));

    setActiveSession((prev) => ({
      ...prev,
      unlocked: true,
      attemptQuality,
      solutionSteps,
      finalAnswer,
      variation,
      messages: [
        ...prev.messages,
        { role: 'user', text: attemptText },
        {
          role: 'coach',
          text: "Reasoning verified — I've unlocked the full solution and a Now Alone variation below.",
        },
      ],
    }));
  };

  const handleSubmitAttempt = async (attemptText) => {
    if (!activeSession || activeSession.unlocked) return;

    // Require explicit confidence tap (1-5) before submitting when enabled
    if (confidenceCheckEnabled && activeSession.confidence === null) {
      setConfidenceError('Tap your confidence rating (1–5) above before submitting.');
      triggerShake();
      return;
    }
    setConfidenceError('');

    // Distinguish "I never studied this" (Teach-First, no penalty) from "idk just tell me" (filler)
    if (isTeachRequest(attemptText)) {
      await handleTeachFirst(attemptText);
      return;
    }

    const now = Date.now();
    const paste = pasteInfoRef.current;
    const draftingMs = typingStartRef.current ? now - typingStartRef.current : 0;
    const signals = detectShortcutSignals({
      text: attemptText,
      pasteLength: paste.length,
      pasteDurationMs: paste.durationMs,
      draftingTimeMs: draftingMs,
    });

    let nextFriction = activeSession.frictionLevel;
    signals.forEach((s) => {
      nextFriction += s.frictionDelta;
      addTelemetry(s.label, s.frictionDelta > 0 ? 'warn' : 'info');
    });

    let evalResult = evaluateAttemptLocal(attemptText, nextFriction);
    let readyToUnlockFromApi = evalResult.quality === 'strong';
    let apiFollowUp = null;

    if (!activeSession.sampleId && evalResult.genuine) {
      setIsSending(true);
      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: activeSession.stepCount > 0 ? 'socratic_step' : 'classify_and_evaluate',
            question: activeSession.question,
            attempt: attemptText,
            history: activeSession.messages.slice(-4),
            mode: activeSession.mode,
            frictionLevel: nextFriction,
            pdfContext: activeSession.pdfContext || '',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setApiStatus('live');
          if (typeof data.attempt_genuine === 'boolean') {
            evalResult = {
              genuine: data.attempt_genuine,
              quality: data.attempt_quality || evalResult.quality,
              concreteElements: evalResult.concreteElements,
              scoreDelta: data.attempt_genuine ? 5 : -5,
              nudge: data.nudge || evalResult.nudge,
            };
          }
          if (typeof data.ready_to_unlock === 'boolean') {
            readyToUnlockFromApi = data.ready_to_unlock;
          }
          apiFollowUp = data.message || data.nudge || null;
        } else {
          setApiStatus('fallback');
        }
      } catch {
        setApiStatus('fallback');
      } finally {
        setIsSending(false);
      }
    }

    if (!evalResult.genuine) {
      triggerShake();
      updateScore(-5, 'Filler rejected');
      addTelemetry('Filler/low-effort attempt rejected (-5)', 'warn');

      if (activeSession.confidence !== null) {
        setPersisted((prev) => ({
          ...prev,
          sessionStats: {
            ...prev.sessionStats,
            calibrationHistory: [
              ...prev.sessionStats.calibrationHistory,
              {
                confidence: activeSession.confidence,
                accurate: activeSession.confidence <= 2,
                topic: activeSession.subject,
                ts: Date.now(),
              },
            ],
          },
        }));
      }

      const nextFailed = (activeSession.failedAttempts || 0) + 1;
      const escalatedHint = nextFailed >= 2 ? Math.min(3, (activeSession.hintLevel || 0) + 1) : activeSession.hintLevel;

      // Log rejected filler attempt to Mistake Journal & persist
      logMistake({
        subject: activeSession.subject,
        question: activeSession.question,
        flawType: 'Filler / shortcut attempt',
        wrongReasoning: attemptText,
        correctReasoning: activeSession.finalAnswer || activeSession.socraticNudge,
        sessionRef: activeSession,
      });

      setActiveSession((prev) => ({
        ...prev,
        frictionLevel: nextFriction,
        failedAttempts: nextFailed,
        hintLevel: escalatedHint,
        messages: [
          ...prev.messages,
          { role: 'user', text: attemptText },
          {
            role: 'coach',
            text:
              nextFailed >= 2
                ? `${evalResult.nudge} (Hint ${escalatedHint} unlocked below, or click "Teach me first" if you're new to this topic.)`
                : evalResult.nudge,
            isWarning: true,
          },
        ],
      }));
      return;
    }

    // Genuine attempt!
    const nextStep = activeSession.stepCount + 1;
    const shouldUnlockInOneStep =
      evalResult.quality === 'strong' ||
      readyToUnlockFromApi ||
      nextStep >= 2 ||
      activeSession.hintLevel >= 3;

    if (!shouldUnlockInOneStep && (nextFriction > 1 || evalResult.quality === 'weak')) {
      updateScore(5, 'Step 1 accepted');
      addTelemetry('Step 1 accepted (+5) — follow-up for missing piece', 'info');
      setActiveSession((prev) => ({
        ...prev,
        frictionLevel: nextFriction,
        stepCount: nextStep,
        attemptQuality: evalResult.quality,
        messages: [
          ...prev.messages,
          { role: 'user', text: attemptText },
          {
            role: 'coach',
            text:
              apiFollowUp ||
              'Good start. What specific value, formula, or conclusion completes the remaining step?',
          },
        ],
      }));
      return;
    }

    // Unlock now! (If step 1 already awarded +5, pass 0 so unlock adds +5 = +10 total)
    await unlockActiveSession(attemptText, evalResult.quality, activeSession.stepCount >= 1 ? 0 : 5);
  };

  const handleSpotFlawSubmit = ({ caught, correctionText, flawDraft }) => {
    const revisingId = activeSession?.revisingEntryId;

    if (caught) {
      updateScore(10, 'Flaw caught');
      addTelemetry(`Spot-the-Flaw caught: ${flawDraft.flawType} (+10)`, 'info');
      recordSubjectStat(activeSession.subject, 'flawsCaught');
      recordSubjectStat(activeSession.subject, 'unlocked');
      setPersisted((prev) => ({
        ...prev,
        streak: computeNextStreak(prev.streak),
        mistakeJournal: revisingId
          ? prev.mistakeJournal.map((m) => {
              if (m.id !== revisingId) return m;
              const nextInterval = getNextSpacedInterval(m.intervalDays || 1);
              return {
                ...m,
                resolved: true,
                intervalDays: nextInterval,
                nextDueAt: Date.now() + nextInterval * 86400000,
              };
            })
          : prev.mistakeJournal,
        sessionStats: {
          ...prev.sessionStats,
          flawsCaught: prev.sessionStats.flawsCaught + 1,
          gatesCompleted: prev.sessionStats.gatesCompleted + 1,
          selfCorrections: prev.sessionStats.selfCorrections + 1,
        },
      }));
    } else {
      updateScore(-5, 'Missed flaw');
      addTelemetry(`Missed flaw (${flawDraft.flawType}) → saved to Journal`, 'warn');
      if (!revisingId) {
        logMistake({
          subject: activeSession.subject,
          question: activeSession.question,
          flawType: flawDraft.flawType,
          wrongReasoning: correctionText,
          correctReasoning: flawDraft.correction,
          sessionRef: activeSession,
        });
      }
      setPersisted((prev) => ({
        ...prev,
        streak: computeNextStreak(prev.streak),
        sessionStats: {
          ...prev.sessionStats,
          gatesCompleted: prev.sessionStats.gatesCompleted + 1,
        },
      }));
    }

    setActiveSession((prev) => ({
      ...prev,
      unlocked: true,
      attemptQuality: caught ? 'strong' : 'solid',
    }));
  };

  const handlePassVariation = (passed) => {
    const revisingId = activeSession?.revisingEntryId;

    if (passed) {
      updateScore(10, 'Transfer verified');
      addTelemetry('Unassisted variation passed (+10)', 'info');
      setPersisted((prev) => ({
        ...prev,
        mistakeJournal: revisingId
          ? prev.mistakeJournal.map((m) => {
              if (m.id !== revisingId) return m;
              const nextInterval = getNextSpacedInterval(m.intervalDays || 1);
              return {
                ...m,
                resolved: true,
                intervalDays: nextInterval,
                nextDueAt: Date.now() + nextInterval * 86400000,
              };
            })
          : prev.mistakeJournal,
        sessionStats: {
          ...prev.sessionStats,
          variationsPassed: prev.sessionStats.variationsPassed + 1,
        },
      }));
    } else {
      addTelemetry('Variation missed → saved to Mistake Journal', 'warn');
      if (activeSession && !revisingId) {
        logMistake({
          subject: activeSession.subject,
          question: activeSession.question,
          flawType: 'Transfer variation gap',
          wrongReasoning: 'Missed unassisted variation',
          correctReasoning: activeSession.variation?.explanation || activeSession.finalAnswer,
          sessionRef: activeSession,
        });
      }
    }
    setActiveSession((prev) => ({ ...prev, variationDone: true }));
  };

  const handleReviseMistake = (entry) => {
    setNav('journal');
    setMobileRailOpen(false);
    setConfidenceError('');
    resetComposerTelemetry();
    setActiveSession({
      sampleId: null,
      revisingEntryId: entry.id,
      subject: `${entry.subject} (Revision)`,
      question: entry.question,
      concepts: [entry.flawType],
      mode: 'flaw',
      gated: true,
      unlocked: false,
      confidence: null,
      frictionLevel: 1,
      stepCount: 0,
      failedAttempts: 0,
      hintLevel: 0,
      hints: getHintsForModule(null),
      teachFirstData: null,
      flawDraft: entry.flawDraft || {
        steps: [
          '1. Read the problem statement carefully.',
          '2. Skip the core check or guess without reasoning.',
          '3. Jump straight to a conclusion.',
        ],
        flawStep: 1,
        flawType: entry.flawType,
        correction: entry.correctReasoning,
      },
      flawLoadedForCustom: true,
      solutionSteps: entry.solutionSteps || [entry.correctReasoning],
      finalAnswer: entry.finalAnswer || '',
      variation: entry.variation || null,
      variationDone: false,
      messages: [
        {
          role: 'coach',
          text: `Replaying from Mistake Journal (${entry.flawType}): tap the flawed step below.`,
        },
      ],
    });
  };

  const handleComposerSubmit = (e) => {
    e.preventDefault();
    const text = composerText.trim();
    if (!text || isSending) return;

    // Don't clear composer if confidence check blocks submission
    if (activeSession && !activeSession.unlocked && confidenceCheckEnabled && activeSession.confidence === null) {
      setConfidenceError('Tap your confidence rating (1–5) above before submitting.');
      triggerShake();
      return;
    }

    setComposerText('');
    if (!activeSession || activeSession.unlocked) {
      startCustomQuestion(text);
    } else {
      handleSubmitAttempt(text);
    }
    resetComposerTelemetry();
  };

  const liveMeter =
    activeSession && !activeSession.unlocked && composerText.trim().length > 0
      ? evaluateAttemptLocal(composerText, activeSession.frictionLevel)
      : null;

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'practice', label: 'Practice', icon: Dumbbell },
    { id: 'journal', label: 'Mistake Journal', icon: BookOpen, badge: persisted.mistakeJournal.length },
    { id: 'rank', label: 'My Rank', icon: Award },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const showActiveSession = Boolean(
    !examMode && activeSession && (nav === 'home' || nav === 'practice' || nav === 'journal')
  );
  const hideBottomComposerForFlaw =
    examMode ||
    (showActiveSession && activeSession?.gated && activeSession?.mode === 'flaw' && !activeSession?.unlocked);

  return (
    <div className="h-dvh w-full overflow-hidden bg-[#FAF7F2] text-[#1A1A18] flex flex-col lg:flex-row">
      {/* Mobile Header Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E7E2D8] bg-[#FAF7F2]/95 backdrop-blur-xs px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E2D8] bg-white text-[#1A1A18]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <MindForgeLogo />
            <span className="text-base font-bold tracking-tight">MindForge</span>
          </div>
        </div>

        <button
          type="button"
          data-testid="mobile-score-pill"
          onClick={() => setMobileRailOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#E7E2D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1A18] shadow-2xs min-h-[40px]"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#0F766E]" />
          <span>{persisted.score}</span>
          <span className="text-[#57534E]">· {rank.name}</span>
        </button>
      </header>

      {/* Left Slim Nav (Desktop + Mobile Drawer) */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[230px] shrink-0 border-r border-[#E7E2D8] bg-white px-3.5 py-5 flex flex-col justify-between overflow-y-auto transition-transform lg:static lg:translate-x-0 lg:w-[220px] lg:h-full ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-2 mb-6">
            <div className="flex items-center gap-2.5">
              <MindForgeLogo />
              <div>
                <div className="text-base font-bold leading-none tracking-tight">MindForge</div>
                <div className="text-[11px] text-[#57534E] mt-0.5">Forged by friction</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#57534E]"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = nav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNav(item.id);
                    setActiveSession(null); // Home/Practice/Journal nav always returns to that view's landing
                    setExamMode(false);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors min-h-[42px] ${
                    active
                      ? 'bg-[#0F766E]/10 text-[#0F766E]'
                      : 'text-[#57534E] hover:bg-[#FAF7F2] hover:text-[#1A1A18]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="rounded-full bg-[#D97706]/15 px-2 py-0.5 text-[11px] font-semibold text-[#D97706]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="text-[11px] text-[#57534E] px-2">Local-first · No sign-up</div>
      </aside>

      {/* Center Chat / Workspace Column */}
      <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[760px] px-4 sm:px-6 pt-5 pb-4 flex flex-col min-h-full">
            {examMode && (
              <div className="py-2">
                <ExamModeView
                  onCompleteExam={handleCompleteExam}
                  onExit={() => setExamMode(false)}
                />
              </div>
            )}

            {nav === 'home' && !activeSession && !examMode && (
              <div className="flex-1 flex flex-col justify-center py-2">
                {dueRevisions.length > 0 && (
                  <div
                    data-testid="due-revisions-banner"
                    className="mb-4 rounded-2xl border border-[#D97706]/35 bg-[#D97706]/8 px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-[#1A1A18]">
                      {dueRevisions.length}{' '}
                      {dueRevisions.length === 1 ? 'revision due today' : 'revisions due today'}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setNav('journal');
                          setActiveSession(null);
                        }}
                        className="text-xs font-medium text-[#0F766E] hover:underline"
                      >
                        View Journal
                      </button>
                      <button
                        type="button"
                        data-testid="revise-due-btn"
                        onClick={() => handleReviseMistake(dueRevisions[0])}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Revise next
                      </button>
                    </div>
                  </div>
                )}
                <div className="text-center max-w-xl mx-auto mb-6">
                  <h1 className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#1A1A18] leading-tight">
                    {strings.welcomeHeading}
                  </h1>
                  <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                    {strings.welcomeSub}
                  </p>
                </div>

                {/* 3 Sample Problem Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-4 sm:mb-5">
                  {SAMPLE_PROBLEMS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      data-testid={`sample-card-${sample.id}`}
                      onClick={() => startSample(sample, null, 'home')}
                      className="group text-left rounded-2xl border border-[#E7E2D8] bg-white px-3.5 py-2.5 sm:p-4 shadow-2xs hover:border-[#0F766E] transition-all flex flex-row sm:flex-col items-center sm:items-stretch justify-between gap-3 sm:gap-0 sm:min-h-[108px]"
                    >
                      <div className="flex items-center gap-3 sm:gap-0 sm:justify-between min-w-0">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FAF7F2] border border-[#E7E2D8] text-[11px] font-bold text-[#0F766E]">
                          {sample.badge}
                        </span>
                        <div className="sm:hidden min-w-0">
                          <div className="text-sm font-semibold text-[#1A1A18] truncate">
                            {sample.title}
                          </div>
                          <div className="text-xs text-[#57534E] truncate">{sample.subtitle}</div>
                        </div>
                        <ArrowUpRight className="hidden sm:block h-4 w-4 text-[#57534E] group-hover:text-[#0F766E] transition-colors" />
                      </div>
                      <ArrowUpRight className="sm:hidden h-4 w-4 shrink-0 text-[#57534E] group-hover:text-[#0F766E] transition-colors" />
                      <div className="hidden sm:block mt-3">
                        <div className="text-sm font-semibold text-[#1A1A18]">{sample.title}</div>
                        <div className="text-xs text-[#57534E] mt-0.5">{sample.subtitle}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Pill Chips */}
                <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                  <button
                    type="button"
                    onClick={() => setPersisted((p) => ({ ...p, mode: 'socratic' }))}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors min-h-[36px] ${
                      persisted.mode === 'socratic'
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-white text-[#57534E] border-[#E7E2D8] hover:border-[#0F766E]'
                    }`}
                  >
                    Socratic Coach
                  </button>
                  <button
                    type="button"
                    onClick={() => setPersisted((p) => ({ ...p, mode: 'flaw' }))}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors min-h-[36px] ${
                      persisted.mode === 'flaw'
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-white text-[#57534E] border-[#E7E2D8] hover:border-[#0F766E]'
                    }`}
                  >
                    Spot-the-Flaw
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfidenceCheckEnabled((v) => !v)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors min-h-[36px] ${
                      confidenceCheckEnabled
                        ? 'bg-[#D97706]/12 text-[#B45309] border-[#D97706]/40'
                        : 'bg-white text-[#57534E] border-[#E7E2D8] hover:border-[#D97706]'
                    }`}
                  >
                    Confidence check: {confidenceCheckEnabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    data-testid="try-sample-pdf-btn"
                    onClick={handleLoadSamplePdf}
                    className="rounded-full px-3.5 py-1.5 text-xs font-medium border border-[#E7E2D8] bg-white text-[#1A1A18] hover:border-[#0F766E] transition-colors min-h-[36px]"
                  >
                    Try sample PDF
                  </button>
                  <button
                    type="button"
                    data-testid="exam-mode-btn"
                    onClick={() => {
                      setActiveSession(null);
                      setExamMode(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border border-[#E7E2D8] bg-white text-[#1A1A18] hover:border-[#D97706] transition-colors min-h-[36px]"
                  >
                    <Timer className="h-3.5 w-3.5 text-[#D97706]" />
                    Exam Mode
                  </button>
                </div>

                {/* PDF Progress / Error / Preview */}
                {pdfProgress && (
                  <div
                    data-testid="pdf-progress"
                    className="mb-4 rounded-2xl border border-[#0F766E]/30 bg-white px-4 py-3 text-xs font-medium text-[#0F766E]"
                  >
                    Extracting PDF text: page {pdfProgress.page} of {pdfProgress.total}...
                  </div>
                )}

                {pdfError && (
                  <div
                    data-testid="pdf-error"
                    className="mb-4 rounded-2xl border border-[#D97706]/40 bg-[#D97706]/10 px-4 py-3 text-xs text-[#1A1A18] flex items-center justify-between gap-2"
                  >
                    <span>{pdfError}</span>
                    <button
                      type="button"
                      onClick={() => setPdfError('')}
                      className="text-[#57534E] hover:text-[#1A1A18] shrink-0"
                      aria-label="Dismiss PDF error"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {pdfDoc && (
                  <div className="mb-4">
                    <PdfPreviewCard
                      pdfDoc={pdfDoc}
                      onRemove={detachPdf}
                      onAskAboutPdf={() => composerInputRef.current?.focus()}
                      onForgePassage={(passage) =>
                        startCustomQuestion(`Explain and verify this from ${pdfDoc.fileName}: "${passage}"`, passage)
                      }
                    />
                  </div>
                )}

                <ProofOfThoughtCard
                  unlocked={false}
                  shake={false}
                  frictionLevel={1}
                  titleLocked={strings.lockedTitle}
                  subLocked={strings.lockedSub}
                  isPreview
                />
              </div>
            )}

            {showActiveSession && (
              <div className="flex-1 flex flex-col gap-4 pb-4">
                {/* Active Session Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E7E2D8]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#0F766E]/10 px-3 py-1 text-xs font-semibold text-[#0F766E]">
                      {activeSession.subject}
                    </span>
                    <span className="rounded-full bg-white border border-[#E7E2D8] px-2.5 py-1 text-[11px] text-[#57534E]">
                      {apiStatus === 'live' ? 'NVIDIA NIM Live' : 'Offline Fallback Ready'}
                    </span>
                    {(pdfDoc || activeSession.pdfContext) && (
                      <span
                        data-testid="active-pdf-chip"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] border border-[#0F766E]/30 px-2.5 py-1 text-[11px] font-medium text-[#0F766E] max-w-[200px]"
                      >
                        <span className="truncate">PDF: {pdfDoc?.fileName || 'Context'}</span>
                        <button
                          type="button"
                          data-testid="active-pdf-detach-btn"
                          onClick={detachPdf}
                          aria-label="Detach PDF context"
                          className="text-[#57534E] hover:text-[#1A1A18] shrink-0"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {activeSession.gated && !activeSession.unlocked && (
                      <div className="inline-flex rounded-full border border-[#E7E2D8] bg-white p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setActiveSession((p) => ({ ...p, mode: 'socratic' }))}
                          className={`rounded-full px-2.5 py-1 font-medium ${
                            activeSession.mode === 'socratic'
                              ? 'bg-[#0F766E] text-white'
                              : 'text-[#57534E]'
                          }`}
                        >
                          Socratic
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setActiveSession((p) => ({ ...p, mode: 'flaw' }));
                            if (!activeSession.sampleId && !activeSession.flawLoadedForCustom) {
                              setIsSending(true);
                              try {
                                const res = await fetch('/api/tutor', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    action: 'flaw_generate',
                                    question: activeSession.question,
                                  }),
                                });
                                if (res.ok) {
                                  const data = await res.json();
                                  if (Array.isArray(data.steps)) {
                                    setApiStatus('live');
                                    setActiveSession((p) =>
                                      p ? { ...p, flawDraft: data, flawLoadedForCustom: true } : p
                                    );
                                  }
                                }
                              } catch {
                                // keep fallback
                              } finally {
                                setIsSending(false);
                              }
                            }
                          }}
                          className={`rounded-full px-2.5 py-1 font-medium ${
                            activeSession.mode === 'flaw'
                              ? 'bg-[#0F766E] text-white'
                              : 'text-[#57534E]'
                          }`}
                        >
                          Spot-the-Flaw
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveSession(null)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E7E2D8] bg-white px-3 py-1 text-xs font-medium text-[#57534E] hover:text-[#1A1A18]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      New
                    </button>
                  </div>
                </div>

                {/* User Question */}
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 shadow-2xs">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E] mb-1">
                    Problem
                  </div>
                  <p className="text-sm sm:text-base font-medium text-[#1A1A18] leading-relaxed">
                    <InlineText text={activeSession.question} />
                  </p>
                </div>

                {/* Conversation Thread */}
                {activeSession.messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#0F766E] text-white'
                          : msg.isWarning
                          ? 'bg-[#D97706]/10 border border-[#D97706]/30 text-[#1A1A18]'
                          : 'bg-white border border-[#E7E2D8] text-[#1A1A18]'
                      }`}
                    >
                      <InlineText text={msg.text} dark={msg.role === 'user'} />
                    </div>
                  </div>
                ))}

                {/* Teach-First Mini Lesson Card */}
                {activeSession.teachFirstData && (
                  <div
                    data-testid="teach-first-card"
                    className="rounded-2xl border border-[#0F766E]/30 bg-white p-4 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                      <GraduationCap className="h-4 w-4" />
                      <span>Teach-First Mini Lesson</span>
                    </div>
                    <ul className="space-y-1.5 text-sm text-[#1A1A18]">
                      {activeSession.teachFirstData.lesson.map((line, idx) => (
                        <li key={idx} className="leading-relaxed">
                          <InlineText text={line} />
                        </li>
                      ))}
                    </ul>
                    <div className="rounded-xl bg-[#FAF7F2] border border-[#E7E2D8] p-3 text-xs text-[#1A1A18]">
                      <InlineText text={activeSession.teachFirstData.workedExample} />
                    </div>
                    <p className="text-xs font-medium text-[#0F766E]">
                      <InlineText text={activeSession.teachFirstData.prompt} />
                    </p>
                  </div>
                )}

                {/* Escalating Hint Ladder */}
                {activeSession.hintLevel > 0 && !activeSession.unlocked && (
                  <div
                    data-testid="hint-ladder-card"
                    className="rounded-2xl border border-[#D97706]/30 bg-[#D97706]/5 p-4 space-y-2"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>Hint Ladder (Level {activeSession.hintLevel}/3)</span>
                    </div>
                    {activeSession.hints.slice(0, activeSession.hintLevel).map((hint, idx) => (
                      <div key={idx} className="text-xs text-[#1A1A18] leading-relaxed">
                        <InlineText text={hint} />
                      </div>
                    ))}
                  </div>
                )}

                {/* Confidence Slider (1-5, no default) + Teach-First / Hint action */}
                {activeSession.gated && !activeSession.unlocked && (
                  <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-3">
                    {confidenceCheckEnabled && (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-[#1A1A18]">
                            Confidence Check: How sure are you?
                          </div>
                          <div className="text-[11px] text-[#57534E]">
                            Required before submitting (1 = guessing, 5 = certain)
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button
                              key={val}
                              type="button"
                              data-testid={`confidence-${val}`}
                              onClick={() => {
                                setConfidenceError('');
                                setActiveSession((p) => ({ ...p, confidence: val }));
                              }}
                              className={`h-9 w-9 rounded-xl text-xs font-semibold border transition-colors ${
                                activeSession.confidence === val
                                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                                  : 'bg-[#FAF7F2] text-[#1A1A18] border-[#E7E2D8] hover:border-[#0F766E]'
                              }`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {confidenceError && (
                      <div className="text-xs font-medium text-[#D97706]">{confidenceError}</div>
                    )}

                    {activeSession.mode === 'socratic' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F3EFE6]">
                        <button
                          type="button"
                          data-testid="teach-first-btn"
                          disabled={isSending}
                          onClick={() => handleTeachFirst()}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#0F766E]/30 bg-[#0F766E]/8 px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#0F766E]/15"
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          Teach me first
                        </button>
                        {activeSession.hintLevel < 3 && (
                          <button
                            type="button"
                            data-testid="need-hint-btn"
                            onClick={() => {
                              const nextHint = Math.min(3, (activeSession.hintLevel || 0) + 1);
                              updateScore(-2, 'Hint used');
                              addTelemetry(`Hint ${nextHint} used (-2)`, 'warn');
                              setActiveSession((p) => ({ ...p, hintLevel: nextHint }));
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1A1A18]"
                          >
                            <Lightbulb className="h-3.5 w-3.5 text-[#D97706]" />
                            Hint ({activeSession.hintLevel}/3 · -2 pts)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Spot-the-Flaw Interactive Card */}
                {activeSession.gated && activeSession.mode === 'flaw' && (
                  <SpotTheFlawCard
                    flawDraft={activeSession.flawDraft}
                    unlocked={activeSession.unlocked}
                    onSubmitFlaw={handleSpotFlawSubmit}
                  />
                )}

                {/* Proof-of-Thought Lock Card */}
                {activeSession.gated && (
                  <ProofOfThoughtCard
                    unlocked={activeSession.unlocked}
                    shake={lockShake}
                    frictionLevel={activeSession.frictionLevel}
                    titleLocked={strings.lockedTitle}
                    subLocked={strings.lockedSub}
                    solutionSteps={activeSession.solutionSteps}
                    finalAnswer={activeSession.finalAnswer}
                    confidence={activeSession.confidence}
                    attemptQuality={activeSession.attemptQuality}
                  />
                )}

                {/* Now Alone Variation Card */}
                {activeSession.unlocked && activeSession.variation && (
                  <VariationCard
                    variation={activeSession.variation}
                    onPassVariation={handlePassVariation}
                  />
                )}

                {/* Session Summary */}
                {activeSession.variationDone && activeSession.gated && (
                  <div className="rounded-2xl border border-[#0F766E]/25 bg-white p-5 shadow-xs">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                      <h4 className="text-sm font-semibold text-[#1A1A18]">Session Summary</h4>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center my-3">
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="text-base font-bold text-[#1A1A18]">
                          {persisted.sessionStats.gatesCompleted}
                        </div>
                        <div className="text-[11px] text-[#57534E]">Gates Unlocked</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="text-base font-bold text-[#0F766E]">
                          {persisted.sessionStats.flawsCaught}
                        </div>
                        <div className="text-[11px] text-[#57534E]">
                          {persisted.sessionStats.flawsCaught === 1 ? 'Flaw Caught' : 'Flaws Caught'}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="text-base font-bold text-[#1A1A18]">
                          {persisted.sessionStats.variationsPassed}
                        </div>
                        <div className="text-[11px] text-[#57534E]">Transfer Passed</div>
                      </div>
                    </div>

                    {topErrorPattern && (
                      <div className="mb-3 rounded-xl bg-[#D97706]/8 border border-[#D97706]/25 px-3.5 py-2.5 text-xs text-[#1A1A18]">
                        Your most common slip: <strong>{topErrorPattern.errorType}</strong> (
                        {topErrorPattern.count} times). {topErrorPattern.tip}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="session-share-btn"
                        onClick={handleOpenShareModal}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        Share PNG
                      </button>
                      <button
                        type="button"
                        data-testid="session-copy-btn"
                        onClick={handleCopySummary}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#1A1A18]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {shareCopied ? 'Copied!' : 'Copy Summary'}
                      </button>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            )}

            {/* Practice View */}
            {nav === 'practice' && !activeSession && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-[#1A1A18]">
                    Practice Modules ({PRACTICE_MODULES.length} Offline Ready)
                  </h2>
                  <p className="text-sm text-[#57534E] mt-0.5">
                    Pick any domain to run Socratic Coach or Spot-the-Flaw, or ask your own question on Home.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PRACTICE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPracticeCategory(cat)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                        practiceCategory === cat
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-white text-[#57534E] border-[#E7E2D8] hover:border-[#0F766E]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {PRACTICE_MODULES.filter(
                    (m) => practiceCategory === 'All' || m.category === practiceCategory
                  ).map((s) => (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-[#E7E2D8] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 px-2 items-center justify-center rounded-md bg-[#FAF7F2] border border-[#E7E2D8] text-[10px] font-bold text-[#0F766E]">
                            {s.badge}
                          </span>
                          <span className="text-sm font-semibold text-[#1A1A18]">{s.title}</span>
                          <span className="text-[11px] text-[#57534E]">· {s.category}</span>
                        </div>
                        <div className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                          <InlineText text={s.question} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startSample(s, 'socratic', 'practice')}
                          className="rounded-full bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D655E]"
                        >
                          Socratic
                        </button>
                        <button
                          type="button"
                          onClick={() => startSample(s, 'flaw', 'practice')}
                          className="rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#1A1A18] hover:border-[#0F766E]"
                        >
                          Spot-the-Flaw
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mistake Journal View */}
            {nav === 'journal' && !activeSession && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-[#1A1A18]">Mistake Journal</h2>
                  <p className="text-sm text-[#57534E]">
                    Rejected filler attempts, missed flaws, and struggled concepts auto-saved for 1-tap revision.
                  </p>
                </div>
                {persisted.mistakeJournal.length === 0 ? (
                  <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6 text-center text-sm text-[#57534E]">
                    No mistakes recorded yet. Rejected attempts, missed flaws, and variation gaps appear here.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {persisted.mistakeJournal.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm font-semibold text-[#1A1A18] truncate">
                              {entry.subject} · {entry.flawType}
                            </span>
                            {entry.resolved && (
                              <span
                                data-testid="journal-resolved-badge"
                                className="rounded-full bg-[#0F766E]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] shrink-0"
                              >
                                Resolved
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleReviseMistake(entry)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white shrink-0"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Revise
                          </button>
                        </div>
                        <p className="text-xs text-[#57534E]">
                          <InlineText text={entry.question} />
                        </p>
                        {entry.wrongReasoning && (
                          <div className="text-xs text-[#D97706]">
                            Logged attempt: <span className="italic">{entry.wrongReasoning}</span>
                          </div>
                        )}
                        <div className="rounded-xl bg-[#FAF7F2] p-2.5 text-xs text-[#1A1A18]">
                          <strong>Correct reasoning:</strong>{' '}
                          <InlineText text={entry.correctReasoning} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* My Rank View (with Streak, Error Pattern, Calibration History, Share) */}
            {nav === 'rank' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-[#1A1A18]">My Forge Rank & Calibration</h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="rank-share-btn"
                      onClick={handleOpenShareModal}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D655E]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share
                    </button>
                    <button
                      type="button"
                      data-testid="rank-copy-btn"
                      onClick={handleCopySummary}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1A1A18]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {shareCopied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                        Current Rank · 🔥 {persisted.streak?.count || 0} day streak
                      </div>
                      <div className="text-2xl font-bold text-[#1A1A18] mt-0.5">
                        {rank.name} ({persisted.score}/100)
                      </div>
                    </div>
                    <Sparkles className="h-6 w-6 text-[#0F766E]" />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { name: 'Raw Iron', range: '0–39' },
                      { name: 'Heating', range: '40–59' },
                      { name: 'Steel', range: '60–79' },
                      { name: 'Blade', range: '80–100' },
                    ].map((tier) => (
                      <div
                        key={tier.name}
                        className={`rounded-xl border p-3 ${
                          rank.name === tier.name
                            ? 'border-[#0F766E] bg-[#0F766E]/8'
                            : 'border-[#E7E2D8] bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#1A1A18]">{tier.name}</div>
                        <div className="text-[11px] text-[#57534E]">{tier.range}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Error Pattern Insight */}
                <div
                  data-testid="error-pattern-card"
                  className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-2"
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1A1A18]">
                    <Flame className="h-4 w-4 text-[#D97706]" />
                    <span>Error Pattern Insight</span>
                  </div>
                  {topErrorPattern ? (
                    <p className="text-xs text-[#1A1A18] leading-relaxed">
                      Your most common slip: <strong>{topErrorPattern.errorType}</strong> (
                      {topErrorPattern.count} times). {topErrorPattern.tip}
                    </p>
                  ) : (
                    <p className="text-xs text-[#57534E]">
                      Log 2+ entries of the same slip type in your Mistake Journal to surface your top pattern.
                    </p>
                  )}
                </div>

                {/* Calibration History */}
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1A1A18]">Confidence Calibration History</h3>
                    <span className="text-xs text-[#57534E]">
                      {persisted.sessionStats.calibrationHistory.length > 0
                        ? `${calibrationAccurateCount}/${persisted.sessionStats.calibrationHistory.length} well-calibrated · Avg ${(
                            persisted.sessionStats.calibrationHistory.reduce((s, c) => s + c.confidence, 0) /
                            persisted.sessionStats.calibrationHistory.length
                          ).toFixed(1)}/5`
                        : '0 checks'}
                    </span>
                  </div>
                  {persisted.sessionStats.calibrationHistory.length === 0 ? (
                    <p className="text-xs text-[#57534E]">
                      Rate your confidence (1–5) before submitting to track calibration accuracy here.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {[...persisted.sessionStats.calibrationHistory]
                        .reverse()
                        .map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-[#1A1A18]">{item.topic}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[#57534E]">Confidence {item.confidence}/5</span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-semibold ${
                                  item.accurate
                                    ? 'bg-[#0F766E]/10 text-[#0F766E]'
                                    : 'bg-[#D97706]/15 text-[#D97706]'
                                }`}
                              >
                                {item.accurate ? 'Calibrated' : 'Miscalibrated'}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Per-Subject Breakdown */}
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#1A1A18]">Per-Subject Breakdown</h3>
                  {Object.keys(persisted.sessionStats.subjectStats || {}).length === 0 ? (
                    <p className="text-xs text-[#57534E]">
                      Complete a Practice module or custom problem to see your subject breakdown.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {Object.entries(persisted.sessionStats.subjectStats).map(([subj, stats]) => (
                        <div
                          key={subj}
                          className="rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] p-3"
                        >
                          <div className="text-xs font-semibold text-[#1A1A18]">{subj}</div>
                          <div className="mt-1 text-[11px] text-[#57534E]">
                            {stats.unlocked || 0} unlocked · {stats.flawsCaught || 0}{' '}
                            {(stats.flawsCaught || 0) === 1 ? 'flaw' : 'flaws'} ·{' '}
                            {stats.mistakes || 0} logged
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Settings View (filled with Score Economy & Privacy controls) */}
            {nav === 'settings' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-[#1A1A18]">Settings</h2>
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-4">
                  <div>
                    <div className="text-sm font-semibold text-[#1A1A18] mb-2">Default Coach Mode</div>
                    <div className="flex gap-2">
                      {['socratic', 'flaw'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPersisted((p) => ({ ...p, mode: m }))}
                          className={`rounded-full px-4 py-2 text-xs font-semibold border ${
                            persisted.mode === m
                              ? 'bg-[#0F766E] text-white border-[#0F766E]'
                              : 'bg-[#FAF7F2] text-[#1A1A18] border-[#E7E2D8]'
                          }`}
                        >
                          {m === 'socratic' ? 'Socratic Coach' : 'Spot-the-Flaw'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#E7E2D8] pt-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#1A1A18]">Pre-Unlock Confidence Check</div>
                      <div className="text-xs text-[#57534E]">
                        Require explicit 1–5 confidence rating before submitting an attempt.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfidenceCheckEnabled((v) => !v)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                        confidenceCheckEnabled
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-[#FAF7F2] text-[#57534E] border-[#E7E2D8]'
                      }`}
                    >
                      {confidenceCheckEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <div className="border-t border-[#E7E2D8] pt-4">
                    <div className="text-sm font-semibold text-[#1A1A18] mb-2">
                      Score Economy & Forge Ranks
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="font-bold text-[#0F766E]">+5</div>
                        <div className="text-[#57534E]">Genuine attempt</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="font-bold text-[#0F766E]">+5</div>
                        <div className="text-[#57534E]">Gate unlock</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="font-bold text-[#0F766E]">+10</div>
                        <div className="text-[#57534E]">Variation pass</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="font-bold text-[#0F766E]">+10</div>
                        <div className="text-[#57534E]">Flaw caught</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="font-bold text-[#D97706]">-2</div>
                        <div className="text-[#57534E]">Hint used</div>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                        <div className="font-bold text-[#D97706]">-5</div>
                        <div className="text-[#57534E]">Filler / miss</div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#E7E2D8] pt-4 flex items-center justify-between gap-3">
                    <div className="text-xs text-[#57534E]">
                      All scores, telemetry, and Mistake Journal entries are stored locally in{' '}
                      <code className="font-mono bg-[#F3EFE6] px-1 rounded">localStorage</code>.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearState();
                        setPersisted(DEFAULT_STATE);
                        setActiveSession(null);
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-[#DC2626]/40 bg-[#DC2626]/5 px-4 py-2 text-xs font-semibold text-[#DC2626] shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Reset Local Progress
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Orbita-style Bottom Composer (hidden in active Spot-the-Flaw pre-unlock so only 1 input shows) */}
        {(nav === 'home' || showActiveSession) && !hideBottomComposerForFlaw && (
          <div className="shrink-0 z-20 bg-[#FAF7F2] border-t border-[#E7E2D8]/60 pt-2 pb-3 px-4 sm:px-6">
            <div className="mx-auto max-w-[760px]">
              {comingSoonToast && (
                <div className="mb-2 rounded-xl bg-[#18181B] text-white px-3.5 py-2 text-xs">
                  {comingSoonToast}
                </div>
              )}

              {activeSession && pdfProgress && (
                <div className="mb-2 rounded-xl border border-[#0F766E]/30 bg-white px-3.5 py-2 text-xs font-medium text-[#0F766E]">
                  Extracting PDF text: page {pdfProgress.page} of {pdfProgress.total}...
                </div>
              )}

              {activeSession && pdfError && (
                <div className="mb-2 rounded-xl border border-[#D97706]/40 bg-[#D97706]/10 px-3.5 py-2 text-xs text-[#1A1A18] flex items-center justify-between gap-2">
                  <span>{pdfError}</span>
                  <button
                    type="button"
                    onClick={() => setPdfError('')}
                    className="text-[#57534E] hover:text-[#1A1A18] shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <form
                onSubmit={handleComposerSubmit}
                className="rounded-2xl border border-[#E7E2D8] bg-white p-3 shadow-sm focus-within:border-[#0F766E] transition-colors"
              >
                {liveMeter && (
                  <div className="flex items-center justify-between gap-2 px-1 pb-2 text-[11px]">
                    <span className="text-[#57534E]">
                      Attempt quality:{' '}
                      <strong className={liveMeter.genuine ? 'text-[#0F766E]' : 'text-[#D97706]'}>
                        {liveMeter.genuine ? liveMeter.quality : 'needs concrete step'}
                      </strong>
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {liveMeter.concreteElements.map((el) => (
                        <span
                          key={el}
                          className="rounded-full bg-[#0F766E]/10 px-2 py-0.5 text-[10px] font-medium text-[#0F766E]"
                        >
                          {el}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <textarea
                  ref={composerInputRef}
                  rows={2}
                  value={composerText}
                  onPaste={(e) => {
                    const pasted = e.clipboardData?.getData('text') || '';
                    const elapsed = typingStartRef.current
                      ? Date.now() - typingStartRef.current
                      : 500;
                    pasteInfoRef.current = {
                      length: pasted.length,
                      durationMs: elapsed,
                    };
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!typingStartRef.current && val.trim().length > 0) {
                      typingStartRef.current = Date.now();
                    } else if (val.trim().length === 0) {
                      typingStartRef.current = null;
                    }
                    setComposerText(val);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleComposerSubmit(e);
                    }
                  }}
                  placeholder={
                    activeSession && !activeSession.unlocked
                      ? strings.composerPlaceholder
                      : pdfDoc
                      ? `Ask about ${pdfDoc.fileName}...`
                      : strings.questionPlaceholder
                  }
                  className="w-full resize-none bg-transparent px-1 py-1 text-sm text-[#1A1A18] placeholder:text-[#57534E] focus:outline-none"
                />

                <div className="mt-2 flex items-center justify-between gap-2 pt-2 border-t border-[#F3EFE6]">
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      data-testid="pdf-file-input"
                      onChange={handlePdfFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      data-testid="composer-attach-btn"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1A1A18] min-h-[36px]"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      <span>{pdfDoc ? 'Replace PDF' : 'Attach'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => showComingSoon('Voice')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1A1A18] min-h-[36px]"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Voice</span>
                    </button>
                    <span className="hidden sm:inline text-[11px] text-[#57534E] pl-1">
                      PDF only · max 10 MB
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={!composerText.trim() || isSending}
                    data-testid="composer-send"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40 hover:bg-[#0D655E] transition-colors min-h-[36px]"
                  >
                    <span>{isSending ? 'Checking...' : 'Send'}</span>
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Desktop Right Rail */}
      <aside className="hidden lg:block w-[300px] shrink-0 h-full overflow-y-auto border-l border-[#E7E2D8] bg-[#FAF7F2] p-4">
        <RightRail
          score={persisted.score}
          streakCount={persisted.streak?.count || 0}
          scoreDeltaToast={scoreDeltaToast}
          telemetryLog={persisted.telemetryLog}
          mistakeJournal={persisted.mistakeJournal}
          sessionStats={persisted.sessionStats}
          onReviseMistake={handleReviseMistake}
          onOpenJournal={() => {
            setNav('journal');
            setActiveSession(null);
          }}
        />
      </aside>

      {/* Mobile Right-Rail Drawer */}
      {mobileRailOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileRailOpen(false)}
        />
      )}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-[300px] max-w-[88vw] bg-[#FAF7F2] border-l border-[#E7E2D8] p-4 overflow-y-auto transition-transform lg:hidden ${
          mobileRailOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-bold text-[#1A1A18]">Progress & Telemetry</span>
          <button
            type="button"
            onClick={() => setMobileRailOpen(false)}
            className="p-1.5 rounded-lg bg-white border border-[#E7E2D8]"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <RightRail
          score={persisted.score}
          streakCount={persisted.streak?.count || 0}
          scoreDeltaToast={scoreDeltaToast}
          telemetryLog={persisted.telemetryLog}
          mistakeJournal={persisted.mistakeJournal}
          sessionStats={persisted.sessionStats}
          onReviseMistake={handleReviseMistake}
          onOpenJournal={() => {
            setNav('journal');
            setActiveSession(null);
            setMobileRailOpen(false);
          }}
        />
      </div>
      {/* Share Card Preview Modal */}
      {sharePreviewUrl && (
        <div
          data-testid="share-preview-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSharePreviewUrl('')}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-3 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1A1A18]">Shareable Session Card</h3>
              <button
                type="button"
                data-testid="share-modal-close"
                onClick={() => setSharePreviewUrl('')}
                className="p-1 rounded-lg text-[#57534E] hover:text-[#1A1A18]"
                aria-label="Close share preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={sharePreviewUrl}
              alt="MindForge Session Card"
              className="w-full rounded-xl border border-[#E7E2D8]"
            />
            {shareDownloadedToast && (
              <div
                data-testid="share-download-toast"
                className="rounded-xl bg-[#0F766E]/10 px-3 py-2 text-xs font-semibold text-[#0F766E]"
              >
                Session card downloaded (mindforge-session-card.png)!
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSharePreviewUrl('')}
                className="rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1A1A18]"
              >
                Close
              </button>
              <button
                type="button"
                data-testid="share-modal-download"
                onClick={handleConfirmShareDownload}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D655E]"
              >
                <Share2 className="h-3.5 w-3.5" />
                Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
