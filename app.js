const STAGES = { operating: 'Running', construction: 'Being built', proposed: 'Proposed', stopped: 'Stopped' };
const FUND = { yes: 'Confirmed', part: 'Partly shown', no: 'None found', unknown: 'Not published' };
const CHECK = { yes: 'Yes', part: 'Partly', no: 'No', unknown: 'Not found' };
const $ = id => document.getElementById(id);
// All text goes in through textContent, so the data file can't inject markup.
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? n.className = v : k === 'color' ? n.style.setProperty('--c', `var(--${v})`) : n.setAttribute(k, v);
  n.append(...kids.filter(k => k != null)); return n;
}
const mw = v => v == null ? '–' : v.toLocaleString('en-CA', { maximumFractionDigits: 1 }) + ' MW';
const round = v => Math.round(v).toLocaleString('en-CA') + ' MW';
const money = v => v == null ? '–' : v >= 1 ? `$${+v.toFixed(1)}B` : `$${Math.round(v * 1000)}M`;
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = n => WORDS[n] ?? String(n);
const cap = s => s[0].toUpperCase() + s.slice(1);
const FIRST = 25;
let DATA, stage = 'all', showAll = false;

fetch('data/projects.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { DATA = d; start(); })
  .catch(() => { $('problem').hidden = false; $('problem').textContent = "The project data didn't load. Open this page through a web server instead of as a file."; });

function start() {
  const all = DATA.projects, by = s => all.filter(p => p.stage === s), sum = l => l.reduce((a, p) => a + (p.mw || 0), 0);
  $('checked').textContent = new Date(DATA.checked + 'T12:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });

  const max = Math.max(...Object.keys(STAGES).map(s => sum(by(s))));
  for (const s of Object.keys(STAGES)) {
    const fill = el('div', { class: 'fill', color: s }); fill.style.width = sum(by(s)) / max * 100 + '%';
    const n = by(s).length, sized = by(s).filter(p => p.mw != null).length;
    $('stages').append(el('div', { class: 'stage' }, el('b', {}, STAGES[s]), el('div', { class: 'track' }, fill), el('div', { class: 'val' }, round(sum(by(s))) + ' ', el('span', {}, `from ${sized} of ${n} projects`))));
  }

  const prop = by('proposed'), built = by('construction'), moved = all.filter(p => p.was && p.now && p.now.t - p.was.t > .1), dated = all.filter(p => p.was && p.now);
  const bell = all.find(p => p.id === 'bell-sherwood'), meta = all.find(p => p.id === 'meta'), per = p => `$${(p.cost * 1000 / p.mw).toFixed(1)}M`;
  const ms = built.filter(p => p.owner === 'Microsoft'), funded = prop.filter(p => p.funding === 'yes').length;
  $('lede').textContent = `${all.length} projects and operators, from running to stopped: who is paying, what has been approved, and which dates have moved.`;
  [
    ['Most of the power is still a plan', `Proposals here add up to ${round(sum(prop))}, about ${Math.round(sum(prop) / sum(built))} times what is being built. Of ${prop.length} proposals, ${word(funded)} ${funded === 1 ? 'shows' : 'show'} confirmed financing.`],
    ['Big tech is building without saying how much', `Microsoft has ${word(ms.length)} sites under construction and gives a size for ${word(ms.filter(p => p.mw != null).length)} of them, so the total being built is higher than shown.`],
    ['A signed customer comes first', "EverWind signed Anthropic to a 20-year lease and is now seeking bank and pension financing. In Cambridge, a signed tenant came before a $450M construction loan."],
    ['Approvals stop projects', `All ${word(by('stopped').length)} stopped projects were turned down by a regulator, a council or a province. Power, water, farmland and nearby homes were the common reasons.`],
    [`${cap(word(moved.length))} of ${word(dated.length)} dates have moved`, `${moved.map(p => p.name.replace(', phase 1', '').replace('Bell AI Fabric, ', "Bell's ")).join(', ').replace(/, ([^,]*)$/, ' and $1')} are later than first announced. Wonder Valley moved furthest, and it is the only one of them with no work on site.`],
    ['Headline costs measure different things', `Bell's phase 1 works out to ${per(bell)} per MW and Meta's campus to ${per(meta)}. Bell's figure is its own spending while tenants bring computers. Meta's is its total investment.`]
  ].forEach(([h, t]) => $('findings').append(el('li', {}, el('h3', {}, h), el('p', {}, t))));

  for (const [k, v] of [['all', 'All'], ...Object.entries(STAGES)]) {
    const b = el('button', { type: 'button', 'aria-pressed': k === 'all' }, v);
    b.onclick = () => { stage = k; showAll = false; [...$('chips').children].forEach(c => c.setAttribute('aria-pressed', c === b)); list(); };
    $('chips').append(b);
  }
  $('prov').append(el('option', { value: '' }, 'All'), ...[...new Set(all.map(p => p.prov))].sort().map(p => el('option', { value: p }, p)));
  $('use').append(el('option', { value: '' }, 'All'), ...[...new Set(all.map(p => p.use))].sort().map(u => el('option', { value: u }, u)));
  $('prov').onchange = $('sort').onchange = $('use').onchange = $('find').oninput = () => { showAll = false; list(); };
  $('all').onclick = () => { showAll = true; list(); };
  list(); chart(dated); power(all); map(all);
}

function list() {
  const order = ['construction', 'operating', 'proposed', 'stopped'], key = $('sort').value;
  const rows = DATA.projects.filter(p => (stage === 'all' || p.stage === stage) && (!$('prov').value || p.prov === $('prov').value) && (!$('use').value || p.use === $('use').value) && [p.name, p.owner, p.place, p.customer, p.builder].join(' ').toLowerCase().includes($('find').value.trim().toLowerCase()))
    .sort((a, b) => key === 'stage' ? order.indexOf(a.stage) - order.indexOf(b.stage) || (b.mw || 0) - (a.mw || 0) : (b[key] ?? -1) - (a[key] ?? -1));
  $('count').textContent = rows.length ? `${rows.length} of ${DATA.projects.length} projects. Select one for details and sources.` : 'No projects match. Try a different search or filter.';
  $('list').replaceChildren(...(showAll ? rows : rows.slice(0, FIRST)).map(row));
  $('all').hidden = showAll || rows.length <= FIRST; $('all').textContent = `Show all ${rows.length}`;
}

function row(p) {
  const def = (t, d) => d ? [el('dt', {}, t), el('dd', {}, d)] : [];
  const check = (t, v) => el('li', {}, t, el('span', { class: v }, CHECK[v]));
  const dates = p.now ? (p.was && p.was.label !== p.now.label ? `${p.now.label}. First announced: ${p.was.label.toLowerCase().replace(/\bq(\d)/g, 'Q$1')}.` : p.now.label) : null;
  return el('details', { id: 'p-' + p.id },
    el('summary', {}, el('span', { class: 'name' }, el('b', {}, p.name), el('span', {}, `${p.place}, ${p.prov}`)),
      el('span', { class: 'st' }, el('i', { class: 'dot', color: p.stage }), STAGES[p.stage]), el('span', { class: 'r mw' }, mw(p.mw)), el('span', { class: 'r co' }, money(p.cost)), el('span', { class: 'fi' }, FUND[p.funding]), el('span', { class: 'caret' })),
    el('div', { class: 'more' }, el('p', { class: 'why' }, p.why),
      el('dl', {}, ...def('Owner', p.owner), ...def('Type', p.use), ...def('Builder', p.builder), ...def('Customer', p.customer), ...def('Power source', p.supply), ...def('Financing', p.fundingNote)),
      el('div', {}, el('dl', {}, ...def('Date', dates), ...def('What the cost covers', p.costNote), ...def('What the size measures', p.mwNote)),
        el('ul', { class: 'checks' }, check('Power secured', p.power), check('Permits in place', p.permits), check('Work on site', p.build))),
      el('p', { class: 'sources' }, ...p.src.map(s => el('a', { href: DATA.sources[s][1], target: '_blank', rel: 'noopener' }, DATA.sources[s][0])))));
}

// Every dot is a project: area follows MW, colour follows stage. Clicking one opens it in the list.
async function map(all) {
  const M = await fetch('data/map.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!M) return $('map').hidden = true;
  const svg = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const small = innerWidth < 760, scale = small ? 1.5 : 1, order = Object.keys(STAGES);
  const pts = all.filter(p => M.dots[p.id]).map(p => ({ p, x: M.dots[p.id][0], y: M.dots[p.id][1], ax: M.dots[p.id][0], ay: M.dots[p.id][1], r: (p.mw == null ? 3.5 : Math.max(3.5, Math.sqrt(p.mw) * .38)) * scale }));
  // Nudge dots that share a place apart, while a pull towards the true spot keeps them close to it.
  for (let step = 0; step < 160; step++) {
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], gap = (a.r + b.r) * .5; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= gap) continue;
      if (d < .01) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; }
      const push = (gap - Math.min(d, gap)) / 2 / d * .5; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
    }
    for (const q of pts) { q.x += (q.ax - q.x) * .12; q.y += (q.ay - q.y) * .12; }
  }
  $('map').dataset.moved = Math.max(...pts.map(q => Math.hypot(q.x - q.ax, q.y - q.ay))).toFixed(1);
  const S = svg('svg', { viewBox: `0 96 ${M.width} ${M.height - 90}`, role: 'img', 'aria-label': `Map of Canada with ${pts.length} data centre projects. Most sit in Alberta, southern Ontario and southern Quebec. The project list below has the same information.` });
  for (const d of Object.values(M.provinces)) S.append(svg('path', { d, class: 'land' }));
  pts.sort((a, b) => b.r - a.r).forEach(({ p, x, y, r }) => {
    const c = svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), class: p.mw == null ? 'spot unsized' : 'spot' }); c.style.setProperty('--c', `var(--${p.stage})`);
    c.onmousemove = e => { const t = $('tip'); t.replaceChildren(el('b', {}, p.name), el('div', {}, `${STAGES[p.stage]}, ${p.mw == null ? 'size not published' : mw(p.mw)}`), el('div', {}, `${p.place}, ${p.prov}`)); t.hidden = false; t.style.left = Math.min(e.clientX + 14, innerWidth - t.offsetWidth - 10) + 'px'; t.style.top = e.clientY + 16 + 'px'; };
    c.onmouseleave = () => $('tip').hidden = true;
    c.onclick = () => { $('tip').hidden = true; reveal(p.id); };
    S.append(c);
  });
  $('map').prepend(S);
  $('legend').append(...order.map(s => el('span', {}, el('i', { class: 'dot', color: s }), STAGES[s])), el('span', {}, el('i', { class: 'dot hollow' }), 'Size not published'));
  $('map-note').textContent = `Bigger dots mean more power. Dots are placed by town and moved apart where they overlap. ${all.length - pts.length} projects with no known location are left out.`;
}

function reveal(id) {
  stage = 'all'; showAll = true; for (const f of ['prov', 'use', 'find']) $(f).value = '';
  [...$('chips').children].forEach((c, i) => c.setAttribute('aria-pressed', i === 0));
  list(); const d = $('p-' + id); d.open = true; d.scrollIntoView({ block: 'center' }); d.querySelector('summary').focus({ preventScroll: true });
}

function chart(rows) {
  const lo = 2026, hi = 2030, x = t => (t - lo) / (hi - lo) * 100, years = [2026, 2027, 2028, 2029];
  const grid = () => years.map(y => { const i = el('i'); i.style.left = x(y) + '%'; return i; });
  const plot = el('div', { class: 'plot' });
  const slip = p => Math.round((p.now.t - p.was.t) * 12);
  rows.sort((a, b) => slip(b) - slip(a)).forEach(p => {
    const moved = slip(p) > 1, line = el('span', { class: 'line' }), a = el('span', { class: 'pt' }), b = el('span', { class: 'pt now' });
    line.style.left = x(Math.min(p.was.t, p.now.t)) + '%'; line.style.width = Math.abs(x(p.now.t) - x(p.was.t)) + '%'; a.style.left = x(p.was.t) + '%'; b.style.left = x(p.now.t) + '%';
    const note = p.now.start ? 'Finish date became a start date' : p.id === 'cal3' ? 'Due now, not confirmed open' : moved ? `About ${slip(p)} months later` : p.stage === 'operating' ? 'On time' : 'No change so far';
    const r = el('div', { class: 'row', color: p.stage, tabindex: 0, 'aria-label': `${p.name}. First date: ${p.was.label}. Latest: ${p.now.label}. ${note}.` }, el('div', {}, el('b', {}, p.name), el('small', {}, note)), el('div', { class: 'lane' }, ...grid(), line, a, b));
    const show = (cx, cy) => { const t = $('tip'); t.replaceChildren(el('div', {}, `First: ${p.was.label}`), el('div', {}, `Latest: ${p.now.label}`)); t.hidden = false; t.style.left = Math.min(cx + 14, innerWidth - t.offsetWidth - 10) + 'px'; t.style.top = cy + 16 + 'px'; };
    r.onmousemove = e => show(e.clientX, e.clientY); r.onfocus = () => { const q = r.getBoundingClientRect(); show(q.left + 230, q.top + 20); }; r.onmouseleave = r.onblur = () => $('tip').hidden = true;
    plot.append(r);
  });
  const axis = el('div', { class: 'lane' }, ...years.map(y => { const s = el('span', {}, String(y)); s.style.left = x(y) + '%'; return s; }));
  plot.append(el('div', { class: 'row axis', 'aria-hidden': 'true' }, el('div'), axis)); $('chart').append(plot);
}

// What a megawatt means. Every figure assumes the load factor the price study used.
function power(all) {
  const P = DATA.power, hours = 8760 * P.loadFactor, homes = size => +(size * 1000 * hours / P.homeKwh).toPrecision(2);
  const bill = (size, cents) => size * 1000 * hours * cents / 100 / 1e6;
  const dollars = m => m >= 999.5 ? `$${+(m / 1000).toFixed(1)}B` : m >= 10 ? `$${Math.round(m)}M` : `$${m.toFixed(1)}M`;
  $('mw-note').textContent = `One megawatt (MW), used the way a data centre uses it, is about as much electricity as ${homes(1)} Canadian homes.`;
  const draw = size => {
    [...$('sizes').children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.size === size));
    const n = homes(size), low = P.cities[0], high = P.cities[P.cities.length - 1];
    $('facts').replaceChildren(...[
      [n.toLocaleString('en-CA'), 'Canadian homes use about this much electricity'],
      [`${dollars(size * P.build[0])} to ${dollars(size * P.build[1])}`, 'to build, before land and computers'],
      [`${dollars(bill(size, low.cents))} to ${dollars(bill(size, high.cents))}`, `a year for power, from ${low.city} to ${high.city}`]
    ].map(([v, t]) => el('div', {}, el('b', {}, v), el('span', {}, t))));
    $('cities').replaceChildren(...P.cities.map(c => {
      const fill = el('div', { class: 'fill' }); fill.style.width = c.cents / high.cents * 100 + '%';
      return el('div', { class: 'city' }, el('div', {}, el('b', {}, c.city), el('small', {}, `${c.cents.toFixed(1)}¢ per kWh`)), el('div', { class: 'track' }, fill), el('div', { class: 'val' }, dollars(bill(size, c.cents))),
        el('div', { class: 'grid' }, el('a', { href: c.cer, target: '_blank', rel: 'noopener' }, c.grid)), el('div', { class: 'next' }, c.next));
    }));
  };
  for (const s of [1, 30, 100, 300, 1000]) {
    const b = el('button', { type: 'button', 'data-size': s }, mw(s)); b.onclick = () => draw(s); $('sizes').append(b);
  }
  draw(100);

  const kinds = ['Grid', 'Grid and own plant', 'Own power plant', 'Not recorded'];
  const rows = ['construction', 'proposed'].map(s => { const l = all.filter(p => p.stage === s); return [s, l, l.reduce((a, p) => a + (p.mw || 0), 0)]; });
  $('supply').append(...rows.map(([s, l, total]) => el('div', { class: 'mix' }, el('b', {}, STAGES[s]), el('div', { class: 'stack' }, ...kinds.map((k, i) => {
    const part = l.filter(p => p.supply === k).reduce((a, p) => a + (p.mw || 0), 0); if (!part) return null;
    const seg = el('span', { class: 's' + i, title: `${k}: ${round(part)}` }, part / total > .1 ? Math.round(part / total * 100) + '%' : ''); seg.style.flexGrow = part; return seg;
  })))), el('p', { class: 'key' }, ...kinds.filter(k => rows.some(([, l]) => l.some(p => p.supply === k && p.mw))).map(k => el('span', {}, el('i', { class: 's' + kinds.indexOf(k) }), k))));
  const prop = rows[1], self = prop[1].filter(p => /own/i.test(p.supply)).reduce((a, p) => a + (p.mw || 0), 0);
  $('supply-note').textContent = `${Math.round(self / prop[2] * 100)}% of proposed power would come partly or fully from plants built for the site, mostly gas. Meta's campus is the whole "grid and own plant" share of what is being built. Grid connections take years, and Alberta puts projects with their own power first.`;
  $('power-src').append(...P.sources.map(([t, u]) => el('a', { href: u, target: '_blank', rel: 'noopener' }, t)));
}
