# EduMate Voice implementation roadmap

**Theme** · Inclusive education  
**Working Round 2 submission target** · November 28, 2026  
**Demo audience** · Indian Class 9 and 10 students

## 1. Establish the foundation · November 27

- Build a responsive tutor room with a lesson starter, selectable tutor language, transcript, microphone status, text input, and learning loop.
- Implement one Class 9 science lesson on Newton’s Third Law. Teach with a swimming example, assess with two skaters, and reassess with a wall example.
- Cover two common misconceptions. A heavier object does not exert a larger interaction force, and the force pair does not act in the same direction. Clarify partial and ambiguous answers.
- Connect recognition to the same deterministic engine used by text input. Read lesson replies and follow-up questions aloud when the selected voice is available.
- Keep the current transcript in memory and store completed lesson IDs locally. A browser that blocks storage should still support the session.
- Provide a dependency-free Node startup, Compose configuration, and step-by-step Windows instructions. Use the test suite to verify engine transitions, progress, and speech events.

**Exit check** · A student can start the lesson in Hindi, English, or Hinglish, submit an incorrect answer, get a new explanation, and complete the reassessment using text. Browser voice integration can exercise the same flow when speech services are available.

## 2. Improve voice recognition and contextual intent · November 27

- Normalize Hindi, English, Romanized Hindi, and mixed-script transcripts before applying intent rules. Cover ordinal variants, action–reaction synonyms, and recognizable partial requests.
- Require confirmation for ambiguous fragments and bounded fuzzy matches. Accept a short yes or no in context and keep a request to hear the explanation again within the current assessment.
- Request continuous recognition per turn. Keep final and interim text visible, allow a brief pause, and offer incomplete results for editing when the browser ends the session early.
- Put the larger microphone above the typed fallback. Add clear status for listening, finalizing, reviewing, speaking, and clarification. Use the waveform as an activity indicator and honor reduced motion.
- Start tutor playback from the student’s Send action when voice is available. Keep recording and tutor playback mutually exclusive. Keep the single lesson and existing Docker setup.

**Exit check** · Automated tests cover “न्यूटन की तीसरी”, the required Hindi, English, and Hinglish request variants, clarification and confirmation, transcript correction, and simulated recognition and playback events. Live audio timing is a hardware test.

## 3. Complete the multilingual adaptive engine

- Normalize English transcribed into Devanagari and route language changes and requests for help before assessment.
- Offer explicit Hindi, English and Hinglish tutor modes alongside Auto. Keep speech input locale independently selectable.
- Add opt-in hands-free listening, provisional transcript review, playback interlock, and pause and stop controls.
- Use one assessment engine for 15 lessons across physics, chemistry, biology, and mathematics. Each has teaching and revision material, an everyday example, a hint, a misconception, and a reassessment.
- Support spoken topic discovery and a keyboard-accessible topic library. Persist structured learning outcomes in version 2 and migrate earlier completion IDs.

**Exit check** · All 15 profiles pass the teach–diagnose–reassess tests in all three languages. Simulated speech covers the hands-free handoff. Live browser and hardware checks remain a separate release gate.

## 4. Complete the product experience

- Connect Home, Voice Tutor, Explore Topics, and Learning Passport through hash navigation and keyboard focus.
- Show real subject progress, first recorded check per topic, reassessment outcomes, unresolved and resolved misconceptions, revision suggestions, and dated learning activity.
- Use saved checkpoints to continue a lesson. Offer multilingual voice navigation and revision commands that use the same evidence as the Passport.
- Connect six interactive diagrams to their lessons. Newton’s Third Law changes from the skaters to the wall when the student reaches reassessment.
- Keep recognition and synthesis settings separate. Add playback speed, pause, stop, and a two-step history reset.

**Exit check** · The simulated demo covers Home voice entry, Newton teaching, a wrong answer, the wall reassessment, the resulting Passport evidence, and a targeted revision recommendation.

## 5. Audit educational and release reliability

- Reproduce the Newton’s First Law conversation. Coach the ambiguous answer and diagnose “no motion” when the object is already moving.
- Test short answers and misconceptions across the 15 rubrics. Ask about the missing concept and escalate from a focused question to a hint, a simpler explanation, and another example.
- Distinguish uncertain lesson answers from unreliable transcripts. Add hands-free pause reasons, a bounded silence retry, and a return to listening after a corrected submission and tutor playback.
- Localize navigation, settings, status messages, topic greetings, and diagram controls. Show completion state in the topic library.
- Validate local HTTP serving, health, fresh assets, and access boundaries. Check the Docker configuration and keep the browser and container release gates separate from automated tests.

**Exit check** · Cover the exact reported conversation and the complete judging demo as regressions. Use the [final release audit](FINAL_RELEASE_AUDIT.md) for the current browser, live audio and Docker evidence.

## 6. Product audit and device validation · Before the November 28 target

- Run the checks in [RELEASE_AUDIT.md](RELEASE_AUDIT.md). Confirm the running build matches `/healthz` and the footer. Start a separate instance on 8081 if another server occupies 8080.
- Verify the Understanding Check displays the evidence and next action. Test all eight controls by click and speech, including pauses across reloads and the prompt after revealing an answer.
- In Photosynthesis, say “light and chlorophyll”. Check that the tutor acknowledges their roles, distinguishes raw materials and food, and asks a new question.

- Use a physical microphone on Windows. Start with “न्यूटन की तीसरी”, review and send the transcript, then listen to the explanation and question. Give the force misconception, listen to the alternative, and pass the new question by voice.
- Record the browser, version, recognition locale, selected playback voice, whether a network connection was needed, and the exact outcome for each mode. Check live microphone state and visible transcripts.
- Test Auto and an explicit speech-input locale independently. Try the English answer that transcribes as “बोथ फोर्सज अरे इक्वल एंड देयर डायरेक्शंस आर अपोजिट”.
- Exercise hands-free playback, re-arming after audio, pause, stop, and returning from another tab. Try an uncertain transcript and confirm that Send or an explicit resume is required.
- Try a short pause mid-phrase and an unfinished “न्यूटन का”. Check transcript correction, confirmation, denied permission, disconnected microphones, unsupported recognition, and unavailable Hindi voices. Verify that recognition stays off during playback. Repeat the entire flow with the keyboard and text input.
- Check mobile and desktop layouts, visible focus, screen reader labels, readable text zoom, restart behavior, and reload persistence. Verify that transcript text never enters localStorage.
- Walk through the README’s three-minute demo without seeded progress. Verify the new Home and Passport layouts at phone and desktop widths. Try the six diagrams using only the keyboard and compare the reported values.
- Fix blockers in the demo and document browser-specific limits. Keep an exact typed demo path available.

**Exit check** · At least one live voice path from start through reassessment passes. The typed path remains usable on browsers without speech support.

## 7. Prepare and submit · November 28 working target

- Verify local startup from a fresh checkout with no npm install and no keys. Run `npm.cmd test`.
- On a machine with Docker Compose, run `docker compose config` and `docker compose up --build --wait`. Check `docker compose ps` and the mapped `/healthz` endpoint. Run the same lesson and assets in the browser, then run `docker compose down`.
- Review the repository for credentials and machine-specific configuration. Confirm the Compose file is at the repository root and the original code meets the submission threshold.
- Record and publish a public or unlisted YouTube walkthrough under three minutes after the live journey passes. Review the [PDF pitch deck](EDUMATE_VOICE_FINAL_PITCH.pdf) and include the current browser coverage in the submission.
- Confirm the official Round 2 deadline, eligibility, AI-assisted coding policy, and any requirement to use Wispr Flow. Publish the public GitHub repository with owner approval and verify the repository and demo links.

**Release gates** · Verified live voice demo, passing typed fallback, confirmed Docker startup, accurate README, approved public repository, and submitted entry.

After submission, use live feedback across accents and devices to refine speech recovery, Hindi and Hinglish wording, and rubric coverage.

## Final release handoff

Use the [manual test checklist](MANUAL_TEST_CHECKLIST.md), [timed demo script](DEMO_SCRIPT.md) and [submission checklist](SUBMISSION_CHECKLIST.md) together. The organizer’s public dates differ across pages. The signed-in Round 2 form controls the official cutoff and required fields. [Official event site](https://hackos.scaler.com/wispr/) · [Organizer dashboard](https://hackos.scaler.com/wispr/dashboard.html)
