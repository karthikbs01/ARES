"""Restore missing static assets and compare the browser planner with the notebook. Requires Node."""
import json
import subprocess
import zipfile
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import label

from reference import GRID, astar, hazard_map, route_stats

ROOT = Path(__file__).resolve().parent
SCENES = ROOT.parents[1] / "data/ares_scenes.zip"
NODE = """
import {hazardMap, astar} from './site/planner.mjs';
import {readFileSync} from 'node:fs';
const {planes, pairs} = JSON.parse(readFileSync(0, 'utf8'));
const grid = hazardMap(planes);
const routes = pairs.map(([a,b]) => {
  const {cost, path} = astar(grid,a,b);
  return {cost,path};
});
console.log(JSON.stringify({grid:[...grid], routes}));
"""


def routes(grid):
    # Same connected component guarantees a non-trivial route, even on heavily masked scenes.
    regions, count = label(np.isfinite(grid))
    largest = np.bincount(regions.ravel())[1:].argmax() + 1
    cells = np.flatnonzero(regions == largest)
    assert len(cells) > 1
    a, b, mid = map(int, [cells[0], cells[-1], cells[len(cells)//2]])
    pairs = [(a, b), (b, mid), (mid, a), (a, a), (0, a), (a, 0)]
    if count > 1:
        pairs.append((a, int(np.flatnonzero((regions > 0) & (regions != largest))[0])))
    return pairs


def site_asset(archive, path):
    # Only fixed scene IDs and filenames below are accepted. Never overwrite a local change.
    data = archive.read(path)
    dest = ROOT / "site/data" / path
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        with dest.open("xb") as f:
            f.write(data)
    assert dest.read_bytes() == data, f"Local asset differs from the export: {path}"
    return data


def check(archive, sid):
    planes = {}
    for name in ("photo", "pred", "conf", "rover", "range"):
        path = f"{sid}/{name}.png"
        data = site_asset(archive, path)
        if name != "photo":
            planes[name] = np.asarray(Image.open(BytesIO(data)))
            assert planes[name].shape == (256, 256)
    grid = hazard_map(*planes.values())
    pairs = routes(grid)
    payload = dict(planes={k: v.ravel().tolist() for k, v in planes.items()}, pairs=pairs)
    js = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", NODE],
                    input=json.dumps(payload).encode(), cwd=ROOT))
    # JSON encodes infinite cost as null.
    browser = np.array([np.inf if v is None else v for v in js["grid"]]).reshape(grid.shape)
    assert np.array_equal(np.isinf(grid), np.isinf(browser)), sid
    np.testing.assert_allclose(grid, browser, rtol=0, atol=1e-12)
    errors = []
    for (a, b), result in zip(pairs, js["routes"], strict=True):
        start, goal = divmod(a, GRID), divmod(b, GRID)
        py = astar(grid, start, goal)
        path = [divmod(k, GRID) for k in result["path"]]
        if not py:
            assert not path and result["cost"] is None
            continue
        assert path[0] == start and path[-1] == goal
        for (y,x),(r,c) in zip(path, path[1:]):
            assert max(abs(y-r), abs(x-c)) == 1
            assert np.isfinite(grid[y,c]) and np.isfinite(grid[r,x])
        expected = route_stats(py, grid)[1]
        errors.extend([abs(result["cost"] - expected), abs(route_stats(path, grid)[1] - expected)])
    assert max(errors) <= 1e-8, sid
    print(f"{sid} blocked={np.isinf(grid).sum():4} pairs={len(pairs)} "
          f"cost={js['routes'][0]['cost']:.6f} max_error={max(errors):.3g}")
    return len(pairs)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Assertions must be enabled")
    with zipfile.ZipFile(SCENES) as archive:
        raw = site_asset(archive, "scenes.json")
        scenes = json.loads(raw)["scenes"]
        assert [s["id"] for s in scenes] == [f"scene_{i:02}" for i in range(16)]
        total = sum(check(archive, s["id"]) for s in scenes)
        print(f"Passed {total} endpoint pairs and {len(scenes)*GRID**2} grid cells.")
