# ARES
### Can AI tell bedrock from a boulder?

[![GitHub badge for PyTorch](https://img.shields.io/badge/model-PyTorch-343a40?logo=pytorch)](ml/checkpoint.py)
[![GitHub badge for Remotion](https://img.shields.io/badge/film-Remotion-343a40)](showcase/package.json)

<p align="center">
  <a href="showcase/output/ARES_Showcase.mp4"><img src="showcase/output/ARES_Cover.png" width="360" alt="ARES film cover with a Curiosity rover photograph and the question Can AI tell bedrock from a boulder?"></a>
</p>
<p align="center">
  <a href="showcase/output/ARES_Showcase.mp4"><strong>Watch the approved 60-second film</strong></a> ·
  <a href="results/expert_results.json">Evaluation data</a> ·
  <a href="START_HERE.md">Project handoff</a>
</p>

## Why this project

Bedrock and large rocks can look similar in a rover image. ARES classifies each pixel as soil, bedrock, sand or large rock, then shows where the model agrees with experts and where it gets things wrong. The film follows two directions of the rock–bedrock confusion and shows why a high softmax score alone cannot establish correctness. ARES is an independent student project using NASA AI4Mars imagery and labels.

## Data and model

```mermaid
flowchart LR
  A["Curiosity Navcam<br/>256 × 256 image"] --> B["ImageNet-initialized<br/>ResNet-18 encoder"]
  B --> C["U-Net decoder<br/>with skip connections"]
  C --> D["Four per-pixel class scores"]
  D --> E["Terrain masks"]
  D --> F["Maximum softmax score"]
  E --> G["Expert comparison<br/>on valid labelled pixels"]
```

1. **Audit and split.** Grouped frames into 24-hour camera-time blocks and separated training from validation. Excluded expert blocks and adjacent blocks. The audited development split contains **13,438 training** and **182 validation** images. The workflow also excludes rover hardware, out-of-range regions and unlabelled pixels.
2. **Train.** Used 256 × 256 inputs, a fresh ImageNet-initialized encoder, a new decoder, targeted rock sampling, weighted cross-entropy and Dice loss.
3. **Lock and evaluate.** Selected epoch 14 of 15 on validation at **85.38% mean IoU**, then evaluated the locked checkpoint against both expert annotation levels.

[Dataset paper](https://openaccess.thecvf.com/content/CVPR2021W/AI4Space/papers/Swan_AI4MARS_A_Dataset_for_Terrain-Aware_Autonomous_Driving_on_Mars_CVPRW_2021_paper.pdf) · [Pinned dataset snapshot](https://huggingface.co/datasets/hassanjbara/AI4MARS/tree/93dbb79de6cd234799750b6129fbfb3b197582fa) · [Split audit](data/ARES_M1.zip) · [Training notebook](notebooks/ARES_02_UNet_Training.ipynb)

## Expert evaluation

| Annotation level | Mean IoU | Pixel accuracy | Large-rock IoU | Images with labelled large rock |
|---|---:|---:|---:|---:|
| min3 | 86.08% | 98.02% | 57.5% | 5 |
| min1 | 66.76% | 91.98% | 12.3% | 52 |

Both levels use the same **322 previously seen images**. Min3 requires three expert labels per pixel and min1 requires at least one. Both retain pixels where all available labels agree. The scores describe these evaluation masks. The five-image min3 large-rock subset limits confidence in that result, and terrain may recur across camera-time blocks. Mean IoU averages the overlap across the four terrain classes. [Label definitions, section 5](https://openaccess.thecvf.com/content/CVPR2021W/AI4Space/papers/Swan_AI4MARS_A_Dataset_for_Terrain-Aware_Autonomous_Driving_on_Mars_CVPRW_2021_paper.pdf#page=6) · [Full report with baselines and confusion matrices](results/expert_results.json)

## Inspect the predictions

| Terrain scan | Confidence | Missed rock |
|---|---|---|
| ![Terrain predictions over the source image](showcase/previews/Scanner.png) | ![Two confidence readings on a bedrock false alarm](showcase/previews/Confidence.png) | ![Aligned expert and model views of a missed rock](showcase/previews/Failure.png) |

- **Terrain scan and interpretation.** The labelled-area overlay marks verified false alarms. A separate view shows predicted class shares over all unmasked pixels.
- **Confidence and expert comparison.** In Scene 00, pixels with scores of **99.6%** and **51.4%** were both predicted as rock and labelled bedrock. These scores are maximum softmax values. The expert comparison hatches disagreements on valid labelled pixels. [Comparison clip](showcase/previews/ARES_P4_Comparison.mp4)
- **Failure investigation.** In the selected min1 examples, Scene 00 contains **11,948 bedrock pixels called large rock**, and Scene 04 contains **2,865 large-rock pixels called bedrock**. These are full-scene counts for two examples. [Film and selected examples](plan.md)

## Reproduce the work

**Film and cover** use precomputed layers. From a checkout, use Node 24, npm and FFmpeg with the `setts` bitstream filter. The first render can download Remotion's browser.

```powershell
npm --prefix showcase ci
npm --prefix showcase run render:showcase
npm --prefix showcase run render:cover
```

**Locked model** requires Git LFS, uv and Python 3.13 (reference run 3.13.18). The inference-only verifier downloads two hash-checked expert shards (about 217 MB). For offline use, pass the directory containing `min1.parquet` and `min3.parquet` as its only argument.

```powershell
git lfs install --local
git lfs pull --include="models/best.pt"
uv venv --python 3.13 .venv
uv pip install --python .venv/Scripts/python.exe -r ml/requirements-cpu.txt
.venv/Scripts/python.exe -B ml/check_checkpoint.py
```

The recorded CPU run matched **all 1,048,576 exported scene labels**. The largest absolute metric difference from the T4 reference was **0.00839 percentage points**. To regenerate the film inputs after fetching the checkpoint, run `.venv/Scripts/python.exe -B showcase/export_layers.py`. [CPU report](results/cpu_check.json) · [Locked model](models/best.pt)

## Project record

[Production plan and verification](plan.md) · [Collaboration rules](AGENTS.md) · [Historical experiments](docs/ARES_project_log.md) · [Archived routing simulation](archive/mission-control/)

P1–P7 are complete. The final film was approved at `f22c135`. The earlier routing demo remains an image-space simulation.
