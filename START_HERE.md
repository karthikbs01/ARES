# ARES handoff

**P1–P4 approved.** P2 approval applies to `c48c6ff`, P3 to `75a816f` and P4 to `c582ed3`. The [60-second final film](showcase/output/ARES_Showcase.mp4) and [cover](showcase/output/ARES_Cover.png) await final user review.

1. Read [AGENTS.md](AGENTS.md) and [plan.md](plan.md) for scope, rendering rules and decisions.
2. Watch the [approved P2 scanner clip](showcase/previews/ARES_P2_Scanner.mp4). The first 11 seconds show the scan, headline transition and aligned push-in on the confirmed bedrock false alarm. The final four seconds show fixed predicted percentages and animated bars. The caption identifies zero large-rock pixels as the model prediction. The [previous clip](showcase/previews/ARES_P2_Scanner_v1.mp4) is preserved.
3. Compare the [P3 confidence preview](showcase/previews/ARES_P3_Confidence.mp4) with the approved [confidence still](showcase/previews/Confidence.png). It reveals the heatmap, expert error outline and two verified readings in sequence. The final headline reads “High confidence doesn’t mean correctness.” Both markers and the expert comparison stay visible. The [scanner](showcase/previews/Scanner.png) and [failure](showcase/previews/Failure.png) stills remain available.
4. Review the [P4 comparison preview](showcase/previews/ARES_P4_Comparison.mp4). It uses an aligned divider and white hatching to compare min1 labels and ARES predictions. Scene 00 shows disagreement. Scene 14 shows sand agreement.
5. Review the [final film](showcase/output/ARES_Showcase.mp4) and [cover](showcase/output/ARES_Cover.png) at phone size. The closing chapters cover both failure directions, paired min1/min3 scores and evaluation limits. The soundtrack and effects use the supplied WAVs. Check playback with sound and muted.
6. For setup and verification, use the [README](README.md). For experimental history, read the [project log](docs/ARES_project_log.md). Its website roadmap is historical.

## From Colab to the scanner

- **Early experiments** — The [full notebook](archive/notebooks/ARES_02_UNet_Training_full.ipynb) records the pilots, 256 × 256 model and rock fine-tuning. The historical split and masking differed. Earlier scores are not directly comparable with the corrected workflow.
- **M1** — The [split audit](data/ARES_M1.zip) records exclusions, masks and the retained manifest. Seed 42 yielded 13,438 training and 182 validation images.
- **M2** — The user finished training manually on a Colab T4. The [working notebook](notebooks/ARES_02_UNet_Training.ipynb) preserves outputs. Epoch 14 of 15 was selected on validation at 85.38% mIoU. The [locked model](models/best.pt) passed [CPU reproduction](results/cpu_check.json). Never retrain, replace the weights or run all notebook cells.
- **Expert results** — Read the `new` entries in [expert_results.json](results/expert_results.json). The same 322 expert images were previously seen. Min3 and min1 mIoU are 86.08% and 66.76%. Large-rock IoU is 57.5% and 12.3% respectively. Only five min3 images have labelled large rocks.
- **M3** — The [16-scene export](data/ares_scenes.zip) powers the showcase. The [parked dashboard](archive/mission-control/) demonstrated simulated routing and passed 99 route cases. Keep it outside the film.
- **Showcase** — The 60-second LinkedIn film is rendered and awaits final review. Python exports layers. Remotion renders the visuals and mixes the supplied WAVs. Review the committed film directly without Colab, credentials or training.

## Share a task

Give the other agent the repository URL, branch and commit, the precise task, permitted files and stopping point. For a review, paste the following.

> Read AGENTS.md, START_HERE.md and plan.md in karthikbs01/ARES. Review the final 60-second film and cover for pacing, readability, mix, alignment and scientific accuracy. Report findings only. The film awaits final user approval. Do not publish.

A GitHub connection needs access to this repository. A source-only viewer may see LFS pointers instead of model bytes. All preview images, the MP4, scene exports and evaluation reports are ordinary Git files. No raw training shards, live Drive sessions or credentials are required for review.

## History landmarks

| Commit | Milestone |
|---|---|
| `0389920` | Showcase plan |
| `7f216a5` | Initial Remotion stills |
| `67acd7c` | Revised masks and aligned crops |
| `8ce8a64` | Shared fixes after P1 approval |
| `30beb6a` | P2 preview and verified class shares |
| `2b53134` | P1 and P2 progress record |
| `c48c6ff` | Approved P2 scanner revision |
| `75a816f` | Approved P3 confidence revision |
| `c582ed3` | Approved P4 expert comparison |

The organization merge retains the local history and GitHub's original README commit. Use the repository as the shared handoff. Older transfer ZIPs contain pre-move paths.
