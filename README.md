# ARES

**Can AI tell bedrock from a boulder?** ARES uses a ResNet-18 U-Net to classify pixels in Curiosity rover photographs as soil, bedrock, sand or large rock. Its most instructive errors are the places where it confidently confuses bedrock and large rock.

**[Watch or download the 60-second film](showcase/output/ARES_Showcase.mp4)** · [Cover](showcase/output/ARES_Cover.png) · [Start here](START_HERE.md) · [Film plan](plan.md) · [Collaboration rules](AGENTS.md)

P1–P4 are approved. Combined production and verification for P5–P7 are complete. The film and cover **await final user review**. The approved sequence references remain available. [P2 scanner](showcase/previews/ARES_P2_Scanner.mp4) · [P3 confidence](showcase/previews/ARES_P3_Confidence.mp4) · [P4 comparison](showcase/previews/ARES_P4_Comparison.mp4)

| Terrain scanner | Confidence | Missed rock |
|---|---|---|
| [![Grayscale scan and false alarm](showcase/previews/Scanner.png)](showcase/previews/Scanner.png) | [![A high and lower confidence error](showcase/previews/Confidence.png)](showcase/previews/Confidence.png) | [![Same rock under expert and model labels](showcase/previews/Failure.png)](showcase/previews/Failure.png) |

These are selected examples. The scanner shows predictions on labelled terrain. The terrain breakdown uses all unmasked pixels in a different photograph.

## What the model learned

This independent student project uses NASA's AI4Mars data via the [pinned dataset snapshot](https://huggingface.co/datasets/hassanjbara/AI4MARS/tree/93dbb79de6cd234799750b6129fbfb3b197582fa). The corrected split contains 13,438 training images and 182 validation images. It separates 24-hour camera-time blocks and excludes each expert block and its immediate neighbours. Terrain may still recur across blocks. Rover hardware, out-of-range terrain and unlabelled pixels are excluded from scoring.

Training used 256 × 256 inputs, an ImageNet-initialized encoder, a new decoder, additional sampling of rock scenes, weighted cross-entropy and Dice loss. Validation selected epoch 14 of 15 at **85.38% mIoU**. Mean intersection over union measures average overlap across the four classes.

| Expert level | mIoU | Pixel accuracy | Large-rock IoU | Images with labelled large rock |
|---|---:|---:|---:|---:|
| min3 | 86.08% | 98.02% | 57.5% | 5 |
| min1 | 66.76% | 91.98% | 12.3% | 52 |

Both levels cover the same 322 images. Min3 requires all three experts to label a pixel and agree. Min1 requires at least one expert label, with agreement among all available labels. **Expert images were seen in earlier experiments.** These results are descriptive. Only five min3 images include large-rock labels. Confidence measures the maximum softmax score and can be high even on wrong predictions. [AI4Mars paper, section 5](https://openaccess.thecvf.com/content/CVPR2021W/AI4Space/papers/Swan_AI4MARS_A_Dataset_for_Terrain-Aware_Autonomous_Driving_on_Mars_CVPRW_2021_paper.pdf#page=6) · [Full evaluation](results/expert_results.json)

## Find the work

| Folder | Contents |
|---|---|
| [showcase/](showcase/) | Remotion source, derived layers, supplied WAVs, approved previews, final film and cover |
| [notebooks/](notebooks/) | Recorded Colab workflow with outputs. Do not use Run all. |
| [ml/](ml/) | Inference-only model definitions, checkpoint verifier and CPU/Colab requirements |
| [data/](data/) | M1 split and audit ZIP plus the 16-scene export |
| [models/](models/) | Locked checkpoint and historical weights in Git LFS |
| [results/](results/) | Expert scores, CPU reproduction and recorded Colab environment |
| [docs/](docs/) | [Experiment log and historical roadmap](docs/ARES_project_log.md) |
| [archive/](archive/) | Full historical notebooks, figures and parked Mission Control simulation |

## Render the previews, film and cover

The checked-in assets are sufficient for rendering. Reviewers can open the previews directly. For a fresh local checkout, use Git, Node.js 24 and npm. Git LFS is only needed to retrieve real checkpoint bytes. Commands below use PowerShell. Skip the clone and directory change if already in the repository.

```powershell
git clone https://github.com/karthikbs01/ARES.git
Set-Location ARES
npm --prefix showcase ci
npm --prefix showcase run studio
```

Studio is optional. The following commands write to `showcase/previews/`. Use a disposable checkout for comparisons. The first render may download Remotion's browser.

```powershell
npm --prefix showcase run stills
npm --prefix showcase run preview
npm --prefix showcase run preview:confidence
npm --prefix showcase run preview:comparison
```

The final renders write to `showcase/output/`. The film uses the supplied soundtrack and four trimmed effects from the WAVs in `showcase/public/audio/`. The supplied MP3 duplicates are local copies and are excluded from Git. The film command requires FFmpeg with the `setts` bitstream filter to trim AAC padding without re-encoding.

```powershell
npm --prefix showcase run render:showcase
npm --prefix showcase run render:cover
```

## Verify the locked model

Run from the repository root with Git LFS and uv installed. Use Python 3.13. The reference run used 3.13.18. The verifier only runs inference. It validates the checkpoint and downloads two hash-checked expert Parquet files, about 217 MB total. To work offline, append the path of a directory containing `min1.parquet` and `min3.parquet` to the last command.

```powershell
git lfs install --local
git lfs pull --include="models/best.pt"
uv venv --python 3.13 .venv
uv pip install --python .venv/Scripts/python.exe -r ml/requirements-cpu.txt
.venv/Scripts/python.exe -B ml/check_checkpoint.py
```

Compare stdout with [the saved CPU report](results/cpu_check.json). The check requires matching label counts, at most 0.5% changed predictions per scene and at most 0.5 percentage points of difference per score. The recorded CPU pass matched all 1,048,576 scene labels. Its largest score difference versus the T4 was 0.00839 percentage points.

The locked SHA-256 is `9bfdc9dff74ad7ab165e7303d8bbcb1a3052382191d6e34f3502192c3ad987d4`. To regenerate the showcase inputs in a test checkout, run `.venv/Scripts/python.exe -B showcase/export_layers.py`. The exporter verifies this hash and reads the existing ZIP without training. The [Colab pins](ml/requirements.txt) are separate from the local CPU environment.

## Archived simulation

The earlier A* work is parked. To reproduce it after CPU setup, run the commands below. The checker needs Node, restores 81 static files from the scene ZIP if missing, and compares the Python and JavaScript planners. Then open [localhost](http://127.0.0.1:8074/).

```powershell
.venv/Scripts/python.exe -B archive/mission-control/check_routes.py
python -m http.server 8074 --bind 127.0.0.1 --directory archive/mission-control/site
```

Routes simulate movement in image space. Cost is unitless. False detections can force detours and missed rocks can leave hazards on a route. ARES is independent of NASA and has no operational navigation role.
