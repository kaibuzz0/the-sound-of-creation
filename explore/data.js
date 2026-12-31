/* Read-only adapter for the Sounds to Matter archive and its companion catalog. */
(function () {
  'use strict';

  const text = s => typeof s === 'string' && s.trim().length > 0;
  const fold = s => String(s ?? '').trim().toLowerCase();
  const number = n => n.toLocaleString('en-US', {maximumSignificantDigits: 9});
  const sentence = (...parts) => parts.filter(text).join(' · ');
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function check(ok, message) {
    if (!ok) throw new Error('SoundData: ' + message);
  }

  // Keep reported findings verbatim. Early entries have heterogeneous schemas.
  function describe(id, section, v) {
    if (/^WEB-G\d{2}$/.test(id)) return [v.finding, v.explanation];
    if (v.topic && v.finding) return [v.topic, v.finding];
    if (section === 'atomic_library') {
      check(id === 'EL-' + v.Z && text(v.symbol) && v.Z === v.neutral_electrons && v.Z === v.protons,
        'Invalid atomic record ' + id);
      const plural = v.Z === 1 ? '' : 's';
      return [`Element ${v.Z} · ${v.symbol}`,
        `A neutral ${v.symbol} atom has ${v.protons} proton${plural} and ${v.neutral_electrons} electron${plural}.`];
    }
    if (section === 'crystal_library') return [v.system + ' crystal system', v.metric];
    if (section === 'science_library') {
      const d = v.data;
      if (d.unit) return [v.topic, sentence(`${d.value} ${d.unit}`,
        d.exact ? 'Exact' : 'Standard uncertainty ' + d.standard_uncertainty)];
      if (d.diameter_km) return [v.topic,
        `Diameter ${number(d.diameter_km)} km · Density ${number(d.density_kg_m3)} kg/m³ · Gravity ${d.gravity_m_s2} m/s²`];
      if (d.formula) return [v.topic, sentence(d.formula, d.limit)];
      return [v.topic, `Reported in ${d.year} · At least ${d.min_length_m} m long, ${d.location}.`];
    }
    if (section === 'computational_library') {
      const parameter = {KDV: 'k', SSH: 'r', BOG: 'gn'}[id.split('-')[1]];
      return [sentence(v.title, parameter && parameter + ' = ' + id.slice(8)),
        sentence(v.formula, number(v.rows.length) + ' samples', v.limits)];
    }
    if (section === 'research_bibliography') return [v.title, sentence(v.author, v.scope)];
    if (section === 'acquisition_registry') return [v.name, sentence(v.scope, v.status)];
    if (section === 'spectral_series') return [v.topic, `${v.rows.length} lines · Series limit ${number(v.limit_nm)} nm`];
    if (section === 'nist_line_samples' || section === 'nist_verified_tables') {
      const element = v.source.match(/\/([a-z]+)table2\.htm/i);
      check(element, 'Missing element in ' + id);
      const name = element[1][0].toUpperCase() + element[1].slice(1);
      return [name + (v.element ? ' spectral lines' : ' wavelength and intensity table'),
        sentence(v.rows.length + ' NIST entries', v.status)];
    }
    switch (id) {
      case 'STM-001': return ['Great Pyramid geometry', `Idealized model · Base ${v.base_m} m · Height ${v.height_m} m`];
      case 'STM-002': return ['Genesis harmonic assignments', `${v.length} symbolic channels from ${v[0].hz} to ${v[v.length-1].hz} Hz.`];
      case 'STM-003': return ['Recovering a missing coordinate', sentence(v.equations.join(', '), v.limit)];
      case 'STM-004': return ['Muon scans of the Great Pyramid',
        `${v[0].name} ≥ ${v[0].min_length_m} m · ${v[1].name} ${v[1].length_m} ± ${v[1].length_uncertainty_m} m`];
      case 'STM-005': return ['Original hypotheses to test', v.map(x => x.topic).join(' · ')];
      case 'STM-006': return ['Khufu casing survey', sentence(`Mean side length ${number(v.mean_m)} m`, v.limitations)];
      case 'STM-007': return ['Giza pyramids and chambers', v.status];
      case 'STM-008': return ['E8 roots and missing-coordinate recovery',
        `${v.root_count} roots · ${number(v.erasure_cases)} known erasure cases · Maximum coordinate error ${v.max_coordinate_error}. ${v.limitations}`];
      case 'STM-009': return ['Acoustic modes of a model chamber', v.status];
      case 'STM-010': return ['Cavity controls at ' + v.comparisons.map(x => x.base_hz).join(', ') + ' Hz', v.limitation];
      case 'STM-011': return ['Orion, solar geometry and Giza', v.status];
      case 'STM-012': return ['Crop circle geometry and spiral controls', v.status];
      case 'STM-013': return ['Speed of light, astronomical unit and WGS84',
        `Light speed ${number(v.c_m_s)} m/s · Astronomical unit ${v.AU_m.toLocaleString('en-US')} m`];
      case 'STM-014': return ['Research questions', `${v.length} questions beginning with “${v[0]}”.`];
      case 'WEB-SOURCE-1': return ['Website verification methods', v.content.method];
      case 'WEB-SOURCE-2': return ['Original website source manifest', sentence(v.content.archive, v.content.status)];
      case 'WEB-SOURCE-3': return ['The Sound of Creation · Earlier project guide',
        Array.from(v.content.matchAll(/^- \*\*([^*]+\?)\*\*/gm), m => m[1]).slice(0,4).join(' ')];
      case 'EX-E8-01': return [v.topic, `${number(v.data.edges.length)} edges · ${v.data.degree} neighbors per root · ${v.definition}`];
      case 'EX-E8-03': return [v.topic, v.data.map(([type, , dimension]) => type + ' ' + dimension).join(' · ')];
      case 'EX-E8-04': return [v.topic, sentence(v.formula, 'Kissing number ' + v.data.kissing_number)];
      case 'OBS-H-01': return [v.topic, `${v.isotope} · ${v.ionization_eV} eV · ${v.wavenumber_cm_inverse} cm⁻¹`];
      case 'OBS-GW-01': return [v.topic, sentence(v.detectors.join(' + '), v.status)];
      case 'OBS-GW-02': return [v.topic, sentence(v.distance_range_Mpc.join('–') + ' Mpc', v.status)];
      case 'SPEC-AUDIT-01': return ['Hydrogen spectral line audit',
        `${v.checks.numeric_matches} numeric matches · ${v.checks.restored_precision} entries with restored precision.`];
      case 'RS-BEN-01': return ['Reed–Solomon erasure recovery', sentence(v.method, `${v.tests} tests with ${v.failures} failures`)];
      case 'GOLAY-BEN-01': return ['Extended binary Golay code', sentence(v.encoding, number(v.codewords_hex.length) + ' codewords')];
      case 'LEECH-BEN-01': return ['Leech lattice minimal vectors',
        `${number(v.total)} vectors in ${v.dimension} dimensions · ${v.norm_failures} norm failures`];
      case 'MOON-BEN-01': return ['Modular j invariant and the Leech theta series', v.status];
      case 'CFT-BEN-01': return ['Counting chiral oscillator states', v.description];
    }
    return [v.topic, v.interpretation || sentence(v.formula || v.equation,
      v.application || v.limit || v.assumptions || v.status)];
  }

  // The initial records and reference tables have no embedded record ID.
  const early = ['seed.geometry','seed.harmonics','seed.reconstruction','seed.observations',
    'seed.hypotheses','giza_survey','giza_complex','e8_reproduction','acoustic_physics',
    'acoustic_controls','astronomy','crop_geometry','constants','research_queue'];
  const numbered = new Map([['field_library','FL-'], ['crystal_library','CR-'], ['atomic_library','EL-']]);
  function checkIdentity(id, path, value, alias) {
    const section = path[0], position = early.indexOf(path.join('.'));
    let expected = value.id;
    if (position >= 0) expected = 'STM-' + String(position + 1).padStart(3, '0');
    else if (numbered.has(section) && path.length === 2) expected = numbered.get(section) + (path[1] + 1);
    else if (section === 'website_sources' && path.length === 2) expected = 'WEB-SOURCE-' + path[1];
    else if (alias) {
      check(section === 'website_sources' && value.id === alias, 'Mismatched alias ' + id);
      expected = 'WEB-' + alias;
    }
    check(expected === id, 'Mismatched ID ' + id);
  }

  // This edition appends ten series to the original 900 records and 1,613 links.
  const series = [
    ['e8_graph_geometry', 'NBR', 'geometry'], ['e8_plane_stability', 'PLN', 'geometry'],
    ['e8_anchor_readout', 'ANC', 'geometry'], ['stiff_string_modes', 'STF', 'materials'],
    ['viscoelastic_response', 'VSL', 'materials'], ['rayleigh_surface_waves', 'RYL', 'materials'],
    ['echo_path_tests', 'ECH', 'signals'], ['window_calibration', 'WIN', 'signals'],
    ['ripple_dispersion', 'CAP', 'ripples'], ['ripple_interference', 'PAT', 'ripples']
  ];
  function checkExtension(archive, records, links, connected) {
    const ext = archive.extension_83, defaults = ext?.ripple_defaults;
    check(ext?.parent_revision === 82 &&
      ext.parent_sha256 === '0cae0793e16f29504b35131ca733554aafc4e8819a5a3c5df1c22e738dc0b15d' &&
      ext.records === 100 && ext.navigation_links === 290 &&
      ext.evidence === 'Generated numerical studies. No new measurements.' &&
      Array.isArray(ext.sections) && ext.sections.length === series.length &&
      defaults?.gravity_m_s2 === 9.81 && defaults.density_kg_m3 === 1000 &&
      defaults.tension_N_m === 0.072 && defaults.depth_m === 0.005, 'Invalid extension_83 metadata');
    check(connected.size === 854, 'Unexpected parent graph');
    let row = 900, edge = 1613;
    const titles = new Set();
    for (const [i, [section, prefix, moduleName]] of series.entries()) {
      const group = archive[section];
      check(ext.sections[i] === section && Array.isArray(group) && group.length === 10,
        'Invalid extension_83 section ' + section);
      for (const [j, v] of group.entries()) {
        const r = records[row++], id = prefix + '-' + String(j+1).padStart(2, '0');
        check(r.id === id && r.value === v && r.path.length === 2 && r.section === section &&
          r.path[1] === j && !r.links.length, 'Invalid study position ' + id);
        const words = r.hidden.filter(tag => tag.startsWith('keyword:')).map(tag => tag.slice(8));
        check([v.topic, v.finding, v.method, v.limits].every(text) && !titles.has(v.topic) &&
          words.length && words.every(text) && r.keywords === [v.topic, ...words].join(' '),
          'Invalid study text ' + id);
        titles.add(v.topic);
        check(v.replay === 'studies/' + moduleName + '.py' && v.status === 'synthetic-executed' &&
          r.evidence === v.status, 'Invalid study replay or evidence ' + id);
        const values = v.results && typeof v.results === 'object' && !Array.isArray(v.results)
          ? Object.values(v.results) : [];
        check(values.flat().some(Number.isFinite) && values.every(x => typeof x === 'boolean' ||
          Number.isFinite(x) || (Array.isArray(x) && x.length && x.every(Number.isFinite))),
          'Invalid study results ' + id);
        if (v.sources !== undefined || ['materials','ripples'].includes(moduleName)) {
          check(Array.isArray(v.sources) && v.sources.length &&
            v.sources.every(url => text(url) && /^https:\/\/[^\s]+$/.test(url)), 'Invalid study sources ' + id);
        }
        check(Array.isArray(v.refs) && v.refs.length === 2 && v.refs[0] !== v.refs[1] &&
          v.refs.every(ref => connected.has(ref)), 'Invalid study references ' + id);
        function expectLink(to, relation) {
          const link = links[edge++];
          check(link?.from === id && link.to === to && link.relation === relation &&
            link.status === 'navigation only', 'Invalid study link ' + id);
        }
        v.refs.forEach(ref => expectLink(ref, 'related-topic'));
        if (j) expectLink(group[j-1].id, 'previous-in-series');
      }
    }
    check(row === records.length && edge === links.length, 'Incomplete extension_83');
  }

  function build(archive, navigation, chapters, tools) {
    check(archive?.schema === 1 && navigation?.schema === 1 && archive.revision === 83 &&
      navigation.archive_revision === archive.revision, 'Unexpected archive edition');
    const rows = archive.retrieval?.records;
    check(Array.isArray(rows) && rows.length === 1000, 'Expected 1000 records');
    const byId = new Map(), ids = new Map(), paths = new Set(), aliases = new Map();
    function register(name, id) {
      check(text(name) && /^[\w.-]+$/.test(name) && !ids.has(fold(name)), 'Invalid or duplicate ID ' + name);
      ids.set(fold(name), id);
    }
    for (const row of rows) {
      const {id, path, visible, hidden, keywords} = row;
      register(id, id);
      check(Array.isArray(path) && path.length && !paths.has(JSON.stringify(path)), 'Duplicate or invalid path for ' + id);
      paths.add(JSON.stringify(path));
      const value = path.reduce((obj, key) => {
        check(obj && typeof obj === 'object' && own(obj, key) &&
          (Array.isArray(obj) ? Number.isInteger(key) : text(key)), 'Broken path for ' + id);
        return obj[key];
      }, archive);
      check(value && typeof value === 'object' && Array.isArray(visible) && visible.every(text) &&
        visible[0]?.includes('/') && Array.isArray(hidden) && hidden.every(text) && text(keywords),
        'Invalid record metadata for ' + id);
      const labels = visible.filter(s => s.startsWith('evidence:'));
      const domain = visible[0].split('/')[0], evidence = labels[0]?.slice(9);
      check(text(domain) && labels.length === 1 && text(evidence), 'Invalid category for ' + id);
      const section = path[0], alias = /^WEB-G\d\d$/.test(id) ? id.slice(4) : '';
      if (alias) {
        register(alias, id);
        aliases.set(alias, id);
      }
      checkIdentity(id, path, value, alias);
      const [title, summary] = describe(id, section, value);
      check(text(title) && text(summary) && !/\[object Object\]/.test(title + summary),
        'Missing title or summary for ' + id);
      byId.set(id, {...row, domain, evidence, section, alias, title, summary, topic: value.topic || title,
        value, links: [], tools: [], questions: [], chapters: [], source: null});
    }
    check(aliases.size === 22 && Array.from({length:22}, (_,i) => aliases.has('G' + String(i+1).padStart(2,'0'))).every(Boolean),
      'Missing website aliases');
    const records = [...byId.values()];
    const lookup = id => ids.get(fold(id));

    // Traverse links in either direction while retaining the source orientation.
    const links = archive.retrieval.graph?.links;
    check(Array.isArray(links) && links.length === 1903 && Array.isArray(navigation.bridges) && navigation.bridges.length === 26,
      'Incomplete navigation links');
    const seen = new Set();
    function connect(edge, guide) {
      const {from, to, relation, status} = edge, a = byId.get(from), b = byId.get(to);
      const key = JSON.stringify([from, to, relation]);
      check(a && b && a !== b && text(relation) && text(guide ? edge.reason : status),
        'Invalid link ' + from + ' → ' + to);
      check(!seen.has(key) && !(guide && a.links.some(e => e.id === to)), 'Duplicate link ' + key);
      seen.add(key);
      const info = {from, to, relation, guide, reason: edge.reason || '', status: status || ''};
      a.links.push({...info, id: to});
      b.links.push({...info, id: from});
    }
    function walk(start, end, originalOnly) {
      const queue = [start], parents = new Map([[start, null]]);
      for (let i = 0; i < queue.length && !parents.has(end); i++) {
        for (const link of byId.get(queue[i]).links) {
          if (!parents.has(link.id) && !(originalOnly && link.guide)) {
            parents.set(link.id, queue[i]);
            queue.push(link.id);
          }
        }
      }
      return parents;
    }
    // Study references must reach the original core before any new edge or guide is added.
    links.slice(0,1613).forEach(edge => connect(edge, false));
    checkExtension(archive, records, links, walk('PKT-09'));
    links.slice(1613).forEach(edge => connect(edge, false));
    navigation.bridges.forEach(edge => connect(edge, true));
    check(walk(records[0].id).size === records.length, 'Disconnected navigation graph');
    function path(start, end, originalOnly = false) {
      const a = lookup(start), b = lookup(end);
      if (!a || !b) return null;
      const parents = walk(a, b, originalOnly);
      if (!parents.has(b)) return null;
      const route = [];
      for (let id = b; id; id = parents.get(id)) route.push(id);
      return route.reverse();
    }

    function attach(item, group) {
      const list = item.records;
      check(Array.isArray(list) && list.length && list.length === new Set(list).size &&
        list.every(id => byId.has(id)), 'Invalid record pointers in ' + group);
      list.forEach(id => byId.get(id)[group].push(item));
    }
    check(chapters?.length === 20 && new Set(chapters.map(c => c.anchor)).size === 20, 'Invalid chapters');
    for (const c of chapters) {
      check([c.title,c.anchor,c.context,c.question].every(text) && /^[a-z0-9-]+$/.test(c.anchor), 'Invalid chapter');
      attach(c, 'chapters');
    }
    for (const id of aliases.values()) {
      const r = byId.get(id);
      check(r.chapters.some(c => 'website/' + c.anchor === r.visible[0]), 'Missing website chapter ' + id);
    }
    check(navigation.queue?.length === 15 && archive.research_queue?.length === 15, 'Invalid research queue');
    const questions = navigation.queue.map((q,i) => {
      const item = {...q, question: archive.research_queue[i]};
      check(q.number === i+1 && [q.state, q.next, item.question].every(text), 'Invalid research question');
      attach(item, 'questions');
      return item;
    });
    check(navigation.sources?.length === 13, 'Invalid bibliography');
    for (const source of navigation.sources) {
      const r = byId.get(source.id);
      check(r?.section === 'research_bibliography' && !r.source && [source.title,source.check,source.note].every(text)
        && /^https:\/\/[^\s]+$/.test(source.url), 'Invalid source ' + source.id);
      r.source = source;
    }
    const toolIds = new Set(ids.keys());
    check(Array.isArray(tools) && tools.length, 'Missing tools');
    for (const tool of tools) {
      check([tool.id,tool.name,tool.purpose].every(text) && !toolIds.has(fold(tool.id)) &&
        ['checked','reviewed','lead'].includes(tool.state) &&
        /^(?:index\.py|channel_check\.py|https:\/\/github\.com\/kaibuzz0\/[\w.-]+\/blob\/[0-9a-f]{40}\/[\w./-]+)$/.test(tool.url),
        'Invalid tool ' + tool.id);
      toolIds.add(fold(tool.id));
      attach(tool, 'tools');
    }

    const index = records.map(r => fold([r.id, r.alias, r.title, r.summary, r.keywords, ...r.visible,
      ...r.hidden, r.section, r.value.topic, r.value.finding, r.value.definition, r.value.method,
      r.value.limits, r.source?.title]
      .filter(text).join(' ')));
    function selection(value) {
      const list = Array.isArray(value) || value instanceof Set ? [...value] : [value];
      return new Set(list.map(fold).filter(Boolean));
    }
    function search(query = '', domain = '', evidence = '') {
      const needle = fold(query), exact = ids.get(needle), terms = needle.split(/\s+/);
      const domains = selection(domain), labels = selection(evidence);
      return records.filter((r,i) => (!domains.size || domains.has(fold(r.domain))) &&
        (!labels.size || labels.has(fold(r.evidence))) &&
        (exact ? r.id === exact : terms.every(term => index[i].includes(term))));
    }
    return {records, byId, aliases, lookup, path, search, questions, chapters, tools, sources: navigation.sources};
  }

  const api = {build};
  if (typeof window !== 'undefined') window.SoundData = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
