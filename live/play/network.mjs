// Shared by the room and the map. Keep the projection and edge costs in sync
// with js/live.js. Convert projected degrees to metres only after routing.
const KX = Math.cos(23.75 * Math.PI / 180);
const METRES = 111200;
// Same zero-service stops as tools/live_page.py non_passenger_stops().
// Exclude only the station labels, never the tracks through these vertices.
const skipTRA = new Set(['1001', '5170', '5998', '5999', '7140']);

function buildSystem({ V, E }, stations, sys) {
  const projected = V.map(([lon, lat]) => [(lon - 120.95) * KX, 23.75 - lat]);
  const edges = V.map(() => []);
  for (let i = 0; i + 1 < E.length; i += 2) {
    const a = E[i], b = E[i + 1];
    if (!Number.isInteger(a) || !Number.isInteger(b) || !projected[a] || !projected[b]) continue;
    const weight = Math.hypot(projected[a][0] - projected[b][0], projected[a][1] - projected[b][1]);
    if (!(weight > 0 && Number.isFinite(weight))) continue;
    edges[a].push([b, weight]);
    edges[b].push([a, weight]);
  }

  const byId = new Map(), byVertex = new Map();
  // Sort as strings to keep leading-zero station IDs in line order.
  for (const id of Object.keys(stations).sort()) {
    const [name, , vertex] = stations[id];
    if (sys === 'tra' && skipTRA.has(id)) continue;
    if (!Number.isInteger(vertex) || !edges[vertex]?.length || byVertex.has(vertex)) continue;
    byId.set(id, vertex);
    byVertex.set(vertex, { id, name });
  }
  return { V, edges, byId, byVertex };
}

function shortestPath({ V, edges, byVertex }, start, end) {
  const dist = new Float64Array(V.length).fill(Infinity);
  const prev = new Int32Array(V.length).fill(-1);
  const frontier = new Set([start]);
  dist[start] = 0;
  // Dijkstra. The railway has only a few simultaneous branches.
  while (frontier.size) {
    let u;
    for (const v of frontier) {
      if (u === undefined || dist[v] < dist[u]) u = v;
    }
    if (u === end) break;
    frontier.delete(u);
    for (const [v, cost] of edges[u]) {
      const candidate = dist[u] + cost;
      if (candidate >= dist[v]) continue;
      dist[v] = candidate;
      prev[v] = u;
      frontier.add(v);
    }
  }
  // No straight-line fallback between disconnected tracks (e.g. MRT lines).
  if (!Number.isFinite(dist[end]) || dist[end] <= 0) return null;
  const path = [];
  for (let v = end; v !== -1; v = prev[v]) path.push(v);
  path.reverse();
  const points = [], stops = [], positions = [];
  for (const v of path) {
    points.push([...V[v]]);
    const pos = dist[v] * METRES;
    positions.push(pos);
    const station = byVertex.get(v);
    if (station) stops.push({ ...station, pos });
  }
  const length = positions[positions.length - 1];
  function segment(pos) {
    let lo = 0, hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (positions[mid] <= pos) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  function at(pos) {
    if (!(pos > 0)) return points[0].slice();
    if (pos >= length) return points.at(-1).slice();
    const lo = segment(pos), hi = lo + 1;
    const f = (pos - positions[lo]) / (positions[hi] - positions[lo]);
    const [x, y] = points[lo], [x1, y1] = points[hi];
    return [x + (x1 - x) * f, y + (y1 - y) * f];
  }
  // A crossing on the map is not a meet. Match a reversed graph edge,
  // even when the other player started at a different station.
  function edgeAt(pos) {
    const i = segment(pos);
    return { a: path[i], b: path[i+1], offset: pos - positions[i] };
  }
  let index;
  function oncoming(other, pos) {
    index ??= new Map(path.map((v, i) => [v, i]));
    const { a, b, offset } = other.edgeAt(pos);
    const i = index.get(a);
    return i > 0 && path[i-1] === b ? positions[i] - offset : null;
  }
  return { length, points, stops, at, edgeAt, oncoming };
}

export function createNetwork(net) {
  const systems = new Map();
  for (const sys of ['tra', 'thsr', 'trtc']) {
    if (net?.sys?.[sys] && net.st?.[sys]) {
      systems.set(sys, buildSystem(net.sys[sys], net.st[sys], sys));
    }
  }
  return {
    stations(sys) {
      const g = systems.get(sys);
      if (!g) return [];
      return Array.from(g.byVertex, ([v, station]) => {
        const [lon, lat] = g.V[v];
        return { ...station, lon, lat };
      });
    },
    route(sys, from, to) {
      const g = systems.get(sys);
      if (!g || from === to || !g.byId.has(from) || !g.byId.has(to)) return null;
      return shortestPath(g, g.byId.get(from), g.byId.get(to));
    },
  };
}
