---
name: presenter-video
description: Make narrated explainer videos with the AI Builder Labs cartoon presenter (teen in a coffee hoodie, white background, teen voice), as vertical shorts or wide lessons. Use this whenever the user asks for a presenter video, avatar video, "our avatar", AI Builder Labs video, a short, reel or explainer about a topic, text or screenshot, or wants the presenter, avatar voice or white style put into an existing VisualExplain video, even if they do not say "skill" or "presenter".
---

# AI Builder Labs presenter videos

Turn a topic, a text or a screenshot into a finished MP4 in which the presenter explains it. Everything runs locally and free in the VisualExplain repository; run all commands from its root (the folder with `cli.mjs`). `CLAUDE.md` there describes the engine; this skill adds the presenter's style.

If `cli.mjs` is not here, the session needs the user's `visualexplain` repository first. If `.venv` or `voice/models` is missing, run `bash .claude/skills/interview-video/scripts/setup.sh`, which also works on a cloud machine with its own browser.

## Choose the format

- **Short** (`tall`, 1080x1920): the default for a new topic. One question, 30 to 50 seconds; a list of tips may take up to 80.
- **Wide lesson** (`wide`, 1920x1080): when the user wants detail, gives long material, or names an existing long video.

Pick from the request and say which you picked. Ask only if the material itself is unclear. Make one video unless the user asks for more.

## Steps

1. **Start the project.** This sets the look, voice and speed, so every video matches:

       node .claude/skills/presenter-video/scripts/new.mjs labs-<topic> tall "Presenter: <question>?"
       node .claude/skills/presenter-video/scripts/new.mjs labs-<topic> --from <existing project>

   `--from` makes a restyled copy. The original stays as it is, because the user may still be using it.

2. **Write the scenes** in `projects/labs-<topic>/project.json`. Scene types and their parameters are in `REGISTRY` in `engine/core.js`; `references/layouts.md` has layouts known to work. Good examples: `projects/labs-temperature` (short), `projects/labs-study-notes` (short with several tips), `projects/labs-ai-circles` (wide).
   - Open with a `talk` scene that asks the question, explain with one or two chart scenes, and close with a `talk` scene that gives one useful takeaway.
   - Check facts before writing them. If numbers are invented for the example, say so in `params.credit`.

3. **Check, record and look.**

       node cli.mjs check labs-<topic>
       node cli.mjs voice labs-<topic>
       node cli.mjs stills labs-<topic>

   Open the stills and look at each one. The presenter must not cover a chart, label or number, and no text may be cut off.

4. **Export and review.**

       node cli.mjs export labs-<topic>
       bash .claude/skills/presenter-video/scripts/review.sh labs-<topic>

   `review.sh` prints size, length and loudness, and makes a sheet of frames from the whole video. Look at the sheet, because stills miss what happens in the middle of a sentence. Loudness should be near -16 LUFS.

5. **Deliver.** Send the MP4 to the user; video files are not stored in git. Say what you could not check: you cannot hear the voice, so ask them to listen once. Save the project to GitHub only if the user wants that or has already set it up that way.

## Style the user has settled on

These came from the user's own corrections, so keep them unless they ask for a change.

- **Calm, never rushed.** The first version felt hasty. Write one sentence per phrase and keep `speed` about 0.92 (0.89 for wide lessons). Pause 0.5 to 0.7 seconds between ideas, and about 1.1 after a line that changes a chart, so people can look at it.
- **Plain words, short sentences.** Many viewers are new to the topic. Explain an idea with something from daily life before naming it. In `say`, write numbers and symbols as they are spoken.
- **Match the mood to the meaning.** Give phrases a `mood`: `surprised` for a question or twist, `thinking` for working something out, `worried` for a risk, `confident` for advice, `happy` for the rest. A mood lasts until the next one. Changing it with nearly every sentence looks restless.
- **Still arms.** Hand gestures looked messy, so the engine keeps the arms at the sides.
- **White background, coffee hoodie, "AI Builder Labs", voice `xm_teen`.** Do not swap these to suit a topic.

## If the user asks for a change

Edit `project.json`, then record the voice again if any words, voice or speed changed. Export and review again. For the presenter's own look, edit `engine/avatar.js` and run `npm test` afterwards.
