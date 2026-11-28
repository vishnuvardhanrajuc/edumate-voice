# EduMate Voice release checks

Expected build `98348bcdbc2f`. Record the browser and version, OS, recognition locale, tutor language, device, date and outcome. The [release audit](FINAL_RELEASE_AUDIT.md#final-release--27-november-2026-ist) records the completed automated checks. Keep simulated recognition results separate from physical microphone and speaker results.

## Startup and Docker

From Windows PowerShell in the project folder:

```powershell
npm.cmd test
node scripts/browser-release.mjs
npm.cmd start
Invoke-RestMethod http://localhost:8080/healthz
```

Run `Invoke-RestMethod` in a second terminal. Compare the build in the footer, health payload and `X-EduMate-Build` header. Use `$env:PORT = '8081'` before startup if port 8080 belongs to something else. Stop the local instance with Ctrl+C before using the same port for Docker.

```powershell
docker compose config
docker compose up --build --wait
docker compose ps
Invoke-RestMethod http://localhost:8080/healthz
# Complete the typed judging flow at http://localhost:8080.
docker compose down
```

If local port 8080 is already in use, set `$env:EDUMATE_PORT = '8081'` for the Compose commands and browse port 8081. Confirm the first run from a fresh browser profile before taking screenshots or recording.

## Physical microphone and playback

- [ ] Use Home’s voice button, allow the microphone, speak a topic name, review live text and Send. Repeat with permission denied, disconnected input, a browser without recognition and a missing Hindi voice.
- [ ] Test Hindi “न्यूटन की तीसरी”, English and Hinglish in an explicit recognition locale. Check a mid-sentence pause, a truncated phrase and a low-confidence transcript. Edit the transcript before Send and confirm one student turn. Check that an existing typed draft survives recording, navigation and cancellation.
- [ ] Verify queued and active playback gate the microphone, and capture gates Read aloud. Exercise per-message Read aloud, Replay explanation, Pause, Resume, Stop and the four speeds.
- [ ] Start hands-free in Settings and in Tutor. Check the listening pause reason, one retry on silence, recovery after correcting a transcript, academic clarification followed by continued listening, Stop, leaving Tutor, switching tabs, and changing tutor or recognition settings while active.
- [ ] Walk through [the demo script](DEMO_SCRIPT.md) with a physical mic and audible playback. After a valid completion, say “I don’t know” in hands-free revision and listen for useful help. Repeat by keyboard and text. Refresh in Passport and confirm legitimate saved evidence survives.

## Controls and accessibility

- [ ] Home voice, Continue, recommended revision, Passport, each of the four subject tiles and All topics work in empty and returning states.
- [ ] Tutor microphone, Send and Enter, Restart, audio controls, recent transcript, check hint, model answer, different explanation, repeat, another question, don’t know, skip and continue all remain reachable. Exercise all eight by speaking their visible labels.
- [ ] Explore expands and collapses four groups and opens the 15 lessons. Verify visible selection and paused, completed, in-progress and revision-needed status.
- [ ] Passport shows a first-answer denominator, completion count, subject totals, reassessments, learning activity, actionable revision and a return path for each practiced topic. Verify an earlier completion remains after another attempt.
- [ ] Settings opens and closes by Done and Escape, restores focus, keeps speech locale separate, changes speech speed, explains privacy and cancels or confirms learning reset. Reset must clear the previous lesson and legacy progress as well.
- [ ] Visit every page by navigation and direct hash. Test Back, Forward, refresh, invalid hash and Skip to content. At 320, 360, 390, 768, 1024 and 1440 CSS pixels, check overflow and controls. Test 200% text size, keyboard focus, reduced motion, and names and announcements in NVDA or your available screen reader.
- [ ] Try every control on all six diagrams using the keyboard. Compare values at the boundaries. In Newton’s Third Law check the skaters, wall and swimmer scenes. Check native-speaker review of Hindi and Hinglish in the explanations, settings, help, results, voice status and diagrams.
