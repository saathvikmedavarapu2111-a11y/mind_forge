# MindForge Visual & Craft Bar (`bar.md`)

Checkable mechanisms derived from the attached reference template and `MindForge-PRD.md`:

1. **Three-column desktop layout (1440×900):** Slim left nav (~220px) with MindForge wordmark and 5 nav items (Home, Practice, Mistake Journal, My Rank, Settings); centered main canvas (content max-width ~760px); right rail (~300px) with Independence Score ring, Forge Rank, session telemetry, and Mistake Journal preview.
2. **Centered welcome hero:** Bold centered heading `"What are we forging today?"`, 1-line subtitle, 3 compact white sample cards (Python debugging, Physics kinematics, Economics elasticity) with icon badge and arrow, plus mode/action pill chips (`Socratic Coach`, `Spot-the-Flaw`, `Confidence check`).
3. **Orbita-style bottom composer:** Rounded container (`16–20px` radius, `1px` border, soft shadow) with reasoning/question input and bottom-aligned action pills (`Attach`, `Voice`, `Send`).
4. **Strict MindForge palette (zero purple-blue gradients):** Warm paper `#FAF7F2` background, `#FFFFFF` cards, `#1A1A18` ink text, `#0F766E` deep teal for progress/unlock/active states, `#D97706` amber for locked/friction, `#DC2626` red only for planted flaw reveal. Dark near-black card (`#18181B`) for locked Proof-of-Thought state; light `#FFFFFF` card once unlocked.
5. **Whitespace & type hierarchy:** At least 35% open warm-paper whitespace on the welcome screen; clean sans-serif (`Inter` / system) with 4 clear scales (28–32px hero, 15–16px card titles, 14px body, 12px metadata).
6. **360px mobile single-column:** Left nav hidden behind mobile menu, right rail collapsed into sticky score pill + slide-over drawer, bottom composer pinned, all tap targets >= 40px, and `document.documentElement.scrollWidth <= window.innerWidth` (zero horizontal overflow).
