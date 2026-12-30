"""Export original photographs, numeric masks and measurements for the showcase."""
import hashlib
import json
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PUBLIC = HERE / "public"


def require(ok, what):
    if not ok:
        raise ValueError(what)


def mask(name, bits):
    # Store the mask in alpha for CSS. All visual styling belongs to Remotion.
    alpha = Image.fromarray(bits.astype(np.uint8) * 255)
    layer = Image.new("LA", alpha.size, (255, 0))
    layer.putalpha(alpha)
    layer.save(PUBLIC / name)


def rock_layers(sid, bits):
    mask(f"{sid}-rock.png", bits)
    padded = np.pad(bits, 1)
    neighbours = (padded[2:, 1:-1] & padded[:-2, 1:-1] &
                  padded[1:-1, 2:] & padded[1:-1, :-2])
    mask(f"{sid}-edge.png", bits & ~neighbours)


def export():
    PUBLIC.mkdir(exist_ok=True)
    (HERE / "src").mkdir(exist_ok=True)
    results = json.loads((ROOT / "results/expert_results.json").read_text())
    weights = ROOT / "models/best.pt"
    require(weights.is_file() and weights.stat().st_size > 1024,
            "Run git lfs pull --include=models/best.pt from the repository root.")
    digest = hashlib.sha256(weights.read_bytes()).hexdigest()
    data = {}
    with ZipFile(ROOT / "data/ares_scenes.zip") as z:
        meta = json.loads(z.read("scenes.json"))
        require(meta["model_sha256"] == results["checkpoint_sha256"] == digest, "Model mismatch")
        require(meta["classes"] == ["soil", "bedrock", "sand", "large_rock"], "Class order")
        require(len(meta["scenes"]) == 16, "Expected 16 scenes")
        for i, scene in enumerate(meta["scenes"]):
            sid = f"scene_{i:02}"
            require(scene["id"] == sid, "Scene order")
            pred, conf, truth, rover, far = [
                np.asarray(Image.open(BytesIO(z.read(f"{sid}/{key}.png"))))
                for key in ("pred", "conf", "min1", "rover", "range")]
            require(all(a.shape == (256, 256) for a in (pred, conf, truth, rover, far)), sid)
            valid = (rover == 0) & (far == 0)
            labelled = valid & (truth != 255)
            false = labelled & (truth != 3) & (pred == 3)
            missed = labelled & (truth == 3) & (pred != 3)
            checks = dict(labelled=labelled.sum(), kinds=len(np.unique(truth[labelled])),
                          sand=(truth == 2).sum(), false_rock=false.sum(), missed_rock=missed.sum())
            require(all(scene[k] == v for k, v in checks.items()), f"{sid} count mismatch")
            require(abs(scene["accuracy"] - (pred[labelled] == truth[labelled]).mean()) < 1e-10, sid)
            if i not in (0, 1, 4, 6, 14):
                continue
            photo = z.read(f"{sid}/photo.png")
            source = Image.open(BytesIO(photo))
            require(source.mode == "L" and source.size == (512, 512), sid)
            (PUBLIC / f"{sid}.png").write_bytes(photo)
            info = data[sid] = dict(tag=scene["tag"], image=scene["image"], labelled=scene["labelled"])
            if i in (0, 14):
                disagreement = labelled & (pred != truth)
                expected = (52011, 14751) if i == 0 else (63920, 0)
                require((labelled.sum(), disagreement.sum()) == expected, sid)
                comparison = info["comparison"] = dict(disagreement=int(disagreement.sum()))
                for side, values in (("expert", truth), ("prediction", pred)):
                    comparison[side] = []
                    for k, key in enumerate(("soil", "bedrock", "sand", "rock")):
                        bits = labelled & (values == k)
                        if bits.any():
                            plane = f"compare-{side}-{key}"
                            # Both sides in Scene 14 agree on every labelled pixel.
                            if i == 14 and side == "prediction":
                                plane = f"compare-expert-{key}"
                            else:
                                mask(f"{sid}-{plane}.png", bits)
                            comparison[side].append(dict(plane=plane, key=key))
                if disagreement.any():
                    mask(f"{sid}-compare-disagreement.png", disagreement)
            if i == 14:
                continue
            if i == 6:
                counts = np.bincount(pred[valid], minlength=4)
                require(scene["tag"] == "missed_rock" and
                        counts.tolist() == [12867, 39494, 2423, 0], "Unexpected composition")
                info["valid"] = int(valid.sum())
                info["shares"] = {}
                for k, key in enumerate(("soil", "bedrock", "sand", "rock")):
                    info["shares"][key] = float(counts[k] * 100 / valid.sum())
                    if counts[k]:
                        mask(f"{sid}-{key}.png", valid & (pred == k))
                require(np.isclose(sum(info["shares"].values()), 100), sid)
            elif i == 1:
                # The two navigation masks are empty here. Min1 coverage excludes the sky.
                require(scene["tag"] == "false_alarm" and not labelled[:46].any(), sid)
                for k, name in enumerate(("soil", "bedrock", "sand")):
                    mask(f"{sid}-{name}.png", labelled & (pred == k))
                confirmed = false & (truth == 1)
                require(confirmed.sum() == 11797 and confirmed[72:94, 167:190].all(), sid)
                # During the full sweep show every labelled prediction. The callout
                # appears only at the 44% split, where all visible red is confirmed.
                rock = labelled & (pred == 3)
                require(np.array_equal(rock[:, 112:], confirmed[:, 112:]), sid)
                rock_layers(sid, rock)
                info["callout"] = dict(x=178, y=83)
            elif i == 0:
                wrong = false & (truth == 1)
                require(scene["tag"] == "false_alarm" and wrong.sum() == 11948 and valid.all(), sid)
                mask(f"{sid}-mistake.png", wrong)
                info.update(errors=int(wrong.sum()), above90=int((wrong & (conf >= 230)).sum()))
                info["crop"] = dict(x=56, y=8, width=112, height=112)
                require(wrong[8:120, 56:168].sum() == 6161, "Unexpected false-alarm crop")
                require(info["above90"] == 10858, sid)
                (PUBLIC / f"{sid}-conf.png").write_bytes(z.read(f"{sid}/conf.png"))
                # Two fixed samples for the confidence annotation, in (x, y) order.
                info["samples"] = []
                for x, y in [(96, 40), (125, 45)]:
                    require(wrong[y, x], "Expected a labelled bedrock-to-rock error")
                    info["samples"].append(dict(x=x, y=y, byte=int(conf[y, x])))
            else:
                wrong = missed & (pred == 1)
                require(scene["tag"] == "missed_rock" and wrong.sum() == 2865, sid)
                info["errors"] = int(wrong.sum())
                # Shared crop in mask coordinates. Both outlines trace the same labelled pixels.
                x, y, width, height = 69, 14, 112, 112
                crop = np.s_[y:y+height, x:x+width]
                require(valid[crop].all() and (pred[crop] == 1).all() and wrong[crop].any(), sid)
                info["crop"] = dict(x=x, y=y, width=width, height=height)
                # Isolate the central rock without tracing unrelated fragments near the crop edges.
                focus = np.zeros_like(wrong)
                focus[55:90, 74:175] = wrong[55:90, 74:175]
                require(focus[60:83, 78:171].sum() == focus.sum() > 0, sid)
                mask(f"{sid}-focus.png", focus)
                rock_layers(sid, wrong)
    (HERE / "src/layers.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf8")
    print(json.dumps(data, indent=2))


if __name__ == "__main__":
    export()
