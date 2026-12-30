"""Read-only, epoch-14 CPU check. Optional argument: directory with min1.parquet and min3.parquet."""
import hashlib
import json
import sys
import zipfile
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

import numpy as np
import pyarrow.parquet as pq
import torch
from PIL import Image
from torchvision.models import resnet18

from checkpoint import RoverUNet, classes, report

ROOT = Path(__file__).resolve().parents[1]
SHA = "9bfdc9dff74ad7ab165e7303d8bbcb1a3052382191d6e34f3502192c3ad987d4"
BASE = "https://huggingface.co/datasets/hassanjbara/AI4MARS/resolve/93dbb79de6cd234799750b6129fbfb3b197582fa/data"
SHARDS = {
    "min3": "696f850c2ffdf2f29ca045ac361a1c19fb010800127c796a469aaa5e0bd6a914",
    "min1": "a1ceb1772a4b6d92f2523a239852589dc6974fc89442b1b7a18fd1ded65a713c",
}
PIXEL_LIMIT = 0.005
METRIC_LIMIT_PP = 0.5


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load(level):
    if len(sys.argv) == 2:
        data = (Path(sys.argv[1]) / f"{level}.parquet").read_bytes()
    else:
        with urlopen(f"{BASE}/test_{level}-00000-of-00001.parquet", timeout=120) as response:
            data = response.read()
    require(hashlib.sha256(data).hexdigest() == SHARDS[level], f"Unexpected {level} shard")
    frames, targets = {}, {}
    for batch in pq.ParquetFile(BytesIO(data)).iter_batches(batch_size=16):
        for row in batch.to_pylist():
            name = row["image"]["path"]
            require(name not in frames and row["has_masks"] and row["has_labels"], name)
            photo = Image.open(BytesIO(row["image"]["bytes"])).convert("L")
            frames[name] = np.asarray(photo.resize((256, 256), Image.Resampling.BILINEAR))
            y, rover, far = [np.asarray(Image.open(BytesIO(row[k]["bytes"])))
                             for k in ("label_mask", "rover_mask", "range_mask")]
            require(rover.max() <= 1 and far.max() <= 1 and
                    ((y < 4) | (y == 255)).all(), f"Invalid masks for {name}")
            target = Image.fromarray(np.where(rover | far, 255, y).astype(np.uint8))
            targets[name] = np.asarray(target.resize((256, 256), Image.Resampling.NEAREST))
    require(len(frames) == 322, f"Unexpected {level} image count")
    return frames, targets


def scores(metrics):
    result = {k: metrics[k] for k in ("mean_iou", "pixel_accuracy")}
    for key in ("iou", "precision", "recall"):
        result.update({f"{key}.{c}": metrics[key][c] for c in classes})
    return result


@torch.inference_mode()
def check():
    ref = json.loads((ROOT / "results/expert_results.json").read_text())
    weights = ROOT / "models/best.pt"
    require(weights.is_file() and weights.stat().st_size > 1024,
            "Missing locked weights. Run git lfs pull --include=models/best.pt from the repository root.")
    require(hashlib.sha256(weights.read_bytes()).hexdigest() == ref["checkpoint_sha256"] == SHA,
            "Locked checkpoint hash mismatch")
    state = torch.load(weights, map_location="cpu", weights_only=True)
    require(state["epoch"] == 14, "Unexpected epoch")
    model = RoverUNet(resnet18(weights=None)).eval()
    model.load_state_dict(state["model"], strict=True)
    torch.set_num_threads(min(torch.get_num_threads(), 4))
    output = dict(epoch=14, sha256=SHA, prior_expert_exposure=True, device="cpu",
                  torch=torch.__version__, pixel_limit_fraction=PIXEL_LIMIT,
                  metric_limit_pp=METRIC_LIMIT_PP, scenes={}, passed=True)
    frames, y3 = load("min3")
    other, y1 = load("min1")
    names = sorted(frames)
    require(frames.keys() == other.keys() and all(np.array_equal(frames[n], other[n]) for n in names),
            "Expert input mismatch between label sets")
    pred, conf = {}, {}
    for i in range(0, len(names), 16):
        batch = names[i:i+16]
        x = torch.from_numpy(np.stack([frames[n] for n in batch]))
        prob, label = model(x).softmax(1).max(1)
        pred.update(zip(batch, label.numpy().astype(np.uint8)))
        conf.update(zip(batch, (prob.numpy() * 255).round().astype(np.uint8)))
        print(f"CPU {len(pred)}/{len(names)}", file=sys.stderr, flush=True)

    with zipfile.ZipFile(ROOT / "data/ares_scenes.zip") as archive:
        meta = json.loads(archive.read("scenes.json"))
        require(meta["model_sha256"] == SHA and meta["classes"] == classes and
                json.loads(archive.read("expert_results.json")) == ref, "Export metadata mismatch")
        require(len(meta["scenes"]) == len({s["image"] for s in meta["scenes"]}) == 16,
                "Expected 16 distinct scenes")
        for i, scene in enumerate(meta["scenes"]):
            sid, name = scene["id"], scene["image"]
            require(sid == f"scene_{i:02}", "Scene ID mismatch")
            def plane(key):
                a = np.asarray(Image.open(BytesIO(archive.read(f"{sid}/{key}.png"))))
                require(a.shape == (256, 256), f"Invalid {sid}/{key}")
                return a
            different = pred[name] != plane("pred")
            delta = np.abs(conf[name].astype(int) - plane("conf"))
            output["scenes"][sid] = dict(different_pixels=int(different.sum()),
                                          fraction=float(different.mean()),
                                          confidence_max_delta_u8=int(delta.max()),
                                          confidence_changed_pixels=int((delta != 0).sum()))
            if different.mean() > PIXEL_LIMIT:
                output["passed"] = False

    predictions = np.stack([pred[n] for n in names])
    for level, targets in (("min3", y3), ("min1", y1)):
        actual = report(np.stack([targets[n] for n in names]), predictions)
        expected = ref[level]["new"]
        require(all(actual[k] == expected[k] for k in ("pixels", "images")),
                f"{level} label counts differ")
        baseline = scores(expected)
        diff = {k: 100 * (v - baseline[k]) for k, v in scores(actual).items()}
        cm_diff = np.array(actual["confusion"]) - np.array(expected["confusion"])
        output[level] = dict(images_checked=len(names), cpu=actual, difference_pp=diff,
                             confusion_delta=cm_diff.tolist())
        if max(map(abs, diff.values())) > METRIC_LIMIT_PP:
            output["passed"] = False
    return output


if __name__ == "__main__":
    require(len(sys.argv) <= 2, "Usage: python check_checkpoint.py [shard_directory]")
    result = check()
    print(json.dumps(result, indent=2))
    sys.exit(0 if result["passed"] else 1)
