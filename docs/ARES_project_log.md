# ARES: project log and roadmap

The experiment record below dates from 28 December 2026. The [showcase plan](../plan.md) tracks current decisions. P1–P4 are approved, and the 60-second film and cover await final review. The routing demo is archived.

ARES labels Curiosity rover photos as **soil, bedrock, sand or large rock** (NASA's AI4Mars data, `hassanjbara/AI4MARS`), then simulates a route across the predicted terrain. It is a student project, not flight software.

| Milestone | Priority | Status |
|---|---|---|
| Early experiments | n/a | Done |
| M1: data integrity, masks, leakage audit | Critical | Done |
| M2: reproducible retraining and evaluation | Critical | Epoch 14 reproduced on a fresh CPU environment |
| M3: hazard simulation and Mission Control | High | Complete and archived |
| M4: documentation, deployment, showcase | High | Repository organized. Final film and cover rendered and awaiting final review. |

---

# Part 1: What has been done

## 1.1 Choosing the project
- Compared three ideas: Exoplanet Finder, Mars Terrain Segmentation and Spacecraft Anomaly Detection.
- Picked Mars terrain segmentation as the showpiece and named it **ARES**.
- Chose the Colab **T4 GPU** over the v5e-1 TPU.

## 1.2 Early experiments (historical split)

**Learning check (32 images loaded, small U-Net, 4 images used, 80 steps)**
- Loss fell from 1.44 to 0.40. Training mean IoU was 77.67% against a 9.57% soil baseline.
- This measured memorisation, not generalisation.

**128×128 pilot**
- 834 training and 188 validation images, split by 24-hour camera-time blocks, 15 epochs.
- Best epoch 13: **36.16%** validation mIoU (soil baseline 10.78%).

**ResNet-18 U-Net, 256×256 (ImageNet encoder)**
- 2,887 training images from 3 shards, 10 epochs.
- Best epoch 10: **80.77%** validation mIoU; large rock 48.62%.
- The jump from 36% also reflects more data and higher resolution, not ResNet alone.
- File: `ARES_ResNet18_256.pt` (SHA256 starts `875bcc59`).

**Large-rock fine-tune**
- 14,066 training images, 5 epochs, extra sampling of rock scenes, cross-entropy plus Dice.
- Best epoch 3: **83.90%** validation mIoU; large rock 55.11%.
- File: `ARES_Rock_UNet_256.pt` (SHA256 starts `9cd84aaf`).

**Old expert results**

| Labels | ResNet mIoU | Rock model mIoU | Rock model large-rock IoU |
|---|---|---|---|
| min3 | 77.79% | 88.64% | 70.83% |

**Route simulation**
- 64×64 grid (each cell 4×4 pixels). Costs: soil 1, bedrock 1.3, sand 6, plus a low-confidence penalty.
- Large rock, rover body and out-of-range cells are blocked, with one cell of clearance. No diagonal corner-cutting.
- Route tests passed (detour, barrier, blocked start, diagonal clearance, zero length).
- Example: 310.3 cost (shortest) against 277.6 (weighted), a 10.5% reduction in made-up cost units. The route was longer: 60.0 against 56.8 cells.

## 1.3 Problems found on review
- The final checkpoint was only in temporary Colab storage (a local copy was later confirmed).
- Rover and range masks were not applied in training.
- Expert images were excluded by exact match and timestamp only, not by time block.
- Large rock on min3 rests on only 5 images.
- No expert-test baseline or confusion matrix.
- Never publish Colab session links or credentials.

The subsequent M1 and M2 work addressed these findings.

## 1.4 M1: data audit and clean split
- Pinned data revision `93dbb79de6cd234799750b6129fbfb3b197582fa`.
- Scanned 13 training shards and the min1, min2 and min3 expert files.
- Skipped 3 non-image rows (`current.txt`, `edr_remain.txt`, `get_edr.txt`).
- Training inventory: 18,127 images, 16,064 with label files, 15,900 with terrain at 256×256.
- Mask rules: rover = 1 (spacecraft hardware) and range = 1 (beyond 30 m) are excluded; 255 is unlabelled; frames without both masks are excluded.
- 31 training frames had unusable mask pairs.
- Masks removed 42,682 labelled training pixels and **none** from the expert test.
- Removed every expert image's 24-hour block plus one block either side (52 expert blocks, 146 excluded).
- Removed 634 frames (about 4.4%): 601 adjacent-block, 32 expert-block, 1 missing masks.
- Result: **13,438 training** and **182 validation** images.
- Checks passed: no shared train/validation blocks, no expert-buffer overlap, no duplicates across splits.
- Saved `ARES_M1.zip` (SHA256 starts `ba6d7739`).

| Split | Images with large rock | Large-rock pixels |
|---|---|---|
| Train | 1,818 | 4,524,943 |
| Validation | 22 | 47,144 |
| min3 | 5 | 4,852 |
| min1 | 52 | 23,839 |

## 1.5 M2: retraining
- Setup: T4, Drive folder `My Drive/ARES/M2`, seed 42, deterministic mode with warnings only, package versions recorded in `environment.json`.
- Model: ResNet-18 U-Net, **fresh ImageNet encoder and new decoder** (no old ARES weights).
- Loss: 0.6 weighted cross-entropy + 0.4 Dice, with large rock weighted double in Dice.
- Small test on 8 rock images: loss 1.14 to 0.03, pixel accuracy 99.9%.
- Training: 15 epochs, batch 24, AdamW (encoder 1e-4, decoder 1e-3), cosine schedule, extra rock sampling, flips and brightness changes.
- `last.pt` and `best.pt` saved to Drive.

| Epoch | Loss | Val mIoU | Large rock |
|---|---|---|---|
| 1 | 0.3192 | 72.91% | 20.9% |
| 2 | 0.1985 | 78.75% | 39.5% |
| 3 | 0.1632 | 82.87% | 50.9% |
| 4 | 0.1361 | 81.67% | 46.9% |
| 5 | 0.1134 | 82.10% | 47.4% |
| 6 | 0.0926 | 82.71% | 48.5% |
| 7 | 0.0813 | 80.94% | 43.0% |
| 8 | 0.0676 | 81.87% | 48.4% |
| 9 | 0.0595 | 84.46% | 57.1% |
| 10 | 0.0498 | 83.42% | 52.3% |
| 11 | 0.0408 | 84.75% | 56.8% |
| 12 | 0.0364 | 84.70% | 56.3% |
| 13 | 0.0320 | 85.23% | 57.9% |
| 14 | 0.0307 | **85.38%** | 58.0% |
| 15 | 0.0282 | 84.52% | 55.8% |

**Locked model:** epoch 14, SHA256 `9bfdc9dff74ad7ab165e7303d8bbcb1a3052382191d6e34f3502192c3ad987d4`.

## 1.6 M2: expert evaluation

| min3 | mIoU | Pixel acc. | Soil | Bedrock | Sand | Large rock |
|---|---|---|---|---|---|---|
| **New** | **86.08%** | 98.02% | 97.7% | 94.0% | 95.0% | 57.5% |
| Old Rock model | 88.62% | 97.51% | 96.9% | 93.5% | 93.3% | 70.8% |
| Always soil | 12.84% | 51.35% | 51.4% | 0% | 0% | 0% |

| min1 | mIoU | Pixel acc. | Soil | Bedrock | Sand | Large rock |
|---|---|---|---|---|---|---|
| **New** | **66.76%** | 91.98% | 90.6% | 80.3% | 83.9% | 12.3% |
| Old Rock model | 66.71% | 91.74% | 90.2% | 80.5% | 82.4% | 13.7% |
| Always soil | 11.46% | 45.86% | 45.9% | 0% | 0% | 0% |

New model, large rock: min3 precision 58.5% and recall 97.2%; min1 precision 14.7% and recall 43.0%.

## 1.7 Failure analysis
- **min3:** one layered-bedrock scene causes about 94% of false large-rock pixels.
- **min1:** 43.0% of large rock is found; 36.3% is called bedrock, 16.5% soil, 4.1% sand.
- **min1:** about 95% of false large-rock pixels are really bedrock; two scenes make up about 40% of them.
- **min1:** 11.9% of sand is called bedrock, which matters for routing.
- Saved `confusion.png`, `failures_min3.png`, `failures_min1.png` and `expert_results.json`.
- The failure images are **worst cases**, not typical ones.

## 1.8 Artifact locations

The [working notebook](../notebooks/ARES_02_UNet_Training.ipynb) retains the M1, M2 and CPU export outputs. The [original notebook](../archive/notebooks/ARES_02_UNet_Training_full.ipynb) includes the pilots. Earlier notebooks and figures are under `archive/notebooks/` and `archive/figures/`. Checkpoints use Git LFS in `models/` and `models/archive/`. The two exports live in `data/`. Drive paths and filenames in the historical sections refer to the original runtime. Drive-only outputs such as `last.pt` are not required for verification.

## 1.9 Local checkpoint verification and Mission Control

Use [the T4 pins](../ml/requirements.txt) for the recorded Colab workflow. Colab provides `google.colab`. Run these independent local checks from the repository root with Python 3.13 and Node. The route check restores the archived site's missing assets from the scene ZIP.

```powershell
git lfs pull --include="models/best.pt"
uv venv --python 3.13 .venv
uv pip install --python .venv/Scripts/python.exe -r ml/requirements-cpu.txt
.venv/Scripts/python.exe ml/check_checkpoint.py
.venv/Scripts/python.exe archive/mission-control/check_routes.py
python -m http.server 8074 --bind 127.0.0.1 --directory archive/mission-control/site
```

The checkpoint check fetches two SHA-256 verified expert shards from the recorded revision. For offline use, pass the directory containing `min3.parquet` and `min1.parquet` as the first argument. The check reads the original images, loads the locked model without pretrained downloads and compares against the `new` entries in `results/expert_results.json`. Results from the fresh CPU run are in `results/cpu_check.json`.

| Expert labels | Images checked | T4 mIoU | CPU mIoU | CPU minus T4 (percentage points) |
|---|---:|---:|---:|---:|
| min3 | 322 | 86.07575% | 86.07519% | −0.00056 |
| min1 | 322 | 66.75976% | 66.76416% | +0.00440 |

All class support counts matched exactly. The largest absolute score difference was 0.00839 percentage points, below the 0.5-point tolerance for each score. All 1,048,576 exported predictions matched, with a 0.5% mismatch allowance per scene. The 8-bit confidence comparison is diagnostic. Fifteen values differed by one level. Expert images were previously seen. Only five min3 images contain labelled large rocks.

Open [Mission Control](http://127.0.0.1:8074/), scan a scene, choose two unhatched cells and select **Plan route**. The site uses the exported image, prediction, confidence, rover and range PNGs. Scene tags describe selected examples. Routes simulate movement in image space. Cost has no physical units. False rock detections can cause detours and missed rocks can let a route cross a hazard.

The parity test uses the notebook's Python A* and the same quantized confidence divided by 255 on both sides. All 65,536 blocked flags matched across 16 scenes. Across 99 endpoint pairs the largest finite route cost difference was 3.41 × 10⁻¹³, within the absolute tolerance of 10⁻⁸. Chrome also reproduced a displayed route cost on every scene.

# Part 2: Historical roadmap

Unfinished website and deployment ideas are parked. Follow [plan.md](../plan.md) for the active showcase and approval gates.

## 2.1 Close M2
- [x] Save the notebook with outputs and download the `.ipynb`.
- [x] Back up `best.pt` to the laptop.
- [ ] Confirm all result files are in Drive.
- [x] Pin package versions in the notebook.
- [x] Separate the old experiments from the final workflow.
- [x] Check the locked checkpoint from a fresh local CPU environment.
- [ ] Optional: score the earlier ResNet on the corrected expert labels.

## 2.2 M3: Mission Control, going completely wild

**First**
- [x] Export 10–20 scenes from the locked model: photo, prediction, expert labels, confidence, rover and range masks. Include good and bad cases.

**Core showpieces (build first)**
- [x] **Scan reveal:** a sweep line crosses the photo and paints in the terrain.
- [x] **Plan the drive:** click start and goal, and watch A* explore.
- [x] **Rover animation:** a little rover drives the route.

**Next**
- [ ] **Human vs AI:** slider between expert labels and predictions, with mistakes glowing.
- [ ] **Failure files:** show where ARES got fooled.

**Extras**
- [ ] **Beat the rover:** draw a route and compare its cost with A*.
- [ ] **Risk dial:** change caution about sand and watch the route change.
- [ ] Dark mission console, rust-orange accents, crisp readouts.
- [ ] Sounds, off by default.
- [ ] Hazard panel with terrain percentages.
- [ ] Model report with min3, min1, baselines and limitations.
- [ ] Later: live image upload (Gradio or FastAPI), once the precomputed version works.

**Honesty rules**
- Label it a **simulation**.
- No invented battery, distance or telemetry readings.
- Warn that bedrock mistaken for rock can cause detours, and missed rock can send a route through it.

## 2.3 M4: documentation, deployment, showcase
- [x] README: what ARES does, method, split, masks, results, images, how to run, limitations.
- [x] GitHub repository.
- [ ] Deploy the dashboard.
- [x] Scanner preview, full 60-second showcase and cover.
- [ ] LinkedIn post, ideally after the dashboard is live.

## 2.4 Rules to keep
- Do **not** tune or retrain to improve expert-test scores.
- Say the expert test **had been seen before**, so it is not a blind test.
- Always report min1 next to min3, and the 5-image limit for large rock.
- Do not credit score changes to the leakage fix alone; data, masks and training all changed.
- Call the split blocks "24-hour camera-time blocks", not sols. Terrain may still recur across splits.
- Do not suggest NASA was involved; say the project uses NASA's AI4Mars data.
