# EduMate Voice

EduMate Voice is a Hindi-first, voice-first educational tutor for Indian Class 9 and 10 students. The tagline is “Don't just get answers. Get understood.” The working Round 2 submission target is November 28, 2026. Confirm the official deadline and eligibility in the participant portal.

The learning loop is **Listen → Teach → Test → Diagnose → Adapt → Reassess → Complete → Remember → Recommend**. The tutor teaches a curated concept, checks required concepts, and responds to misconceptions with targeted feedback and a second example. A student can complete a lesson directly when the initial answer demonstrates understanding.

## Architecture

- `public/index.html` and `public/styles.css` define Home, Voice Tutor, Explore Topics, Learning Passport, and the settings dialog.
- `public/js/app.js` connects the views, transcript, topic library, voice controls, and session. `public/js/navigation.js` owns hash navigation and focus.
- `public/js/topics.js`, `public/js/lesson-definition.js`, and the subject files define 15 profiles with stable IDs, localized teaching copy, aliases, required concepts and misconceptions. `public/js/lesson.js` contains the original Newton’s Third Law copy.
- `public/js/engine.js` manages the deterministic learning loop. `public/js/assessment.js` scores rubric concepts with explicit misconception and negation checks.
- `public/js/coaching.js` supplies concept-specific follow-ups and progressively more support when an answer is unclear. Accumulate only evidence for the current rubric.
- `public/js/check.js` defines the shared Understanding Check result. `public/js/check-panel.js` renders feedback and routes controls through the same engine as spoken requests. `public/js/transfer-questions.js` adds a third context per lesson, and `public/js/model-answers.js` supplies the corresponding authored answers.
- `public/js/language.js` normalizes common phonetic Devanagari transcripts and keeps tutor language, input detection, and browser locale separate. The intent modules and `public/js/conversation.js` route topic and control requests before grading.
- `public/js/speech.js` adapts browser speech recognition and synthesis. `public/js/hands-free.js` schedules opt-in listening after playback and clears schedules on pause or stop.
- `public/js/voice-copy.js`, `public/js/ui-copy.js`, and `public/js/visual-copy.js` hold localized speech states, interface text, and diagram descriptions. Tutor language and browser recognition locale are separate settings.
- `public/js/progress.js` extends version 2 learning records with timestamps, recent activity, and per-topic checkpoints. `public/js/passport.js` derives practice metrics and misconception resolution from assessment evidence. `public/js/study-surfaces.js` renders those results.
- `public/js/personalization.js` handles multilingual commands and curated revision from saved outcomes before answer grading. `public/js/visuals.js` supplies six interactive lesson diagrams and their text descriptions.
- `server.js` snapshots public assets at startup and reports the same build ID in the footer, response headers, and `/healthz`. Restart it after an edit. Docker uses the same server entry point and health check.
- `test/` contains Node tests for the engine, progress, and speech adapters. `node scripts/browser-release.mjs` checks the running app in local Chrome or Edge. See [MANUAL_TEST_CHECKLIST.md](MANUAL_TEST_CHECKLIST.md) for device tests.

## Constraints

- Keep the project comfortable to develop on Windows 11 in VS Code with 8 GB RAM and 4 GB VRAM. The application should require neither GPU acceleration nor a local model.
- Use standard HTML, CSS, and ES modules. Prefer built-in browser and Node APIs. Do not introduce a framework or npm dependency without a concrete need.
- Local startup and Docker Compose must work without credentials, a backend API, or a paid service. Browser speech services can require network access. The complete typed workflow remains available.
- Keep the microphone opt-in and show its state and recognized text. Support denial, missing input devices, unsupported recognition, and missing Hindi voices. Keep visible lesson text and a keyboard-operable text fallback.
- Save learning outcomes and speech preferences in localStorage. Keep transcripts in memory. Do not add accounts, analytics, or audio storage. Clear history only after confirmation, including earlier completion records.
- Inspect files inside this workspace only. Obtain the user’s approval before installing global software, purchasing services, or pushing to GitHub.
- The public GitHub repository, mandatory `docker-compose.yml`, and roughly 300 or more lines of meaningful original code are submission requirements. See [PLAN.md](PLAN.md) for release gates.

## Coding standards

- Use small functions with clear names, two-space indentation, and browser modules with explicit file extensions. Reuse existing modules before adding abstractions.
- Keep lesson content, assessment rules, browser adapters, and UI rendering independently readable. Assign stable lesson IDs and keep progress compatible when their content changes.
- Treat ambiguous answers as an invitation to clarify. A partial answer should lead to a follow-up. Map common misconceptions to specific, supportive feedback.
- Accept unambiguous partial topic requests such as “न्यूटन की तीसरी”. Require an exact nearby topic cue for fuzzy matching. A fuzzy match alone may prompt confirmation and should never start the lesson.
- Keep finalized recognition segments and provisional text available for review before submission. Wait for capture to finish before requesting playback. Keep capture disabled while playback is queued or active, and keep playback disabled while capture is underway.
- Hands-free mode must be opt-in and visibly pausable. Allow one retry on silence. Hold low-confidence transcripts for review and resume after the corrected submission and tutor playback. Coach academically uncertain answers without counting a failed attempt. Pause for device errors, missing playback, navigation, or document hiding.
- Record help and answer reveals separately from scored responses. A directly revealed question cannot complete a check or resolve a misconception in the current session. Keep both transcripts and displayed model answers out of progress records. Record lesson, question, concept, and misconception IDs consistently. Add contradiction tests when changing a rubric.
- Compute Passport metrics from saved evidence. Resolve a misconception only when later reassessment demonstrates the affected concepts. Keep earlier records without dates out of the dated activity feed. Use practice-check language for all scores.
- Keep visual controls keyboard operable and update their descriptions or results in text. Only advertise visuals for supported lessons.
- Drive the decorative waveform from application events and support reduced motion. The app does not measure microphone amplitude.
- Insert student input as text. Preserve semantic landmarks, labelled controls, visible focus, language tags for tutor copy, and live status updates.
- Keep page assets self-hosted and avoid inline scripts and styles. Serve only the public entry point, stylesheet, lesson modules, and health endpoint from the application server. Review the Compose build context and check for credentials before publication.
- Use original UI and educational examples. Review scientific accuracy and inclusive language before adding lesson content.
- Run `npm.cmd test` on Windows after changing the learning engine, intent rules, or browser adapters. Add regression examples for new transcript variants and lifecycle failures. Report simulated checks separately from physical microphone, playback, rendering, and container checks.
