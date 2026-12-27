# VisualExplain (personal edition)

Turns a technical screenshot into a narrated, animated explainer video. No Remotion, no accounts, no API keys.

- **Claude** reads the screenshot and writes the scenes, in Claude Code.
- **The engine** (`engine/`) draws every frame. The preview and the MP4 use the same code.
- **The voice** (Kokoro) runs offline on your computer.

## Set up once

Needs Node 20.11+, Python 3.10-3.13 and ffmpeg on macOS or Linux (on Windows, use WSL).

    ./setup.sh
    npm start

Then open http://127.0.0.1:4321

## Make a video

1. Add a screenshot on the home page.
2. Open Claude Code in this folder and say: `Make the explainer video for project <name>`
3. Reload the page. Edit narration, order, colours, voice and captions. Click **Update voice** after changing words.
4. **Export MP4** (1920x1080, H.264, 30 fps). For 60 fps: `node cli.mjs export <project> --fps 60`

Each save keeps a backup in `projects/<name>/history` (latest 50).

For a vertical short with the AI Builder Labs presenter, say: `Make a presenter short about <topic>`. The steps and style are in `.claude/skills/presenter-video`.

Limits: English narration, one screenshot per video, no PDF import or crop tool.
