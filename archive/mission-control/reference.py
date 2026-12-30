"""Original notebook A* and hazard rule applied to exported PNG planes."""
import numpy as np
from scipy.ndimage import maximum_filter
import heapq
from math import hypot

CELL = 4
GRID = 256 // CELL

def squares(values):
    return values.reshape(GRID, CELL, GRID, CELL)

def hazard_map(terrain, confidence, rover, distant):
    blocked = squares(rover | distant | (terrain == 3)).any(axis=(1, 3))
    blocked = maximum_filter(blocked, size=3, mode="constant", cval=1)
    base = np.array([1., 1.3, 6., 1.])[terrain]
    cost = squares(base + 2 * (1 - confidence / 255.0)).mean(axis=(1, 3))
    cost[blocked] = np.inf
    return cost

def astar(cost, start, goal):
    """Return a list of (row, column) cells. Empty means blocked or unreachable."""
    rows, cols = cost.shape
    def clear(r, c):
        return 0 <= r < rows and 0 <= c < cols and np.isfinite(cost[r, c])

    if not clear(*start) or not clear(*goal):
        return []
    # All traversable costs are at least 1, so straight-line distance is a lower bound.
    assert np.all(cost >= 1)
    queue = [(0., 0., start)]
    distance = {start: 0.}
    parent = {}
    while queue:
        _, travelled, cell = heapq.heappop(queue)
        if travelled > distance[cell]:
            continue
        if cell == goal:
            path = [cell]
            while path[-1] != start:
                path.append(parent[path[-1]])
            return path[::-1]
        r, c = cell
        for dr, dc in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
            nxt = (r + dr, c + dc)
            if not clear(*nxt):
                continue
            if dr and dc and not (clear(r + dr, c) and clear(r, c + dc)):
                continue
            step = hypot(dr, dc) * (cost[cell] + cost[nxt]) / 2
            candidate = travelled + step
            if candidate < distance.get(nxt, np.inf):
                distance[nxt] = candidate
                parent[nxt] = cell
                estimate = hypot(goal[0] - nxt[0], goal[1] - nxt[1])
                heapq.heappush(queue, (candidate + estimate, candidate, nxt))
    return []

def route_stats(path, cost):
    points = np.asarray(path)
    length = np.linalg.norm(np.diff(points, axis=0), axis=1)
    values = cost[tuple(points.T)]
    assert np.isfinite(values).all() and (length <= np.sqrt(2)).all()
    return length.sum(), np.dot(length, (values[:-1] + values[1:]) / 2)
