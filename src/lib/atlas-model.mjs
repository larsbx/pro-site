// This adapter only joins recorded finite addresses. Coordinates never enter an
// identity, membership, obstruction, or incidence decision.
export const fractionText = ([n, d]) => n + "/" + d;
export function fractionKey([n, d]) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || n < 0 || n >= d) {
    throw new Error("Invalid finite address");
  }
  let a = BigInt(n), b = BigInt(d);
  let u = a, v = b;
  while (v) [u, v] = [v, u % v];
  return (a / u).toString() + "/" + (b / u).toString();
}
export const raySet = rays => new Set(rays.map(fractionKey));
const pos = row => row.re === null || row.im === null ? null : [row.re, row.im];
const intersects = (rays, keys) => rays.some(ray => keys.has(fractionKey(ray)));

export function atlasModel(data) {
  if (data.schema !== "portfolio-ray-atlas/1") throw new Error("Unrecognized atlas snapshot");
  const {exact, display, exclusion} = data;
  const entries = [
    ...display.addresses.map((row, i) => ({
      id: "a:" + i, kind: "address", row, rays: [[row.num, row.den]], position: pos(row),
      label: fractionText([row.num, row.den]) + " · (" + row.l + "," + row.k + ")"
    })),
    ...display.components.map((row, i) => ({
      id: "c:" + i, kind: "component", row, rays: row.rays, position: pos(row),
      label: (row.name || "Unnamed component") + " · p" + row.period + " · " +
        row.rays.map(fractionText).join(", ")
    })),
    ...exact.tunings.map((row, i) => ({
      id: "t:" + i, kind: "tuning", row, rays: row.tuned === null ? [] : [row.tuned],
      position: pos(display.tunings[i]),
      label: row.component + " · " + (row.tuned === null ? "unavailable" : fractionText(row.tuned))
    })),
    ...exclusion.map((row, i) => {
      const box = display.boxes[i];
      return {
        id: "x:" + i, kind: "box", row, rays: row.theta, box,
        position: [(box.re_f[0] + box.re_f[1]) / 2, (box.im_f[0] + box.im_f[1]) / 2],
        label: row.name + " · horizon " + row.horizon
      };
    })
  ];
  const byId = new Map(entries.map(e => [e.id, e]));
  const byRay = new Map();
  for (const entry of entries) {
    for (const key of raySet(entry.rays)) {
      if (!byRay.has(key)) byRay.set(key, []);
      byRay.get(key).push(entry);
    }
  }
  const graphs = exact.graphs.map((g, i) => ({
    ...g, id: "g:" + i,
    keys: raySet(g.vertices.map(v => [v, g.den])),
    catalogueSet: new Set(g.catalogue),
    cycleSet: new Set(g.cycle_pairs.map(p => p.join(",")))
  }));
  const graphById = new Map(graphs.map(g => [g.id, g]));
  const firstGraph = graphs.find(g => g.l === 1 && g.k === 3) ?? graphs[0];
  const linkedKeys = raySet(data.incidence_link.angles);
  const tip = entries.find(e => e.kind === "address" && intersects(e.rays, linkedKeys));
  if (!tip) throw new Error("Incidence address not present in the archived catalogue");
  return {
    data, entries, byId, byRay, graphs, graphById, firstGraph, tip, linkedKeys,
    kneading: new Map(exact.kneading.map(r => [fractionKey(r.theta), r])),
    counts: new Map(exact.counts.map(r => [r.l + ":" + r.k, r]))
  };
}

export function graphForAddress(model, entry) {
  if (entry?.kind !== "address") return null;
  const r = entry.row;
  return model.graphs.find(g => g.l === r.l && g.k === r.k && g.den === r.den &&
    g.catalogueSet.has(r.num)) ?? null;
}

export function choicesForVertex(model, graph, n) {
  if (!graph.vertices.includes(n)) return {primary: null, matches: []};
  const matches = model.byRay.get(fractionKey([n, graph.den])) ?? [];
  // A graph catalogue vertex links only to its exact emitted catalogue row.
  // A forward-closure vertex may occur in another source row (e.g. a root ray).
  // Never pick one by screen distance or merge identities by one shared ray.
  const catalogue = matches.find(e => e.kind === "address" && e.row.l === graph.l &&
    e.row.k === graph.k && e.row.den === graph.den && e.row.num === n);
  return {primary: catalogue ?? (matches.length === 1 ? matches[0] : null), matches};
}

export const firstGraphEntry = (model, graph) =>
  choicesForVertex(model, graph, graph.catalogue[0]).primary;

export function selectedVertices(graph, entry, picked) {
  const keys = raySet(entry?.rays ?? []);
  if (picked !== null && picked !== undefined) return new Set([picked]);
  return new Set(graph.vertices.filter(n => keys.has(fractionKey([n, graph.den]))));
}

export function incidenceBound(model, entry) {
  return entry?.kind === "address" && intersects(entry.rays, model.linkedKeys);
}

export function matchingKneading(model, entry) {
  return [...raySet(entry?.rays ?? [])].map(k => model.kneading.get(k)).filter(Boolean);
}

export function planePoint(plane, [re, im]) {
  return [plane.width * (re - plane.xmin) / (plane.xmax - plane.xmin),
          plane.height * (plane.ymax - im) / (plane.ymax - plane.ymin)];
}

export function planeView(plane, position, focus) {
  if (!focus || !position) return {x: 0, y: 0, w: plane.width, h: plane.height, scale: 1};
  const scale = .36;
  const [cx, cy] = planePoint(plane, position);
  const w = plane.width * scale, h = plane.height * scale;
  return {x: Math.max(0, Math.min(plane.width - w, cx - w/2)),
          y: Math.max(0, Math.min(plane.height - h, cy - h/2)), w, h, scale};
}

export function circlePoint(ray, radius = 123) {
  // Only display coordinates. The graph itself is drawn from the integer pairs.
  const [n, d] = ray;
  const a = 2 * Math.PI * n / d;
  return [160 + radius * Math.cos(a), 160 - radius * Math.sin(a)];
}
