> **Superseded.** This was the plan for a multi-user commercial product. The project is now a personal tool without Remotion, databases or paid APIs. See `README.md`. Kept for reference.

# VisualExplain AI: architecture and delivery plan

Status: proposed, awaiting approval. No application code exists yet.

Every figure is tagged: **[verified]** official or primary documentation, **[measured]** run in this environment, **[reported]** search results that could not be checked on the provider's own page, **[assumed]** an engineering estimate to be replaced with real data.

## 1. The four ideas the design rests on

1. **The AI writes data, never code.** Each AI step returns JSON that must pass a Zod schema. The storyboard can only name animations that exist in our registry, with parameters that animation accepts.
2. **Animations are tied to words, not seconds.** The storyboard says "highlight *Softmax* when the narrator reaches this phrase". After the audio exists, a compiler turns phrases into exact frames using the voice provider's character timings. Changing the voice or speed re-times everything automatically.
3. **One composition for preview and export.** The browser editor (Remotion Player) and the MP4 renderer run the same React composition with the same compiled input, so the two cannot drift apart.
4. **Numbers are computed, not generated.** For worked examples (softmax, attention scores), the AI chooses small inputs and our code does the arithmetic. A language model never supplies a calculated result.

## 2. System architecture

```
Browser (Next.js)
  upload · review components · approve storyboard · editor + Remotion Player
        |  REST + server-sent events for progress
Web app (Next.js route handlers): auth, validation, versioning, enqueue
        |                     |                         |
   PostgreSQL            Redis (BullMQ)           S3-compatible storage
   source of truth       job delivery only        images, audio, SRT, MP4
                              |
        +---------------------+----------------------+
   AI worker (light, many parallel)         Render worker (CPU-heavy, 1 job each)
   1 Screenshot intelligence                7 Remotion render + FFmpeg
   2 Technical explanation
   3 Storyboard      4 Animation planner
   5 Voiceover       6 Sync compiler
```

The seven services are separate modules with typed contracts, deployed as two worker types. Splitting them into seven deployments now would add network failures and operations work for no gain; the contracts let us split later.

### Data contracts

| Step | Output | Notes |
|---|---|---|
| 1. Analysis | `DiagramGraph`: components (box, label, type, parent), connectors (from, to, direction), text, equations | Every item has a confidence and a reason if uncertain |
| Human review | Corrected `DiagramGraph` | Uncertain items are shown first |
| 2. Explanation | Per component: your 12 questions | Each statement tagged `from_screenshot` or `background_knowledge`; "not applicable" is allowed, so the model does not pad |
| 3. Storyboard | `Scene[]` with narration split into phrases with IDs | Scene count follows complexity |
| 4. Animation plan | `AnimationSpec[]`: registry name, parameters, target component, phrase ID | Rejected if the name, target or phrase does not exist |
| Human approval | Approved storyboard | Required before spending on voice |
| 5. Voiceover | Audio file + character timings per scene | Cached by text, voice, model and settings |
| 6. Sync | `CompiledTimeline`: exact frames for scenes, animations, captions | Pure function, heavily unit tested |
| 7. Render | MP4 + SRT | From one immutable timeline version |

### Analysis accuracy

- Claude reads images up to 2576 px on the long edge and 4784 visual tokens **[verified]**. Larger images are silently shrunk, which shifts coordinates. We resize first, ask for pixel coordinates, then convert to positions on the original.
- A second pass receives the image plus the first result and looks only for missed labels, components and arrows. Dense images are also analysed in overlapping tiles.
- The result is drawn over the screenshot for the user to correct. No vision model is perfect on dense diagrams, so review is part of the product, not a fallback.

## 3. Remotion animation architecture

**Two visual modes per scene, using the same component coordinates:**

- **Source:** the original image with camera, spotlight, borders and particles on top. Always faithful.
- **Rebuilt:** the diagram redrawn as clean vector shapes. This is what makes progressive reveal and moving parts look professional.

Default: open on *source*, morph to *rebuilt*, and fall back to *source* where confidence is low.

**Scene layers:** background, diagram, technical animation, camera, labels, captions, audio.

**Registry entry:** name, parameter schema, supported targets, minimum duration, component, and a description the planner reads. The AI prompt, validator, editor forms and Animation Library page are all generated from it, so adding an animation is one file.

| Group | MVP set (Milestone 4) | Later |
|---|---|---|
| Diagram | reveal, layer reveal, highlight, spotlight, draw arrow, particles, group, animated border | shape morphing |
| Camera | overview, focus, pan between components, follow path | |
| Technical | token flow, embedding vector, Q/K/V, attention matrix, softmax bars, probability distribution, neural network, request/response, retrieval flow | agent orchestration, distributed systems, database read/write |
| Maths | equation reveal (KaTeX), highlight variable, step-by-step calculation, chart | formula transformation |
| 3D | layer stack, vector space | 3D attention |

Rules: all motion is a function of the frame number, with no CSS animation or unseeded randomness, or parallel rendering flickers. Framer Motion is therefore used only in the app interface.

**Checked here [measured]:** Remotion 4.0.551 with the installed Chromium, 4 vCPU, simple test scenes:

| Test | Speed | Size |
|---|---|---|
| 1080p 2D diagram, arrows, particles, camera | 28.5 fps | 5.3 MB per 10 s |
| 1080p 3D, software graphics | 21.7 fps | 1.2 MB per 5 s |
| 640x360 preview | 60.9 fps | 1.7 MB per 10 s |

3D works without a GPU. Real scenes will be heavier, so costs assume half the 2D speed.

## 4. Major decisions

| Decision | Alternatives | Why this one | Limits | Cost and scaling |
|---|---|---|---|---|
| **Remotion** | Manim, Motion Canvas, FFmpeg filters, AI video models | Same React code in editor and export. AI video models garble labels and equations | Paid licence for companies above 3 people; CPU-heavy | $0.01/render, $100/month minimum **[reported]**; add workers |
| **Self-hosted render workers** | Remotion Lambda | Runs anywhere in Docker, predictable, no cloud lock-in | One video is limited to one machine | Move to Lambda if bursts matter more than unit cost |
| **Next.js + separate workers** | Next.js only; NestJS or Fastify backend | Renders take minutes and must not run in web requests; a second API framework adds little | Heavy third-party API use would justify a dedicated API | Web and workers scale separately |
| **Redis + BullMQ** | pg-boss (Postgres only), Temporal | Matches your stack; mature retries, priorities, concurrency limits | One more service. Postgres holds job truth, so losing Redis loses no work | Temporal only if workflows become much longer |
| **PostgreSQL + Drizzle** | Prisma, MongoDB | Relations and versioning matter; JSON columns hold specs; plain SQL migrations | JSON needs schema versions | One instance is ample for 10,000 videos/month |
| **Claude Opus 5.6** | Sonnet 5.6, other vendors | Analysis errors spread to every later step, so accuracy comes first | Requires 30-day data retention by Anthropic, which matters for confidential diagrams | About $1.30/video. Sonnet halves it; decide with a test set, per step |
| **ElevenLabs behind an interface** | OpenAI, Azure, open-source voices | Your requirement; returns character timings **[verified in docs via search]** | Largest cost after Claude; plan limits | Cached per scene |
| **S3-compatible storage** | Local disk, Postgres | Works with R2, AWS or MinIO unchanged | Needs lifecycle rules | R2: $0.015/GB-month, free downloads **[reported from Cloudflare docs]** |

What a senior engineer would press on before approving:

- *Can we leave this vendor?* AI, voice and storage sit behind interfaces. Remotion is the real lock-in, accepted because preview and export match.
- *What happens when a step fails halfway?* Each step saves its output before the next starts, and is safe to retry.
- *What limits runaway cost?* Caches, per-user quotas, and an approval gate before voice.
- *Who is responsible for correctness?* Computed numbers, tagged sources, and human approval.

## 5. Repository structure

```
visualexplain-ai/
  apps/
    web/                 Next.js: pages, API routes, editor
    worker/              AI and render queue processors
  packages/
    schema/              Zod contracts shared by everything
    animation/           Remotion compositions, registry, themes
    ai/                  Claude client, prompts, analysis, explanation, storyboard, planner
    voice/               ElevenLabs adapter, draft voice, pronunciation
    sync/                timeline compiler, SRT writer
    quality/             validation rules
    db/                  Drizzle schema, migrations, queries
    storage/             S3 adapter
  samples/transformer/   sample screenshot and expected results
  tests/e2e/             Playwright
  docs/                  plan, decision records, cost model
  docker-compose.yml     Postgres, Redis, MinIO
```

Built with pnpm workspaces and TypeScript strict mode.

## 6. Database

All tables have a UUID primary key and `created_at`/`updated_at`. Foreign keys are indexed.

| Table | Key columns | Notes |
|---|---|---|
| users | email (unique), role | |
| projects | user_id, title, status, current_storyboard_id | index (user_id, updated_at) |
| project_settings | project_id (unique), theme, voice_profile_id, fps, caption_style, music_asset_id | |
| uploaded_assets | project_id, kind, sha256, storage_key, width, height, crop, parent_asset_id | original never changed; crops are children; index (sha256) |
| screenshot_analyses | asset_id, version, graph, model, prompt_version, cache_key, status | unique (asset_id, version); index (cache_key) |
| detected_components | analysis_id, stable_key, label, type, box, parent_id, confidence, source (ai/user) | unique (analysis_id, stable_key) |
| component_connections | analysis_id, from_id, to_id, direction, label, confidence | added: your list has no home for arrows |
| explanations | component_id, version, answers, model | unique (component_id, version) |
| storyboards | project_id, version, analysis_id, status, approved_at | unique (project_id, version) |
| scenes | storyboard_id, stable_key, position, title, narration, camera, transition, content_hash | unique (storyboard_id, position) |
| animation_specifications | scene_id, registry_name, params, target_key, phrase_id, order | |
| voice_profiles | provider, provider_voice_id, settings | |
| audio_assets | cache_key (unique), storage_key, duration_ms, timings | shared by scenes with identical text and voice |
| scene_audio | scene_id, audio_asset_id, active | |
| subtitles | storyboard_id, language, cues, srt_key | |
| rendering_jobs | project_id, storyboard_id, timeline, quality, status, progress, attempts, error, heartbeat_at | index (status, created_at) |
| exported_videos | rendering_job_id (unique), storage_key, size, duration_ms | |
| usage_events | project_id, provider, operation, units, cost | added: replaces cost assumptions with facts |

**Versioning:** a storyboard version is never overwritten. Editing or regenerating creates a new version that reuses unchanged scenes and audio through content hashes. Undo and restore just change `current_storyboard_id`.

## 7. API

| Endpoint | Purpose |
|---|---|
| `POST /api/projects`, `GET/PATCH/DELETE /api/projects/:id` | Manage projects |
| `POST /api/projects/:id/assets` | Upload image or PDF; checks real file type, size and dimensions |
| `POST /api/assets/:id/crop` | Save a crop as a child asset |
| `POST /api/assets/:id/analyze` | Start analysis |
| `PATCH /api/analyses/:id` | Correct components and connections (new version) |
| `POST /api/projects/:id/explanations`, `/storyboards` | Generate |
| `POST /api/storyboards/:id/approve` | Unlock voice and rendering |
| `PATCH /api/scenes/:id`, `POST /api/scenes/:id/regenerate` | Edit or regenerate one scene |
| `POST /api/storyboards/:id/reorder` | Rearrange |
| `POST /api/scenes/:id/voiceover`, `GET /api/voices` | Voice |
| `GET /api/storyboards/:id/timeline` | Compiled timeline for the Player |
| `GET /api/storyboards/:id/validation` | Quality report |
| `POST /api/storyboards/:id/renders` | Start a preview or final render |
| `GET /api/jobs/:id/events` | Live progress |
| `POST /api/jobs/:id/cancel`, `/retry` | Recovery |
| `GET /api/exports/:id/download` | Short-lived signed link |

Long operations return `202` with a job ID and accept an idempotency key, so a double click cannot pay twice.

## 8. Cost estimate

**Assumptions:** 5-minute video, 15 components, 12 scenes, 4,500 narration characters, 20% AI rework, 30% voice regeneration, 1.5 final renders.

**Prices**

| Item | Price | Status |
|---|---|---|
| Claude Opus 5.6 | $4 in / $20 out per million tokens | verified (Anthropic reference, 10 Dec 2026) |
| Claude Sonnet 5.6 | $2 / $10 | verified, same source |
| ElevenLabs | $0.05 (Flash) or $0.10 (Multilingual v2, v3) per 1,000 characters; newer reports say $0.04 / $0.08 | reported, conflicting; higher used |
| Remotion | $0.01/render, $100/month minimum; free up to 3 people | reported |
| Cloudflare R2 | $0.015/GB-month | reported |
| Compute | $0.05 per vCPU-hour including memory | assumed |

**Per project (tokens are assumed; `usage_events` will correct them)**

| Item | Best quality | Budget |
|---|---|---|
| Vision analysis + check (22k in, 14k out) | $0.37 | $0.18 |
| Explanation (14k in, 15k out) | $0.36 | $0.18 |
| Storyboard, script, animation plan (20k in, 14k out) | $0.36 | $0.18 |
| AI rework, 20% | $0.22 | $0.11 |
| Voice | $0.59 | $0.29 |
| Rendering (about 10.5 min on 4 vCPU per render) | $0.05 | $0.05 |
| Storage per month (0.25 GB) | under $0.01 | under $0.01 |
| **Per video** | **$1.94** | **$1.00** |
| **Per finished minute** | **$0.39** | **$0.20** |

Best quality = Opus 5.6 + standard voice. Budget = Sonnet 5.6 + Flash voice. The image itself costs at most $0.02 to read; output tokens are the main AI cost.

**Per month**

| Videos | Usage (best / budget) | Fixed hosting (assumed) | Remotion | **Total (best / budget)** |
|---|---|---|---|---|
| 100 | $194 / $100 | $50 | $100 | **$344 / $250** |
| 1,000 | $1,942 / $999 | $150 | $100 | **$2,192 / $1,249** |
| 10,000 | $19,422 / $9,993 | $600 | $150 | **$20,172 / $10,743** |

- Remotion is $0 if your company has 3 people or fewer.
- Stored videos accumulate. At 10,000/month, keeping everything reaches about $450/month in storage after a year. Default: delete old previews and archive exports.
- At 10,000/month, rendering needs about 4 workers on average; plan for 12-15 at peak.
- **Rendering is about 3% of the cost, and AI plus voice about 97%.** Optimise caching and scene-level regeneration before render speed.

## 9. Reliability, security and quality

- **Caching:** analysis by image hash + model + prompt version; voice by text + voice + settings; uploads by file hash. The diagram is a shared cached prefix across explanation calls.
- **Retries:** temporary errors back off and retry; invalid AI output gets one repair attempt with the validation error, then a clear failure. Refusals and cut-off responses are handled explicitly.
- **Recovery:** workers send heartbeats; jobs from dead workers are requeued, and jobs failing repeatedly are parked and shown to the user.
- **Security:** ownership checks on every query, private storage with signed links, file content checks, image re-encoding, decompression limits, rate limits. Text inside a screenshot is treated as data: it could contain instructions aimed at the AI, and the schema and registry limit what those could do.
- **Your ten quality checks** become code in `packages/quality`. Errors block rendering; warnings ask for confirmation. Every component must be used in a scene or explicitly excluded. "Text overflow" is measured in a real browser on sampled frames. Rendered files are inspected for codec, size, frame rate, duration and audio.
- "No missing labels" can be checked only against what was detected, so the test set measures detection itself against hand-labelled diagrams.

## 10. Roadmap

A milestone is done only when it runs, its tests pass, and the full workflow so far has been exercised in a real browser.

| # | Delivers | Exit test |
|---|---|---|
| **1** | Monorepo, schemas, full database and migrations, app shell with all 8 sections, design system, project create/rename/delete, a hand-written sample timeline playing in the real Player | Projects survive restart; sample plays; unfinished sections say so plainly |
| **2** | Upload, crop, PDF pages, queue, AI analysis, correction overlay | A real screenshot becomes an editable, saved graph |
| **3** | Explanations, storyboard, approval, versions | A real diagram becomes an approved, valid storyboard |
| **4** | Registry, MVP animation set, camera, two visual modes, 3D | Every registry entry has a rendered-frame test; storyboard plays silently |
| **5** | Voice, sync compiler, captions, SRT | Animation starts within 1 frame of its phrase timing |
| **6** | Timeline editor, scene editing, themes, reorder, regenerate, music | Every edit you listed works and survives reload |
| **7** | Render queue, 30/60 fps, progress, export library | A 1080p H.264 MP4 with voice, music and captions downloads |
| **8** | Load tests, security review, error tracking, Docker deployment, measured cost report | All 12 acceptance criteria pass on the Transformer sample and two unrelated diagrams |

**Early proof:** a thin path from screenshot to short MP4 runs by the end of Milestone 5 using a script, so integration problems surface before the editor is built.

**Generality check:** the RAG and database diagrams are tested from Milestone 2, so this does not become a Transformer-only generator.

## 11. Risks

| Risk | Likelihood | Impact | Response |
|---|---|---|---|
| Vision misses small labels or arrows | High | High | Second pass, tiling, review screen, measured test set |
| Plausible but wrong explanations | Medium | High | Source tags, computed numbers, approval gate |
| Rebuilt diagrams look worse than the original | Medium | High | Source mode fallback; prototype first in Milestone 4 |
| Videos feel generic | Medium | High | Fewer, well-made animations; review real output each milestone |
| Editor scope grows | High | Medium | Scene-level editor, not a free-form Premiere clone |
| Voice timings differ from written text ("QKV", equations) | Medium | Medium | Separate spoken and displayed text; use normalised timings |
| Remotion licence applies unexpectedly | Medium | Medium | Confirm company size before launch |
| Confidential screenshots | Medium | High | State the 30-day retention clearly; deletion controls |
| Provider prices or limits change | Medium | Medium | Adapters, usage tracking |
| Work lost when this cloud machine is reclaimed | High | High | GitHub repository before Milestone 1 ends |

## 12. What is needed from you

| Need | When | If missing |
|---|---|---|
| Plan approval | Now | |
| A GitHub repository | Milestone 1 | Work exists only on this temporary machine |
| Anthropic API key | Milestone 2 | Analysis can be built, but not proven on real images |
| ElevenLabs key; `api.elevenlabs.io` is currently blocked here | Milestone 5 | A robotic offline draft voice tests sync, clearly labelled as draft |

**Defaults unless you object:** single-user login first with multi-user-ready tables; Opus 5.6 for all AI steps until test results justify Sonnet; English only; 1080p 16:9 only; royalty-free or user-uploaded music.

## Sources

- Claude prices, image limits and structured output: Anthropic API reference, cached 10 December 2026
- Remotion: https://www.remotion.dev/docs/license/pricing and https://www.remotion.dev/docs/license/faq
- ElevenLabs: https://elevenlabs.io/pricing/api, https://www.wireflow.ai/blog/elevenlabs-api-pricing, https://modelslab.com/elevenlabs-api-pricing, https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
- Cloudflare R2: https://developers.cloudflare.com/r2/pricing

The Remotion, ElevenLabs and Cloudflare pages were read through search summaries, not directly. Confirm before budgeting.
