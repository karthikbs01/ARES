export const size = 64;
const cells = size * size;
const base = [1, 1.3, 6, 1];

export function hazardMap({pred, conf, rover, range}) {
  const cost = new Float64Array(cells);
  const blocked = new Uint8Array(cells);
  for (let i = 0; i < 256 * 256; i++) {
    const k = Math.floor(i / 1024) * size + Math.floor((i % 256) / 4);
    if (pred[i] === 3 || rover[i] || range[i]) blocked[k] = 1;
    cost[k] += (base[pred[i]] + 2 * (1 - conf[i] / 255)) / 16;
  }
  // A one-cell buffer also applies to the outside of the image.
  for (let k = 0; k < cells; k++) {
    if (k < size || k >= cells-size || k % size === 0 || k % size === size-1) {
      cost[k] = Infinity;
    } else {
      for (let r = k-size; r <= k+size; r += size) {
        if (blocked[r-1] || blocked[r] || blocked[r+1]) cost[k] = Infinity;
      }
    }
  }
  return cost;
}

const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const byPriority = (a, b) => b.f - a.f || b.g - a.g || b.k - a.k;

export function astar(cost, start, goal) {
  const visited = [];
  const noRoute = {visited, path: [], cost: Infinity};
  const clear = k => Number.isFinite(cost[k]);
  if (!clear(start) || !clear(goal)) return noRoute;
  const dist = new Float64Array(cells).fill(Infinity);
  const parent = new Int32Array(cells);
  dist[start] = 0;
  const open = [{f: 0, g: 0, k: start}];
  while (open.length) {
    open.sort(byPriority);
    const {k, g} = open.pop();
    if (g > dist[k]) continue;
    visited.push(k);
    if (k === goal) {
      const path = [k];
      for (let i = k; i !== start; ) path.push(i = parent[i]);
      return {visited, path: path.reverse(), cost: g};
    }
    for (const [dy, dx] of directions) {
      const row = Math.floor(k / size) + dy, col = k % size + dx;
      const next = row * size + col;
      if (col < 0 || col >= size || !clear(next)) continue;
      if (dy && dx && (!clear(k + dx) || !clear(k + dy * size))) continue;
      const candidate = g + Math.hypot(dx, dy) * (cost[k] + cost[next]) / 2;
      if (candidate >= dist[next]) continue;
      dist[next] = candidate;
      parent[next] = k;
      const h = Math.hypot(Math.floor(goal / size) - row, goal % size - col);
      open.push({f: candidate + h, g: candidate, k: next});
    }
  }
  return noRoute;
}
