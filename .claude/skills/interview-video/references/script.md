# Script guide

## Scene order

| Scene id | Type | Sheet box and label | Purpose |
|---|---|---|---|
| open | interview | – | Nina asks. David says how he will answer |
| map | diagram, mode `source` | highlights | Which box to say first, which is proof, which is for later |
| short | list | 8, `Say it` / `emb` | The 30-second answer, close to the words on the sheet |
| proof scenes | by content | 2, `Your proof` / `att` | The example or picture from box 2, in one or two scenes |
| method | pipeline | 3, `Your method` / `att` | The steps, on one concrete case |
| business | grid or versus | 6 or none | Nina: "Why should the business care?" |
| ask1, ask2, ask3 | interview + `timer` | – | One follow-up each. Take one from box 9 |
| an answer after each | by content | 4, 5, 7, 9, `If asked` / `ff` | David's answer |
| avoid | versus | 10, `Avoid` / `out` | Weak answer against strong answer. Nina speaks |
| full | interview, `stack: true` | – | Definition, Difference, Example, Business, Limits |
| turn | interview + `timer` | – | The question again. "Pause the video, and say it out loud." |
| end | title | – | Punch line, then "Check out AI Builder Labs for more." |

Boxes 4 to 7 change topic from sheet to sheet, so match them by their heading, not their number. Box 1 is background; the map scene covers it.

`until` is normally `p2`: during `p1` the camera is on the sheet, so `p1` should already say something useful, not "look at box 5".

## Countdowns

A follow-up question has `pause: 5.2` and a `timer` of 4 seconds. The timer starts just after Nina stops, and that is only known once the voice is recorded. Guess first, then use the value `review.mjs` prints. The student's turn uses `pause: 7` and 6 seconds.

## The senior moment

After one follow-up, show a decision with a price. Compare three options, usually "do nothing", "simple" and "done well", from counts and a cost per mistake, with `scorecard`. The best ones have a surprise: hand-written rules that look more accurate but cost more than no filter, or the same model getting cheaper only because its limits changed. Close with one sentence a leader would remember.

Say the assumptions out loud and in `params.credit` ("Invented example: …"). Check that the invented numbers do support the point before writing the words.

## Voice

- Nina is direct and friendly. David is calm and specific, and says what he would do: "I test it on our own cases."
- Short sentences, plain English. Many viewers are not native speakers. Explain a technical word in the same breath: "The world changes, and the model gets worse. We call that data drift."
- Answer first, reason second.
- Do not claim more than is true. Where experts disagree, David says where he stands and why.
- Avoid family stories; the user asked for technical and business examples.
- Write what is spoken in `say` ("A three sheet", "ninety percent") and the written form in `text`.
- Do not repeat closing lines from earlier videos. Read the other `*-interview` projects first.

## Ending

One contrast from this topic, then a call to build, then the brand. Used so far:
- "Rules tell a computer what to do. Examples teach it what to look for. So don't just talk about AI. Build it."
- "General AI is an idea. Narrow AI is a job you can finish today. So don't wait for the future. Build it."
