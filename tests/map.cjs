'use strict';

const assert = require('node:assert/strict');
const {theme} = require('../explore/themes.js');
const {build, centers, project, pick} = require('../explore/map.js');
const archive = require('../sounds-to-matter.json');
const navigation = require('../catalog/navigation.json');
const db = require('../explore/data.js').build(archive, navigation,
  require('../catalog/chapters.json'), require('../catalog/tools.json'));
const source = db.records.map(r => [r.id, r.domain, r.evidence, r.section]);
const {nodes, edges, byId, counts} = build(db);
const xyz = p => [p.x, p.y, p.z];
const positions = rows => rows.map(p => [p.id, ...xyz(p)]);
const expected = {sound: 277, geometry: 304, matter: 419};

assert.equal(nodes.length, 1000);
assert.equal(byId.size, nodes.length);
assert.deepEqual(new Set(nodes.map(n => n.id)), new Set(db.byId.keys()));
assert.deepEqual({...counts}, expected);
for (const [name, count] of Object.entries(expected)) {
  assert.ok(xyz(centers[name]).every(Number.isFinite), name);
  assert.equal(nodes.filter(n => n.theme === name).length, count);
}
for (const node of nodes) {
  assert.deepEqual(byId.get(node.id), node);
  assert.equal(node.theme, theme(db.byId.get(node.id)), node.id);
  assert.ok(xyz(node).every(Number.isFinite), node.id);
}
assert.equal(new Set(nodes.map(n => xyz(n).join(','))).size, nodes.length, 'Coincident positions');
for (const node of nodes) assert.equal(db.search(node.id)[0]?.id, node.id);
assert.ok(new Set(nodes.map(n => n.z)).size > 1, 'Map needs depth');
assert.deepEqual(positions(nodes), positions(build(db).nodes), 'Unstable layout');
assert.deepEqual(db.records.map(r => [r.id, r.domain, r.evidence, r.section]), source);

// Compare multisets, preserving both direction and parallel edges in each layer.
const key = ({from, to, guide}) => JSON.stringify([from, to, guide]);
const originals = archive.retrieval.graph.links.map(e => key({...e, guide: false}));
const guides = navigation.bridges.map(e => key({...e, guide: true}));
assert.deepEqual(edges.map(key).sort(), originals.concat(guides).sort());
const crossing = edges.filter(e => byId.get(e.from).theme !== byId.get(e.to).theme);
assert.equal(crossing.filter(e => !e.guide).length, 250);
assert.equal(crossing.filter(e => e.guide).length, 10);

// Traverse in either direction, but never cross a guide on an archive-only path.
const adjacent = (a, b) => edges.some(e => !e.guide &&
  ((e.from === a && e.to === b) || (e.from === b && e.to === a)));
for (const [start, end] of [['PAT-01', 'CAP-02'], ['STM-009', 'LEV-08'],
  ['PLT-02', 'PHN-06'], ['STM-008', 'VEX-09']]) {
  const route = db.path(start, end, true);
  assert.ok(route, start + ' to ' + end);
  assert.equal(new Set(route.map(id => byId.get(id).theme)).size, 3);
  for (let i = 1; i < route.length; i++) assert.ok(adjacent(route[i - 1], route[i]));
}
for (const {from, to} of edges.filter(e => e.guide)) {
  assert.equal(db.path(from, to, true), null);
  assert.deepEqual(db.path(from, to), [from, to]);
}

const origin = {x: 0, y: 0, z: 0};
const camera = {yaw: 0, pitch: 0, zoom: 1, target: origin};
const screen = (point, options = {}) => project(point, {...camera, ...options}, 960, 540);
const distance = p => Math.hypot(p.x - 480, p.y - 270);
for (const target of [origin, ...Object.values(centers)]) {
  assert.ok(distance(screen(target, {target, yaw: 0.6, pitch: -0.2, zoom: 2})) < 1e-6);
}
for (const node of nodes) {
  const p = screen(node);
  assert.ok([...xyz(p), p.scale].every(Number.isFinite) && p.scale > 0, node.id);
  for (const [w,h] of [[290,330],[330,330],[718,420],[730,445],[1170,525]]) {
    const {x,y} = project(node,camera,w,h);
    assert.ok(x>0 && x<w && y>0 && y<h, node.id+' outside overview');
  }
}
const side = {...origin, x: 1}, front = {...origin, z: 1};
assert.ok(distance(screen(side, {zoom: 2})) > distance(screen(side)));
assert.ok(distance(screen(front, {yaw: 0.6})) > distance(screen(front)));
assert.ok(distance(screen(front, {pitch: 0.4})) > distance(screen(front)));

const a = {...screen(origin), id: 'a'}, b = {...a, id: 'b', x: a.x + 6};
assert.equal(pick([a, b], a.x + 5, a.y, 10), b);
assert.equal(pick([a, b], a.x, a.y, 10), a);
assert.equal(pick([a, b], a.x, a.y + 11, 10), null);
assert.equal(pick([], a.x, a.y, 10), null);
console.log('Research map passed · 1,000 positions · 250 cross-theme archive links · routes · camera · picking');
