import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export const SAMPLE_PHYSICS_PDF = {
  fileName: 'Kinematics-Sample-Notes.pdf',
  pageCount: 2,
  isSample: true,
  text: [
    'Page 1 — Kinematics & Constant Acceleration',
    '1. Velocity under constant acceleration: v = u + a*t, where u is initial velocity, a is acceleration, and t is elapsed time.',
    '2. Displacement: s = u*t + 0.5*a*t^2. Eliminating t gives v^2 = u^2 + 2*a*s.',
    '3. Free fall near Earth: acceleration is downward g = 9.8 m/s^2 (often approximated as 10 m/s^2). For upward launches, a = -g.',
    '',
    'Page 2 — Practice Checkpoints',
    'Checkpoint A: A cyclist starts from rest (u = 0 m/s) and accelerates uniformly at 3 m/s^2 for 4 seconds. Find the final velocity and distance covered.',
    'Checkpoint B: Why does a ball thrown upward have zero velocity at its peak even though acceleration is still -9.8 m/s^2?',
  ].join('\n'),
};

export function validatePdfFile(file) {
  if (!file) return { ok: false, error: 'No file selected.' };
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = /\.pdf$/i.test(file.name || '');
  if (!isPdfMime && !isPdfExt) {
    return { ok: false, error: 'Only PDF files are supported (max 10 MB).' };
  }
  if (file.size > MAX_PDF_BYTES) {
    return {
      ok: false,
      error: `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Max allowed is 10 MB.`,
    };
  }
  return { ok: true };
}

export async function extractPdfText(file, onProgress) {
  const validation = validatePdfFile(file);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  try {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const total = pdf.numPages || 0;
    const pageTexts = [];

    for (let pageNum = 1; pageNum <= total; pageNum += 1) {
      if (onProgress) onProgress({ page: pageNum, total });
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = (content.items || []).map((item) => item.str || '').filter(Boolean);
      const joined = strings.join(' ').replace(/\s+/g, ' ').trim();
      if (joined) {
        pageTexts.push(`Page ${pageNum}: ${joined}`);
      }
    }

    const fullText = pageTexts.join('\n\n').trim();
    if (fullText.replace(/\s+/g, '').length < 15) {
      return {
        ok: false,
        scanned: true,
        pageCount: total,
        error:
          'This PDF looks scanned — text could not be read. Type or paste your question manually below.',
      };
    }

    return {
      ok: true,
      fileName: file.name,
      pageCount: total,
      text: fullText,
      charCount: fullText.length,
    };
  } catch {
    return {
      ok: false,
      error: 'Could not read this PDF — the file may be corrupted or password-protected.',
    };
  }
}

export function selectRelevantPdfChunk(fullText, queryOrPassage = '', maxChars = 2400) {
  const clean = (fullText || '').trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;

  const needle = (queryOrPassage || '').trim().toLowerCase();
  if (needle.length >= 12) {
    const exactIdx = clean.toLowerCase().indexOf(needle.slice(0, 60));
    if (exactIdx !== -1) {
      const start = Math.max(0, exactIdx - 400);
      const end = Math.min(clean.length, start + maxChars);
      return clean.slice(start, end);
    }

    // Keyword overlap window
    const words = needle.split(/\W+/).filter((w) => w.length >= 4);
    let bestScore = -1;
    let bestStart = 0;
    const step = 400;
    for (let i = 0; i < clean.length; i += step) {
      const slice = clean.slice(i, i + maxChars).toLowerCase();
      let score = 0;
      for (const w of words) {
        if (slice.includes(w)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestStart = i;
      }
    }
    return clean.slice(bestStart, bestStart + maxChars);
  }

  return clean.slice(0, maxChars);
}
