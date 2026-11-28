# EduMate Voice release audit history

See [FINAL_RELEASE_AUDIT.md](FINAL_RELEASE_AUDIT.md) for current findings, corrective actions and release gates. The observations below refer to the earlier workspace and build `a83bc97f82ae`.

Working target **28 November 2026**. The public organizer site lists Round 2 as 27–29 November. The participant portal remains the source for the exact submission deadline, rules, and AI-assisted coding eligibility. [Scaler × Wispr Flow event](https://hackos.scaler.com/wispr/)

**Automated** records a passing test. **Reviewed** records source inspection. **Device** requires a browser or hardware check. **Owner** requires submission account access or human confirmation.

## Initial findings on 27 November

- PID 12548 listened on loopback port 8080. Its Home page and selected JavaScript assets matched workspace file hashes at inspection. It returned 404 for `/healthz` and used `no-cache`. The workspace server expected a health route and `no-store`. An older running server entry point can serve newer files from disk. The process command line and working directory were unavailable through Windows Management Instrumentation. Browser cache and retained session state were not established as causes. The original process and its browser data were left in place.
- The current engine already focuses “It could be zero” and diagnoses “No motion” for Newton’s First Law. The Devanagari phonetic force-pair answer passes Newton’s Third Law. “Light and chlorophyll” yields uncertainty in photosynthesis, and “Explain differently” does not match the supported help phrases.
- The tutor displays replies and a stage strip, with no common explanation of what the grader accepted. Earlier progress merges hints with later outcomes and lacks answer-reveal counts.
- Node is available. Docker and a configured Git repository were not available at inspection.

## Pages, navigation, controls, and settings

| Area and controls | Intended action | Initial behavior or defect | Correction and verification | Status |
| --- | --- | --- | --- | --- |
| Header logo; Home, Voice Tutor, Explore Topics, Learning Passport; skip link; Back/Forward | Open matching view and move keyboard focus | Hash routes and focus exist | Hash routes restore view and focus in navigation tests. Localized accessible names added. Verify the skip link and focus in a browser. | Automated / Device |
| Home Start by Voice | Route to Tutor and activate mic from the click | Activates mic if supported and otherwise focuses text | App fixture starts capture from Home and completes the simulated demo. Text fallback is present. Live permission and fallback need a device. | Automated / Device |
| Home Continue, Start revision, Passport link, All topics, four subject cards | Resume checkpoint, revise live evidence, open destination or subject group | Uses saved data and native subject expansion | Checkpoint tests restore a paused question. Review of Home handlers confirms library and subject routing. Verify these controls with keyboard input. | Automated / Device |
| Explore four expandable subject groups and 15 topic buttons | Show/select lessons and distinguish active and completed | Teaching works; old lesson chat stays mixed | Topic selection opens and resets the session context in app tests. Catalog tests cover all 15 topics. Verify each group and selection through the browser. | Automated / Device |
| Tutor Speak/Finish, text field/Send and lesson starter | Capture and edit transcript, submit one turn | Prefixed/native recognition and text fallback work in simulation | Speech fixture covers interim, final, early end, review/edit, and error recovery. Physical capture remains open. | Automated / Device |
| Tutor Replay explanation, per-reply Read aloud/Stop, Pause/Resume audio, Stop audio | Replay and interrupt speech without opening the mic | Utterance checks exist | Adapters cover playback start/finish/failure, disabled capture, pause, and stop. Device audio still needs verification. | Automated / Device |
| Tutor Hands-free start/pause/resume, Stop, Restart | Opt in, recover or stop, restart current lesson | Bounded silence retry and draft review exist | Tests cover the playback interlock, mic denial, configured pause, and bounded silence retry. Confirm actual restart and Stop on hardware. | Automated / Device |
| New Understanding Check, Hint, Show answer, Explain differently, Repeat question, Try another, I don't know, Skip, Continue | Inspect evidence, learn and retry without false completion | Disclosure and most explicit actions absent | Controls share the engine with spoken intents. Tested all phrases in three languages, and simulated reveal, pause, resume and switching in the app. | Automated / Device |
| Passport Ask what to revise, Start revision, per-item Revisit | Open tutor, deliver evidence-based revision | Uses Passport topic/misconception IDs | Simulated judging path reaches the Passport and starts revision from saved evidence. Review handlers for each recommendation row in the browser. | Automated / Device |
| Settings Open/Done/Escape; Hindi, English, Hinglish, Auto; input locale; four speeds; hands-free | Configure voice with independent playback and recognition settings | Persists language/locale/speed and pauses capture | Persisted choices, localized accessible names and simulated language/playback switching checked. Native dialog Escape and focus remain a browser check. | Automated / Device |
| Learning data Reset/Keep/Clear | Explicitly confirm before clearing current and migrated records | Uses two-step confirmation | Confirmed reset suppresses legacy results. Tests cover blocked storage and malformed data. Check cancel and switching tabs in a disposable browser profile. | Automated / Device |

## Learning and voice state

| State or intent category | Intended behavior | Initial finding | Correction and check | Status |
| --- | --- | --- | --- | --- |
| Listen and topic requests, scoped fallback, ambiguous Newton confirmation | Select a supported topic or ask one clarification | Deterministic aliases with bounded fuzzy confirmation | Intent tests cover unambiguous short forms, bounded fuzzy matching, unsupported topics, and mixed requests. | Automated |
| Teach, Test | Deliver topic explanation and ask an identified question | Test is tracked; Teach was inferred from position | Stage reflects active audio and the current rubric. The simulated demo verifies teaching and its follow-up question. | Automated |
| Diagnose, Adapt, Reassess | Evaluate evidence, teach differently when needed, ask a different question | Wrong answer moves to reassessment; strip conflates traversed and required stages | Stage reflects recorded evidence, active alternate teaching and the actual question variant. Tests cover rerouting after a misconception and alternate without remediation. | Automated |
| Complete, Remember, Recommend | Record evidence-based completion and prepare revision | Progress writes and recommendation exist; assistance not distinguished | Correct evidence completes the check, saved outcomes mark Remember, revision copy is generated from the lesson and Passport history. | Automated |
| Correct, partial, incorrect, uncertain, clarification request, answer request | Give actionable, honest evidence | Four grader classes; support requests not structured | Structured results feed the UI and stable fields feed Passport. A question with a revealed answer cannot complete the check. | Automated |
| Voice help and control | Repeat/explain/hint/clarify, reveal, alternate, skip/resume; pause/resume/stop | Some common phrases and controls absent | All eight learning commands have matched phrases in Hindi, English and Hinglish. Learning pause is separate from voice pause. | Automated / Device |
| Personalization and language | Progress, weaknesses, learned, revision, previous lesson, show topics/home/tutor, switch language | Rules route current sessions | Command, localization, transcript heuristic and checkpoint tests pass. Human review of phrasing and pronunciation remains. | Automated / Owner |
| Recognition states | Ready, permission, listening, interim, finalizing, review, error, unsupported | Browser adapter and local recovery exist | Unit and integration tests cover permission error, interim/final, missing events, recognition confidence, and canceled callbacks. Browser-provider and device cases remain. | Automated / Device |
| Playback states | Queued/speaking/paused/finished, missing voice, playback error | Interlock and watchdog exist | Unit and integration tests verify interlock, pause, voice selection, unavailable audio, error and recovery watchdog. Device sound remains open. | Automated / Device |

## Lesson, assessment, and diagram inventory

All topics have localized initial teaching, an assessment, a misconception route, an alternative/reassessment, hints and a revision task. Class labels are suggested practice levels. Fluid Hindi and Hinglish copy and school alignment require human review.

| Lesson | Required evidence and initial risk | Correction or release check | Status |
| --- | --- | --- | --- |
| Newton’s First Law | Continued motion with zero net force; nonzero net force changes velocity. Current workspace cases pass | Verify exact two-turn sequence and no unsupported misconception | Regressed exact two-turn sequence. Focused uncertainty creates no error and ‘No motion’ diagnoses natural-stop. Transfer example follows. | Automated 
| Newton’s Second Law | Lower acceleration at fixed force and use force divided by mass | Test paraphrases and reversed relation; force/mass slider formula | Tests cover half/lower acceleration, the reverse misconception and transfer. The force/mass diagram computes a = F/m. | Automated 
| Newton’s Third Law | Equal magnitude and opposite directions on different objects; phonetic case passes | Confirm distinct objects in two contexts and verify skater/wall force diagram | Exact phonetic answer passes. Skater and wall model answers name distinct objects. Diagram tests check equal opposite forces. | Automated 
| Gravitation | Downward and equal free-fall acceleration in absence of drag | Test “both land together,” heavier-first misconception and variables | Localized model answers express downward and equal acceleration without drag. Tests preserve the heavier-first misconception. | Automated 
| Ohm’s Law | Current doubles at constant resistance | Verify fixed-temperature assumption and voltage/resistance sliders | Initial and reassessment models state the fixed-resistance condition. Diagram tests cover zero voltage and V/R. | Automated 
| Acids, Bases and pH | Low pH is acidic, relative to 7 at 25 °C | Test common opposite claims and pH 0/7/14 | Feedback handles basic/acidic confusion. Diagram tests pH 0, 7 and 14 for aqueous solutions at 25 °C. | Automated 
| Chemical Reactions | Gas evidence and formation of a new substance | Distinguish observations and chemical products, avoid “all bubbles equal reaction” | Models link bubbles to new gas in the specific scenario. Wrong physical-change responses trigger alternative teaching. | Automated 
| Atomic Structure | Eight electrons for neutral oxygen and proton count identifies the element | Verify electron/neutron/proton roles | Initial and reassessment models distinguish proton count and neutral oxygen’s eight electrons. Neutron-based identity is rejected. | Automated 
| Photosynthesis | Carbon dioxide, water and glucose. Light/chlorophyll response currently uncertain | Recognize energy and pigment as additional knowledge; diagnose input confusion; verify light/water diagram | Shared rubric recognizes energy and pigment knowledge, diagnoses substituted raw materials, and asks about a different plant. Correct role statements avoid the misconception. | Automated 
| Human Respiration | Oxygen, glucose and energy are the relevant inputs/result | Test lungs-only claim and swapped roles | Localized model checks oxygen, glucose and usable energy. Negation and lungs-only response cases covered. | Automated 
| Cell Structure | DNA and selective membrane exchange | Test which structure carries DNA and the all-substances misconception | Localized models distinguish stored DNA and membrane permeability across leaf and cheek cells. | Automated 
| Heredity | Tall Tt phenotype and transmission of recessive allele | Check phenotype vs genotype and localized follow-ups | Models separate Tt’s tall phenotype from passing the recessive allele. Tests reject disappearance claims. | Automated 
| Linear Equations | 5 with subtracting 3 on both sides, then 6 with subtracting 2 | Reject incorrect reasoning with an otherwise correct number | Validate explicit wrong solutions and wrong subtraction operands. Test model answers for both questions. | Automated 
| Quadratic Equations | Both roots 2 and 3, then 4 and 5 | Verify exact claimed values, signed/decimal distractors and conflicting extra roots | Parse rooted value lists and reject extra, signed and decimal distractors. Test both question variants. | Automated 
| Pythagorean Theorem | 5 m and sum of squares, then 13 m and sum of squares | Reject swapped lengths or false arithmetic; verify adjustable geometry | Check explicit square-sum arithmetic against the current triangle; test squared notation and incorrect arithmetic. | Automated 

## Persistence, errors, and mandatory submission requirements

| Item | Intended behavior | Initial finding | Corrective action and verification | Status |
| --- | --- | --- | --- | --- |
| `edumate-voice.progress.v1` | Carry forward completion IDs | Read for migration | Legacy completion IDs affect valid topic totals and confirmed reset suppresses them. | Automated |
| `edumate-voice.learning.v2` | Outcomes, hints, recent activity, checkpoint; browser-local | Raw replies not persisted; no assistance/reveal detail | Persists separate reveals, assistance, existing outcomes and paused question. Corruption, migration and raw-text exclusion covered. | Automated |
| `edumate-voice.settings.v1` | Persist tutor language, recognition locale and playback speed | Saved separately | Existing settings store retains language, recognition locale, and speed. Device voices and native controls remain open. | Reviewed / Device |
| Session-only chat/check and speech state | No raw audio storage, clear topic context | Transcript shared across topics | Changing topic clears previous transcript and check. Integration tests inspect the rendered scope. Student input uses text nodes. | Automated |
| Browser/build identity and port | User can identify the actual server and asset version | Older responder on 8080, app lacks build stamp | Fresh 8081 health, footer, and JavaScript response agree. Startup snapshots prevent older HTML from mixing with newly edited modules. Incumbent server untouched. | Verified locally |
| Public GitHub source | Live public repository | Workspace has no Git metadata | Review exclusions and sources; owner publishes and confirms link | Owner |
| Mandatory Compose and startup without keys | Build, health and core flow through Compose | Compose file exists; Docker unavailable | Local Node startup and health verified without installation or app keys. Inspected Docker files. Docker CLI unavailable. | Local verified / Docker open |
| Original hackathon code, approximately 300 lines or more | Confirm event provenance and eligibility | Workspace source can be counted; contest provenance is a separate assertion | Owner verifies history, timing and AI-assisted coding rules | Owner |
| Voice-first core journey in India | Show teaching, diagnosis, reassessment, memory and recommendation | Simulated demo exists; live tests pending | Simulated teaching, diagnosis, reassessment, and revision pass. Physical capture and playback remain open. | Automated / Device |
| Public/unlisted demo at most three minutes | Record genuine behavior and publish a valid YouTube link | No recording or URL supplied | Prepare capture plan; owner records or authorizes publication | Owner |
| PDF pitch deck | Cover problem, solution, users, estimated audience, dependencies, contingency and launch | No artifact found | Seven-page pitch created and rendered. Audience estimate is a proposed classroom capacity with no measured adoption claimed. | Artifact verified |
| Optional live deployment | Hosted copy if the owner wants it | Local-only verification planned | Treat as optional; owner chooses publication | Owner |

## Interactive diagram controls

The diagrams use labelled native inputs and a localized text summary. Browser keyboard use, screen reader output, and appearance at different widths remain device checks for all six.

| Diagram and controls | Expected result | Verification and status |
| --- | --- | --- |
| Newton’s Third Law, force slider | Equal magnitudes on the two distinct objects. Skaters and wall are different scenes. | Tested opposite directions and clamped maximum. Simulated tutor switches scene on reassessment. **Automated / Device** |
| Newton’s Second Law, net force and mass sliders | Acceleration is net force divided by mass. | At 12 N, 4 kg gives 3 m/s² and 8 kg gives 1.5 m/s². **Automated / Device** |
| Ohm’s Law, voltage and resistance sliders | Current is voltage divided by resistance for the ohmic resistor at fixed temperature. | 9 V and 3 Ω give 3 A. Zero voltage gives zero current. **Automated / Device** |
| Photosynthesis, light and water toggles | The simplified leaf makes glucose when both are available. Carbon dioxide is fixed in this model. | Both individual off states stop the model. **Automated / Device** |
| Pythagorean Theorem, first and second leg sliders | The displayed diagonal is the hypotenuse of a right triangle. | Legs 5 m and 12 m produce 13 m. **Automated / Device** |
| Acids, Bases and pH, pH slider | Acidic below 7, neutral at 7, and basic above 7 for an aqueous solution at 25 °C. | Boundaries checked at 0, 7, and 14. **Automated / Device** |

## Evidence and remaining release gates

- `npm.cmd test` passed **94 of 94** tests on Node v26.13.0. Syntax checks passed for the server and public JavaScript. Static HTML validation found 98 unique IDs, 25 buttons with declared types, and 20 valid label references.
- The fresh port 8081 instance served build `a83bc97f82ae` in the footer, health response, and JavaScript and CSS headers. The existing 8080 endpoint still returned 404 for health at the final check.
- The local HTTP test starts the project in a fresh process with no app credentials. It checks health, build agreement, module reachability, cache controls, method handling, and rejection of requests for repository files.
- The automated core flow uses simulated recognition and synthesis. The independent engine checks cover all 15 lessons and both question variants in Hindi, English, and Hinglish. Fluent speakers and teachers should review scientific wording and reading level before a classroom pilot. [NCERT Grade 9 syllabus](https://ncert.nic.in/pdf/announcement/Syllabus_Secondary_Stage_Phase_I_Grade_9_Part_2.pdf)
- Some alternate questions apply the same concepts in a new setting and can share model-answer wording. The Passport treats a correct answer following a reveal as assisted practice. Arithmetic evaluation covers the authored exercises and common answer forms.
- Headless Chrome reached DevTools and timed out on `Runtime.evaluate`. Rendered desktop, tablet, and mobile reviews, screen reader checks, physical microphone capture, and audible playback remain open.
- Docker Compose and its health command were reviewed. The container build, runtime and shutdown could not be executed here because the Docker CLI was unavailable.
- [PITCH_DECK.pdf](https://github.com/vishnuvardhanrajuc/edumate-voice/blob/0042f353875021d855299243186c4197cc917122/PITCH_DECK.pdf) has seven pages. The proposed two-class pilot uses 60 learner seats as a planning estimate. Public GitHub and YouTube links still require publication. Confirm the participant deadline, AI-assisted coding eligibility, code provenance, and any Wispr Flow requirements in the organizer portal.

## Manual validation before recording

1. In the workspace PowerShell terminal run `$env:PORT = '8081'`, then `npm.cmd start`. Open `http://localhost:8081`. From another terminal run `Invoke-RestMethod http://localhost:8081/healthz` and match its build ID to the footer. Use the same hostname for lesson checks and reloads.
2. Start on Home in Hindi. On a supported browser with a microphone, say “न्यूटन की तीसरी”. Test pausing mid-phrase, correcting the transcript and sending once. Wait for the tutor’s explanation and question, verify that the mic stays off during playback, then answer the skater question. Test the known phonetic Devanagari transcript by speech if the browser produces it and by pasting the fixture text.
3. Give the heavier-skater misconception and answer the wall question. Check the diagram switches, the assessment shows equal and opposite forces, and the Passport shows one completed topic and a resolved misconception in a fresh profile. Ask what to revise.
4. Test permission denial, unsupported recognition, unavailable Hindi synthesis, and a disconnected mic if available. Check Stop, audio pause/resume, navigation during a turn, hiding the tab, and changing tutor language during active speech. Try the same lesson with the keyboard and no microphone access.
5. Type “light and chlorophyll” in Photosynthesis and verify the correction and spinach question. Check all eight Understanding Check controls once by keyboard and once by speech. Reveal an answer and confirm it only increments reveals. Skip an alternate question, reload, and resume from Home.
6. At desktop, tablet and phone widths, check the four pages with no horizontal overflow. Test the settings dialog, keyboard focus, screen reader landmarks and labels, reduced motion, text zoom, and all six diagrams. Confirm that canceling reset preserves results. Confirm reset in a disposable profile.
7. On a machine with Docker, run `docker compose config`, `docker compose up --build`, and `docker compose ps`. Verify health, the footer build, the core flow, and graceful shutdown. Finish the organizer’s mandatory submission checks with the project owner.

## Demo recording plan

- **0:00–0:30** Introduce the student and open the tutor by voice. Show the actual transcript and correction control.
- **0:30–1:20** Hear the first explanation and question. Answer with the heavier-skater misconception. Show the diagnosis and wall diagram.
- **1:20–2:15** Answer the new question. Show the completed check, the corresponding resolved misconception, and the next practice suggestion in the Passport.
- **2:15–2:45** Show Hindi, editable transcript and typed fallback, then the release footer and Docker instructions. Keep the final upload at or below three minutes.

