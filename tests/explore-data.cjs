'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {build} = require('../explore/data.js');

const load = name => JSON.parse(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'));
const args = ['sounds-to-matter.json', 'catalog/navigation.json', 'catalog/chapters.json',
  'catalog/tools.json'].map(load);
const [archive, nav, chapters, tools] = args;
const original = JSON.stringify(args);
const db = build(...args);
const ids = rows => rows.map(row => row.id);
const get = id => db.byId.get(id);

// Test the actual input bundle and both module entry points without a DOM or network.
const context = {window: {}};
vm.runInNewContext(fs.readFileSync(require.resolve('../explore/data.js'), 'utf8'), context);
assert.equal(context.window.SoundData.build(...args).search('g04')[0].id, 'WEB-G04');
assert.deepEqual(ids(db.records), ids(archive.retrieval.records));
assert.equal(db.byId.size, 1000);
assert.equal(new Set(db.records.map(r => r.domain)).size, 13);
assert.equal(new Set(db.records.map(r => r.section)).size, 102);
assert.equal(db.aliases.size, 22);
assert.equal(db.tools.length, tools.length);
assert.deepEqual(db.questions.map(q => q.question), archive.research_queue);
assert.equal(db.chapters.length, chapters.length);
assert.equal(chapters.reduce((n,c)=>n+c.records.length,0),84);
const register=load('research/genesis-register.json').entries;
assert.equal(register.length,22);
for(const entry of register)assert.deepEqual(get('WEB-'+entry.id).value,entry);
assert.deepEqual(load('research/e8-roots.json').roots.map(r=>r.coordinates),archive.e8_reproduction.roots);
assert.equal(db.search('ripple tank').length,20);
assert.equal(db.sources.length, 13);
assert.deepEqual(db.search('  '), db.records);

for (const r of db.records) {
  assert.equal(get(r.id), r);
  assert.equal(r.value, r.path.reduce((value, key) => value[key], archive));
  assert.ok(r.title && r.title !== r.id && r.summary && r.title !== r.summary, r.id);
  assert.doesNotMatch(r.title + r.summary, /\[object Object\]|\bNaN\b/);
  assert.equal(r.domain, r.visible[0].split('/')[0]);
  assert.ok(r.visible.includes('evidence:' + r.evidence));
  assert.deepEqual(ids(db.search(' ' + r.id.toUpperCase() + ' ')), [r.id]);
  if (r.alias) {
    assert.equal(r.value.id, r.alias);
    assert.equal(db.lookup(r.alias.toLowerCase()), r.id);
    assert.deepEqual(ids(db.search(r.alias.toLowerCase())), [r.id]);
    assert.deepEqual(db.path(r.id, r.alias), [r.id]);
    assert.equal(r.title, r.value.finding);
    assert.equal(r.summary, r.value.explanation);
  }
}

assert.equal(get('PKT-09').summary, archive.harmonic_packet_tests[8].finding);
assert.match(get('STM-008').summary, /240 roots.*19,440/);
assert.match(get('EX-E8-01').summary, /6,720 edges.*56/);
assert.match(get('EL-8').title, /8.*O/);
assert.match(get('EL-1').summary, /1 proton and 1 electron/);
assert.match(get('EL-118').summary, /118 protons/);
assert.match(get('SI-c').summary, /299792458 m\/s/);
assert.match(get('NIST-LI-VER').title, /Lithium/);
assert.equal(get('REF-1').source, nav.sources[0]);
assert.equal(get('WEB-G04').value, archive.website_sources[0].content.entries[3]);
assert.deepEqual(ids(db.search('432 108 324 216')), ['PKT-01']);
assert.deepEqual(ids(db.search('YeHi')), ['WEB-G04']);
assert.deepEqual(db.search('G04', 'physics'), []);
assert.deepEqual(db.search('PKT-09', '', 'reference'), []);
assert.equal(db.search('', 'CHEMISTRY', 'Reference').length, 118);
assert.equal(db.search('', new Set(['chemistry', 'website'])).length, 143);
assert.deepEqual(ids(db.search('Muography GIZA', ['geophysics','archaeology'],
  ['reported','source-reported','executed'])), ids(db.records.filter(r =>
    r.id === 'STM-004' || r.id === 'ARC-VOID' || r.id.startsWith('MUO-'))));
assert.deepEqual(db.search('no-such-record-99999'), []);

// Every new record exposes its full study text and keeps a direct link to both earlier records.
const extension = archive.extension_83;
const studies = db.records.slice(900);
assert.equal(studies.length, 100);
assert.deepEqual([...new Set(studies.map(r => r.section))], extension.sections);
assert.equal(extension.sections.length, 10);
for (const r of studies) {
  const {topic, finding, method, limits, refs, replay, status} = r.value;
  assert.equal(r.title, topic);
  assert.equal(r.summary, finding);
  assert.equal(status, 'synthetic-executed');
  assert.match(replay, /^studies\/(geometry|materials|signals|ripples)\.py$/);
  for (const field of [topic, finding, method, limits, r.keywords]) {
    assert.ok(db.search(field, r.domain, status).includes(r), r.id + ' · ' + field);
  }
  for (const ref of refs) assert.deepEqual(db.path(r.id, ref, true), [r.id, ref]);
}
assert.deepEqual(ids(db.search('multipath')), ['ECH-03', 'ECH-06']);
assert.equal(db.search('ripple tank', 'physics', 'synthetic-executed').length, 20);
assert.deepEqual(db.path('ech-02','ech-01',true), ['ECH-02','ECH-01']);

// Preserve all parallel links, their direction and their layer. Routes are undirected.
const originalLinks = archive.retrieval.graph.links;
assert.equal(originalLinks.length, 1903);
assert.equal(originalLinks.slice(1613).filter(e => e.relation === 'related-topic').length, 200);
assert.equal(originalLinks.slice(1613).filter(e => e.relation === 'previous-in-series').length, 90);
assert.equal(db.records.reduce((sum,r) => sum + r.links.length, 0), 2 * (1903 + 26));
for (const edge of [...originalLinks, ...nav.bridges]) {
  const guide = nav.bridges.includes(edge);
  for (const [a,b] of [[edge.from,edge.to], [edge.to,edge.from]]) {
    assert.ok(get(a).links.some(link => link.id === b && link.relation === edge.relation &&
      link.from === edge.from && link.to === edge.to && link.guide === guide &&
      link.reason === (edge.reason || '') && link.status === (edge.status || '')));
  }
  if (guide) {
    assert.equal(db.path(edge.from, edge.to, true), null);
    assert.deepEqual(db.path(edge.to, edge.from), [edge.to, edge.from]);
  }
}
assert.equal(db.path('missing', 'G04'), null);
assert.equal(db.path('PKT-01', 'missing'), null);
assert.deepEqual(db.path('pkt-10','pkt-07', true), ['PKT-10', 'PKT-07']);
assert.deepEqual(db.path('g04', 'pkt-09'), ['WEB-G04', 'STM-002', 'QUAD-01', 'PKT-01', 'PKT-09']);
assert.equal(JSON.stringify(args), original, 'The adapter must not modify any input');

function reject(change, pattern) {
  const copy = JSON.parse(original);
  change(...copy);
  assert.throws(() => build(...copy), pattern);
}
reject(a => a.revision++, /edition/);
reject(a => a.retrieval.records.pop(), /1000/);
reject(a => a.retrieval.records[1].id = 'stm-001', /duplicate/i);
reject(a => a.retrieval.records[1].path = ['seed', 'missing'], /Broken path/);
reject(a => a.retrieval.records[1].path = ['seed', 'geometry'], /Duplicate/);
reject(a => a.retrieval.records[1].visible.pop(), /category/);
reject(a => a.harmonic_packet_tests[0].id = 'PKT-02', /Mismatched/);
reject(a => a.retrieval.graph.links[0].from = 'missing', /Invalid link/);
reject(a => delete a.extension_83, /extension_83/);
reject(a => a.extension_83.parent_sha256 = '0'.repeat(64), /extension_83/);
reject(a => a.extension_83.navigation_links--, /extension_83/);
reject(a => a.extension_83.ripple_defaults.depth_m = 5, /extension_83/);
reject(a => a.extension_83.sections.reverse(), /section/);
reject(a => a.retrieval.records.reverse(), /position/);
reject(a => a.retrieval.records[900].keywords += ' bogus', /study text/);
reject(a => a.echo_path_tests[0].method = '', /study text/);
reject(a => delete a.window_calibration[3].limits, /study text/);
reject(a => a.ripple_dispersion[2].replay = 'studies/signals.py', /replay/);
reject(a => a.e8_plane_stability[1].status = 'measured', /evidence/);
reject(a => a.retrieval.records[999].visible[1] = 'evidence:reported', /evidence/);
reject(a => a.stiff_string_modes[4].results = {}, /results/);
reject(a => a.e8_graph_geometry[3].results = {invalid: [1, NaN]}, /results/);
reject(a => a.ripple_interference[3].sources = ['bad'], /study sources/);
reject(a => a.echo_path_tests[0].refs = ['PKT-01','PKT-01'], /references/);
reject(a => a.echo_path_tests[0].refs[0] = 'ECH-02', /references/);
reject(a => a.echo_path_tests[0].refs[0] = 'STM-005', /references/);
reject(a => a.retrieval.graph.links[1613].status = 'measured', /study link/);
reject(a => a.retrieval.graph.links[1902].to = 'PAT-08', /study link/);
reject(a => a.retrieval.graph.links[1902].relation = 'related-topic', /study link/);
reject((a,n) => n.bridges[0].reason = '', /Invalid link/);
reject((a,n) => n.bridges[0] = n.bridges[1], /Duplicate/);
reject((a,n) => n.queue[0].records = ['unknown'], /pointers/);
reject((a,n) => n.sources[0].id = 'PKT-01', /source/);
reject((a,n,c) => c[0].records = ['unknown'], /pointers/);
reject((a,n,c,t) => t[0].records = ['unknown'], /pointers/);
reject((a,n,c,t) => t[0].id = 'g01', /Invalid tool/);
console.log('SoundData passed · 1,000 records · 102 sections · 22 aliases · 1,903 archive links · 26 guide links');
