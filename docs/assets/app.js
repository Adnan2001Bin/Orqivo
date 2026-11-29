/* Orqivo architecture doc — state, decisions, notes, scope board, export.
   State lives in localStorage (this browser) and is exported to
   docs/decisions/DECISIONS.md with “Save for Claude”. */
(function () {
  const KEY = 'orqivo-arch-state-v1';
  const THEME_KEY = 'orqivo-arch-theme';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fmtTime = (iso) => { try { return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };

  /* ---------------- state ---------------- */
  const blank = () => ({ decisions: {}, confirmed: {}, custom: {}, scope: {}, notes: [], changedAt: null, exportedAt: null, exportName: null });
  let st = blank();
  try { const raw = localStorage.getItem(KEY); if (raw) st = Object.assign(blank(), JSON.parse(raw)); } catch (e) { /* private mode */ }
  let autoSync = false, syncTimer = null;

  function persist(changed = true) {
    if (changed) st.changedAt = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ }
    updateChrome();
    if (changed && autoSync) { clearTimeout(syncTimer); syncTimer = setTimeout(() => saveForClaude(true), 1200); }
  }

  const DEC = (id) => ORQ.DECISIONS.find((d) => d.id === id);
  const optionsOf = (d) => d.options.concat((st.custom[d.id] || []).map((o) => ({ ...o, custom: true })));
  const recOf = (d) => (d.options.find((o) => o.rec) || d.options[0]).id;
  function choice(id) {
    const d = DEC(id); if (!d) return null;
    const v = st.decisions[id];
    if (v && optionsOf(d).some((o) => o.id === v)) return v;
    return recOf(d);
  }
  const S = { d: choice, theme: () => wfTheme() };

  /* Wireframe preview theme: Auto follows the App theme decision (Follow system → this page's theme); Dark/Light force one. */
  const WFT_KEY = 'orqivo-arch-wftheme';
  let wfPref = 'auto';
  try { wfPref = localStorage.getItem(WFT_KEY) || 'auto'; } catch (e) { /* private mode */ }
  function wfTheme() {
    if (wfPref === 'dark' || wfPref === 'light') return wfPref;
    const t = choice('ui_theme');
    if (t === 'dark' || t === 'light') return t;
    return isDark() ? 'dark' : 'light';
  }
  function renderWfThemeControls() {
    const eff = wfTheme();
    const why = wfPref !== 'auto' ? 'manual preview' : choice('ui_theme') === 'system' ? 'App theme = Follow system, so it follows this page' : 'from the App theme decision';
    $$('[data-wft]').forEach((el) => {
      el.innerHTML = `<span class="wft-l">Preview</span><span class="wft">${[['auto', 'Auto'], ['dark', '☾ Dark'], ['light', '☀ Light']].map(([v, t]) => `<button type="button" data-wftv="${v}" class="${wfPref === v ? 'on' : ''}" aria-pressed="${wfPref === v}">${t}</button>`).join('')}</span><span class="wft-n">Showing <b>${eff}</b> · ${why}</span>`;
    });
  }
  const phaseOf = (fid, def) => st.scope[fid] || def;
  const secTitle = (id) => (ORQ.SECTIONS.find((s) => s[0] === id) || [id, id])[1];

  /* ---------------- live effects ---------------- */
  const ACCENTS = { neon: '#3ddc84', forest: '#16a34a', violet: '#7c5cff', ember: '#ff5a1f', mint: '#10b981', blue: '#3b82f6', lime: '#c6f432' };
  // Readable text on top of the accent: dark text on light accents (lime, graphite in dark mode), white otherwise.
  function fgFor(color) {
    try {
      const el = document.createElement('i'); el.style.color = color; document.body.appendChild(el);
      const m = getComputedStyle(el).color.match(/[\d.]+/g); el.remove();
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const L = 0.2126 * lin(+m[0]) + 0.7152 * lin(+m[1]) + 0.0722 * lin(+m[2]);
      return L > 0.42 ? '#0b0d12' : '#ffffff';
    } catch (e) { return '#ffffff'; }
  }
  function isGreen(color) {
    try {
      const el = document.createElement('i'); el.style.color = color; document.body.appendChild(el);
      const [r, g, b] = getComputedStyle(el).color.match(/[\d.]+/g).map(Number).map((v) => v / 255); el.remove();
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.15) return false;
      let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
      return h >= 75 && h <= 170;
    } catch (e) { return false; }
  }
  function applyLive() {
    const a = choice('brand_accent');
    const root = document.documentElement;
    let color = ACCENTS[a];
    if (a === 'graphite') color = isDark() ? '#ededed' : '#18181b';
    if (!color) { const o = (st.custom.brand_accent || []).find((x) => x.id === a); if (o && window.CSS && CSS.supports('color', o.label.trim())) color = o.label.trim(); }
    color = color || ACCENTS.neon;
    root.style.setProperty('--accent', color);
    root.style.setProperty('--accent-fg', fgFor(color));
    if (a === 'graphite') root.dataset.accent = 'graphite'; else delete root.dataset.accent;
    // A green accent takes over the “OK” color so the app has one green (see CSS “green accent”).
    if (isGreen(color)) root.dataset.accentHue = 'green'; else delete root.dataset.accentHue;
  }

  /* ---------------- decision cards ---------------- */
  function decisionCard(d, compact) {
    const cur = choice(d.id);
    const conf = !!st.confirmed[d.id];
    const nNotes = st.notes.filter((n) => n.ref === d.id && !n.done).length;
    return `<div class="decision ${conf ? 'confirmed' : ''}" data-did="${d.id}">
      <div class="dh"><div><h4>${esc(d.title)} <span class="dstate ${conf ? 'ok' : 'def'}">${conf ? 'Confirmed' : 'Recommended · not confirmed'}</span></h4>${compact ? '' : `<p>${esc(d.q)}</p>`}</div></div>
      <div class="opts">${optionsOf(d).map((o) => `<button type="button" class="opt ${o.id === cur ? 'on' : ''}" data-opt="${esc(o.id)}" title="${esc(o.desc || '')}">
        <div class="ol">${o.swatch ? `<span class="swatch" style="background:${o.swatch}"></span>` : ''}${esc(o.label)}${o.rec ? '<span class="rec">Rec</span>' : ''}${o.custom ? '<span class="custom-tag">Yours</span>' : ''}</div>
        ${o.desc ? `<div class="od">${esc(o.desc)}</div>` : ''}
        ${(o.pros && o.pros.length) || (o.cons && o.cons.length) ? `<div class="pc">${(o.pros || []).map((p) => `<span class="p">+ ${esc(p)}</span>`).join('')}${(o.cons || []).map((c) => `<span class="c">− ${esc(c)}</span>`).join('')}</div>` : ''}
        ${o.custom ? `<span class="del" data-delopt="${esc(o.id)}" title="Remove this option">×</span>` : ''}</button>`).join('')}</div>
      <div class="dfoot">
        ${conf ? '' : '<button type="button" class="b-btn sm" data-act="confirm">✓ Confirm</button>'}
        <button type="button" class="b-btn sm ghost" data-act="addopt">+ My own option</button>
        <button type="button" class="b-btn sm ghost" data-act="note">✎ Note${nNotes ? ` (${nNotes})` : ''}</button>
        <div class="addopt"><input type="text" maxlength="200" placeholder="Describe your option (for accent: any CSS color, e.g. #e11d48)"><button type="button" class="b-btn sm pri" data-act="saveopt">Add</button></div>
      </div></div>`;
  }
  function renderDecisionSlots() {
    $$('[data-decision]').forEach((el) => { const d = DEC(el.dataset.decision); if (d) el.innerHTML = decisionCard(d, el.dataset.compact === '1'); });
    $$('[data-decisions-group]').forEach((el) => {
      el.innerHTML = `<div class="decisions">${ORQ.DECISIONS.filter((d) => d.group === el.dataset.decisionsGroup).map((d) => decisionCard(d)).join('')}</div>`;
    });
    const all = $('#all-decisions');
    if (all) {
      const groups = [...new Set(ORQ.DECISIONS.map((d) => d.group))];
      all.innerHTML = groups.map((g) => `<div class="dgroup">${esc(g)}</div><div class="decisions">${ORQ.DECISIONS.filter((d) => d.group === g).map((d) => decisionCard(d)).join('')}</div>`).join('');
    }
    renderSummary();
  }
  function renderSummary() {
    const el = $('#decision-summary'); if (!el) return;
    el.innerHTML = `<div class="tscroll"><table class="t"><tr><th>Area</th><th>Decision</th><th>Current choice</th><th>Status</th></tr>${ORQ.DECISIONS.map((d) => {
      const o = optionsOf(d).find((x) => x.id === choice(d.id));
      return `<tr><td>${esc(d.group)}</td><td><a href="#${d.section}">${esc(d.title)}</a></td><td><b>${esc(o ? o.label : '?')}</b>${o && o.custom ? ' <span class="custom-tag">Yours</span>' : ''}</td><td>${st.confirmed[d.id] ? '<span class="tag ok">Confirmed</span>' : '<span class="tag">Default</span>'}</td></tr>`;
    }).join('')}</table></div>`;
  }

  /* ---------------- wireframes ---------------- */
  function buildWireframeSections() {
    const host = $('#wireframes'); if (!host) return;
    host.innerHTML = ORQ.PAGES.map((p, i) => `<section class="sec wfsec" id="${p.id}">
      <div class="sec-h"><div><div class="eyebrow">Wireframe ${String(i + 1).padStart(2, '0')} · ${esc(p.screen)}</div><h2>${esc(p.title)}</h2><p>${esc(p.desc)}</p></div></div>
      ${p.decisions.length ? `<div class="inline-decisions">${p.decisions.map((id) => `<div data-decision="${id}" data-compact="1"></div>`).join('')}</div>` : ''}
      <div class="wf-bar" data-wft></div>
      <div class="wf-scroll" data-wf="${p.key}"></div>
      <div class="wf-variant-note" data-vnote="${p.id}"></div>
      <ul class="wf-ann">${p.ann.map((a, k) => `<li><b class="pin">${k + 1}</b><span><strong>${esc(a[0])}</strong>: ${esc(a[1])}</span></li>`).join('')}</ul>
    </section>`).join('');
  }
  function renderWireframes() {
    $$('[data-wf]').forEach((el) => {
      try { el.innerHTML = WF.page(el.dataset.wf, S); } catch (e) { el.innerHTML = `<div class="empty">Wireframe error: ${esc(e.message)}</div>`; console.error(e); }
    });
    ORQ.PAGES.forEach((p) => {
      const el = $(`[data-vnote="${p.id}"]`); if (!el) return;
      const parts = p.decisions.map((id) => { const d = DEC(id); const o = optionsOf(d).find((x) => x.id === choice(id)); return `${d.title}: <b>${esc(o ? o.label : '')}</b>${o && o.custom ? ' (your option, so the wireframe shows the default layout)' : ''}`; });
      el.innerHTML = parts.length ? `Showing → ${parts.join(' · ')}. Pick another option above and the wireframe redraws.` : '';
    });
    const comp = $('#comp-grid');
    renderWfThemeControls();
    renderThemeStudio();
    if (comp) comp.innerHTML = WF.components(S).map(([t, d, html, name, wide]) => `<div class="comp ${wide ? 'wide' : ''}"><div class="stage">${html}</div><div class="bd"><h4>${esc(t)}</h4>${esc(d)} <code>${esc(name)}</code></div></div>`).join('');
  }

  /* ---------------- theme studio ---------------- */
  const TOKENS = [['--w-bg', 'App background'], ['--w-panel', 'Card'], ['--w-panel-2', 'Raised / input'], ['--w-line', 'Border'], ['--w-ink', 'Text'], ['--w-ink-2', 'Muted text'],
    ['--w-acc', 'Accent (buttons, active)'], ['--w-c1', 'Chart accent'], ['--w-done', 'Done (neutral)'], ['--ok', 'OK'], ['--warn', 'Waiting'], ['--bad', 'Failed / Stop all'], ['--info', 'Running']];
  function hexOf(el, token) {
    // Resolve a token (may be color-mix) to #rrggbb by painting it on a 1px canvas.
    const probe = document.createElement('i'); probe.style.color = `var(${token})`; el.appendChild(probe);
    const c = getComputedStyle(probe).color; probe.remove();
    try {
      const cv = hexOf.cv || (hexOf.cv = document.createElement('canvas')); cv.width = cv.height = 1;
      const x = cv.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1);
      const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    } catch (e) { return c; }
  }
  function renderThemeStudio() {
    const pv = $('#theme-preview'); if (!pv || !WF.themePreview) return;
    pv.innerHTML = WF.themePreview(S);
    const [dk, lt] = $$('#theme-preview .wf');
    const tb = $('#theme-tokens'); if (!tb || !dk || !lt) return;
    const font = getComputedStyle(dk).getPropertyValue('--w-display').split(',')[0].replace(/['"]/g, '').trim();
    const cell = (el, t) => { const h = hexOf(el, t); return `<td><span class="sw" style="background:${h}"></span><code>${h}</code></td>`; };
    tb.innerHTML = `<div class="tscroll"><table class="t tok"><tr><th>Token</th><th>Used for</th><th>Dark</th><th>Light</th></tr>${TOKENS.map(([t, r]) => `<tr><td><code>${t}</code></td><td>${esc(r)}</td>${cell(dk, t)}${cell(lt, t)}</tr>`).join('')}
      <tr><td><code>--w-display</code></td><td>Display font</td><td colspan="2">${esc(font === 'Inter' || !font ? 'Inter' : font)} · body text stays Inter</td></tr>
      <tr><td><code>--w-r / --w-r-ctl</code></td><td>Corners (card / control)</td><td colspan="2">${esc(getComputedStyle(dk).getPropertyValue('--w-r').trim())} / ${esc(getComputedStyle(dk).getPropertyValue('--w-r-ctl').trim())}</td></tr></table></div>`;
  }

  /* ---------------- scope board ---------------- */
  function renderScope() {
    const el = $('#scope-board'); if (!el) return;
    el.innerHTML = `<div class="tscroll"><table class="scope"><tr><th>Feature</th><th>Phase</th></tr>${ORQ.FEATURES.map(([mod, feats]) =>
      `<tr class="mod"><td colspan="2">${esc(mod)}</td></tr>` + feats.map(([fid, label, def]) => {
        const v = phaseOf(fid, def);
        return `<tr><td class="f">${esc(label)}${v !== def ? ' <span class="custom-tag">changed</span>' : ''}</td><td><div class="seg" data-fid="${fid}">${ORQ.PHASES.map(([pid, pl]) => `<button type="button" data-v="${pid}" class="${pid === v ? 'on' : ''}">${esc(pl)}</button>`).join('')}</div></td></tr>`;
      }).join('')).join('')}</table></div>`;
    renderPlanMatrix();
  }
  function renderPlanMatrix() {
    const all = ORQ.FEATURES.flatMap(([mod, feats]) => feats.map(([fid, label, def]) => ({ mod, label, v: phaseOf(fid, def) })));
    const count = (p) => all.filter((f) => f.v === p).length;
    $$('[data-count]').forEach((el) => { el.textContent = count(el.dataset.count); });
    const el = $('#plan-matrix'); if (!el) return;
    const list = (arr) => arr.map((f) => `<li>${esc(f.label)} <small>· ${esc(f.mod)}</small></li>`).join('') || '<li><small>nothing yet</small></li>';
    const free = all.filter((f) => f.v === 'mvp' || f.v === 'v1'), paid = all.filter((f) => f.v === 'paid'), later = all.filter((f) => f.v === 'later');
    el.innerHTML = `<div class="card"><h4>Free forever <span class="tag acc">${free.length}</span></h4><p>Everything marked MVP or Free v1.x. During the beta, <b>all</b> features are unlocked (plan = free_beta).</p><ul>${list(free)}</ul></div>
      <div class="card paid"><h4>Pro / Team (Phase 3) <span class="tag warn">${paid.length}</span></h4><p>Gated by <code>can(feature)</code>. Built during the free phase, switched on when billing launches.</p><ul>${list(paid)}</ul></div>
      <div class="card later"><h4>Backlog <span class="tag">${later.length}</span></h4><p>Not scheduled. ${count('cut')} feature(s) cut.</p><ul>${list(later)}</ul></div>`;
  }

  /* ---------------- references ---------------- */
  function renderRefs() {
    const el = $('#refs'); if (!el) return;
    el.innerHTML = ORQ.REFS.map((r, i) => `<div class="ref"><a class="shot" href="references/ui-inspiration/${r.file}" data-lightbox><img loading="lazy" src="references/ui-inspiration/${r.file}" alt="${esc(r.name)}"><span class="n">${String(i + 1).padStart(2, '0')}</span></a>
      <div class="bd"><h4>${esc(r.name)} <small>→ ${esc(r.where)}</small></h4><p><b>Borrow:</b> ${esc(r.take)}</p><p><b>Change / avoid:</b> ${esc(r.avoid)}</p></div></div>`).join('');
  }

  /* ---------------- notes ---------------- */
  let noteFilter = 'open', noteSecFilter = null, editingId = null;
  const TYPES = [['note', 'Note'], ['change', 'Change request'], ['question', 'Question'], ['idea', 'Idea']];
  function noteHTML(n, inline) {
    const ref = n.ref && DEC(n.ref) ? ` › ${esc(DEC(n.ref).title)}` : '';
    return `<div class="note ${n.done ? 'done' : ''}" data-nid="${n.id}">
      <div class="nm"><span class="ntype ${n.type}">${esc((TYPES.find((t) => t[0] === n.type) || TYPES[0])[1])}</span>${inline ? '' : `<a class="nsec" href="#${n.sec}">${esc(secTitle(n.sec))}${ref}</a>`}${inline && ref ? `<span>${ref.slice(3)}</span>` : ''}<span>· ${esc(fmtTime(n.ts))}</span></div>
      <div class="nt">${esc(n.text)}</div>
      <div class="na"><button type="button" data-nact="toggle">${n.done ? '↺ Reopen' : '✓ Done'}</button><button type="button" data-nact="edit">✎ Edit</button><button type="button" data-nact="del">🗑 Delete</button></div></div>`;
  }
  function renderNotes() {
    const list = $('#note-list');
    if (list) {
      let arr = st.notes.slice().sort((a, b) => (a.done - b.done) || b.ts.localeCompare(a.ts));
      if (noteFilter === 'open') arr = arr.filter((n) => !n.done);
      if (noteFilter === 'done') arr = arr.filter((n) => n.done);
      if (noteSecFilter) arr = arr.filter((n) => n.sec === noteSecFilter);
      list.innerHTML = arr.length ? arr.map((n) => noteHTML(n)).join('') : `<div class="empty">No ${noteFilter === 'all' ? '' : noteFilter} notes${noteSecFilter ? ' in “' + esc(secTitle(noteSecFilter)) + '”' : ''} yet.<br>Write one below. Claude reads every open note.</div>`;
      $$('#note-filters button').forEach((b) => b.classList.toggle('on', b.dataset.f === noteFilter));
      const sf = $('#note-secfilter');
      if (sf) { sf.style.display = noteSecFilter ? '' : 'none'; sf.innerHTML = noteSecFilter ? `Section: ${esc(secTitle(noteSecFilter))} ✕` : ''; }
    }
    // inline notes under each section
    $$('section.sec[id]').forEach((sec) => {
      let box = sec.querySelector(':scope > .sec-notes');
      const open = st.notes.filter((n) => n.sec === sec.id && !n.done);
      if (!box) { box = document.createElement('div'); box.className = 'sec-notes'; sec.appendChild(box); }
      box.innerHTML = open.map((n) => noteHTML(n, true)).join('');
      const btn = sec.querySelector('.sec-h [data-secnote]');
      if (btn) btn.innerHTML = `✎ Note${open.length ? ` <span class="count">${open.length}</span>` : ''}`;
    });
    const allNotes = $('#all-notes');
    if (allNotes) {
      const open = st.notes.filter((n) => !n.done).sort((a, b) => b.ts.localeCompare(a.ts));
      allNotes.innerHTML = open.length ? open.map((n) => noteHTML(n)).join('') : '<div class="empty">No open notes yet. Use ✎ Note on any section or decision. Notes are exported to DECISIONS.md for Claude to follow.</div>';
    }
    $$('.toc a[data-sec]').forEach((a) => a.classList.toggle('has-notes', st.notes.some((n) => n.sec === a.dataset.sec && !n.done)));
    const c = $('#notes-count'); if (c) { const n = st.notes.filter((x) => !x.done).length; c.textContent = n; c.dataset.n = n; }
  }
  function openDrawer(sec, ref) {
    $('#drawer').classList.add('on'); $('#scrim').classList.add('on');
    if (sec) { $('#n-sec').value = sec; noteSecFilter = sec; noteFilter = 'all'; }
    $('#n-sec').dataset.ref = ref || '';
    $('#n-ref').textContent = ref && DEC(ref) ? `About decision: ${DEC(ref).title}` : '';
    renderNotes();
    setTimeout(() => $('#n-text').focus(), 120);
  }
  function closeDrawer() { $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); editingId = null; $('#n-add').textContent = 'Add note'; }
  function addNote() {
    const text = $('#n-text').value.trim(); if (!text) return;
    if (editingId) {
      const n = st.notes.find((x) => x.id === editingId);
      if (n) { n.text = text; n.type = $('#n-type').value; n.sec = $('#n-sec').value; n.edited = new Date().toISOString(); }
      editingId = null; $('#n-add').textContent = 'Add note';
    } else {
      st.notes.push({ id: uid(), sec: $('#n-sec').value, ref: $('#n-sec').dataset.ref || null, type: $('#n-type').value, text, done: false, ts: new Date().toISOString() });
    }
    $('#n-text').value = ''; $('#n-sec').dataset.ref = ''; $('#n-ref').textContent = '';
    persist(); renderNotes(); renderDecisionSlots(); toast('Note saved. Use “Save for Claude” to export it.');
  }

  /* ---------------- markdown export ---------------- */
  function toMarkdown() {
    const L = [];
    const now = new Date();
    L.push('# Orqivo: Decisions & Notes', '');
    L.push(`> Exported ${now.toLocaleString()} from \`docs/ARCHITECTURE.html\` (doc v${ORQ.VERSION}).`);
    L.push('> **For Claude:** read this before any Orqivo work. **Confirmed** = the owner chose it, treat as final.');
    L.push('> **Default** = Claude’s recommendation that the owner has not confirmed yet (tentative, ask before betting big on it).');
    L.push('> Follow every **open** note. Done notes are history. Custom options marked *(owner’s own option)* override the listed ones.', '');
    const groups = [...new Set(ORQ.DECISIONS.map((d) => d.group))];
    const conf = ORQ.DECISIONS.filter((d) => st.confirmed[d.id]).length;
    L.push(`## Decisions (${conf}/${ORQ.DECISIONS.length} confirmed)`, '');
    groups.forEach((g) => {
      L.push(`### ${g}`, '', '| Decision | Choice | Status |', '|---|---|---|');
      ORQ.DECISIONS.filter((d) => d.group === g).forEach((d) => {
        const o = optionsOf(d).find((x) => x.id === choice(d.id));
        L.push(`| ${d.title} | ${o ? o.label.replace(/\|/g, '/') : '?'}${o && o.custom ? ' *(owner’s own option)*' : ''} | ${st.confirmed[d.id] ? 'Confirmed' : 'Default'} |`);
      });
      L.push('');
    });
    const customs = Object.entries(st.custom).filter(([, a]) => a && a.length);
    if (customs.length) {
      L.push('### Options the owner added', '');
      customs.forEach(([id, arr]) => { const d = DEC(id); arr.forEach((o) => L.push(`- **${d ? d.title : id}:** ${o.label}`)); });
      L.push('');
    }
    L.push('## Feature scope', '', 'Phases: MVP = free beta · Free v1.x · Paid tier (Phase 3) · Backlog · Cut', '');
    ORQ.FEATURES.forEach(([mod, feats]) => {
      L.push(`### ${mod}`, '', '| Feature | Phase |', '|---|---|');
      feats.forEach(([fid, label, def]) => {
        const v = phaseOf(fid, def);
        L.push(`| ${label} | ${(ORQ.PHASES.find((p) => p[0] === v) || [0, v])[1]}${v !== def ? ` *(changed from ${(ORQ.PHASES.find((p) => p[0] === def) || [0, def])[1]})*` : ''} |`);
      });
      L.push('');
    });
    const open = st.notes.filter((n) => !n.done), done = st.notes.filter((n) => n.done);
    const noteLine = (n) => `- **[${(TYPES.find((t) => t[0] === n.type) || TYPES[0])[1]}]** *${secTitle(n.sec)}${n.ref && DEC(n.ref) ? ' › ' + DEC(n.ref).title : ''}* (${new Date(n.ts).toLocaleDateString()}): ${n.text.replace(/\n+/g, ' ⏎ ')}`;
    L.push(`## Open notes (${open.length}): follow these`, '');
    if (open.length) open.forEach((n) => L.push(noteLine(n))); else L.push('_None._');
    L.push('', `## Done notes (${done.length})`, '');
    if (done.length) done.forEach((n) => L.push(noteLine(n))); else L.push('_None._');
    L.push('', '---', '', '<!-- Machine-readable state below: used by the page’s Import button. Do not edit by hand. -->', '', '```json');
    L.push(JSON.stringify({ v: 1, decisions: st.decisions, confirmed: st.confirmed, custom: st.custom, scope: st.scope, notes: st.notes }, null, 1));
    L.push('```', '');
    return L.join('\n');
  }

  /* ---------------- file handle storage (IndexedDB) ---------------- */
  function idb() {
    return new Promise((res, rej) => { try { const r = indexedDB.open('orqivo-arch', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  }
  async function idbGet(k) { try { const db = await idb(); return await new Promise((res) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; } }
  async function idbSet(k, v) { try { const db = await idb(); await new Promise((res) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; }); } catch (e) { /* ignore */ } }

  async function saveForClaude(silent) {
    const md = toMarkdown();
    if (window.showSaveFilePicker) {
      try {
        let h = await idbGet('handle');
        if (h) {
          let p = await h.queryPermission({ mode: 'readwrite' });
          if (p !== 'granted' && !silent) p = await h.requestPermission({ mode: 'readwrite' });
          if (p !== 'granted') { if (silent) return; h = null; }
        }
        if (!h) {
          if (silent) return;
          h = await window.showSaveFilePicker({ suggestedName: 'DECISIONS.md', types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }] });
          await idbSet('handle', h);
        }
        const w = await h.createWritable(); await w.write(md); await w.close();
        st.exportedAt = new Date().toISOString(); st.exportName = h.name; persist(false);
        autoSync = true; updateChrome();
        if (!silent) toast(`Saved ${h.name}. Changes now auto-save to it while this tab is open.`);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
        console.warn('File System Access failed, falling back to download', e);
        if (silent) return;
      }
    }
    const blob = new Blob([md], { type: 'text/markdown' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'DECISIONS.md'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    st.exportedAt = new Date().toISOString(); st.exportName = 'DECISIONS.md (download)'; persist(false);
    toast('Downloaded DECISIONS.md. Move it to docs/decisions/ so Claude can read it.');
  }
  async function forgetHandle() { await idbSet('handle', null); autoSync = false; updateChrome(); toast('Save location forgotten. Next save will ask again.'); }

  function importFile(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const txt = String(r.result);
        const m = txt.match(/```json\s*([\s\S]*?)```/);
        const data = JSON.parse(m ? m[1] : txt);
        if (!data || typeof data !== 'object' || !('decisions' in data)) throw new Error('No Orqivo state found in this file');
        if (!confirm('Replace your current choices and notes with the ones from this file?')) return;
        st = Object.assign(blank(), { decisions: data.decisions || {}, confirmed: data.confirmed || {}, custom: data.custom || {}, scope: data.scope || {}, notes: data.notes || [] });
        persist(); renderAll(); toast('Imported.');
      } catch (e) { alert('Import failed: ' + e.message); }
    };
    r.readAsText(file);
  }

  /* ---------------- chrome: progress, save state, toc ---------------- */
  function updateChrome() {
    const total = ORQ.DECISIONS.length, conf = ORQ.DECISIONS.filter((d) => st.confirmed[d.id]).length;
    const pf = $('#prog-fill'); if (pf) pf.style.width = (conf / total) * 100 + '%';
    const pt = $('#prog-text'); if (pt) pt.textContent = `${conf}/${total} decided`;
    const ss = $('#save-state');
    if (ss) {
      const dirty = st.changedAt && (!st.exportedAt || st.changedAt > st.exportedAt);
      ss.classList.toggle('dirty', !!dirty);
      ss.textContent = autoSync ? `Auto-saving → ${st.exportName}` : dirty ? '● Not exported yet' : st.exportedAt ? `Exported ${fmtTime(st.exportedAt)}` : 'Saved in this browser';
      ss.title = 'Choices and notes are kept in this browser automatically. “Save for Claude” writes them to docs/decisions/DECISIONS.md.';
    }
  }
  function buildTOC() {
    const toc = $('#toc-links'); if (!toc) return;
    let html = '', n = 0;
    $$('.part[id], section.sec[id]').forEach((el) => {
      if (el.classList.contains('part')) { html += `<div class="toc-group">${esc(el.dataset.toc || el.querySelector('h2').textContent)}</div>`; return; }
      n++;
      const t = el.dataset.toc || (el.querySelector('h2') ? el.querySelector('h2').textContent : el.id);
      html += `<a href="#${el.id}" data-sec="${el.id}"><span class="n">${String(n).padStart(2, '0')}</span><span>${esc(t)}</span><span class="dot"></span></a>`;
    });
    toc.innerHTML = html;
    const links = new Map($$('a[data-sec]', toc).map((a) => [a.dataset.sec, a]));
    const obs = new IntersectionObserver((ents) => {
      ents.forEach((e) => { if (e.isIntersecting) { links.forEach((a) => a.classList.remove('on')); const a = links.get(e.target.id); if (a) { a.classList.add('on'); if (a.scrollIntoViewIfNeeded) a.scrollIntoViewIfNeeded(false); } } });
    }, { rootMargin: '-20% 0px -70% 0px' });
    $$('section.sec[id]').forEach((s) => obs.observe(s));
  }
  function injectSectionNoteButtons() {
    $$('section.sec[id]').forEach((sec) => {
      const h = sec.querySelector(':scope > .sec-h');
      if (h && !h.querySelector('[data-secnote]')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'b-btn sm note-btn'; b.dataset.secnote = sec.id; b.textContent = '✎ Note';
        h.appendChild(b);
      }
    });
  }
  function fillSectionSelect() {
    $('#n-sec').innerHTML = ORQ.SECTIONS.map(([id, t]) => `<option value="${id}">${esc(t)}</option>`).join('');
    $('#n-type').innerHTML = TYPES.map(([id, t]) => `<option value="${id}">${esc(t)}</option>`).join('');
  }

  /* ---------------- mermaid ---------------- */
  const isDark = () => { const t = document.documentElement.dataset.theme; if (t) return t === 'dark'; return !window.matchMedia('(prefers-color-scheme: light)').matches; };
  async function renderMermaid() {
    const nodes = $$('pre.mermaid');
    if (!window.mermaid) { nodes.forEach((n) => n.closest('.diagram') && n.closest('.diagram').classList.add('mm-offline')); return; }
    const cs = getComputedStyle(document.documentElement);
    const v = (n, fb) => { const x = cs.getPropertyValue(n).trim(); return /^#[0-9a-f]{3,8}$/i.test(x) ? x : fb; };
    const dark = isDark();
    const accent = v('--accent', '#7c5cff');
    mermaid.initialize({
      startOnLoad: false, securityLevel: 'loose', theme: 'base',
      themeVariables: {
        darkMode: dark, background: v('--surface', dark ? '#12161d' : '#ffffff'), fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', fontSize: '14px',
        primaryColor: v('--surface-2', dark ? '#171c25' : '#f7f8fa'), primaryTextColor: v('--ink', dark ? '#e9edf4' : '#141922'), primaryBorderColor: accent,
        secondaryColor: v('--surface-3', dark ? '#1e2430' : '#eef1f5'), tertiaryColor: v('--surface', dark ? '#12161d' : '#ffffff'),
        lineColor: v('--ink-3', '#7c869a'), textColor: v('--ink', '#e9edf4'), mainBkg: v('--surface-2', '#171c25'), nodeBorder: accent,
        clusterBkg: v('--bg-2', dark ? '#0d1015' : '#eff1f5'), clusterBorder: v('--line-2', '#2f3846'), titleColor: v('--ink-2', '#b2bbca'),
        edgeLabelBackground: v('--surface', '#12161d'),
        actorBkg: v('--surface-2', '#171c25'), actorBorder: accent, actorTextColor: v('--ink', '#e9edf4'), actorLineColor: v('--line-2', '#2f3846'),
        signalColor: v('--ink-2', '#b2bbca'), signalTextColor: v('--ink', '#e9edf4'), labelBoxBkgColor: v('--surface-3', '#1e2430'), labelBoxBorderColor: accent, labelTextColor: v('--ink', '#e9edf4'),
        loopTextColor: v('--ink-2', '#b2bbca'), noteBkgColor: v('--surface-3', '#1e2430'), noteTextColor: v('--ink', '#e9edf4'), noteBorderColor: v('--line-2', '#2f3846'),
        activationBkgColor: v('--surface-3', '#1e2430'), activationBorderColor: accent, sequenceNumberColor: '#ffffff',
        attributeBackgroundColorOdd: v('--surface', '#12161d'), attributeBackgroundColorEven: v('--surface-2', '#171c25'),
      },
      flowchart: { curve: 'basis', htmlLabels: true, padding: 12 }, sequence: { mirrorActors: false, messageAlign: 'center' }, er: { layoutDirection: 'TB' },
    });
    nodes.forEach((n) => { if (!n.dataset.src) n.dataset.src = n.innerHTML; n.removeAttribute('data-processed'); n.innerHTML = n.dataset.src; });
    try { await mermaid.run({ nodes }); } catch (e) { console.warn('Mermaid render issue', e); }
  }

  /* ---------------- misc UI ---------------- */
  let toastTimer;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3600); }
  function setTheme(t) {
    if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
    try { t ? localStorage.setItem(THEME_KEY, t) : localStorage.removeItem(THEME_KEY); } catch (e) { /* ignore */ }
    applyLive();
    renderWireframes();
    renderMermaid();
  }

  function renderAll() { applyLive(); renderDecisionSlots(); renderWireframes(); renderScope(); renderNotes(); updateChrome(); }

  /* ---------------- events ---------------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    // decisions
    const dec = t.closest('.decision');
    if (dec) {
      const id = dec.dataset.did, d = DEC(id);
      const del = t.closest('[data-delopt]');
      if (del) {
        e.stopPropagation();
        st.custom[id] = (st.custom[id] || []).filter((o) => o.id !== del.dataset.delopt);
        if (st.decisions[id] === del.dataset.delopt) { delete st.decisions[id]; delete st.confirmed[id]; }
        persist(); applyLive(); renderDecisionSlots(); renderWireframes(); renderMermaidIfAccent(id); return;
      }
      const opt = t.closest('.opt');
      if (opt) { st.decisions[id] = opt.dataset.opt; st.confirmed[id] = true; persist(); applyLive(); renderDecisionSlots(); renderWireframes(); renderMermaidIfAccent(id); return; }
      const act = t.closest('[data-act]');
      if (act) {
        const a = act.dataset.act;
        if (a === 'confirm') { st.decisions[id] = choice(id); st.confirmed[id] = true; persist(); renderDecisionSlots(); toast(`Confirmed: ${d.title}`); }
        if (a === 'addopt') { const box = dec.querySelector('.addopt'); box.classList.toggle('on'); if (box.classList.contains('on')) box.querySelector('input').focus(); }
        if (a === 'saveopt') addCustomOption(dec, id);
        if (a === 'note') openDrawer(d.section, id);
        return;
      }
    }
    // scope
    const seg = t.closest('.seg button');
    if (seg) { const fid = seg.parentElement.dataset.fid; st.scope[fid] = seg.dataset.v; persist(); renderScope(); return; }
    // section note
    const sn = t.closest('[data-secnote]');
    if (sn) { openDrawer(sn.dataset.secnote); return; }
    // note actions
    const na = t.closest('[data-nact]');
    if (na) {
      const nid = na.closest('.note').dataset.nid, n = st.notes.find((x) => x.id === nid); if (!n) return;
      if (na.dataset.nact === 'toggle') { n.done = !n.done; persist(); renderNotes(); renderDecisionSlots(); }
      if (na.dataset.nact === 'del') { if (confirm('Delete this note?')) { st.notes = st.notes.filter((x) => x.id !== nid); persist(); renderNotes(); renderDecisionSlots(); } }
      if (na.dataset.nact === 'edit') { openDrawer(n.sec, n.ref); editingId = nid; $('#n-text').value = n.text; $('#n-type').value = n.type; $('#n-add').textContent = 'Save changes'; }
      return;
    }
    const wv = t.closest('[data-wftv]');
    if (wv) { wfPref = wv.dataset.wftv; try { localStorage.setItem(WFT_KEY, wfPref); } catch (er) { /* ignore */ } renderWireframes(); return; }
    const lb = t.closest('[data-lightbox]');
    if (lb) { e.preventDefault(); $('#lightbox img').src = lb.getAttribute('href'); $('#lightbox').classList.add('on'); return; }
    if (t.closest('#lightbox')) { $('#lightbox').classList.remove('on'); return; }
    if (t.closest('.toc a') && window.innerWidth <= 980) $('#toc').classList.remove('on');
  });
  function renderMermaidIfAccent(id) { if (id === 'brand_accent') renderMermaid(); }
  function addCustomOption(dec, id) {
    const inp = dec.querySelector('.addopt input'); const label = inp.value.trim(); if (!label) return;
    const o = { id: 'c_' + uid(), label, desc: 'Added by you' };
    (st.custom[id] = st.custom[id] || []).push(o);
    st.decisions[id] = o.id; st.confirmed[id] = true;
    persist(); applyLive(); renderDecisionSlots(); renderWireframes(); renderMermaidIfAccent(id);
    toast('Option added and selected. Add a note if Claude needs more detail.');
  }
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('.addopt input') && e.key === 'Enter') { const dec = e.target.closest('.decision'); addCustomOption(dec, dec.dataset.did); }
    if (e.target.id === 'n-text' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addNote(); }
    if (e.key === 'Escape') { closeDrawer(); $('#lightbox').classList.remove('on'); $('#toc').classList.remove('on'); }
  });

  function wire() {
    $('#btn-notes').addEventListener('click', () => { noteSecFilter = null; noteFilter = 'open'; openDrawer(null); });
    $('#btn-save').addEventListener('click', () => saveForClaude(false));
    $('#btn-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(toMarkdown()); toast('Markdown copied. Paste it to Claude or into DECISIONS.md.'); } catch (e) { alert('Clipboard blocked by the browser. Use “Save for Claude” instead.'); } });
    $('#btn-import').addEventListener('click', () => $('#file-import').click());
    $('#file-import').addEventListener('change', (e) => { if (e.target.files[0]) importFile(e.target.files[0]); e.target.value = ''; });
    $('#btn-theme').addEventListener('click', () => setTheme(isDark() ? 'light' : 'dark'));
    $('#btn-menu').addEventListener('click', () => $('#toc').classList.toggle('on'));
    $('#drawer-close').addEventListener('click', closeDrawer);
    $('#scrim').addEventListener('click', closeDrawer);
    $('#n-add').addEventListener('click', addNote);
    $('#note-filters').addEventListener('click', (e) => { const b = e.target.closest('button[data-f]'); if (b) { noteFilter = b.dataset.f; renderNotes(); } });
    $('#note-secfilter').addEventListener('click', () => { noteSecFilter = null; renderNotes(); });
    const fh = $('#btn-forget'); if (fh) fh.addEventListener('click', forgetHandle);
    const rs = $('#btn-reset'); if (rs) rs.addEventListener('click', () => { if (confirm('Reset all decisions and the scope board to the recommendations? Notes are kept.')) { st.decisions = {}; st.confirmed = {}; st.custom = {}; st.scope = {}; persist(); renderAll(); renderMermaid(); } });
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (!document.documentElement.dataset.theme) { applyLive(); renderWireframes(); renderMermaid(); } });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    try { const t = localStorage.getItem(THEME_KEY); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* ignore */ }
    $$('[data-i]').forEach((el) => { el.innerHTML = WF.icon(el.dataset.i); });
    buildWireframeSections();
    renderRefs();
    injectSectionNoteButtons();
    fillSectionSelect();
    buildTOC();
    wire();
    renderAll();
    renderMermaid();
    // Re-attach the save handle silently so auto-save continues after reload (needs permission still granted).
    idbGet('handle').then(async (h) => { if (h && h.queryPermission && (await h.queryPermission({ mode: 'readwrite' })) === 'granted') { autoSync = true; updateChrome(); } });
    window.ORQ_STATE = { get: () => st, markdown: toMarkdown };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
