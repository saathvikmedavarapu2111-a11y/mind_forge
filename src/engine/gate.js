export function getForgeRank(score) {
  if (score >= 80) {
    return { name: 'Blade', min: 80, max: 100, next: null, progress: 100 };
  }
  if (score >= 60) {
    return {
      name: 'Steel',
      min: 60,
      max: 79,
      next: { name: 'Blade', target: 80 },
      progress: Math.round(((score - 60) / 20) * 100),
    };
  }
  if (score >= 40) {
    return {
      name: 'Heating',
      min: 40,
      max: 59,
      next: { name: 'Steel', target: 60 },
      progress: Math.round(((score - 40) / 20) * 100),
    };
  }
  return {
    name: 'Raw Iron',
    min: 0,
    max: 39,
    next: { name: 'Heating', target: 40 },
    progress: Math.round((score / 40) * 100),
  };
}

const LOGISTICAL_PATTERNS = [
  /^(hi|hello|hey)\b/i,
  /how does mindforge work/i,
  /what can you do/i,
  /who are you/i,
  /^help$/i,
];

export function classifyQuestionLocal(question) {
  const trimmed = (question || '').trim();
  if (LOGISTICAL_PATTERNS.some((rx) => rx.test(trimmed)) && trimmed.length < 70) {
    return {
      gated: false,
      directAnswer:
        'MindForge is a metacognitive coach: I lock full solutions behind your own reasoning attempt, guide you with Socratic questions or Spot-the-Flaw rounds, calibrate your confidence (1–5), and verify transfer with an unassisted variation.',
    };
  }
  return { gated: true, directAnswer: '' };
}

export function isTeachRequest(rawAttempt) {
  const attempt = (rawAttempt || '').trim();
  return /\b(never\s+studied|don'?t\s+know\s+(this|the)\s+topic|new\s+to\s+this|teach\s+me|explain\s+(the\s+)?basics|haven'?t\s+learned)\b/i.test(
    attempt
  );
}

const FILLER_PHRASES = [
  /^i\s*don'?t\s*know/i,
  /^idk\b/i,
  /just\s*(give|tell)\s*(me\s*)?(the\s*)?answer/i,
  /give\s*me\s*the\s*solution/i,
  /no\s*idea/i,
  /tell\s*me/i,
  /^solve\s*(this|it)/i,
  /^answer\s*(please|pls)?$/i,
  /^\?+$/,
  /^(.)\1{4,}$/,
];

export function detectShortcutSignals({ text, pasteLength = 0, pasteDurationMs = 9999, draftingTimeMs = 0 }) {
  const signals = [];
  if (pasteLength > 150 && pasteDurationMs < 3000) {
    signals.push({
      type: 'fast_paste',
      label: 'Fast paste (>150 chars in <3s) → 2-step gate enabled',
      frictionDelta: 1,
    });
  }
  if (/(just\s*(give|tell)|direct\s*answer|skip\s*hint|no\s*hints)/i.test(text || '')) {
    signals.push({
      type: 'direct_demand',
      label: 'Direct-answer phrasing → extra reasoning step',
      frictionDelta: 1,
    });
  }
  if (draftingTimeMs >= 6000 && (text || '').trim().length >= 18) {
    signals.push({
      type: 'deliberate_draft',
      label: 'Deliberate drafting time detected (+effort)',
      frictionDelta: 0,
    });
  }
  return signals;
}

export function evaluateAttemptLocal(rawAttempt, frictionLevel = 1) {
  const attempt = (rawAttempt || '').trim();

  if (!attempt || attempt.length < 6) {
    return {
      genuine: false,
      quality: 'none',
      concreteElements: [],
      scoreDelta: -5,
      nudge: 'Too short to unlock. Share a first step, formula, code line, or best guess with a reason.',
    };
  }

  // Gibberish / keyboard mash check
  const words = attempt.split(/\s+/).filter(Boolean);
  const alphaOnly = attempt.replace(/[^a-zA-Z\u0900-\u097F\u0C00-\u0C7F]/g, '');
  const hasLongConsonantMash = /[bcdfghjklmnpqrstvwxyz]{6,}/i.test(attempt);
  if (
    FILLER_PHRASES.some((rx) => rx.test(attempt)) ||
    hasLongConsonantMash ||
    (words.length === 1 && alphaOnly.length > 0 && !/[=+\-*/(){}[\]0-9]/.test(attempt))
  ) {
    return {
      genuine: false,
      quality: 'none',
      concreteElements: [],
      scoreDelta: -5,
      nudge:
        'That looks like filler or a shortcut request. Write one concrete step, formula, or reason to unlock.',
    };
  }

  const concreteElements = [];
  if (/[=+\-*/^%]|\b(m\/s|kg|ped|delta)\b/i.test(attempt)) concreteElements.push('formula/math');
  if (/\b(def|return|if|else|for|while|dict|list|none)\b|[(){}[\]]/i.test(attempt)) concreteElements.push('code/syntax');
  if (/\d+/.test(attempt)) concreteElements.push('numbers/units');
  if (/\b(because|since|so|therefore|first|step|when|then|means|causes|shares|mutates|opposes|falls|rises|kyunki|endukante|ante)\b/i.test(attempt)) {
    concreteElements.push('causal reasoning');
  }
  if (/[\u0900-\u097F\u0C00-\u0C7F]/.test(attempt) && attempt.length >= 10) {
    concreteElements.push('multilingual reasoning');
  }

  // Require at least 1 concrete element, or >= 25 chars with >= 4 words
  const isSubstantive = concreteElements.length >= 1 || (words.length >= 4 && attempt.length >= 25);

  if (!isSubstantive) {
    return {
      genuine: false,
      quality: 'weak',
      concreteElements,
      scoreDelta: -5,
      nudge: 'Add one concrete detail — a formula, number, code behavior, or why you think that happens.',
    };
  }

  if (frictionLevel > 1 && concreteElements.length === 0 && words.length < 6) {
    return {
      genuine: false,
      quality: 'weak',
      concreteElements,
      scoreDelta: 0,
      nudge: 'High-friction gate active: include a specific formula, variable, or step-by-step reason.',
    };
  }

  const quality = concreteElements.length >= 2 || words.length >= 10 ? 'strong' : 'solid';
  const scoreDelta = 5; // +5 per genuine attempt (score economy: +5 attempt, +5 unlock)

  return {
    genuine: true,
    quality,
    concreteElements,
    scoreDelta,
    nudge: 'Solid reasoning attempt.',
  };
}

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeNextStreak(prevStreak, now = new Date()) {
  const today = getLocalDateKey(now);
  const current = prevStreak || { count: 0, lastActiveDate: null };
  if (current.lastActiveDate === today) {
    return current;
  }
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDate);
  if (current.lastActiveDate === yesterday) {
    return { count: (current.count || 0) + 1, lastActiveDate: today };
  }
  return { count: 1, lastActiveDate: today };
}

export function isJournalEntryDue(entry, nowMs = Date.now()) {
  if (!entry || entry.resolved) return false;
  if (!entry.nextDueAt) return false;
  return entry.nextDueAt <= nowMs;
}

export function getNextSpacedInterval(currentIntervalDays = 1) {
  if (currentIntervalDays < 3) return 3;
  return 7;
}

export function classifyErrorType({ flawType = '', wrongReasoning = '', question = '' }) {
  const text = `${flawType} ${wrongReasoning} ${question}`.toLowerCase();
  if (/filler|shortcut|idk|tell me|no idea/.test(text)) return 'shortcut/filler';
  if (/sign|negative|minus|\+\/-|opposes/.test(text)) return 'sign error';
  if (/unit|m\/s|kg|mol|percent|%/.test(text)) return 'units';
  if (/formula|ratio|inverted|equation|ped/.test(text)) return 'formula choice';
  if (/arithmetic|calculat|divide|multiply|slip|number/.test(text)) return 'calculation slip';
  return 'concept gap';
}

const ERROR_PATTERN_TIPS = {
  'sign error': 'Slow down on +/- signs when substituting values.',
  'formula choice': 'Write down the base formula in symbols before plugging in numbers.',
  units: 'Check units at every step so quantities match.',
  'concept gap': 'Use Teach-First for a 3-line primer before attempting.',
  'shortcut/filler': 'Write one concrete step or formula first—even a rough guess builds recall.',
  'calculation slip': 'Do a quick sanity estimate after computing your final number.',
};

export function getTopErrorPattern(mistakeJournal = []) {
  if (!Array.isArray(mistakeJournal) || mistakeJournal.length < 2) return null;
  const counts = {};
  for (const entry of mistakeJournal) {
    const type = entry.errorType || classifyErrorType(entry);
    counts[type] = (counts[type] || 0) + 1;
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0 || sorted[0][1] < 2) return null;
  const [errorType, count] = sorted[0];
  return {
    errorType,
    count,
    tip: ERROR_PATTERN_TIPS[errorType] || 'Review your core steps before locking in an answer.',
  };
}

function extractNumbersAndFractions(str) {
  const nums = [];
  const cleaned = String(str || '').replace(/,/g, '');
  // Match fractions like 175/3
  const fracMatches = cleaned.matchAll(/(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)/g);
  for (const m of fracMatches) {
    const den = parseFloat(m[2]);
    if (den !== 0) nums.push(parseFloat(m[1]) / den);
  }
  // Match standalone numbers (including decimals)
  const numMatches = cleaned.matchAll(/-?\d+(?:\.\d+)?/g);
  for (const m of numMatches) {
    nums.push(parseFloat(m[0]));
  }
  return nums.filter((n) => Number.isFinite(n));
}

export function verifyTransferAnswer(userInput, variation) {
  const raw = (userInput || '').trim();
  const cleaned = raw.toLowerCase();
  if (!cleaned || !variation) return { passed: false };

  const keywords = variation.acceptedKeywords || [];
  if (keywords.some((kw) => cleaned.includes(String(kw).toLowerCase()))) {
    return { passed: true };
  }

  // Numeric tolerance check (1% relative or 0.015 absolute for 2-decimal rounding)
  const expectedNums = extractNumbersAndFractions(variation.answer || '');
  const userNums = extractNumbersAndFractions(raw);
  if (expectedNums.length > 0 && userNums.length > 0) {
    const target = expectedNums[0];
    const matched = userNums.some((val) => {
      const tol = Math.max(0.015, Math.abs(target) * 0.01);
      return Math.abs(val - target) <= tol;
    });
    if (matched) return { passed: true };
  }

  // Fallback for open custom variations with no keywords/numbers
  if (keywords.length === 0 && expectedNums.length === 0 && cleaned.length >= 6) {
    return { passed: true };
  }

  return { passed: false };
}
