# EduMate Voice

**Don't just get answers. Get understood.**

Students can repeat a definition and still have a misconception about how it applies. EduMate Voice is a Hindi-first, voice-first tutor for Indian Class 9 and 10 students that asks short follow-up questions to check understanding. It follows **Listen → Teach → Test → Diagnose → Adapt → Reassess → Complete → Remember → Recommend**.

The deterministic engine checks selected concepts in 15 Class 9 and 10 science and mathematics lessons. It combines multilingual phrase patterns, local claim context, explicit misconception rules and arithmetic checks. The frozen release build is `98348bcdbc2f`. Detected contradictions and competing claims that need clarification receive an unscored follow-up. Some valid paraphrases need that follow-up, and a wrong claim outside the supported patterns can still be missed. The Passport records practice evidence for these questions. See the [assessment safety audit](ASSESSMENT_QA.md#final-release-regression) for evaluation results and remaining limits.

## Start on Windows

1. Open the `edumate-voice` folder in VS Code.
2. Open **Terminal → New Terminal**. In PowerShell, confirm that Node.js is available with `node --version`. Use Node.js 22 or newer. A machine without Node can use the Docker option below if Docker Desktop is already available.
3. Run this command in the project folder.

   ```powershell
   npm.cmd start
   ```

4. Open [http://localhost:8080](http://localhost:8080) in your browser. Leave the terminal running while you use the app. Press **Ctrl+C** in the terminal to stop the server.

The app has no npm dependencies and does not require an install step, API keys, or a paid account. If PowerShell blocks `npm.ps1`, keep using `npm.cmd` or run `node server.js`. If port 8080 is already in use, run `$env:PORT = '8081'` in the same PowerShell terminal, start the server again, and open [http://localhost:8081](http://localhost:8081).

Both startup methods work without a `.env` file. For direct Node startup, set `HOST` or `PORT` in the shell to override `127.0.0.1:8080`. Docker Compose accepts `EDUMATE_PORT` from the shell or a project `.env` file. See the optional settings in [`.env.example`](.env.example).

The server serves one build per process. Restart it after editing source files. Compare the code in the app footer with the `build` value in `Invoke-RestMethod http://localhost:8080/healthz` (or use 8081 for your alternate instance). Progress belongs to each browser origin, including its port. Starting on 8081 leaves 8080 progress in place.

## Start with Docker Compose

With Docker Desktop running in Linux container mode, open PowerShell in the project folder and run the configuration check and start the app.

```powershell
docker version
docker compose config
docker compose up --build
```

From a second PowerShell terminal in the same folder, check the container and its health endpoint.

```powershell
docker compose ps
Invoke-RestMethod http://localhost:8080/healthz
```

Wait for the service to show **healthy** and the endpoint to return `status: ok`. Open [http://localhost:8080](http://localhost:8080) and try the judging demo. The first build may download the Node base image. The container serves port 8080 and Compose publishes it on the host loopback interface. Press **Ctrl+C** in the first terminal and run `docker compose down` to remove the containers and network. [Docker Compose startup documentation](https://docs.docker.com/reference/cli/docker/compose/up/)

If port 8080 is in use, set the host port in the Compose terminal before starting.

```powershell
$env:EDUMATE_PORT = '8081'
docker compose up --build
```

Use [http://localhost:8081](http://localhost:8081) and its `/healthz` endpoint for that run. The Docker CLI was unavailable in the release audit environment. Build, container health, and signal shutdown still need verification on a Docker installation.

## Browser requirements and privacy

- Use a current browser at `http://localhost` for the demo. Speech recognition needs the browser’s recognition API and microphone permission. Spoken replies need the browser’s synthesis API and a suitable installed or browser-provided voice. Start the local server before opening the app.
- Browser speech services may need internet access and may process audio externally. The curated lessons, text input, diagrams, and Learning Passport use no app-hosted speech service or paid API. A browser without voice support can run the typed workflow. [Web Speech API specification](https://wicg.github.io/speech-api/)
- Learning history and speech preferences are stored in the browser, separately for each origin and port. EduMate Voice retains transcripts in the current page only and does not store recordings. Settings offers a confirmed history reset.

## Try the adaptive lesson

**Home** offers voice entry, your saved lesson, revision advice, and subject discovery. **Voice Tutor** contains the mic, text fallback, transcript, learning stage, and a diagram when the lesson supports one. **Explore Topics** groups the 15 lessons by subject. **Learning Passport** shows outcomes from actual practice.

The tutor defaults to Hindi. Open **Settings** to choose **English**, **Hinglish**, or **Auto**, or say “Switch to English” and send it. Auto uses language cues in the transcript, including some English words written in Devanagari. **Speech input language** can independently use Hindi or English (India). Its automatic setting chooses a browser locale for the next turn.

1. Tap the microphone and allow access when prompted. Say the first phrase in your chosen language. Tap the mic again to finish, or wait for the recording to end. Review the transcript, edit it if needed, and choose **Send**. You can also type the phrase or click the lesson starter.
2. Read or listen to the explanation and the question about two skaters. Submit the misconception below to see the tutor address it and switch to an example about pushing a wall. The microphone is unavailable while tutor audio is queued or playing.
3. Answer the wall question. The progress card records one completed lesson when your answer includes both the size and direction of the forces.

| Language | Start the lesson | Try a misconception | Pass the reassessment |
| --- | --- | --- | --- |
| Hindi | न्यूटन का तीसरा नियम समझाओ | भारी स्केटर ज़्यादा बल लगाता है। | दोनों बल बराबर हैं और विपरीत दिशाओं में लगते हैं। |
| English | Explain Newton’s Third Law. | The heavier skater pushes harder. | The forces are equal and opposite. |
| Hinglish | Newton ka third law samjhao. | Heavy skater zyada force lagata hai. | Dono forces barabar hain aur opposite directions mein lagti hain. |

“न्यूटन की तीसरी”, “Newton third law”, “Newton ka teesra law”, and “Action reaction samjhao” also start the lesson. “न्यूटन” on its own prompts a short question. Reply “हाँ” or name the law to continue.

Try “Give me a hint”, “एक बार फिर से समझाओ”, “Explain it in simple words”, or “Give another example” during the check. The tutor keeps your place. Choose a new subject in the **Topic library**, or ask “Explain photosynthesis”, “मुझे प्रकाश संश्लेषण समझाओ”, or “I want to learn quadratic equations.” For a one-turn language choice, try “Photosynthesis simple Hindi mein samjhao.”

The **Understanding Check** shows the assessed question, your response, evidence, missing concepts, conflicts when found, and what to do next. Use the buttons or say “Give me a hint”, “Show correct answer”, “Explain differently”, “Repeat question”, “Try another question”, “I don’t know”, “Skip for now”, or “Continue learning”.

Each lesson has an initial question and two transfer contexts. The app records model reveals separately and moves to an unseen question. After all three reveals, guided practice ends and **Continue learning** opens a new assisted check round without replaying the lesson. Some questions can be familiar. An exact copy of a shown model answer earns no assessment credit in that session. **Restart** starts a new conversation and keeps your learning history.

Home and Tutor show topics started alongside unique topics completed. The Passport records independent and assisted passes, partial and incorrect replies, first scored initial answers per topic, hints, reveals, later evidence and revision recommendations. A topic can stay completed while a new attempt creates an item to revise. Each practiced topic keeps its own checkpoint on the same browser and origin.

### Three-minute judging demo

1. Open **Home** and click **Start learning by voice**. Say “Explain Newton’s Third Law.” Review and send the transcript. Use Settings to choose English if preferred.
2. Change the diagram’s **Force on each object** slider. The arrows always have equal lengths and point away from each other on distinct objects.
3. Say “The heavier skater pushes harder.” Send it and listen to the feedback. The diagram switches to a hand and a wall for reassessment.
4. Say “Both forces are equal and opposite.” Then say “Show my progress.” On a fresh learning history, the Passport displays **1 / 15**, one passed reassessment, and the heavier-skater misconception marked **Resolved on reassessment**.
5. Click **Ask what to revise** and say “What should I revise next?” The tutor recommends drawing equal force arrows for the heavy and light skaters. Select **Start revision** on Home or the Passport to revisit that topic.

The same journey works by typing the lines into Voice Tutor if recognition or playback is unavailable. The [timed demo script](DEMO_SCRIPT.md) has the recording cues.

### Hands-free mode

Choose **Start hands-free** or **बिना बटन दबाए बात करें**. The tutor can submit a clear transcript, offer a clarification if the answer is vague, and listen again after playback. If the transcript needs review, edit it and press **Send**. Listening resumes after the tutor’s reply. Silence gets one retry. The interface shows the reason when listening needs to pause, including device errors, playback issues, leaving the tutor, or changing tabs. Use **Resume hands-free** after resolving the issue, or use the manual mic and text controls.

### If voice is unavailable

- Use the text box if speech recognition is unavailable, permission is denied, or a transcript is inaccurate. If you want to retry, check the site’s microphone permission and the Windows input device before clicking the mic again.
- The browser handles recognition and may send microphone audio to its speech service. EduMate Voice stores structured learning outcomes in this browser and origin. The app does not persist audio or transcripts.
- Hindi playback needs a Hindi voice available to the browser. When it is missing, the reply stays readable. English and Hinglish playback depend on available browser voices. Hinglish uses Hindi recognition and an English playback voice for the Roman-script text, so mixed-language accuracy and pronunciation vary.
- Choose **Replay explanation** for the current lesson, or **Read aloud** on a tutor reply. Use **Pause audio** where browser playback supports it and **Stop audio** to end playback. Adjust playback speed in **Settings**. **Restart** clears the conversation and keeps saved learning progress.
- The app requests continuous recognition during each turn and asks the browser to finish after about 2.5 seconds of inactivity once speech is detected. The browser can end recognition sooner. Partial text that is still available is offered for review. The waveform reflects application activity. [Web Speech API specification](https://wicg.github.io/speech-api/)

### Verify with a real microphone

First, verify the reported case in **Voice Tutor** with English selected. Start Newton’s First Law. Say or type “it could be zero.” Expect a focused question about whether a moving object continues or stops. Then submit “no motion.” Expect targeted feedback and the toy-cart reassessment. Submit “It keeps rolling. An unbalanced force can change it.” Check that the Passport records the misconception and resolves it after reassessment.

1. In Hindi mode, say “न्यूटन की तीसरी”. Check that text appears while you speak. Pause briefly mid-phrase in another attempt. Check when recording ends and what text remains available.
2. Before sending, change a word in the transcript and verify the conversation displays the edited text. Send “न्यूटन की तीसरी” and check that the tutor explains the law and asks the skater question.
3. Select **Auto** and lock **Speech input** to Hindi. In the skater turn, try “Both forces are equal and their directions are opposite.” The known transcript “बोथ फोर्सज अरे इक्वल एंड देयर डायरेक्शंस आर अपोजिट” also works when pasted into the text box.
4. Enable hands-free and ask for photosynthesis. Verify that the microphone stays off while audio is queued, playing, or paused, then opens again. Test pause, stop, and editing an uncertain draft. Deny microphone permission and finish with text.
5. Verify Home, the tutor, the topic library, and the Passport at a narrow viewport and with reduced motion enabled. Use Tab to navigate, Enter to follow links, and arrow keys to change sliders. Test that browser Back restores the previous screen.
6. Reload after starting a lesson and after passing a reassessment. Confirm that **Continue lesson** restores the saved stage and that the Passport retains the outcome. In **Settings**, cancel the history reset once, then confirm it in a test profile and check that the Passport returns to its empty state.

## Current scope

The library has 15 adaptive lessons in Hindi, English, and Hinglish.

| Subject | Lessons |
| --- | --- |
| Physics | Newton’s First, Second and Third Laws, Gravitation, Ohm’s Law |
| Chemistry | Acids, Bases and pH, Chemical Reactions, Atomic Structure |
| Biology | Photosynthesis, Human Respiration, Cell Structure, Heredity |
| Mathematics | Linear Equations, Quadratic Equations, Pythagorean Theorem |

Assessment uses lesson-specific rubrics for meaning, negation, known misconceptions, and selected transcription variants. Unrecognized paraphrases may need clarification. Auto is a transcript heuristic and browser recognition still uses one requested locale at a time. Subject and grade labels are suggested study levels. [NCERT secondary syllabus](https://ncert.nic.in/syllabus_nep.php?ln=en)

Interactive visuals are available for Newton’s Second and Third Laws, Ohm’s Law, Photosynthesis, the Pythagorean Theorem, and pH.

The Learning Passport uses browser-local records. Revision opens after a completed check or from a saved recommendation. Ask for help, repeat the question, skip and return, or compare with a worked example. Offline tasks are labelled, and extra practice leaves assessment credit and misconception records intact. If browser storage is blocked or full, the tutor keeps progress in memory for the current page and displays that it is session-only. **Settings → Reset learning history** asks for confirmation before clearing learning data.

| Metric | How it is calculated |
| --- | --- |
| Topics started and completed | Unique topics with a saved start, check or legacy completion, and unique topics with a completed check. Each subject denominator is the number of topics in that subject. |
| First-attempt correct | The first scored initial response for each topic. Older attempts can contribute even when their assistance is unknown. |
| Independent correct and correct with help | Correct check turns with explicitly recorded zero assistance or with recorded help. Help includes reteaching, hints, alternate explanations, and a previous reveal. |
| Correct after a hint, and hints used | Correct turns after a hint or an “I don’t know” explanation, and the total number of these help events. Automatic hints after repeated uncertainty also count. |
| Partial and incorrect | Scored responses with incomplete or contradicted evidence. Uncertainty and conversational requests fall outside these totals. |
| Answers revealed | Requests that displayed the model answer. Repeating a shown answer cannot complete the check. |
| Guided rounds | Times the learner exhausted the three-question bank by asking to see the model answers. |
| Reassessments passed | Correct responses to alternate check questions whose answers were still unseen in the session. |
| Misconceptions identified, resolved, and revision required | The affected concepts come from the lesson rubric. Later reassessment evidence in the same topic can resolve them. Unresolved concepts take priority in revision. |

## Troubleshooting

- **The mic pauses during a lesson.** Read the reason next to the hands-free control. Send an edited transcript to continue automatically. For device or permission errors, check the browser’s site settings and the Windows input device, then resume.
- **The tutor’s reply is visible but silent.** Try a different tutor language or a voice available on your device. Check the selected output device and system volume.
- **A paraphrase is unclear.** Answer the tutor’s narrower question in one short phrase and add the missing part when asked. The engine recognizes curated concepts and common transcription variants.
- **You see an earlier interface.** Reload the local page after restarting the server. If another process occupies 8080, start on 8081 and use that URL. Progress is specific to the origin you opened.

## Development checks

```powershell
npm.cmd test
node --check server.js
node scripts/browser-release.mjs
```

The Node suite covers all 15 lessons in three languages, 135 localized model answers, assessment edge cases, simulated speech recovery, Passport calculations and local HTTP behavior. The browser runner opens a disposable Chrome profile. It exercises independent typed answers and a separate set of misconception-to-reassessment journeys across all 15 topics, checks responsive layout, and reruns the judging journey with injected speech events. Set `EDUMATE_BROWSER` if Chrome or Edge is installed in a different location. The [release audit](FINAL_RELEASE_AUDIT.md) records the prior release checks. Use the [manual checklist](MANUAL_TEST_CHECKLIST.md) for actual microphone, playback and Docker tests.

The [pitch deck](EDUMATE_VOICE_FINAL_PITCH.pdf), [demo script](DEMO_SCRIPT.md) and [submission checklist](SUBMISSION_CHECKLIST.md) are ready for owner review.
