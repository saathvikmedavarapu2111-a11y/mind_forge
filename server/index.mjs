import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '1mb' }));

const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'qwen/qwen4-35b-a3b';

function parseJsonSafe(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

async function callNvidia(systemPrompt, userPrompt, expectJson = true) {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    const err = new Error('NVIDIA_API_KEY not configured');
    err.code = 'NO_API_KEY';
    throw err;
  }

  const body = {
    model: NVIDIA_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.3,
    max_tokens: 1024,
    chat_template_kwargs: { enable_thinking: false },
    ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(NVIDIA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`NVIDIA API ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    return expectJson ? parseJsonSafe(raw) : raw;
  } finally {
    clearTimeout(timeout);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    provider: 'nvidia',
    model: NVIDIA_MODEL,
    hasKey: Boolean(process.env.NVIDIA_API_KEY),
  });
});

app.post('/api/tutor', async (req, res) => {
  const {
    action,
    question,
    attempt,
    mode = 'socratic',
    language = 'en',
    frictionLevel = 1,
    history = [],
    pdfContext = '',
  } = req.body || {};

  const safePdfContext = typeof pdfContext === 'string' ? pdfContext.trim().slice(0, 3000) : '';
  const contextBlock = safePdfContext
    ? `\n\nRelevant excerpt from user's uploaded PDF (use as reference, do not reveal full answer pre-unlock):\n${safePdfContext}`
    : '';

  try {
    if (action === 'classify_and_evaluate') {
      const system = `You are MindForge's Proof-of-Thought Gate evaluator for ANY subject (STEM, coding, humanities, economics, design, etc.).
1. Classify the user's question: gated=true for any problem, conceptual, or "how/why" question; gated=false ONLY for purely logistical questions ("what can you do?", "how does MindForge work?").
2. Detect the specific topic "subject" (2-4 words) and 2-3 "concepts".
3. Evaluate the learner's reasoning attempt if provided (must have at least one concrete element: formula, first step, code line, or reasoned guess). Reject gibberish or "idk just tell me".
4. If the attempt is strong and complete (already has the core rule/formula, values/logic, and conclusion), set attempt_quality="strong" and ready_to_unlock=true. If partial ("solid"/"weak"), ask ONLY about what is actually missing—NEVER ask something the learner already answered.
Return strict JSON:
{
  "gated": boolean,
  "subject": string,
  "concepts": string[],
  "opening_prompt": "short topic-specific Proof-of-Thought prompt asking for their first step without revealing the answer",
  "attempt_genuine": boolean,
  "attempt_quality": "none" | "weak" | "solid" | "strong",
  "ready_to_unlock": boolean,
  "nudge": "short Socratic question ONLY about what is missing (or gentle rejection nudge), NEVER repeating what the user already stated and NEVER revealing the final answer pre-unlock",
  "direct_answer": "only populated if gated is false, else empty string"
}`;
      const result = await callNvidia(
        system,
        `Question: ${question}\nAttempt: ${attempt || '(none)'}\nFriction level: ${frictionLevel}\nMode: ${mode}${contextBlock}`,
        true
      );
      return res.json({ ok: true, ...result });
    }

    if (action === 'socratic_step') {
      const system = `You are MindForge Socratic Coach.
Rule: NEVER reveal the final answer, complete code, or concluding thesis pre-unlock.
Read the learner's latest attempt carefully.
- If they already provided the core rule/formula, concrete values/steps, and conclusion, set ready_to_unlock=true.
- Otherwise set ready_to_unlock=false and ask ONE targeted guiding question ONLY about the specific part that is still missing. NEVER ask a question they already answered.
Return JSON: { "message": string, "ready_to_unlock": boolean }`;
      const result = await callNvidia(
        system,
        `Question: ${question}\nHistory: ${JSON.stringify(history)}\nLatest attempt: ${attempt}\nFriction level: ${frictionLevel}${contextBlock}`,
        true
      );
      return res.json({ ok: true, ...result });
    }

    if (action === 'teach_first') {
      const system = `You are MindForge Teach-First Coach. The learner is new to this topic and needs a quick foundation before attempting their problem.
1. Provide a 3-line mini lesson ("lesson": array of 3 short strings) explaining the core concept WITHOUT solving the user's exact problem.
2. Provide ONE worked example ("workedExample": string) using DIFFERENT numbers/inputs than the user's question.
3. Provide a "prompt" asking for the first step of their original problem.
4. Provide a 3-step escalating "hints" array for their problem: [Hint 1: formula/rule, Hint 2: values/pattern plugged in, Hint 3: almost-solved final step].
Return JSON: { "lesson": string[], "workedExample": string, "prompt": string, "hints": string[] }`;
      const result = await callNvidia(system, `Question: ${question}${contextBlock}`, true);
      return res.json({ ok: true, ...result });
    }

    if (action === 'flaw_generate') {
      const system = `You are MindForge Spot-the-Flaw Peer. Language: ${language}.
Write a 4-step solution draft to the question that contains EXACTLY ONE subtle conceptual or logical flaw in one step.
Return JSON: { "steps": string[], "flaw_step": number (0-indexed), "flaw_type": string, "correction": string }`;
      const result = await callNvidia(system, `Question: ${question}${contextBlock}`, true);
      return res.json({ ok: true, ...result });
    }

    if (action === 'unlock_solution') {
      const system = `You are MindForge Coach. Language: ${language}.
Now that the learner unlocked the solution, provide a clear step-by-step solution, the final answer, and ONE unassisted variation problem (same concept, different numbers/case) to test transfer.
Return JSON: { "solution_steps": string[], "final_answer": string, "variation_question": string, "variation_hint_keywords": string[], "variation_answer": string }`;
      const result = await callNvidia(system, `Question: ${question}\nLearner attempt: ${attempt}${contextBlock}`, true);
      return res.json({ ok: true, ...result });
    }

    return res.status(400).json({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return res.status(503).json({
      ok: false,
      offline: true,
      error: err.message || 'API unavailable',
    });
  }
});

// Serve production build if present
const distDir = path.join(__dirname, '..', 'dist');
app.use(express.static(distDir));

app.listen(PORT, () => {
  console.log(`MindForge API listening on http://localhost:${PORT}`);
});
