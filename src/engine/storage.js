const STORAGE_KEY = 'mindforge_state_v1';

export const DEFAULT_STATE = {
  score: 0,
  mode: 'socratic', // 'socratic' | 'flaw'
  confidenceCheckEnabled: true,
  language: 'en',
  streak: {
    count: 0,
    lastActiveDate: null, // 'YYYY-MM-DD'
  },
  mistakeJournal: [],
  telemetryLog: [],
  sessionStats: {
    gatesCompleted: 0,
    flawsCaught: 0,
    variationsPassed: 0,
    calibrationHistory: [], // { confidence: number, accurate: boolean, topic: string, ts?: number }
    conceptsPracticed: [],
    selfCorrections: 0,
    subjectStats: {}, // { [subject]: { unlocked: number, flawsCaught: number, mistakes: number } }
  },
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      streak: {
        ...DEFAULT_STATE.streak,
        ...(parsed.streak || {}),
      },
      sessionStats: {
        ...DEFAULT_STATE.sessionStats,
        ...(parsed.sessionStats || {}),
        subjectStats: {
          ...DEFAULT_STATE.sessionStats.subjectStats,
          ...(parsed.sessionStats?.subjectStats || {}),
        },
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
