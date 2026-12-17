export const PRACTICE_MODULES = [
  {
    id: 'python-debugging',
    featuredOnHome: true,
    category: 'CS & Coding',
    subject: 'Python Debugging',
    badge: 'PY',
    title: 'Python debugging',
    subtitle: 'Mutable default list bug',
    question:
      'Why does `def add_item(item, bucket=[]): bucket.append(item); return bucket` keep old items across separate function calls, and how do you fix it?',
    concepts: ['Mutable default arguments', 'Definition vs call time', 'None sentinel'],
    socraticNudge:
      'Ask yourself: when does Python evaluate `bucket=[]` — once when `def` runs, or every time `add_item()` is called?',
    flawDraft: {
      steps: [
        '1. Every call to `add_item("a")` creates a fresh empty list for `bucket`.',
        '2. `bucket.append(item)` mutates that list in place.',
        '3. Returning `bucket` gives back the list reference.',
        '4. Using `bucket=None` and `if bucket is None: bucket = []` avoids sharing state.',
      ],
      flawStep: 0,
      flawType: 'Evaluation timing misconception',
      correction:
        'Step 1 is wrong: default arguments in Python are evaluated ONCE when `def` executes, not on each call. Every call without `bucket` reuses the exact same list object.',
    },
    solutionSteps: [
      'Python evaluates default parameter expressions once at function definition time (`def`), not at call time.',
      'Because `[]` is mutable, `bucket.append(item)` mutates that single shared list stored on the function object.',
      'Fix: use an immutable sentinel `bucket=None`, then initialize `if bucket is None: bucket = []` inside the function body.',
    ],
    finalAnswer:
      'Default `[]` is created once at `def` time and shared across calls. Use `bucket=None` and create `[]` inside the function.',
    variation: {
      question:
        'Now Alone (hints off): What will `f(1)` followed by `f(2)` return for `def f(x, d={}): d[x] = x * 2; return d`?',
      acceptedKeywords: ['{1: 2, 2: 4}', '1: 2', '2: 4', 'both', 'same dict', 'shared'],
      answer: '{1: 2, 2: 4}',
      explanation:
        'The default `{}` dict is shared across calls, so the second call mutates the same dictionary and returns `{1: 2, 2: 4}`.',
    },
  },
  {
    id: 'physics-kinematics',
    featuredOnHome: true,
    category: 'Physics & Math',
    subject: 'Physics Kinematics',
    badge: 'PH',
    title: 'Physics kinematics',
    subtitle: 'Vertical launch max height',
    question:
      'A ball is thrown straight up at `20 m/s` (use `g = 10 m/s²`). What is its maximum height, and how long does it take to reach the top?',
    concepts: ['v = u + at', 'v² = u² + 2as', 'Zero velocity at peak'],
    socraticNudge:
      'You have initial speed `u = 20 m/s`. At the very top of its path, what is the ball’s vertical velocity `v`, and which equation links `u`, `v`, and `g`?',
    flawDraft: {
      steps: [
        '1. At maximum height, vertical velocity becomes `v = 0 m/s`.',
        '2. Using `v = u - g·t`, we get `0 = 20 - 10·t`, so `t = 2 s`.',
        '3. For height, plug into `h = u·t + 0.5·g·t²` → `h = 20(2) + 0.5(10)(4) = 60 m`.',
        '4. Gravity acts downward opposite to initial upward motion.',
      ],
      flawStep: 2,
      flawType: 'Sign error on gravitational acceleration',
      correction:
        'Step 3 has a sign error: gravity opposes upward motion, so `a = -g = -10 m/s²`. Thus `h = 20(2) - 0.5(10)(4) = 40 - 20 = 20 m`, not 60 m.',
    },
    solutionSteps: [
      'At the peak, `v = 0 m/s` and `a = -g = -10 m/s²`.',
      'Time to peak: `v = u - g·t` → `0 = 20 - 10·t` → `t = 2 s`.',
      'Max height: `h = u·t - ½·g·t² = 20(2) - 5(4) = 20 m` (or `v² = u² - 2gh` → `h = 400 / 20 = 20 m`).',
    ],
    finalAnswer: 'Time to peak = 2 s, maximum height = 20 m.',
    variation: {
      question:
        'Now Alone (hints off): A stone is thrown straight up at `30 m/s` (`g = 10 m/s²`). Find the maximum height in meters.',
      acceptedKeywords: ['45', '45m', '45 m'],
      answer: '45 m',
      explanation:
        'Time to peak is `30 / 10 = 3 s`, and `h = 30² / (2 × 10) = 900 / 20 = 45 m`.',
    },
  },
  {
    id: 'economics-elasticity',
    featuredOnHome: true,
    category: 'Economics & Logic',
    subject: 'Economics Elasticity',
    badge: 'EC',
    title: 'Economics elasticity',
    subtitle: 'Price elasticity of demand',
    question:
      'Price rises from ₹100 to ₹120 and quantity demanded falls from 50 to 35 units. Calculate the price elasticity of demand (`PED`) and state whether demand is elastic or inelastic.',
    concepts: ['%ΔQ / %ΔP', 'Elastic vs inelastic (|PED| > 1)', 'Inverse demand'],
    socraticNudge:
      'Start by computing the two percentage changes separately: what is `%ΔQ` from 50 to 35, and what is `%ΔP` from ₹100 to ₹120?',
    flawDraft: {
      steps: [
        '1. `%ΔQ = (35 - 50) / 50 = -15 / 50 = -30%`.',
        '2. `%ΔP = (120 - 100) / 100 = +20 / 100 = +20%`.',
        '3. `PED = %ΔP / %ΔQ = 20% / -30% = -0.67`.',
        '4. Since `|PED| < 1`, demand is price inelastic.',
      ],
      flawStep: 2,
      flawType: 'Inverted elasticity ratio',
      correction:
        'Step 3 inverted the formula: `PED = %ΔQ / %ΔP`, not `%ΔP / %ΔQ`. It should be `-30% / 20% = -1.5`, so `|PED| = 1.5 > 1` (elastic).',
    },
    solutionSteps: [
      'Percentage change in quantity: `%ΔQ = (35 - 50) / 50 = -30%`.',
      'Percentage change in price: `%ΔP = (120 - 100) / 100 = +20%`.',
      'Price Elasticity of Demand: `PED = %ΔQ / %ΔP = -30% / 20% = -1.5` (magnitude `1.5 > 1`, so demand is elastic).',
    ],
    finalAnswer: 'PED = -1.5 (|PED| = 1.5 > 1, so demand is elastic).',
    variation: {
      question:
        'Now Alone (hints off): If price rises by 10% and quantity demanded falls by 5%, what is `|PED|` and is demand elastic or inelastic?',
      acceptedKeywords: ['0.5', 'inelastic', '.5'],
      answer: '|PED| = 0.5, inelastic',
      explanation:
        '`PED = -5% / 10% = -0.5`. Since `|PED| = 0.5 < 1`, demand is inelastic.',
    },
  },
  {
    id: 'sql-null-trap',
    featuredOnHome: false,
    category: 'CS & Coding',
    subject: 'SQL Three-Valued Logic',
    badge: 'SQL',
    title: 'SQL NULL comparison trap',
    subtitle: 'Why WHERE status != "paid" drops NULL rows',
    question:
      'In a table with 100 orders where 20 have `status = NULL`, why does `SELECT * FROM orders WHERE status != \'paid\'` omit those 20 rows, and how do you include them?',
    concepts: ['Three-valued logic', 'NULL != value is UNKNOWN', 'IS DISTINCT FROM / IS NULL'],
    socraticNudge:
      'In SQL, what does `NULL != \'paid\'` evaluate to — `TRUE`, `FALSE`, or something else? And which rows does `WHERE` keep?',
    flawDraft: {
      steps: [
        '1. SQL compares each row’s `status` column against `\'paid\'`.',
        '2. For rows where `status` is `NULL`, `NULL != \'paid\'` evaluates to `TRUE` because `NULL` is not `\'paid\'`.',
        '3. `WHERE` only keeps rows whose predicate evaluates to `TRUE`.',
        '4. Using `WHERE status != \'paid\' OR status IS NULL` fixes the missing rows.',
      ],
      flawStep: 1,
      flawType: 'Two-valued boolean assumption on NULL',
      correction:
        'Step 2 is wrong: any comparison with `NULL` (`=`, `!=`, `<`) evaluates to `UNKNOWN`, not `TRUE` or `FALSE`. Because `WHERE` drops `UNKNOWN`, those rows vanish unless you check `IS NULL` (or `IS DISTINCT FROM`).',
    },
    solutionSteps: [
      'SQL uses three-valued logic (`TRUE`, `FALSE`, `UNKNOWN`). Comparing `NULL != \'paid\'` yields `UNKNOWN`.',
      '`WHERE` only retains rows where the condition evaluates to `TRUE`.',
      'Fix: write `WHERE status != \'paid\' OR status IS NULL` (or `WHERE status IS DISTINCT FROM \'paid\'`).',
    ],
    finalAnswer: '`NULL != \'paid\'` evaluates to `UNKNOWN`, not `TRUE`. Add `OR status IS NULL` (or `IS DISTINCT FROM`).',
    variation: {
      question:
        'Now Alone (hints off): What does `SELECT COUNT(*) FROM users WHERE deleted_at != \'2026-01-01\'` return if 10 rows have `deleted_at = NULL` and 5 have `deleted_at = \'2026-01-01\'`?',
      acceptedKeywords: ['0', 'zero'],
      answer: '0',
      explanation: 'The 5 matching rows fail `!=`, and the 10 `NULL` rows evaluate to `UNKNOWN`, so 0 rows are returned.',
    },
  },
  {
    id: 'js-closure-loop',
    featuredOnHome: false,
    category: 'CS & Coding',
    subject: 'JavaScript Closures',
    badge: 'JS',
    title: 'JS async loop closure',
    subtitle: 'var vs let inside setTimeout',
    question:
      'Why does `for (var i = 0; i < 3; i++) { setTimeout(() => console.log(i), 0); }` print `3, 3, 3` instead of `0, 1, 2`?',
    concepts: ['Function scope vs block scope', 'Closure over binding', 'Event loop timing'],
    socraticNudge:
      'When the `setTimeout` callbacks actually run, has the `for` loop already finished? And how many `i` variables exist when you declare `var i`?',
    flawDraft: {
      steps: [
        '1. `setTimeout(..., 0)` queues the callback to run after the synchronous loop finishes.',
        '2. Declaring `var i` creates a new block-scoped `i` on each iteration of the loop.',
        '3. By the time the callbacks execute, `i` has reached `3`.',
        '4. Replacing `var` with `let` gives each iteration its own lexical binding.',
      ],
      flawStep: 1,
      flawType: 'Scope misconception (var is function-scoped)',
      correction:
        'Step 2 is wrong: `var` is function/global-scoped, NOT block-scoped, so all 3 callbacks close over the single shared `i` variable.',
    },
    solutionSteps: [
      '`var i` is function-scoped, so only one `i` binding exists across all iterations.',
      '`setTimeout` callbacks run after the loop terminates, when `i === 3`.',
      'Fix: use `let i`, which creates a fresh per-iteration lexical binding.',
    ],
    finalAnswer: 'All callbacks share one function-scoped `var i`, which is `3` when they run. Use `let i`.',
    variation: {
      question:
        'Now Alone (hints off): What does `for (let k = 0; k < 2; k++) { setTimeout(() => console.log(k), 0); }` output?',
      acceptedKeywords: ['0, 1', '0 and 1', '0\n1', '0 1'],
      answer: '0, 1',
      explanation: '`let` creates a separate binding per iteration, so the callbacks log `0` then `1`.',
    },
  },
  {
    id: 'calculus-chain-rule',
    featuredOnHome: false,
    category: 'Physics & Math',
    subject: 'Calculus Chain Rule',
    badge: 'CALC',
    title: 'Calculus chain rule',
    subtitle: 'Differentiating composite functions',
    question:
      'Find the derivative `d/dx [sin(3x²)]` and explain why `cos(3x²)` alone is incomplete.',
    concepts: ['Composite functions f(g(x))', 'Chain rule f\'(g(x)) · g\'(x)', 'Inner derivative'],
    socraticNudge:
      'Identify the outer function `f(u) = sin(u)` and the inner function `u = 3x²`. What does the chain rule require you to multiply by?',
    flawDraft: {
      steps: [
        '1. Let outer `f(u) = sin(u)` and inner `u = 3x²`.',
        '2. Differentiate outer: `f\'(u) = cos(3x²)`.',
        '3. Differentiate inner: `u\' = 3x`.',
        '4. Multiply: `cos(3x²) · u\'`.',
      ],
      flawStep: 2,
      flawType: 'Power rule arithmetic error',
      correction:
        'Step 3 misapplied the power rule: `d/dx(3x²) = 3 · 2x = 6x`, not `3x`. So the full derivative is `6x · cos(3x²)`.',
    },
    solutionSteps: [
      'Outer function `sin(u)` has derivative `cos(u) = cos(3x²)`.',
      'Inner function `u = 3x²` has derivative `du/dx = 6x`.',
      'By the chain rule: `d/dx [sin(3x²)] = 6x · cos(3x²)`.',
    ],
    finalAnswer: '`6x · cos(3x²)` (must multiply by inner derivative `6x`).',
    variation: {
      question:
        'Now Alone (hints off): What is `d/dx [e^(4x)]`?',
      acceptedKeywords: ['4e^(4x)', '4e^4x', '4 * e^(4x)', '4 exp(4x)'],
      answer: '4e^(4x)',
      explanation: 'Outer derivative is `e^(4x)`, multiplied by inner derivative `d/dx(4x) = 4`.',
    },
  },
  {
    id: 'bayes-base-rate',
    featuredOnHome: false,
    category: 'Physics & Math',
    subject: 'Probability & Bayes',
    badge: 'PROB',
    title: 'Bayes base-rate trap',
    subtitle: 'Medical test false positives',
    question:
      'A disease affects 1% of people. A test is 99% accurate (99% true positive, 1% false positive). If you test positive, why is your actual probability of having the disease ~50%, not 99%?',
    concepts: ['Base rate / prior', 'False positives in large healthy population', 'Bayes theorem'],
    socraticNudge:
      'Imagine 1,000 people take the test. How many actually have the disease (1%), and how many healthy people (99%) still get a 1% false positive?',
    flawDraft: {
      steps: [
        '1. Out of 1,000 people, 10 have the disease (1%) and 990 are healthy.',
        '2. Of the 10 sick people, ~10 test positive (99%).',
        '3. Of the 990 healthy people, 0 test positive because the test is 99% accurate.',
        '4. So `P(disease | +) = true positives / total positives`.',
      ],
      flawStep: 2,
      flawType: 'Ignored false-positive rate on healthy majority',
      correction:
        'Step 3 is wrong: a 1% false-positive rate on 990 healthy people produces ~10 false positives! So total positives ≈ 10 + 10 = 20, making `P(disease | +) ≈ 10/20 = 50%`.',
    },
    solutionSteps: [
      'In 1,000 people: 10 are sick (~9.9 true positives) and 990 are healthy (~9.9 false positives at 1%).',
      'Total positive results ≈ `9.9 + 9.9 = 19.8`.',
      '`P(disease | +) = 9.9 / 19.8 = 50%` — the low base rate makes false positives rival true positives.',
    ],
    finalAnswer: '~50% because the 1% false-positive rate across 99% healthy people equals the true positives from 1% sick people.',
    variation: {
      question:
        'Now Alone (hints off): If the disease prevalence drops from 1% to 0.1% with the same 99% accurate test, does `P(disease | +)` go UP or DOWN?',
      acceptedKeywords: ['down', 'lower', 'decreases', 'smaller'],
      answer: 'DOWN (~9%)',
      explanation: 'Even fewer true positives (1 in 1,000) vs ~10 false positives drives `P(disease | +)` down to ~9%.',
    },
  },
  {
    id: 'chem-limiting-reagent',
    featuredOnHome: false,
    category: 'Chemistry & Bio',
    subject: 'Chemistry Stoichiometry',
    badge: 'CHEM',
    title: 'Limiting reagent trap',
    subtitle: '2H₂ + O₂ → 2H₂O mole ratio',
    question:
      'You react `4 mol` of `H₂` with `3 mol` of `O₂` in `2H₂ + O₂ → 2H₂O`. How many moles of `H₂O` form, and which reactant is limiting?',
    concepts: ['Stoichiometric mole ratio', 'Limiting vs excess reagent', 'Conservation of mass'],
    socraticNudge:
      'Look at the balanced ratio: `2 mol H₂` needs `1 mol O₂`. How much `O₂` is required to consume all `4 mol` of `H₂`?',
    flawDraft: {
      steps: [
        '1. Balanced equation: `2H₂ + O₂ → 2H₂O` (2:1 ratio of H₂ to O₂).',
        '2. Comparing initial moles: `3 mol O₂ < 4 mol H₂`, so `O₂` is the limiting reagent.',
        '3. Each mole of limiting reagent makes water according to the equation.',
        '4. Remaining excess reactant does not form extra product.',
      ],
      flawStep: 1,
      flawType: 'Compared raw moles instead of stoichiometric ratio',
      correction:
        'Step 2 is wrong: you cannot just pick the smaller mole number! `4 mol H₂` only needs `2 mol O₂`, and we have `3 mol O₂` (excess). Thus `H₂` runs out first (limiting) and produces `4 mol H₂O`.',
    },
    solutionSteps: [
      'Required `O₂` for `4 mol H₂` is `4 / 2 = 2 mol O₂`.',
      'Since `3 mol O₂` is available (`> 2 mol`), `O₂` is in excess and `H₂` is the limiting reagent.',
      '`4 mol H₂` yields `4 mol H₂O` (with `1 mol O₂` left over).',
    ],
    finalAnswer: '`H₂` is limiting; `4 mol H₂O` forms (`1 mol O₂` remains).',
    variation: {
      question:
        'Now Alone (hints off): If you react `6 mol H₂` with `2 mol O₂` in `2H₂ + O₂ → 2H₂O`, how many moles of `H₂O` form?',
      acceptedKeywords: ['4', '4 mol'],
      answer: '4 mol H₂O',
      explanation: '`2 mol O₂` can only react with `4 mol H₂` (`O₂` is limiting), producing `4 mol H₂O`.',
    },
  },
  {
    id: 'system-cache-stampede',
    featuredOnHome: false,
    category: 'CS & Coding',
    subject: 'System Design',
    badge: 'SYS',
    title: 'Cache stampede',
    subtitle: 'Thundering herd on TTL expiry',
    question:
      'Why can a single hot Redis key expiring at peak traffic take down the underlying SQL database, and name one way to prevent it?',
    concepts: ['Cache miss storm', 'Mutex / singleflight lock', 'Jittered TTL / stale-while-revalidate'],
    socraticNudge:
      'When 5,000 concurrent requests see a cache miss at the exact same millisecond, what do all 5,000 requests do to the database?',
    flawDraft: {
      steps: [
        '1. When the hot key expires, incoming requests get a cache miss.',
        '2. All concurrent requests hit the database simultaneously to recompute the same key.',
        '3. Increasing the Redis TTL from 60s to 600s completely prevents a stampede when it expires.',
        '4. Using singleflight/request coalescing lets only 1 request query the DB.',
      ],
      flawStep: 2,
      flawType: 'Longer TTL only delays the stampede',
      correction:
        'Step 3 is wrong: a longer TTL only makes the stampede happen less often — when it expires, 5,000 requests still slam the DB. You need singleflight/mutex locking, probabilistic early refresh, or stale-while-revalidate.',
    },
    solutionSteps: [
      'On expiry, thousands of concurrent requests miss the cache and query the DB simultaneously (thundering herd).',
      'Prevention 1: **Singleflight / mutex lock** so only one request recomputes while others wait or read stale.',
      'Prevention 2: **Stale-while-revalidate** or **probabilistic early expiration** before TTL hits 0.',
    ],
    finalAnswer: 'Concurrent cache misses flood the DB simultaneously; prevent with singleflight coalescing or stale-while-revalidate.',
    variation: {
      question:
        'Now Alone (hints off): If 1,000 keys all have `TTL = 3600s` set at server boot, what simple technique prevents them from expiring at the exact same second?',
      acceptedKeywords: ['jitter', 'random', 'stagger'],
      answer: 'Add random TTL jitter',
      explanation: 'Adding random jitter (e.g. `3600 + random(0, 300)`) spreads expirations over time.',
    },
  },
];

export const SAMPLE_PROBLEMS = PRACTICE_MODULES.filter((m) => m.featuredOnHome);

export const PRACTICE_CATEGORIES = [
  'All',
  'CS & Coding',
  'Physics & Math',
  'Chemistry & Bio',
  'Economics & Logic',
];

export function getTeachFirstForModule(mod) {
  if (!mod) {
    return {
      lesson: [
        '1. Identify the known inputs and the exact quantity or behavior asked for.',
        '2. Recall the governing rule, formula, or mechanism connecting them.',
        '3. Test the rule on a small concrete case before generalizing.',
      ],
      workedExample:
        'Example: If speed is `10 m/s` and decelerates at `5 m/s²`, stopping time is `t = 10 / 5 = 2 s`.',
      prompt: 'Now apply that same pattern: what is the first step or rule for your problem?',
    };
  }
  const map = {
    'python-debugging': {
      lesson: [
        '1. In Python, `def f(x=[]):` evaluates `[]` once when `def` runs—not on every call.',
        '2. Mutating that default object (`.append()`) changes the single stored list across calls.',
        '3. Use `None` as the default and create a fresh `[]` inside the function.',
      ],
      workedExample:
        'Worked example: `def log(msg, buf=None): buf = [] if buf is None else buf; buf.append(msg); return buf` gives `["hi"]` then `["bye"]` separately.',
      prompt: 'Now for your problem: why does `bucket=[]` keep old items, and what should replace `[]`?',
    },
    'physics-kinematics': {
      lesson: [
        '1. Gravity pulls downward, so for upward motion `a = -g` (`-10 m/s²`).',
        '2. At maximum height, vertical velocity stops momentarily: `v = 0 m/s`.',
        '3. Use `v = u - g·t` for time, and `v² = u² - 2·g·h` (or `h = u·t - ½g·t²`) for height.',
      ],
      workedExample:
        'Worked example (u = 10 m/s): `0 = 10 - 10t` → `t = 1 s`, and `h = 10² / (2×10) = 5 m`.',
      prompt: 'Now apply those formulas with `u = 20 m/s`: what is your first step?',
    },
    'economics-elasticity': {
      lesson: [
        '1. Percentage change is `(New - Old) / Old × 100%`.',
        '2. Price Elasticity of Demand is `PED = %ΔQ / %ΔP` (quantity on top, price on bottom).',
        '3. If `|PED| > 1`, demand is elastic; if `|PED| < 1`, demand is inelastic.',
      ],
      workedExample:
        'Worked example: Price `+10%` and quantity `-20%` gives `PED = -20% / 10% = -2.0` (`|PED| = 2 > 1`, elastic).',
      prompt: 'Now compute `%ΔQ` or `%ΔP` for ₹100→₹120 and 50→35 units as your first step.',
    },
  };
  if (map[mod.id]) return map[mod.id];
  return {
    lesson: [
      `1. Core concepts: ${(mod.concepts || []).slice(0, 2).join(', ') || mod.subject}.`,
      `2. ${mod.solutionSteps?.[0] || 'Break the problem into known inputs and the governing rule.'}`,
      '3. Check edge cases or signs before concluding.',
    ],
    workedExample: `Quick check: ${mod.socraticNudge}`,
    prompt: 'Now share your first step or best guess for this problem.',
  };
}

export function getHintsForModule(mod) {
  if (!mod) {
    return [
      'Hint 1 (Rule/Formula): Identify the core principle or formula that links the given inputs to what is asked.',
      'Hint 2 (Plug in values): Substitute the specific numbers, variables, or code lines from your problem.',
      'Hint 3 (Almost solved): Combine the intermediate result and state the final conclusion.',
    ];
  }
  const map = {
    'python-debugging': [
      'Hint 1 (Rule): Default arguments in `def` are evaluated once at function definition time, not per call.',
      'Hint 2 (Fix pattern): Replace `bucket=[]` with an immutable sentinel `bucket=None`.',
      'Hint 3 (Almost solved): Inside `add_item`, check `if bucket is None: bucket = []` before `bucket.append(item)`.',
    ],
    'physics-kinematics': [
      'Hint 1 (Formulas): `v = u - g·t` and `v² = u² - 2·g·h` with `v = 0` at the peak.',
      'Hint 2 (Values): `0 = 20 - 10·t` and `0 = 20² - 2(10)h`.',
      'Hint 3 (Almost solved): `t = 20 / 10 = 2 s` and `h = 400 / 20` — finish that division.',
    ],
    'economics-elasticity': [
      'Hint 1 (Formula): `PED = %ΔQ / %ΔP`, where `%Δ = (New - Old) / Old`.',
      'Hint 2 (Values): `%ΔQ = (35 - 50) / 50 = -30%` and `%ΔP = (120 - 100) / 100 = +20%`.',
      'Hint 3 (Almost solved): `PED = -30% / 20% = -1.5`. Compare `|PED|` to `1` for elastic vs inelastic.',
    ],
  };
  if (map[mod.id]) return map[mod.id];
  return [
    `Hint 1 (Rule): ${mod.concepts?.[0] || mod.socraticNudge}`,
    `Hint 2 (Step): ${mod.solutionSteps?.[0] || 'Apply the rule to the given values.'}`,
    `Hint 3 (Almost solved): ${mod.solutionSteps?.[1] || 'Finish the final step to unlock.'}`,
  ];
}

export const UI_STRINGS = {
  en: {
    welcomeHeading: 'What are we forging today?',
    welcomeSub: 'Ask anything — STEM, coding, humanities, or design. Answers stay locked until you reason.',
    composerPlaceholder: 'Your first step, formula, or best guess.',
    questionPlaceholder: 'Ask any question across any subject to forge...',
    lockedTitle: 'Proof-of-Thought Lock',
    lockedSub: 'Unlocks after your reasoning attempt + confidence check.',
    unlockedTitle: 'Solution Unlocked',
  },
};
