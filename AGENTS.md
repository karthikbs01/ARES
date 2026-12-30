# Working on ARES

## Read before editing

Read [START_HERE.md](START_HERE.md) and [plan.md](plan.md). The plan is the current film specification. [README.md](README.md) contains setup and reproduction commands. [The experiment log](docs/ARES_project_log.md) preserves history, including parked ideas. Follow the user's latest explicit scope and approval decisions.

**P1–P4 approved. P5–P7 complete. Final film and cover await user review.** Wait for explicit direction before revising the film or publishing. Record approval and the reviewed commit in the plan when the user supplies it.

## Repository map and data flow

| Path | Role |
|---|---|
| `notebooks/ARES_02_UNet_Training.ipynb` | Locked M1 audit, M2 training record and CPU export with saved outputs |
| `data/ARES_M1.zip` | Split metadata, retained and removed rows, mask audit and support counts |
| `data/ares_scenes.zip` | Canonical 16 selected scenes, manifest, expert report and aligned PNGs |
| `models/best.pt` | Immutable epoch-14 checkpoint. Git LFS also stores `models/archive/*.pt` |
| `ml/checkpoint.py`, `ml/check_checkpoint.py` | Network and metric definitions, inference-only CPU check |
| `ml/requirements*.txt` | Separate recorded T4 and local CPU dependency sets |
| `results/` | Recorded environment, expert results and CPU comparison. Preserve reference files |
| `showcase/export_layers.py` | Reads the canonical ZIP, model hash and results. Emits masks, photos and computed measurements |
| `showcase/public/`, `showcase/src/layers.json` | Committed inputs that let the showcase render independently of the model |
| `showcase/src/Frames.jsx`, `style.css` | Shared scientific layers, composition layout and type |
| `showcase/src/index.jsx`, `ScannerPreview.jsx`, `ComparisonPreview.jsx` | Registers three stills and the P2–P4 compositions. Contains their timing |
| `showcase/previews/` | Three review PNGs, both P2 scanner versions, P3 confidence and P4 comparison |
| `showcase/src/Showcase.jsx`, `showcase/public/audio/` | Final edit, transition timing and supplied WAV sources |
| `showcase/output/` | 60-second review film and portrait cover |
| `archive/` | Earlier notebooks, figures and the parked Mission Control simulation. No active web development |

## Scientific rules

- Never retrain, tune on expert images, change split membership, reselect the checkpoint or overwrite reference scores. Do not use Run all or create another Colab scratchpad. Only access the saved Colab notebook when explicitly requested.
- Verify SHA-256 `9bfdc9dff74ad7ab165e7303d8bbcb1a3052382191d6e34f3502192c3ad987d4` before loading the model. Use CPU mapping and `weights_only=True`. Do not load historical model files for routine checks.
- Four classes in order are soil, bedrock, sand and large rock. Work at 256 × 256 before display scaling. Exclude rover and range mask values of 1. Expert comparisons also exclude label 255. Use nearest-neighbour scaling for classes. Keep the grayscale photo registered with every displayed mask.
- Use the pinned AI4Mars revision in the verifier. Preserve camera-time block separation and the expert buffer. Never describe blocks as sols. Do not attribute score differences to one training change.
- Report min3 and min1 side by side. Both require agreement among available expert labels. Min3 requires three labels per pixel, and min1 requires at least one. The same 322 expert images were seen before. Only five min3 images have labelled large rock. Full results come from `results/expert_results.json` under `new`. The selected scenes illustrate behaviour and cannot establish overall scores. [AI4Mars paper, section 5](https://openaccess.thecvf.com/content/CVPR2021W/AI4Space/papers/Swan_AI4MARS_A_Dataset_for_Terrain-Aware_Autonomous_Driving_on_Mars_CVPRW_2021_paper.pdf#page=6)
- Keep model confidence distinct from correctness. Read confidence bytes as maximum softmax divided by 255. Use measured shares of valid image pixels, never physical area. Distinguish a crop count from a full-scene count.
- Credit NASA's AI4Mars data without implying endorsement. Routing is an image-space simulation. Never invent telemetry, distances or scores.

## Rendering and validation

Use Node 24 and npm with the committed lockfile. The original workstation has local Remotion skills. They are optional for rendering. Keep installed packages and agent-specific settings out of Git. Remotion owns the visuals and motion. Python only prepares data for the film. Report any Remotion blocker before switching renderers.

Use a disposable checkout for checks. Commands assume PowerShell at the repository root. The render commands write into `showcase/previews/`.

```powershell
npm --prefix showcase ci
npm --prefix showcase run studio
```

Studio is optional. Run these independently of the Studio server.

```powershell
npm --prefix showcase run stills
npm --prefix showcase run preview
npm --prefix showcase run preview:confidence
npm --prefix showcase run preview:comparison
npm --prefix showcase run render:showcase
npm --prefix showcase run render:cover
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate,nb_frames,duration -of json showcase/previews/ARES_P2_Scanner.mp4
```

For changes affecting data or inference, run the relevant checks below. The checkpoint verifier fetches two expert shards unless given a local directory as its only argument. The route test restores missing site assets without overwriting changes.

```powershell
git lfs install --local
git lfs pull --include="models/best.pt"
uv venv --python 3.13 .venv
uv pip install --python .venv/Scripts/python.exe -r ml/requirements-cpu.txt
.venv/Scripts/python.exe -B ml/check_checkpoint.py
.venv/Scripts/python.exe -B showcase/export_layers.py
.venv/Scripts/python.exe -B archive/mission-control/check_routes.py
```

- Require matching support counts. CPU tolerances are 0.5% differing class labels per scene and 0.5 percentage points per score. Check the full report against `results/cpu_check.json` without redirecting over it.
- The route check covers 65,536 grid cells and 99 endpoint pairs with absolute cost tolerance 1e-8. Run only when relevant to archived code or shared data.
- For P1/P2 verify three 1080 × 1350 PNGs and a silent 450-frame, 30 FPS, 15-second H.264 preview. The scanner occupies 330 frames and the composition occupies 120. Compare regenerated layers, fixed percentages and renders against reviewed versions. Check phone readability, 32 px minimum text, outlines and sample positions. Preserve the current visuals during maintenance.
- For the scanner, keep unlabelled sky grayscale and show the bedrock callout only at the verified split. The confidence points and paired failure crops are specified in the plan. Keep the end-card requirement of 12.3% large-rock min1 IoU.
- Verify the full cut at 1080 × 1350, 30 fps, 1,800 frames and exactly 60 seconds after FFmpeg trims AAC padding. Check the stereo mix, muted readability, paired results, dataset credit and 1080 × 1350 PNG cover. Use the supplied WAVs and retain the four cue windows documented in the plan.

## GitHub collaboration

1. Start with `git status --short --branch`, `git fetch origin` and `git log -1 --oneline`. Check the user's working tree before editing. Never discard local work, force-push or rewrite shared history.
2. Use one focused branch per task for concurrent edits. Give Codex and ChatGPT separate ownership of files, especially the plan, shared components and generated assets. A read-only reviewer reports findings without edits. Do not assume another agent's approval is user approval.
3. Keep model weights in Git LFS. Check `git lfs ls-files`. Commit source and reproducible inputs. Exclude raw shards, duplicate handoff bundles, installed dependencies, caches, credentials, private paths and session URLs. Never paste access tokens. Check notebook outputs and metadata for sensitive material.
4. Review `git diff`, stage explicit paths and run `git diff --cached --check`. Keep documentation, code and intentional preview changes traceable. Update the plan only for actual decisions or completed work.
5. Share the branch, commit, evidence, tests and known limits. Use a pull request for review unless the user directs otherwise. Push or publish only when authorized. Do not deploy the dashboard, post to LinkedIn or advance to another phase as part of a repository sync.
