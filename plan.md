# ARES — Cinematic ML showcase

**Status** — P1–P4 approved. P2 was approved at `c48c6ff`, P3 at `75a816f` and P4 at `c582ed3`. The combined P5–P7 production cycle is complete. The [60-second film](showcase/output/ARES_Showcase.mp4) and [cover](showcase/output/ARES_Cover.png) await final review.

**Goal** — Create a 60-second LinkedIn video showing how a neural network interprets Mars rover photographs, where it is confident and where it makes mistakes. The viewer should understand the story with the sound muted.

**Next decision** — Review the film and cover before publishing.

For repository navigation see [START_HERE.md](START_HERE.md). Read [AGENTS.md](AGENTS.md) before editing. The [project log](docs/ARES_project_log.md) preserves the earlier experiments and routing simulation.

## 1. Story and scope

**Opening hook** — “Can AI tell bedrock from a boulder?” Use the dataset term “large rock” for the class throughout the analysis.

1. **AI Vision Scanner** — Reveal predictions over expert-labelled terrain in one Curiosity photograph. Use a second image to show predicted shares of all four classes across unmasked pixels.
2. **Model Confidence Explorer** — Show the model's confidence for each predicted pixel. Highlight uncertain regions and an example where the model was confident but wrong.
3. **Human vs AI** — Compare expert annotations, model predictions and an error map on the same image. Use an animated sliding divider to keep corresponding features aligned.
4. **AI Failure Investigation Lab** — Examine both directions of the rock–bedrock confusion. Explain what the model called a rock and which real rock labels it missed.

Use the existing 16-scene export and locked M2 results. Keep the website, A* planner and route simulation outside the film. No new website, hosting, 3D reconstruction, Colab session or GPU training is needed. Preserve all existing files, including the archived experiments and `models/best.pt`. Do not retrain, tune on the expert test or change the checkpoint.

## 2. Storyboard

| Time | Sequence | Picture and motion | What the viewer learns |
|---|---|---|---|
| 00–05 s | Introduction | Open on a grayscale Curiosity photo. Ask “Can AI tell bedrock from a boulder?” Introduce ARES with restrained typography. | The challenge is distinguishing two visually similar classes. |
| 05–16 s | AI Vision Scanner | Sweep a white edge across `scene_01`, isolate predicted large rock, then return to the split view. Advance the headline as the false-alarm callout appears and hold with a subtle push-in. | ARES can mistake bedrock for a large rock. |
| 16–20 s | Terrain composition | Switch to `scene_06`. Animate the bars while keeping the verified percentages fixed. | Shares describe predictions on unmasked image pixels. |
| 20–31 s | Confidence Explorer | Blend a dark-to-bright heatmap over the grayscale photo. Outline the error and compare two verified samples. | High confidence can accompany an error. |
| 31–41 s | Human vs AI | Slide between expert and predicted layers. Hatch disagreements in white. Include one agreement example. | Only labelled pixels count. |
| 41–53 s | Failure investigation | Show matched crops for a false alarm and a missed rock. Name the expert and predicted classes. | The confusion goes both ways. |
| 53–60 s | Results | Hold a readable end card with ARES, ResNet-18 U-Net, paired mIoU and large-rock IoU. Emphasize **large-rock min1 IoU 12.3%**. | Overall performance can hide a weak class. |

At 30 FPS the timeline contains 1,800 frames. Keep transitions inside the allotted intervals. Use the same crop and camera motion across registered layers so that the photo, mask and error highlights stay aligned.

## 3. Art direction

Use a photo-led scientific film style. Keep the original Curiosity photograph grayscale. A simple contrast lift must preserve grayscale and never affect measurement. Use a single strong focal point, deliberate negative space, clean type and aligned close-ups. Avoid dashboard cards, decorative telemetry, heavy grids and neon effects.

| Element | Treatment |
|---|---|
| Background and type | Near-black `#090B0F` with warm white and cool gray |
| Orange `#FF7846` | Text accents. The revised stills omit corner brackets. |
| Soil / bedrock / sand / large rock | Copper `#C98553` / steel blue `#65A6D5` / pale yellow `#F7DF8C` / crimson `#E03154`. Outline predicted large rock in white on the scanner. |
| Disagreement | P4 marks disagreement with white diagonal hatching on valid min1-labelled pixels. Unlabelled and masked areas stay grayscale. The P1 failure crops use faint fills and thin outlines so the rock stays visible. |
| Confidence | Blend a single dark-navy to ice-blue scale over the grayscale photo at 58% opacity. Higher confidence is brighter. Use a 4 px white outline outside the error region. |

- Use at least **32 px** for all text at 1080 × 1350, including footers, scale labels and captions. Review at phone size. Use shapes and captions alongside colour.
- After approval use slow camera moves, matched crops, animated type and transitions between aligned layers. Preserve the story on mute. Add subtle original ambience and synchronized scan effects only during production.

## 4. Scene selection

Use the original zero-based IDs from `data/ares_scenes.zip`. Label these as **selected examples**. They illustrate particular behaviours and do not represent the distribution of the full expert set.

All 16 records were checked against the exported masks, including the labelled pixel counts, class support, false and missed rock totals, sand counts and agreement. The archive has four false alarms, three missed rocks, six good examples and three sandy scenes. Preserve the manifest tag separately from the editorial role.

| Export ID | Original tag | Film role and verified min1 evidence |
|---|---|---|
| `scene_01` | `false_alarm` | The legend names all four classes. The 33,821 labelled pixels contain only bedrock and large-rock predictions. Of 11,830 false rock pixels, 11,797 were labelled bedrock. |
| `scene_06` | `missed_rock` | Brief composition example. Contains 1,105 missed rock pixels, of which 114 were predicted as bedrock. |
| `scene_14` | `sandy` | Agreement example. All 63,920 labelled pixels matched. This does not establish performance outside the labelled region. |
| `scene_00` | `false_alarm` | Confidence and false alarm. Of 52,011 labelled pixels, 11,948 were bedrock called large rock. Of those, 10,858 had at least 90% exported confidence. |
| `scene_04` | `missed_rock` | Missed rock. Of 30,094 labelled pixels, 2,865 were large rock called bedrock. |

Counts in the table refer to full scenes at 256 × 256. The 90% descriptive cutoff uses stored confidence ≥ 230 of 255. It does not change predictions. Distinguish crop counts from full-scene counts.

### P1 stills and shared fixes

- [Scanner](showcase/previews/Scanner.png) — Both navigation masks in `scene_01` are empty. Apply them and restrict the overlay to min1 coverage to keep the sky and unlabelled distance grayscale. The rightmost column contains 224 unlabelled pixels, including those beside the notch, and 32 expert-labelled bedrock pixels. The display crops this column from the photo and overlays together. The caption reads “AI · labelled area”. The sweep covers the displayed labelled predictions. At the 44% split, every visible red prediction is expert-labelled bedrock. Only then show “False alarm: experts say bedrock” at (178, 83).
- [Confidence](showcase/previews/Confidence.png) — In `scene_00`, the marked pixels (96, 40) and (125, 45) are inside the same bedrock-to-large-rock error mask. Their stored confidence values are 254/255 (99.6%) and 131/255 (51.4%). Both have the min1 label bedrock. Crop the top two mask rows from all aligned layers and offset both markers equally to remove the stray top line.
- [Failure](showcase/previews/Failure.png) — Both panels use the same 112 × 112 crop starting at (69, 14) in `scene_04`. “Expert: large rock” uses a faint red fill and “ARES: bedrock” uses faint blue. Both use 21% opacity and 2 px outlines. The central rock accounts for 782 highlighted pixels. The caption reports **2,865** across the full scene.

### P2 scanner preview

The [revised silent clip](showcase/previews/ARES_P2_Scanner.mp4) covers seconds 05–20 of the planned film. Its own clock starts at zero. The [previous preview](showcase/previews/ARES_P2_Scanner_v1.mp4) is preserved for comparison.

| Preview time | Completed sequence |
|---|---|
| 00–11 s | Earlier sweep, class reveal, rock isolation and return to the approved split on `scene_01`. The headline transitions from the opening question to “ARES called it large rock.” as the verified annotation appears. A 2.5% push-in uses one transform for the photo, masks, split and annotation. |
| 11–15 s | Predicted terrain mix for `scene_06`, calculated across 54,784 pixels after applying the rover and range masks. Percentages stay fixed while the bars grow. The caption explicitly identifies zero large rock as the model prediction. |

| Predicted class | Pixels | Displayed share |
|---|---:|---:|
| Soil | 12,867 | 23.5% |
| Bedrock | 39,494 | 72.1% |
| Sand | 2,423 | 4.4% |
| Large rock | 0 | 0.0% |

The zero is the model's prediction. Experts labelled 1,105 large-rock pixels in this scene. The composition uses all valid image pixels, while the expert comparison uses only the 45,290 labelled pixels.

### P3 confidence preview

The silent [11-second clip](showcase/previews/ARES_P3_Confidence.mp4) covers seconds 20–31 of the planned film. It starts on the approved Scene 00 grayscale crop, fades in the confidence heatmap and scale, then reveals the expert error outline and identifies each pixel in turn. At 8 seconds, the headline starts transitioning to “High confidence doesn’t mean correctness.” The 99.6% and 51.4% markers remain visible with the expert comparison. They show model confidence at two pixels. Both predictions were large rock, and both min1 expert labels were bedrock.

### P4 expert-versus-model preview

The silent [10-second clip](showcase/previews/ARES_P4_Comparison.mp4) covers seconds 31–41 of the planned film. A sliding divider compares the expert min1 labels and ARES predictions on one aligned grayscale crop per scene. The overlays use the same labelled-pixel mask on both sides. Counts describe the full selected scenes, while the clip displays crops.

| Clip time | Selected example | Verified min1 result |
|---|---|---|
| 00–06.5 s | `scene_00` false alarm | 14,751 of 52,011 labelled pixels disagree across all classes. White diagonal hatching marks the visible disagreements. |
| 06.5–10 s | `scene_14` sandy terrain | Both sides label all 63,920 valid labelled pixels as sand. |

### Final film and sound

The introduction uses the grayscale Scene 01 photo. The two lines of the opening question rise into view in sequence, followed by the caption. A 5% push-in and a 22 px pan move toward the foreground. The cover uses the settled opening frame. Short fades connect chapters at the storyboard boundaries. The standalone approved P2–P4 previews remain available.

The 41–47 s false-alarm comparison uses a matching 112 × 112 crop of Scene 00 starting at (56, 8). It isolates 6,161 bedrock pixels predicted as large rock within the crop. Its caption counts 11,948 across the full scene. From 47–53 s, the Scene 04 comparison uses the approved missed-rock crops and the full-scene count of 2,865. Both shots start with the aligned grayscale crops, then reveal the expert annotation, model annotation and full-scene count in that order. Both captions identify min1.

From 53–60 s, the results card pairs min3 and min1 mean IoU and large-rock IoU. Min3 requires three expert labels per pixel, and min1 requires at least one. Both retain a pixel only where all available labels agree. The card identifies the model and epoch, notes prior exposure to the 322 images and discloses that only five min3 images contain labelled large rock. The spaced footer credits NASA AI4Mars and Curiosity and identifies ARES as an independent student project. [AI4Mars paper, section 5](https://openaccess.thecvf.com/content/CVPR2021W/AI4Space/papers/Swan_AI4MARS_A_Dataset_for_Terrain-Aware_Autonomous_Driving_on_Mars_CVPRW_2021_paper.pdf#page=6)

Remotion mixes the user-supplied 60-second WAV soundtrack with four trimmed cues from the supplied WAV effects reel. The polish raises the soundtrack level and adjusts each cue while retaining their timing. The film uses on-screen captions and labels for muted viewing. Cue timings below are in frames at 30 FPS. Source windows are start-inclusive and end-exclusive.

| Cue | Film frame | Source frames |
|---|---:|---|
| Scanner sweep | 169 | 0–64 |
| False-alarm callout | 372 | 90–128 |
| First confidence marker | 705 | 192–208 |
| Results transition | 1581 | 270–355 |

## 5. Inputs and calculations

| Input | Use |
|---|---|
| `data/ares_scenes.zip` → `scenes.json` | Scene IDs, original image names, tags, class order and model hash |
| `photo.png` | 512 × 512 grayscale photograph for the visual background |
| `pred.png` | 256 × 256 predicted class IDs in the order soil, bedrock, sand and large rock |
| `conf.png` | 256 × 256 maximum softmax confidence, rounded to an 8-bit value |
| `min1.png`, `min3.png` | Expert annotation layers for the two agreement levels |
| `rover.png`, `range.png` | Exclude rover hardware and distant terrain |
| `results/expert_results.json` | Full expert-set scores for the locked model under the `new` entries |
| `results/cpu_check.json`, `docs/ARES_project_log.md` | Reproduction evidence, split, validation score, model identity and limitations |

Calculate at the native 256 × 256 prediction resolution before resizing for display.

- **Terrain composition** — Divide each predicted class count by the number of pixels where both rover and range masks are zero. Label these as predicted image shares. They do not measure physical surface area.
- **Confidence** — Divide the stored byte by 255. This is the model's maximum softmax score. It does not establish a calibrated probability of correctness.
- **Expert comparison** — Use the same valid region and exclude expert label 255. Record the annotation level on screen. Mark missing labels as unlabelled and omit them from both agreement and disagreement totals.
- **Failure maps** — For the selected min1 cases, isolate expert bedrock predicted as large rock and expert large rock predicted as bedrock. Check both counts against the table above.
- **Image quality** — Use smooth resampling for photos and nearest-neighbour scaling for categorical masks. Keep the square photo proportions within the portrait layout. Limit zoom to preserve the detail available in 512 × 512 photos and 256 × 256 masks.

## 6. Rendering pipeline

Python only exports verified data layers and JSON statistics from the existing ZIP. Remotion handles layout, image compositing, typography, charts, camera movement, stills, animation, audio and video rendering. The full render command uses FFmpeg to trim AAC packet padding and prepare fast-start MP4 playback without re-encoding. Use FFprobe for final technical checks. Keep the project and dependencies local to `showcase/`.

1. All 14 official Remotion skills were installed on the original workstation. The repository tracks the skill lockfile and Node dependency lockfile. Skill installation is optional for rendering.
2. Export the grayscale photographs, aligned data planes and source-linked counts with Python, NumPy and Pillow. Check the model hash and class order. Keep statistical calculations out of the visual components.
3. Build reusable React components for the frame, labels, photo, class masks, confidence and disagreement. Use them in P1 and the later film. Render the three P1 PNGs with Remotion at 1080 × 1350.
4. If setup blocks Remotion, report the blocker and wait for approval before switching to Python rendering. All previews use Remotion.

The showcase is self-contained for rendering. Use a disposable checkout to avoid replacing the review files. From the repository root with Node 24 and npm installed, run

```powershell
npm --prefix showcase ci
npm --prefix showcase run stills
npm --prefix showcase run preview
npm --prefix showcase run preview:confidence
npm --prefix showcase run preview:comparison
npm --prefix showcase run render:showcase
npm --prefix showcase run render:cover
```

The [layer exporter](showcase/export_layers.py) is optional. It reads `data/ares_scenes.zip`, `results/expert_results.json` and the hydrated LFS file `models/best.pt`. To verify layers, follow the [CPU setup](README.md#verify-the-locked-model) and run `.venv/Scripts/python.exe showcase/export_layers.py` before rendering. The checked-in layers and previews must stay unchanged unless the user approves a revision.

## 7. Production phases and approval

| Phase | Work | Status or completion criterion |
|---|---|---|
| P1 — Visual prototype | Three Remotion stills, phone-size review and shared component refinements. | **Complete and approved.** Initial stills `7f216a5`, revisions `67acd7c`, shared fixes `8ce8a64`. |
| P2 — Scanner | Revised sweep, headline, annotation hold and terrain composition. | **Approved at `c48c6ff`.** The original version from `30beb6a` is preserved. |
| P3 — Confidence | Reveal the heatmap, expert error outline and two verified confidence markers. | **Approved at `75a816f`.** |
| P4 — Comparison | Animate the expert/prediction divider, show the min1 disagreement mask and contrast with sand agreement. | **Approved at `c582ed3`.** |
| P5 — Investigation | Build annotated close-ups for the two failure directions. | Complete. Both examples identify min1, class direction and full-scene count scope. |
| P6 — Production | Finish the intro, results, transitions, captions, soundtrack, cues, cover and full render. | Complete. Film and cover await final review. |
| P7 — Verification | Check metrics, masks, typography, timing, playback and output specification. | Complete. Final checks are listed below. |

## 8. Scientific integrity

Use NASA's AI4Mars Curiosity imagery and credit the data source. Describe ARES as an independent student project. Avoid suggesting NASA involvement or endorsement. Show measured results only. Do not invent telemetry, distances, physical terrain dimensions or performance scores.

| Recorded measure | Value |
|---|---:|
| Architecture | U-Net with an ImageNet-initialized ResNet-18 encoder |
| Training images | 13,438 |
| Validation images | 182 |
| Split seed | 42 |
| Locked checkpoint | Epoch 14 of 15 |
| Validation mIoU | 85.38% |
| Expert min3 mIoU | 86.08% |
| Expert min1 mIoU | 66.76% |
| Large-rock IoU, min3 | 57.5% |
| Large-rock IoU, min1 | 12.3% |

- Explain mean intersection over union (mIoU) as the average overlap between predicted and labelled regions across terrain classes.
- Pair min3 and min1 wherever expert scores are reported. Both use the same 322 images with different expert annotation coverage. The 16 selected scenes are only for illustration.
- Disclose that the expert images were seen in earlier experiments. This was not a blind test. Epoch 14 was selected on validation.
- Only five min3 images have labelled large rocks. Show this limitation beside the rock discussion and avoid broad claims about rock detection.
- Keep the confidence comparison distinct from accuracy. Include a verified counterexample to illustrate the difference.

## 9. Deliverables and export settings

The three stills and P2–P4 previews are under `previews/`. The final review film and cover are under `output/`.

```text
ARES/
└── showcase/
    ├── package.json
    ├── package-lock.json
    ├── export_layers.py
    ├── src/
    ├── public/
    ├── previews/
    │   ├── Scanner.png
    │   ├── Confidence.png
    │   ├── Failure.png
    │   ├── ARES_P2_Scanner.mp4
    │   ├── ARES_P2_Scanner_v1.mp4
    │   ├── ARES_P3_Confidence.mp4
    │   └── ARES_P4_Comparison.mp4
    └── output/
        ├── ARES_Showcase.mp4
        └── ARES_Cover.png
```

| Setting | Target |
|---|---|
| Resolution | 1080 × 1350 pixels |
| Aspect ratio | 4:5 portrait for the LinkedIn feed |
| Frame rate | 30 FPS |
| Duration | 60 seconds |
| Video | H.264 in an MP4 container |
| Cover | PNG at the same portrait dimensions |
| Accessibility | Captions and a complete visual story for muted playback |

## 10. Verification

### Completed for P1–P4

- [x] Confirm the scene archive, expert results and locked checkpoint refer to the same model.
- [x] Verify all 16 records, class order, label exclusions, confidence samples, failure counts and P2 terrain shares against the exported masks.
- [x] Review the three 1080 × 1350 stills and sampled animation frames at phone size. Check the 32 px text minimum and aligned overlays.
- [x] Verify the silent P2 MP4 with FFprobe and decode all 450 frames without errors. The clip is H.264, 1080 × 1350, 30 FPS and 15 seconds long.
- [x] Check the P3 outline and both readings against the exported Scene 00 masks and confidence bytes. Inspect the reveal and labels at phone size. Confirm the re-rendered confidence still is byte-identical and decode all 330 frames of the silent 11-second H.264 preview at 1080 × 1350 and 30 FPS.
- [x] Verify the P4 masks and full-scene counts against the original min1 labels and predictions. Review sampled frames at phone size and decode all 300 frames of the silent 10-second H.264 preview at 1080 × 1350 and 30 FPS.

### Final production checks

- [x] Compare both P5 crops, class directions and counts against the min1 and prediction masks. Validate the paired end-card figures, prior exposure and five-image caveat against the saved M2 results.
- [x] Inspect sampled frames from every chapter and the cover at 360 px wide. Check layout, contrast, crop alignment and legibility without audio. Compare P2–P4 with approved renders away from transition frames.
- [x] Decode all 1,800 frames. The MP4 and both streams are 60.000 seconds. Video is 1080 × 1350 at 30 FPS. AAC stereo uses 48 kHz.
- [x] Compare the four cue windows against the supplied audio. The polished mix measured −17.7 LUFS integrated and −4.0 dBTP, with no clipping.
- [x] Confirm the locked checkpoint hash and retain the existing previews, data, results, notebook and archive.

Final review includes listening to the mix on the target device. The production checks used decoded audio, cue alignment and loudness measurements.
