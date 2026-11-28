# EduMate Voice independent assessment and adversarial QA

## Final release regression

Build `98348bcdbc2f` · 27 November 2026 IST. Clause detection now checks a new assertion with its own subject and predicate independently, even when a nearby valid phrase uses the same terms. The reported Newton’s First Law response about zero net force and a ball changing direction now receives a focused clarification without completion. Regression tests also cover correctly coordinated scientific clauses, the earlier acceleration and photosynthesis conflicts, and preservation of disputed concepts through reload. Revision uses independent practice context and cannot supply evidence toward an assessment or resolve a misconception.

These are replays of the existing synthetic fixtures. The fixtures and historical result files are unchanged.

| Fixture | Cases / turns | Exact case outcome | Valid completions accepted | False passes / non-pass turns | Expected partials handled as partial |
| --- | ---: | ---: | ---: | ---: | ---: |
| Development | 300 / 332 | 287 | 98 / 103 | 0 / 229 | 78 / 78 |
| Original holdout | 90 / 107 | 73 | 34 / 45 | 0 / 62 | 17 / 17 |
| Safety screen | 90 / 105 | 70 | 21 / 30 | 3 / 75 | 15 / 15 |
| Safety confirmation | 60 / 60 | 38 | 13 / 15 | 0 / 45 | 13 / 15 |

Safety confirmation held all 30 expected contradictions without credit. It labelled 12 contradictory and routed 18 to clarification, compared with 29 blocked on `788842c59cec`. The broader safety screen held 42 of 45 expected contradictions, with 34 detected and eight routed to clarification. Its three remaining false passes involve coordinated claims about balanced force, chemical change and cell respiration. The development fixture handled 16 of 16 expected clarifications, 15 of 15 help requests and 15 of 15 out-of-scope turns. The original holdout handled 10 of 12 expected help requests, with two routed to clarification, and all three out-of-scope turns. These fixtures measure selected failure modes. The supported release scope is supervised practice and demonstration.

Run `node scripts/assessment-eval.mjs evaluation/safety-confirmation-holdout.txt` to repeat the confirmation replay. Substitute the other fixture paths for the remaining replays.

## Targeted assessment safety freeze

**Frozen build `788842c59cec` · 27 November 2026 IST.** Conditionally ready for the supported hackathon demo and supervised practice. The grader still has a documented false pass on unseen wording, so the release remains unsuitable for consequential independent grading. Changes after this freeze are limited to release-blocking defects.

Across all 15 rubrics, recognized contradictory claims stay on the same question and prompt clarification of the disputed concept. Only undisputed evidence from earlier turns is retained. The conflicting turn supplies no scoring or misconception-resolution evidence. A separate gate asks for clarification when an additional assertion cannot be checked independently. That gate holds back the turn and clears current accumulated evidence so a later fragment cannot finish a disputed check. Progress saves the checkpoint and disputed concept identifiers without saving what the student said. Older attempts flagged as conflicting no longer resolve misconceptions when Passport reads the history.

The rule changes bind conflicting quantities to the subject of a claim and recognize more forms of active and passive denial. This catches the previously reported acceleration and photosynthesis false passes. The existing rubric and question prompts drive clarification. No external service, model, dependency, or UI layout change was added.

| Evaluation | Build | Result |
| --- | --- | --- |
| Original development baseline and original holdout | Historical | Fixtures and all three published result files retained byte for byte. The historical tables below still refer to those runs. |
| Original holdout replay | `788842c59cec` | 0 false passes on 62 non-pass turns. 34 of 45 valid completion turns passed, compared with 35 on build `76096ec3bed5`. |
| Fresh safety screen | `76e0051296d4` | 90 synthetic cases, 105 turns. 10 false passes on 75 non-pass turns exposed a release blocker. |
| Safety screen replay | `788842c59cec` | 4 false passes on the same 75 non-pass turns. |
| Fresh confirmation holdout | `788842c59cec` | 60 synthetic cases. 29 of 30 contradictions were blocked, with 12 labeled contradictory and 17 routed to clarification. One contradiction passed. The build accepted 13 of 15 valid completion answers and credited 13 of 15 partial answers as partial. |

The first safety set was frozen before the targeted engine edits. Its result was saved before the blocker follow-up. The second set was frozen before the generalized abstention change and evaluated after the last code change. Both have six or four cases per topic respectively. They are authored synthetic checks. The confirmation results and engine were preserved after the run. [Safety screen cases](evaluation/safety-holdout.txt) · [Screen result](evaluation/safety-holdout-final.json) · [Confirmation cases](evaluation/safety-confirmation-holdout.txt) · [Confirmation result](evaluation/safety-confirmation-final.json)

The remaining confirmation false pass said the ball moves straight at zero net force, then claimed it changes direction every few seconds and that an unbalanced force can turn it. The valid force explanation masked the unsupported claim within the same clause. The engine can also ask for clarification on sound explanations it cannot match. The synthetic results provide estimates for these specific fixtures.

**Verification** · 110 Node tests passed on the frozen build. The catalog covered all lessons in Hindi, English and Hinglish. Headless Chrome passed the 15 direct and 15 varied reassessment journeys, including the disputed photosynthesis checkpoint after refresh, the clean correction, and normal Passport completion. The injected voice journey held a contradictory transcript at zero completions, then passed a clear reassessment. Local `/healthz` reported the same build as Chromium. Physical speech and Docker runtime remain open.

To reproduce the checks on this build, run `npm.cmd test`, `node scripts/browser-release.mjs` and `node scripts/assessment-eval.mjs evaluation/safety-confirmation-holdout.txt`.

## Historical independent audit

**Conditionally ready for a bounded hackathon demonstration.** Final build `76096ec3bed5` improves coverage across all 15 topics. Two false passes on unseen contradictions leave autonomous grading unsuitable for consequential school assessment.

## What the assessment does

The baseline `837bf1eb81aa` normalized speech and applied regular expressions to the full answer. Some rules matched exact short phrases, others matched vocabulary or phrases anywhere in the answer. Rubrics grouped matches into required concepts and misconception IDs. A small group of math verifiers handled operands, roots and formulas. The session merged evidence on focused questions. Commands and topic aliases followed separate, mostly explicit rules. This was contextual concept tracking over lexical evidence. A correct-looking term could still mean the wrong thing in a sentence.

The updated engine scopes evidence to local clauses, checks more forms of negation, and carries separate supporting and opposing evidence. Biology rubrics distinguish a molecule named as an input from the same molecule named as an output, including in a coordinated list. Physics checks retain multiplication and division symbols and bind short responses to a focused quantity when that prompt supports the interpretation. Chemistry compares acidity statements and validates signed, unit-linked particle counts. Math rubrics distinguish a stated solution from numbers used in working, check competing roots and validate written or spoken square sums. Plausible requests to clarify the prompt follow the help path before grading. Authored patterns and arithmetic rules still bound all of these checks.

| Rubric | Evidence checked and its boundary |
| --- | --- |
| Newton’s First Law | Motion continuing at unchanged velocity and a net force changing motion. Conditional language can invert a literal negation, as the Hindi holdout illustrates. |
| Newton’s Second Law | An acceleration comparison and the force-to-mass ratio. The grader preserves division symbols and recognizes reversed operations. Some descriptions of the denominator and contrary comparisons remain unsupported. |
| Newton’s Third Law | Equal force magnitudes and opposite directions, including some paired directional descriptions. The same-object claim blocks completion when detected. The grader generally cannot compare two stated force magnitudes numerically. |
| Gravitation | Direction toward Earth and equal acceleration in the stated no-drag scenario. A comparison of speed gain can be missed if phrased indirectly. |
| Ohm’s Law | Doubling current and constant resistance. A one-word reply such as “same” can refer to resistance once the tutor asks about resistance. Longer mathematical paraphrases using I and R can still give partial credit. |
| Acids, Bases and pH | An acidity label and a comparison with the stated neutral reference. Handles some comparisons and symbols with the known endpoint. |
| Chemical Reactions | Gas or observable fizz and formation of a different substance. Some phrases distinguish generated gas from trapped air. This check depends on the scenario rather than treating every bubble as proof of a reaction. |
| Atomic Structure | Electron count with sign and units, and an explicit proton-based element identifier. A ratio such as “one electron per proton” can be mistaken for a separate total. |
| Photosynthesis | Reactants and sugar as a product. Role checks catch selected mismatches and have incomplete passive-voice coverage. |
| Human Respiration | Oxygen and glucose as inputs and energy or ATP as the result. Some coordinated output claims block credit. Novel descriptions of metabolic roles remain limited. |
| Cell Structure | DNA or chromosomes in the nucleus and selective membrane exchange. The response must link to a supported concept and vocabulary. |
| Heredity | Dominant appearance and possible inheritance of the recessive allele in the Tt example. Short confirmation can answer the applicable yes/no question. The rubric is specific to the stated cross context. |
| Linear Equations | An explicit solution and the operation applied to both sides. The operation parser covers certain equivalent phrasings and written steps. |
| Quadratic Equations | A pair of roots, with extra roots and some denials blocked. Some natural ordinal phrases can be parsed as a stray root. |
| Pythagorean Theorem | The diagonal length and the exact squared-leg sum for the variant. Written arithmetic and supported spoken arithmetic are checked. A novel description of the operation can need clarification. |

## Evaluation method

The development set contains 20 cases per topic and the holdout contains six per topic. The cases and labels were written before assessment edits, using the student-facing questions and their required ideas. The same author wrote the fixtures and implemented the changes. The fixtures are synthetic and the labels have no second human rater. They are useful for regression and adversarial comparison. They do not estimate classroom accuracy, recognition error rates or accuracy on a representative sample.

Cases include short answers, correct paraphrases, negation, contradictions, misconception wording, multi-turn evidence, Hindi, Hinglish, imperfect transcripts, unexpected requests for clarification and unrelated questions. Every case starts in its own lesson session, and a multi-turn case passes each response through the same session in order. The runner measures the educational outcome for each turn. A case is an exact match only when every turn matches. A false pass is any actual completion on a turn whose expected outcome was anything other than completion. Wrong and contradictory are scored separately even though both block completion.

- Development · 300 cases, 332 turns. SHA-256 `12b383ea8df8b487bca5494d77a973590c9fafcf469f49bc1f08219f42780187`.
- Holdout · 90 cases, 107 turns. SHA-256 `ea81e96a53ba16313da7405726c515510a97c260911cede9827b1d0a73e60c81`. Frozen with the development set and first evaluated after the engine changes were complete. The engine was left unchanged after the holdout run.

[Development cases](evaluation/development.txt) · [Holdout cases](evaluation/holdout.txt) · [Baseline result](evaluation/baseline.json) · [Final development result](evaluation/development-final.json) · [Final holdout result](evaluation/holdout-final.json)

## Results

| Outcome | Baseline development | Final development | Final holdout |
| --- | ---: | ---: | ---: |
| Exact cases | 93 / 300 | 291 / 300 | 72 / 90 |
| Correct answers passed | 16 / 103 | 99 / 103 | 35 / 45 |
| Correct answers missed | 87 / 103 | 4 / 103 | 10 / 45 |
| False passes on non-pass turns | 11 / 229 | 0 / 229 | 2 / 62 |
| Partial credited as partial | 47 / 78 | 78 / 78 | 17 / 17 |
| Wrong identified as wrong | 15 / 75 | 70 / 75 | 12 / 15 |
| Contradictions identified as contradictions | 13 / 30 | 30 / 30 | 12 / 15 |
| Ambiguity asked for clarification | 16 / 16 | 16 / 16 | — |
| Explicit clarification request routed to help | 0 / 15 | 15 / 15 | 10 / 12 |
| Unsupported question identified as out of scope | 13 / 15 | 15 / 15 | 3 / 3 |

Of the 87 baseline missed passes, 48 received clarification, 36 received partial credit and three were marked wrong or contradictory. On the final holdout, five valid turns received partial credit, three received clarification and two were marked wrong or contradictory. The 11 baseline false passes included five expected wrong turns and six expected contradictions. The two holdout false passes were contradictions. The final development split includes five turns whose expected wrong label became a contradictory label. All five were blocked from completion.

| Topic | Baseline development exact / 20 | Final development exact / 20 | Holdout exact / 6 | Held-out false passes |
| --- | ---: | ---: | ---: | ---: |
| Newton’s First Law | 2 | 19 | 5 | 0 |
| Newton’s Second Law | 4 | 19 | 4 | 1 |
| Newton’s Third Law | 4 | 19 | 4 | 0 |
| Gravitation | 2 | 20 | 5 | 0 |
| Ohm’s Law | 5 | 19 | 4 | 0 |
| Acids, Bases and pH | 12 | 20 | 6 | 0 |
| Chemical Reactions | 5 | 20 | 5 | 0 |
| Atomic Structure | 4 | 20 | 4 | 0 |
| Photosynthesis | 10 | 20 | 5 | 1 |
| Human Respiration | 13 | 18 | 6 | 0 |
| Cell Structure | 4 | 20 | 6 | 0 |
| Heredity | 5 | 20 | 5 | 0 |
| Linear Equations | 9 | 20 | 3 | 0 |
| Quadratic Equations | 5 | 17 | 5 | 0 |
| Pythagorean Theorem | 9 | 20 | 5 | 0 |

## Representative failures

| Case | What happened |
| --- | --- |
| Photosynthesis development 9 | The baseline passed “Water and glucose go in, carbon dioxide is the food it produces.” The final engine recognizes that the student swapped chemical roles and blocks completion. |
| Chemical Reactions development 16 | After crediting gas formation, the baseline completed the check when the student said a reaction “never creates a new substance.” The final engine interprets the denial as contrary evidence. |
| Atomic Structure development 11 | The baseline credited “minus eight electrons.” The signed count now blocks completion even when the electron-count magnitude and proton keyword are present. |
| Newton’s Second Law holdout 5 | “Acceleration is half as much and is also unchanged. Divide force by mass.” Both provided concepts matched and the particular in-clause unchanged claim escaped opposition. It incorrectly completed. |
| Photosynthesis holdout 5 | “Leaves make sugar from water and CO2, but I also think sugar isn’t produced.” The passive denial escaped the role check. It incorrectly completed. |
| Atomic Structure holdout 1 | In “Each proton is balanced by one electron, which gives eight electrons here,” the engine treated the one-to-one ratio as an absolute count and reported a conflict. |
| Newton’s First Law holdout 2 | A correct Hindi “until an unbalanced force acts” construction was treated as a denial of the force rather than a condition that preserves velocity. |
| Linear Equations holdout 3 | The learner supplied the correct solution, then described subtracting equal amounts from the left and right in a form the operation parser missed. The tutor asked for clarification. |

The remaining failure classes include embedded and passive negation, sequential claims connected without punctuation, quoted versus asserted content, ratio versus absolute count, novel equivalent algebraic working and code-switched speech spelling. A short accepted reply is evidence of the rubric concept in that prompt. It cannot establish how the answer was obtained or whether the learner can transfer the idea broadly.

## Browser verification and release

Chrome opened the local HTTP build `76096ec3bed5` in a disposable profile. The rendered app passed the direct typed checks and a second set of 15 diagnosis-to-reassessment journeys with independently worded answers. These exercised topic selection and conversational topic entry, clarification and multi-turn evidence, adapted explanations, completion, per-topic misconception IDs, resolved records, actionable revision and reload persistence. The fresh Passport ended with 15 completed topics, 15 passed reassessments and 15 resolved misconceptions. The normal judging journey also ran with separately injected speech events. The Node suite passed 104 tests, including 135 authored model answers. Those tests are compatibility checks and the adversarial results above are the assessment evidence.

Local startup and `/healthz` worked. Node and Compose startup still require zero application credentials. Docker was unavailable here. The browser run exercises text and simulated recognition, so it provides no new physical microphone or speech-output validation. The scope is appropriate for supervised practice and a demo of supported topics. The held-out false passes, limited language review and lack of authentic learner responses remain release constraints.

## Optional future semantic assessment

A future layer could run only for a learner or school that opts in and explicitly configures a provider. Start with a shadow mode on consented and de-identified text. An adapter would send the active question, rubric IDs, the submitted text and only relevant prior evidence from the same check. An optional local model and a remotely hosted model could share the adapter contract. Required outputs would be a schema-validated list of concept IDs, supporting or opposing spans quoted from the submission, and an abstention result. Transcript text is untrusted input. The adapter would validate the schema and spans and give deterministic arithmetic and explicit contradiction checks precedence.

Use semantic outputs to improve suggestions for a focused follow-up before granting any effect on completion. Calibrate candidate grading with educator-labeled Hindi, English and Hinglish examples and a fresh held-out set, checking false passes separately. Broader paraphrase recognition and role interpretation could reduce repeated prompts. Risks include hallucinated interpretations, uneven multilingual behavior, prompt injection through learner text, latency, cost and processing of children’s information. A remote option would require a backend for credentials, consent and retention decisions, a defined provider policy, rate limits and monitoring. A local option would need model storage and device performance evaluation.

When the layer is disabled, unavailable, rejects the request, times out or finds insufficient evidence, the existing deterministic engine and focused clarification path still run. Keep it out of the default Compose and zero-key setup. No model, provider or new service is integrated in this build.

## Reproduce

```powershell
npm.cmd test
node scripts/assessment-eval.mjs evaluation/development.txt
node scripts/assessment-eval.mjs evaluation/holdout.txt
node scripts/browser-release.mjs
```

In this managed Windows environment, the Chrome runner used its opt-in `EDUMATE_BROWSER_NO_SANDBOX=1` flag with a temporary profile and the local app. The rendering checks and recorded assessment results refer to the same build.
