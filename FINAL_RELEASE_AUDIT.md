# EduMate Voice final release audit

## Final release · 27 November 2026 IST

**Local demo ready · `98348bcdbc2f`.** The Windows Docker deployment and typed browser flow passed on 28 November 2026 IST. The owner reports that physical audio and answer-reveal recovery passed manually. Public deployment, publication and submission remain owner gates. The assessed scope and remaining false passes are documented in the [final assessment regression](ASSESSMENT_QA.md#final-release-regression).

| Severity | Finding and root cause | Resolution |
| --- | --- | --- |
| High | Gravitation displayed a revision question after closing its academic response context. The same transition existed across the library. | `engine.js` and `revision-practice.js` now open separate saved practice. The exact paper-and-drag exchange, help, skip, reload and review preserve the original scored answer. |
| High | A valid force assertion masked an unsupported statement about motion within a coordinated response. | `assessment.js` splits independent assertions and hands unresolved competing claims to focused clarification. The identified false pass is blocked. The broader safety replay still has three false passes. |
| Medium | A failed browser storage write let a subsequent turn rebuild from older saved state. | `app.js` and `progress.js` retain the current learning snapshot in memory and label it session-only. Chromium passed quota injection, refresh and a genuine storage event from another tab. |
| Medium | The Home badge text inherited fixed dot dimensions and wrapped into the headline. | `styles.css` limits the dot style to its decorative element. Chromium checks label and headline bounds at six widths. |
| Medium | Whitespace in `PORT` could bind an unexpected ephemeral port. The image health check probed a fixed port. | `server.js` rejects malformed configuration. The Dockerfile health check follows the configured port. Node verified the branch and local port conflict. |

| State or surface | Release verification |
| --- | --- |
| Topic selection, initial check, feedback, alternate check, and transfer | The Node suite covers all 15 topics in English, Hindi and Hinglish, including partial evidence, contradictions, model reveals and assisted practice. Chromium completed 15 direct routes and 15 varied diagnosis-to-reassessment journeys. |
| Post-check revision, recommended revision, and checkpoints | Browser journeys reviewed all 15 lessons without altering scored attempts. The exact Gravitation exchange survived reload, and the Passport preserved rechecked and resolved outcomes. Node tested all 45 topic/language practice combinations and 1,620 seeded transitions across check, help, pause, navigation and restores. |
| Home, Tutor, Explore, Passport and Settings | Actual headless Chromium checked navigation, topic controls, dialog focus, keyboard submission, six diagrams, 24 route/width combinations from 320 to 1440 CSS pixels, 200% text, reduced motion, reset and explicit Hindi/Hinglish plus Auto transcript selection. Physical-device and screen-reader review remain open. |
| Voice | The owner reports physical audio and answer-reveal recovery verified. Injected events in the container-served Chromium app separately covered transcript review, denial, playback/capture interlock, controls, hands-free recovery and post-completion practice. |
| Serving and deployment | Node 26.13.0 on Windows verified local startup and serving. Docker Desktop and Compose served the frozen build on port 8080 with a healthy container and zero application secrets. |

**Automated evidence.** `npm.cmd test` passed all 116 tests. The real-browser harness reported zero unexpected page or asset errors. The updated [pitch deck](https://github.com/vishnuvardhanrajuc/edumate-voice/blob/0042f353875021d855299243186c4197cc917122/PITCH_DECK.pdf) contains three screenshots from the release build and seven pages with selectable text. No live service or submission was published. The [owner checklist](SUBMISSION_CHECKLIST.md) records the remaining device, repository, hosting and organizer gates.

## Docker deployment · 28 November 2026 IST

- **Engine and configuration.** Docker Desktop 4.100.1 started under the Windows user account and selected `desktop-linux`. WSL listed `docker-desktop` running as version 2. `docker version` reported Client and Linux Server 29.9.3. Port 8080 was free before startup. Compose 5.7.1 validated the configuration and `docker compose up --build --wait` succeeded.
- **Container and serving.** `docker compose ps` showed `edumate-voice-tutor-1` healthy on `127.0.0.1:8080`. The startup log, HTTP `X-EduMate-Build` header, homepage footer and `GET /healthz` reported `98348bcdbc2f`. The health request returned HTTP 200 with `status` set to `ok`. The service used Node 24.22.3, ran as the `node` user and showed zero restarts during verification.
- **Zero-secret startup.** The running container had zero mounts and only `PATH`, `NODE_VERSION`, `YARN_VERSION`, `NODE_ENV`, `HOST` and `PORT` in its configured environment. Compose supplied no secret or credential configuration.
- **Typed browser journey.** Headless Chromium exercised the real application at `http://localhost:8080` with a disposable profile. A typed Newton’s Third Law journey diagnosed the heavier-skater misconception, passed the wall reassessment, persisted the resolved result in Passport and opened recommended revision. The suite exercised all 15 lessons and verified that saved Gravitation revision survived reload and earned no new scored attempt. It reported zero unexpected page or application asset errors. The 116 Node tests also passed.
- **Demonstration and staged release.** The healthy container was left running for the demo. Git attributes preserve the frozen bytes of the build inputs. The working tree, staged blobs and both Windows and Linux checkout filters reproduced `98348bcdbc2f`. The staged text secret-pattern scan returned no matches. Git author identity, an approved GitHub remote and authentication remain open.

## Historical release audit

**Conditionally Ready** · 27 November 2026 IST · Build `837bf1eb81aa`.

The supplied workspace is a source snapshot without Git metadata. The reported browser build was `a83bc97f82ae`. Baseline was 94 passing Node tests on Windows with Node 26.13.0. The exact reports were replayed against the supplied source through the same engine used by the application. The release has 99 passing Node tests plus rendered Chromium evidence. Physical audio, Docker and owner submission checks remain open.

| ID | Severity | Location | Reproduction and observed behavior | Expected behavior and corrective action | Status |
| --- | --- | --- | --- | --- | --- |
| A1 | High | engine, coaching, physics rubric | In the rolling-ball check, “Zero net force does not imply zero motion” got a question without acknowledgment. Repeated reveals returned to the shown rolling-ball prompt. | Acknowledge the correct idea without marking either missing concept complete. After two reveals move to the puck. After the third offer guided practice and another assisted check round. | Fixed. Exact regression and rendered Tutor controls passed. |
| A2 | High | engine, check panel, progress | Reveal the wall answer, try another question, and submit the shown answer. Copying could appear as correct practice. The correction branch could reuse a shown question. | Track stable question IDs. Keep exposed answers and exact model copies out of completion, correct-answer metrics and resolution. | Fixed. All 15 banks tested. A replayed legacy wall question earned no credit. |
| A3 | High | engine, coaching, rubric | Give a right claim and an opposing claim, or change an earlier correct statement to a contradictory one. The result collapses both into generic incorrect and can throw away useful evidence. | Show the conflict and remove disputed concepts. Keep sound evidence on the current question and clear question-specific evidence on a change of context. | Fixed. Direct and cross-turn regressions passed. |
| A4 | Medium | app, progress, Passport | Request reteaching, reveal, change topic and return. The loop omitted help, progress showed only completion, and the single checkpoint moved to the new topic. | Show real teaching, check, persistence and recommendation events. Track per-topic practice alongside historical completion. | Fixed. Rendered diagnosis and completion stages, paused persistence and topic changes passed. |
| A5 | Medium | app, speech | Type a draft, use the mic or a check action, then stop or navigate. A later response could replace or clear the draft and preview. | Keep both in the review field. Separate check and navigation controls from composer consumption. | Fixed. Stale-callback, draft, review and interlock regressions passed. Physical cutoff timing open. |
| A6 | Medium | app, navigation, study surfaces | Open Passport by voice during tutoring. Tutor audio can start on a screen without the audio controls. Topic controls show limited practice state. | Stop on route changes and keep automatic playback in Tutor. Source statuses from saved practice evidence. | Fixed. Rendered typed request and injected voice navigation passed. |
| A7 | Medium | progress, Passport | Exposed answers could enter metrics and undated records could render as recent. | Use scored eligibility consistently, filter undated activity and preserve migrated completions. | Fixed. Edge cases tested with saved, malformed and legacy records. |
| A8 | Medium | math, chemistry, biology, physics | Try a third numerical context or claim extra quadratic roots after a valid list. “Resistance stays the same” was missed in rendered Ohm’s Law practice. Photosynthesis accepted the generic word “food” as a specific product. | Support the current values and natural fixed-resistance phrase. Reject explicit extra roots, false reasoning and swapped photosynthesis roles. | Fixed for the reproduced forms. All 135 localized models and 15 short-response accumulation sequences passed. |
| A9 | Medium | check panel, app, styles | Pause, reveal or switch prompts. Feedback could be stale. A focused control could disappear and opening Settings programmatically could lose focus on Escape. | Show current feedback, distinguish assessed from next question, disclose detail on demand, and restore visible focus. | Fixed. Rendered check, dialog and keyboard paths passed. Screen reader and human contrast review open. |
| A10 | Medium | diagrams | Change a math or pH context. Diagram values could remain from the initial question. Newton’s Third Law transfer used the first scene. | Seed diagram controls from context and render skater, wall and swimmer forces on distinct objects. | Fixed. Stage change verified in Chrome and six controls exercised. Additional physical screen and boundary review open. |
| A11 | Gate | live audio, Docker, submission | Node and Chromium scripted speech inject recognition and synthesis events. Docker is absent in this environment. Participant and publication evidence require owner access. | Run physical voice and container checks and confirm official entry rules and links. | Open. |

The original Photosynthesis response already acknowledged light as energy and chlorophyll as pigment, then distinguished carbon dioxide and water as raw materials. The baseline also focused “It could be zero”, diagnosed “No motion”, recognized the mixed-script force-pair answer, preserved the current question on repeated teaching and routed explicit topic switches. Those behaviors remain covered.

## Lesson evidence

All 15 lessons completed through the actual typed UI in Chromium. The Node catalog suite exercised teaching, a likely misconception, feedback and successful reassessment in each tutor language. A separate test exercised short answers and accumulated concepts for each lesson. The 135 model answers cover three question contexts in three languages. The language review here checked authored copy and supported phrasing. Fluent speakers and a classroom teacher should review pronunciation, terminology and grade fit before a pilot.

| Lesson | Main ideas and checks |
| --- | --- |
| Newton’s First Law | Zero net force preserves velocity. A net force can change speed or direction. Rolling ball, cart and puck. |
| Newton’s Second Law | Compare acceleration at a fixed net force and use force divided by mass. Reassessment with trolleys. |
| Newton’s Third Law | Equal magnitude and opposite directions on distinct objects. Skaters, wall and swimmer. |
| Gravitation | Downward acceleration and the same free-fall acceleration when drag is absent. |
| Ohm’s Law | Current doubles when voltage doubles at fixed resistance. Checked zero voltage and fixed-resistance wording. |
| Acids, Bases and pH | Samples at pH 4, 3 and 5 are acidic. Neutral water is near pH 7 at room temperature. |
| Chemical Reactions | Fizz suggests gas formation in these examples. A chemical reaction forms new substances. |
| Atomic Structure | Neutral atoms match electrons to protons. Proton number determines the element across isotopes. |
| Photosynthesis | Carbon dioxide and water make sugar. Light provides energy and chlorophyll absorbs it. |
| Human Respiration | Aerobic respiration uses oxygen and glucose and releases usable energy. |
| Cell Structure | A nucleus holds genetic information as DNA. The membrane regulates exchange. |
| Heredity | A Tt pea plant appears tall in the stated example and can pass on the recessive allele. |
| Linear Equations | Solutions 5, 6 and 7. Subtract 3, 2 and 4 on both sides respectively. |
| Quadratic Equations | Root pairs 2 and 3, 4 and 5, and 7 and 9. Rejected negative, decimal and additional wrong claims from the tested forms. |
| Pythagorean Theorem | Diagonals 5, 13 and 17 metres. Add the squares of the legs before taking the square root. |

## Control inventory and verification

| Surface | Controls and observed result |
| --- | --- |
| Home | Start by voice opened Tutor and began injected capture. Continue restored an active transfer, revision opened the saved recommendation, Passport and All topics routed correctly. All four subject shortcuts opened and focused the corresponding group. |
| Voice Tutor | Enter and Send submitted typed messages. Manual mic start, finish, review, per-message Read aloud, Replay, Pause, Resume and Stop worked with injected speech. Restart returned to the starter. The transcript rendered student text as text. |
| Understanding Check | Hint, answer, explain differently, repeat, another, don’t know, skip and continue ran through rendered buttons and through injected recognition transcripts. All three language command labels passed parser tests. |
| Explore Topics | The 15 entries opened the expected lesson. All four native groups toggled with keyboard Enter. Started, paused, active and completed states derive from the same model as Passport. |
| Learning Passport | Empty and populated practice counts, resolved misconception, revision task, Ask what to revise, refresh and reset passed. Per-topic return controls use the same open and resume path as Explore. |
| Settings | Open, Escape, Done, focus restoration, tutor and input locale selection, speed, and hands-free start ran in Chrome. Reset cancellation and confirmation passed. The model also handles unavailable and blocked storage. |
| Navigation | Logo, primary links, Back, Forward, direct hash, refresh, invalid route and Skip to content passed in Chrome. |
| Visuals | Keyboard interaction changed the results for the six lessons. The Third Law scene switched from skaters to wall during the judging flow. Node tests verify force pairs, formulas, ranges, pH categories and toggles. |
| Responsive and accessibility | Four routes passed horizontal-overflow checks at 360, 390, 768, 1024 and 1440 CSS px. Tutor passed a 390 px layout check at 200% root text size. Reduced-motion animation was off. The focus checks above passed. Screen reader testing, formal contrast and live-device coverage remain open. |

## Execution and limits

- **Node** · `npm.cmd test` passed 99 of 99 on Node 26.13.0. Real local HTTP checks verified startup, build consistency, MIME types, cache and CSP headers, allowlisted assets, private-file 404s, HEAD, method handling and port conflict diagnostics. Project credential pattern scan returned no hits. Git history and provenance still need owner review.
- **Chromium** · Headless Chrome 158.0.8127.88 with a disposable profile opened build `837bf1eb81aa`. The initial renderer did not respond to DevTools in the managed environment. The passing local run used the browser runner’s opt-in renderer sandbox flag. The page had no blocking JavaScript errors or failed application asset requests. The optional favicon request falls outside the allowlist.
- **Voice simulation** · The judging flow used injected recognition and synthesis inside rendered Chrome. It opened from Home, took a mixed-script topic request, diagnosed the heavier-skater misconception, completed the wall check, displayed 1 of 15 in Passport and offered an actionable revision. Audio controls, recognition interlock, denied permission, vague answers, low-confidence review and hands-free recovery ran using scripted events. These tests establish application behavior with the documented events. Actual transcription, microphone, timing and audible output remain device tests.
- **Assessment** · The grader is deterministic and recognizes authored patterns, synonyms and some transcription variants. Arbitrary paraphrases or false claims can fall outside those patterns. The three-context bank is finite. After exhaustion the next assisted assessment can use familiar questions and expects independent wording. Guided rounds and hints are tracked separately from scores.
- **Docker** · Dockerfile, Compose service, Node 24 base, loopback mapping, healthcheck, build context and stop grace were reviewed. The CLI was unavailable. Build, container browser journey and graceful container shutdown remain open.
- **Submission** · Seven-page pitch deck uses actual screenshots. The 60-seat estimate describes planned capacity. No learner outcomes, public repository, YouTube video or signed-in participant confirmation were established. The organizer’s public pages give conflicting dates and live-link wording. [Event site](https://hackos.scaler.com/wispr/) · [Public dashboard](https://hackos.scaler.com/wispr/dashboard.html)

See the [manual checklist](MANUAL_TEST_CHECKLIST.md) for exact startup and Docker commands, [demo script](DEMO_SCRIPT.md) for recording, and [submission checklist](SUBMISSION_CHECKLIST.md) for the release gates.

## Files changed

| Area | Files |
| --- | --- |
| Assessment and lesson content | `public/js/assessment.js`, `engine.js`, `coaching.js`, `concept-copy.js`, `check.js`, `model-answers.js`, `transfer-questions.js`, `lesson-definition.js`, `lessons-physics.js`, `lessons-biology.js`, `lessons-math.js` |
| App, progress and rendering | `public/index.html`, `public/styles.css`, `public/js/app.js`, `check-panel.js`, `progress.js`, `passport.js`, `personalization.js`, `study-surfaces.js`, `ui-copy.js`, `visuals.js`, `visual-copy.js` |
| Automated verification | `test/app.test.js`, `test/discovery-progress.test.js`, `test/release-audit.test.js`, `test/release.test.js`, `scripts/browser-release.mjs` |
| Release materials | `README.md`, `AGENTS.md`, `PLAN.md`, `RELEASE_AUDIT.md`, `FINAL_RELEASE_AUDIT.md`, `MANUAL_TEST_CHECKLIST.md`, `DEMO_SCRIPT.md`, `SUBMISSION_CHECKLIST.md`, `PITCH_DECK.pdf` |
