/* Orqivo — lo-fi wireframe renderer.
   WF.page(key, S) → HTML string. S.d(decisionId) → chosen option id.
   Wireframes react to UI decisions (nav, theme, layouts, connection mode). */
(function () {
  const WF = (window.WF = {});

  /* ---------------- icons (24px stroke) ---------------- */
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    flow: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 12h4l6-6M11 12l6 6"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    plug: '<path d="M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v4"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
    store: '<path d="M4 9l1-5h14l1 5"/><path d="M4 9h16v11H4z"/><path d="M9 20v-6h6v6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    term: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    clip: '<path d="M21 11l-9 9a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8"/>',
    git: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 8v8M8 6h4a4 4 0 0 1 4 4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17h.01"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>',
    gh: '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
    hash: '<path d="M5 9h14M5 15h14M10 3L8 21M16 3l-2 18"/>',
    note: '<path d="M4 4h16v12l-4 4H4z"/><path d="M16 20v-4h4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    pin2: '<path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4z"/>',
    dot: '<circle cx="12" cy="12" r="3"/>',
  };

  /* ---------------- primitives ---------------- */
  const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24">${P[n] || P.dot}</svg>`;
  const b = (w = 60, t) => `<i class="b${t ? ' t' : ''}" style="width:${w}%"></i>`;
  const bars = (...ws) => `<div class="bars">${ws.map((w) => b(w)).join('')}</div>`;
  const btn = (t, k = '', i) => `<span class="btn ${k}">${i ? ic(i) : ''}${t}</span>`;
  const chip = (t, k = '') => `<span class="chip ${k}">${t}</span>`;
  const pin = (n) => `<b class="pin">${n}</b>`;
  const av = (t, c = 'c1', s = '') => `<span class="av ${c} ${s}">${t}</span>`;
  const tg = (on) => `<span class="tg ${on ? 'on' : ''}"><i></i></span>`;
  const sel = (t) => `<span class="sel">${t}</span>`;
  const tabs = (arr, on = 0) => `<div class="tabs">${arr.map((t, i) => `<span class="tab ${i === on ? 'on' : ''}">${t}</span>`).join('')}</div>`;
  const pillt = (arr, on = 0) => `<span class="pillt">${arr.map((t, i) => `<span class="${i === on ? 'on' : ''}">${t}</span>`).join('')}</span>`;
  const kpi = (l, v, d, neg, sp) => `<div class="kpi"><span class="mut xs">${l}</span><div class="row sb"><span class="v">${v}</span>${sp ? spark(sp, neg) : ''}</div>${d ? `<span class="d ${neg ? 'n' : ''}">${d}</span>` : ''}</div>`;
  const lbl = (t) => `<div class="lbl">${t}</div>`;
  const ST = {
    run: ['Running', 'run'], ok: ['Completed', 'ok'], wait: ['Needs approval', 'wait'], fail: ['Failed', 'fail'],
    idle: ['Idle', 'idle'], queue: ['Queued', 'idle'], paused: ['Paused', 'idle'], active: ['Active', 'ok'],
  };
  const status = (s) => chip(ST[s][0], ST[s][1]);
  const perm = (p) => ({ r: chip('Read-only', 'perm-r plain'), a: chip('Assisted', 'perm-a plain'), x: chip('Autonomous', 'perm-x plain') })[p];
  const spark = (pts, neg) => {
    const w = 64, h = 20, mx = Math.max(...pts), mn = Math.min(...pts);
    const d = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - 2 - ((v - mn) / (mx - mn || 1)) * (h - 4)}`).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${d}" style="fill:none;stroke:${neg ? 'var(--bad)' : 'var(--w-acc)'};stroke-width:1.6"/></svg>`;
  };
  const ring = (pct, label, c = 'var(--ok)', c2 = 'var(--bad)') =>
    `<div class="ring" style="background:radial-gradient(closest-side,var(--w-panel) 74%,transparent 75%),conic-gradient(${c} 0 ${pct}%,${c2} 0)">${label}</div>`;

  /* ---------------- sample data ---------------- */
  const AGENTS = [
    { n: 'Dev Assistant', r: 'Full-stack developer', ws: 'E-commerce', s: 'run', p: 'a', runs: '1.2k', ok: '97%', ap: '41', t: '2m 10s', c: 'c1', l: 'D', tags: ['React', 'Node'], step: 'Editing Checkout.tsx · 4/7' },
    { n: 'Code Reviewer', r: 'Reviews PRs & diffs', ws: 'E-commerce', s: 'wait', p: 'r', runs: '318', ok: '99%', ap: '0', t: '1m 02s', c: 'c2', l: 'R', tags: ['Review'], step: 'Wants to run npm test' },
    { n: 'Tester', r: 'Writes & runs tests', ws: 'SaaS', s: 'ok', p: 'a', runs: '624', ok: '94%', ap: '88', t: '3m 40s', c: 'c3', l: 'T', tags: ['Vitest', 'Playwright'], step: 'Added 12 tests · 5m ago' },
    { n: 'Research Agent', r: 'Market & competitor research', ws: 'Marketing', s: 'idle', p: 'r', runs: '156', ok: '98%', ap: '2', t: '4m 05s', c: 'c4', l: 'R', tags: ['Web', 'Reports'], step: 'Last run yesterday' },
    { n: 'SEO Agent', r: 'Audits sites, writes meta', ws: 'Company site', s: 'queue', p: 'a', runs: '92', ok: '91%', ap: '17', t: '2m 51s', c: 'c5', l: 'S', tags: ['SEO'], step: 'Scheduled 09:00' },
    { n: 'File Organizer', r: 'Sorts & renames documents', ws: 'Personal', s: 'fail', p: 'x', runs: '45', ok: '88%', ap: '5', t: '0m 48s', c: 'c6', l: 'F', tags: ['Files'], step: 'Permission denied: ~/Downloads' },
  ];
  const light = (S) => S.d('ui_theme') === 'light';
  const runtimeLabel = (S) => {
    const m = S.d('claude_mode');
    if (m === 'cli_sub') return 'Claude Code · signed in · healthy';
    if (m === 'plugin') return 'Orqivo plugin · connected';
    return 'Claude · API key · healthy';
  };

  /* ---------------- frame + shell ---------------- */
  function frame(S, inner, o = {}) {
    return `<div class="wf ${light(S) ? 'light' : ''} ${o.future ? 'future' : ''}">
      <div class="chrome"><span class="dots"><i></i><i></i><i></i></span>${o.web ? `<span class="url">${o.url}</span>` : `<span class="ttl">${o.title || 'Orqivo'}</span>`}<span style="width:46px"></span></div>
      ${inner}</div>`;
  }
  const NAV = [
    ['Work', [['home', 'Home', 'home'], ['agents', 'Agents', 'bot'], ['workspaces', 'Workspaces', 'folder'], ['tasks', 'Tasks', 'list']]],
    ['Automate', [['workflows', 'Workflows', 'flow'], ['approvals', 'Approvals', 'shield', 3]]],
    ['Configure', [['integrations', 'Integrations', 'plug'], ['memory', 'Memory', 'brain'], ['marketplace', 'Marketplace', 'store']]],
    ['Insights', [['monitoring', 'Monitoring', 'chart']]],
  ];
  function shell(S, active, body, o = {}) {
    let nav = S.d('ui_nav');
    if (o.collapse && nav === 'sidebar') nav = 'rail'; // editors auto-collapse the sidebar for canvas space
    const Pn = (n) => (o.pins ? pin(n) : '');
    const flat = NAV.flatMap((g) => g[1]);
    let left = '', topnav = '';
    if (nav === 'rail') {
      left = `<div class="rail"><div class="logo"><span class="lgo">O</span></div>${Pn(1)}
        ${flat.map(([k, t, i, c]) => `<div class="nav ${k === active ? 'on' : ''}" title="${t}">${ic(i, 'lg2')}${c ? `<span class="cnt">${c}</span>` : ''}</div>`).join('')}
        <div class="sp"></div>${Pn(6)}<div class="nav ${active === 'settings' ? 'on' : ''}">${ic('gear', 'lg2')}</div>${av('A', 'c4', 'sm')}</div>`;
    } else if (nav === 'top') {
      topnav = `<div class="topnav"><span class="lgo" style="margin-right:10px">O</span>${Pn(1)}
        ${flat.map(([k, t, i, c]) => `<div class="nav ${k === active ? 'on' : ''}">${t}${c ? `<span class="cnt">${c}</span>` : ''}</div>`).join('')}
        <span class="grow"></span><div class="nav ${active === 'settings' ? 'on' : ''}">${ic('gear')}</div>${Pn(6)}${chip('Free beta', 'acc plain')}</div>`;
    } else {
      left = `<div class="side"><div class="logo"><span class="lgo">O</span>Orqivo ${Pn(1)}</div>
        ${NAV.map(([g, items]) => `<div class="grp">${g}</div>` + items.map(([k, t, i, c]) => `<div class="nav ${k === active ? 'on' : ''}">${ic(i)}${t}${c ? `<span class="cnt">${c}</span>` : ''}</div>`).join('')).join('')}
        <div class="nav ${active === 'settings' ? 'on' : ''}" style="margin-top:6px">${ic('gear')}Settings</div>
        <div class="planc"><div class="row sb"><b>Free beta</b>${Pn(6)}</div><div class="mut xs">Founding member · everything unlocked</div></div></div>`;
    }
    const tbar = `<div class="tbar">
      <span class="sel">${ic('folder')} ${o.ws || 'All workspaces'}</span>${Pn(2)}
      <div class="search">${ic('search')} Search agents, tasks, files… <kbd>Ctrl K</kbd></div>${Pn(3)}
      <span class="sp"></span>
      <span class="rt"><i></i>${runtimeLabel(S)}</span>${Pn(4)}
      <span class="stopall">${ic('stop')} Stop all</span>${Pn(5)}
      <span class="btn ghost">${ic('bell')}</span>${nav !== 'rail' ? av('A', 'c4', 'sm') : ''}</div>`;
    const sbar = `<div class="sbar"><span class="g">● 2 running</span><span class="y">● 3 need approval</span><span>Active: Dev Assistant · E-commerce</span><span class="sp"></span>${Pn(7)}<span>${S.d('claude_mode') === 'cli_sub' ? 'Claude Code 2.x · signed in' : 'Claude Code 2.x · API key'}</span><span>Orqivo v0.1.0 · Free beta</span></div>`;
    const cls = 'nav-' + (nav === 'top' ? 'top' : nav === 'rail' ? 'rail' : 'sidebar');
    return frame(S, `<div class="appg ${cls} ${o.tall ? 'tall' : ''}">${left}<div class="mainc">${topnav}${tbar}<div class="body ${o.np ? 'np' : ''}">${body}</div>${sbar}</div></div>`, { title: o.title || 'Orqivo' });
  }
  const pageHead = (title, sub, actions = '', p = '') =>
    `<div class="row sb"><div class="col" style="gap:2px"><span class="h1">${title} ${p}</span>${sub ? `<span class="mut">${sub}</span>` : ''}</div><div class="row">${actions}</div></div>`;

  /* ================================================================ */
  const pages = {};

  /* ---------- App shell ---------- */
  pages.shell = (S) => shell(S, 'home', `
    ${pageHead('Page title', 'Every screen renders inside this frame', btn('Secondary') + btn('Primary action', 'pri', 'plus'))}
    <div class="g4">${[1, 2, 3, 4].map(() => `<div class="panel">${bars(40)}<div style="height:8px"></div>${b(70, 1)}</div>`).join('')}</div>
    <div class="g3" style="flex:1;min-height:0">
      <div class="panel" style="grid-column:span 2">${bars(30, 90, 80, 85, 60, 75, 40, 88, 64)}</div>
      <div class="panel dash col" style="justify-content:center;align-items:center;text-align:center"><span class="mut">Content area</span><span class="mut xs">Drawers (task detail, approvals) slide in from the right over this area</span></div>
    </div>`, { pins: true });

  /* ---------- Website ---------- */
  pages.website = (S) => frame(S, `
    <div class="row sb" style="padding:14px 40px;border-bottom:1px solid var(--w-line)"><div class="row"><span class="lgo">O</span><b style="font-size:14px">Orqivo</b></div>
      <div class="row mut" style="gap:20px"><span>Features</span><span>Templates</span><span>Security</span><span>Pricing</span><span>Docs</span></div>
      <div class="row">${btn('Sign in', 'ghost')}${btn('Download', 'pri', 'download')}</div></div>
    <div class="section-web" style="display:grid;grid-template-columns:1.05fr 1fr;gap:34px;align-items:center">
      <div class="col" style="gap:12px">
        <div class="row">${pin(1)}${chip('Free during beta', 'acc plain')}</div>
        <div style="font-size:32px;font-weight:800;line-height:1.08;letter-spacing:-.02em">Your agents.<br>Your Claude.<br>One control center.</div>
        <div class="mut" style="font-size:13px;max-width:400px">Create AI agents that work on your real projects, powered by your own Claude account. Orqivo handles workspaces, permissions, workflows and monitoring.</div>
        <div class="row">${btn('Download for Windows', 'pri lg', 'download')}${btn('macOS', 'lg')}</div>
        <span class="mut xs">Bring your own Claude · Local-first · No credit card</span>
      </div>
      <div class="shot-ph" style="height:240px;display:grid;grid-template-columns:60px minmax(0,1fr);gap:0">
        <div style="border-right:1px solid var(--w-line);padding:10px 8px" class="col">${[1, 2, 3, 4, 5, 6].map(() => b(80)).join('')}</div>
        <div class="col" style="padding:12px">
          <div class="g3">${[1, 2, 3].map(() => `<div class="panel" style="padding:8px">${b(50)}<div style="height:6px"></div>${b(80, 1)}</div>`).join('')}</div>
          <div class="panel" style="flex:1">${[['D', 'c1', 'run'], ['R', 'c2', 'wait'], ['T', 'c3', 'ok']].map(([l, c, s]) => `<div class="row" style="margin-bottom:8px">${av(l, c, 'sm')}${b(40)}<span class="grow"></span>${status(s)}</div>`).join('')}</div>
        </div>
      </div>
    </div>
    <div class="section-web"><div class="row" style="margin-bottom:12px">${pin(2)}<b class="h2">How it works</b></div>
      <div class="g3">${[['download', '1 · Install Orqivo', 'Windows & macOS desktop app.'], ['key', '2 · Connect your Claude', 'Use your own Anthropic API key or your own Claude Code sign-in. We never see your credentials.'], ['bot', '3 · Create agents', 'Pick a template or build your own. Give it a folder and a permission level.']]
        .map(([i, t, d]) => `<div class="panel col" style="gap:6px">${ic(i, 'lg2')}<b>${t}</b><span class="mut xs">${d}</span></div>`).join('')}</div></div>
    <div class="section-web"><div class="row" style="margin-bottom:12px">${pin(3)}<b class="h2">Three products in one app</b></div>
      <div class="g3">${[['chart', 'Agent Control Center', 'See every agent, task, file change and approval in one place.'], ['flow', 'Automation Builder', 'Chain agents, approvals and tools into workflows that run on schedule.'], ['store', 'Agent Marketplace', 'Install ready-made teams: Full-Stack Dev Team, Content Agency, Research Desk.']]
        .map(([i, t, d]) => `<div class="panel col" style="gap:6px"><div class="shot-ph" style="height:70px"></div>${ic(i)}<b>${t}</b><span class="mut xs">${d}</span></div>`).join('')}</div></div>
    <div class="section-web" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;border-bottom:0">
      <div class="panel col" style="gap:8px"><div class="row">${pin(4)}${ic('lock')}<b class="h2">Your code never touches our servers</b></div>
        ${['Agents run on your computer', 'Claude traffic goes straight from your machine to Anthropic', 'Credentials stay in your OS keychain', 'Every action logged, risky ones need your approval'].map((t) => `<div class="check d"><i></i><span>${t}</span></div>`).join('')}</div>
      <div class="col"><div class="row">${pin(5)}<b class="h2">Pricing</b></div>
        <div class="g2"><div class="panel col" style="gap:6px;border-color:var(--w-acc)"><b>Free beta</b><span style="font-size:22px;font-weight:800">$0</span><span class="mut xs">Everything unlocked during beta. Founding members keep a discount forever.</span>${btn('Download', 'pri')}</div>
        <div class="panel dash col" style="gap:6px"><b>Pro</b><span style="font-size:22px;font-weight:800" class="mut">Later</span><span class="mut xs">Cloud sync, cloud runners, team sharing, premium templates.</span>${btn('Join waitlist')}</div></div></div>
    </div>`, { web: true, url: 'https://orqivo.app' });

  /* ---------- Onboarding ---------- */
  function connectCards(S) {
    const m = S.d('claude_mode');
    const keyCard = (on, rec) => `<div class="opt-card ${on ? 'on' : ''}"><div class="row">${ic('key', 'lg2')}<b>Use my Anthropic API key</b>${rec ? chip('Recommended', 'acc plain') : ''}</div>
      <span class="mut xs">Billed to your Anthropic Console account. Stored in your OS keychain, passed only to agent processes on this computer. Works for scheduled workflows.</span>
      <div class="row"><div class="inp grow">${ic('lock')} sk-ant-••••••••••••••••</div>${btn('Verify', 'pri sm')}</div></div>`;
    const cliCard = (on, note) => `<div class="opt-card ${on ? 'on' : ''}"><div class="row">${ic('term', 'lg2')}<b>Use my Claude Code sign-in</b>${note ? chip(note, 'wait plain') : ''}</div>
      <span class="mut xs">Orqivo drives the official Claude Code you installed and signed into yourself (Pro/Max). Orqivo never sees or stores the login.</span>
      <div class="row">${btn('Open Claude Code login', 'sm', 'term')}<span class="mut xs">Runs <span class="mono">claude</span> in a terminal window</span></div></div>`;
    if (m === 'cli_sub') return `<div class="g2">${cliCard(true)}${keyCard(false)}</div>`;
    if (m === 'key_only') return `<div class="g2">${keyCard(true, true)}<div class="opt-card" style="border-style:dashed"><div class="row">${ic('globe', 'lg2')}<b>Cloud provider</b>${chip('Later', 'plain')}</div><span class="mut xs">Amazon Bedrock · Google Vertex AI · Microsoft Foundry, for business users.</span></div></div>`;
    if (m === 'plugin') return `<div class="g2"><div class="opt-card on"><div class="row">${ic('plug', 'lg2')}<b>Install the Orqivo plugin into Claude Code</b></div><span class="mut xs">Adds Orqivo tools & skills inside Claude Code. No separate login.</span>${btn('Install plugin', 'pri sm')}</div></div>`;
    return `<div class="g2">${keyCard(true, true)}${cliCard(false, 'Optional · after legal OK')}</div>`;
  }
  pages.onboarding = (S) => {
    const v = S.d('ui_onboarding');
    if (v === 'checklist') {
      return shell(S, 'home', `
        <div class="panel" style="border-color:var(--w-acc)"><div class="ph"><div class="row">${pin(1)}<b class="h2">Get started with Orqivo</b>${chip('3 of 6 done', 'acc plain')}</div>${btn('Hide', 'ghost sm')}</div>
          <div class="hbar" style="margin-bottom:10px"><i style="width:50%"></i></div>
          <div class="g3">${[['d', 'Create your account'], ['d', 'System check: Claude Code found'], ['r', 'Connect your Claude'], ['', 'Add a workspace folder'], ['', 'Install your first agent'], ['', 'Run your first task']]
            .map(([s, t], i) => `<div class="panel" style="padding:8px 10px;background:var(--w-panel-2)"><div class="check ${s}"><i></i><span>${t}</span></div>${i === 2 ? `<div class="row" style="margin-top:6px">${pin(2)}${btn('Connect', 'pri sm', 'key')}${btn('How it works', 'ghost sm')}</div>` : ''}</div>`).join('')}</div></div>
        <div class="row">${pin(3)}<span class="mut">The rest of Home stays usable while setup is incomplete (empty states guide each step).</span></div>
        <div class="g4" style="opacity:.55">${kpi('Running', '0')}${kpi('Needs approval', '0')}${kpi('Completed today', '0')}${kpi('Failed', '0')}</div>
        <div class="panel dash col" style="flex:1;align-items:center;justify-content:center;opacity:.8">${ic('bot', 'lg2')}<b>No agents yet</b><span class="mut xs">Install a template team or create your first agent</span><div class="row">${pin(4)}${btn('Browse templates', 'pri', 'store')}${btn('Create agent', '', 'plus')}</div></div>
        <div class="row">${pin(5)}<span class="mut xs">Checklist hides automatically after the first successful task.</span></div>`);
    }
    if (v === 'template') {
      return frame(S, `<div style="display:grid;grid-template-columns:minmax(0,1fr) 300px;height:660px">
        <div class="col" style="padding:28px 34px;gap:14px">
          <div class="mut xs mono">STEP 3 OF 4 · ${pin(1)}</div>
          <div class="h1">What should your agents help with?</div>
          <div class="mut">Pick one. We’ll install a ready-made team you can change later.</div>
          <div class="g3">${[['term', 'Build software', 'Dev, reviewer, tester, docs', true], ['note', 'Write & market content', 'Research, writer, SEO, editor'], ['search', 'Research topics', 'Researcher + summarizer'], ['chart', 'Run my business', 'Assistant, reports, inbox'], ['folder', 'Organize files', 'File organizer + archivist'], ['user', 'Personal assistant', 'Everyday tasks & notes']]
            .map(([i, t, d, on]) => `<div class="opt-card ${on ? 'on' : ''}" style="padding:16px">${ic(i, 'lg2')}<b class="h2">${t}</b><span class="mut xs">${d}</span></div>`).join('')}</div>
          <div class="row">${pin(2)}<span class="mut xs">Before this step: account and Connect Claude. After it: choose folder and review permissions.</span></div>
        </div>
        <div style="background:var(--w-panel);border-left:1px solid var(--w-line);padding:20px 16px" class="col">
          <div class="row">${pin(3)}<b class="h2">Full-Stack Dev Team</b></div>
          <span class="mut xs">4 agents · 2 workflows · needs GitHub + Terminal</span>
          ${[['D', 'c1', 'Dev Assistant', 'a'], ['R', 'c2', 'Code Reviewer', 'r'], ['T', 'c3', 'Tester', 'a'], ['W', 'c4', 'Docs Writer', 'r']].map(([l, c, n, p]) => `<div class="row">${av(l, c, 'sm')}<span class="grow">${n}</span>${perm(p)}</div>`).join('')}
          <div class="divider"></div>${lbl('Workspace folder')}<div class="inp">${ic('folder')} C:\\projects\\furniture-shop</div>
          <div class="row">${pin(4)}<span class="mut xs">Permissions shown before install; nothing is granted silently.</span></div>
          <div style="flex:1"></div>${pin(5)}${btn('Install team & continue', 'pri lg')}
        </div></div>`, { title: 'Welcome to Orqivo' });
    }
    const steps = [['d', 'Account'], ['d', 'System check'], ['on', 'Connect Claude'], ['', 'Workspace'], ['', 'First agent'], ['', 'Permissions'], ['', 'Start working']];
    return frame(S, `<div style="display:grid;grid-template-columns:220px minmax(0,1fr);height:700px">
      <div style="background:var(--w-panel);border-right:1px solid var(--w-line);padding:18px 10px" class="col">
        <div class="row" style="padding:0 6px 10px"><span class="lgo">O</span><b>Set up Orqivo</b>${pin(1)}</div>
        ${steps.map(([s, t], i) => `<div class="step ${s}"><span class="n">${s === 'd' ? '✓' : i + 1}</span>${t}</div>`).join('')}
        <div style="flex:1"></div><span class="mut xs" style="padding:0 8px">Everything here can be changed later in Settings.</span>
      </div>
      <div class="col" style="padding:24px 32px;gap:14px;overflow:hidden">
        <div class="mut xs mono">STEP 3 OF 7</div>
        <div class="h1">Connect your Claude ${pin(2)}</div>
        <div class="mut" style="max-width:640px">Orqivo runs your agents on <b>your own</b> Claude account. Anthropic bills you directly. Orqivo never proxies, stores or pays for model usage.</div>
        ${connectCards(S)}
        <div class="panel"><div class="ph"><div class="row">${pin(3)}${pin(4)}<b class="h3">Checks</b></div>${btn('Re-run', 'ghost sm', 'refresh')}</div>
          <div class="check d"><i></i><span>Claude Code found · v2.x · <span class="mono">claude --version</span></span></div>
          <div class="check d"><i></i><span>Connection verified · <span class="mono">claude auth status</span> exit 0</span></div>
          <div class="check r"><i></i><span>Running a 1-turn test prompt in a temporary folder…</span></div>
          <div class="check"><i></i><span>Ready</span></div></div>
        <div class="row">${pin(5)}<b class="h3">Next steps preview</b></div>
        <div class="g4">
          <div class="panel col" style="gap:5px"><b class="xs">4 · Workspace</b><div class="tree"><div class="tr">${ic('folder')}furniture-shop</div><div class="tr" style="padding-left:16px">${ic('folder')}frontend</div><div class="tr" style="padding-left:16px">${ic('folder')}backend</div></div></div>
          <div class="panel col" style="gap:5px"><b class="xs">5 · First agent</b><div class="g3" style="gap:4px">${['c1', 'c2', 'c3'].map((c) => `<div class="panel" style="padding:6px;text-align:center">${av('', c, 'sm')}</div>`).join('')}</div>${b(70)}</div>
          <div class="panel col" style="gap:5px"><b class="xs">6 · Permissions</b>${pillt(['Read-only', 'Assisted', 'Auto'], 0)}${b(80)}${b(60)}</div>
          <div class="panel col" style="gap:5px"><b class="xs">7 · First task</b><div class="inp">Explain my project structure…</div>${btn('Run', 'pri sm', 'play')}</div>
        </div>
        <div style="flex:1"></div>
        <div class="row sb">${btn('Back', 'ghost')}${btn('Continue', 'pri lg')}</div>
      </div></div>`, { title: 'Welcome to Orqivo' });
  };

  /* ---------- Home ---------- */
  const composer = (p) => `<div class="panel" style="padding:10px"><div class="row">${p ? pin(p) : ''}<div class="inp grow" style="height:36px;font-size:12.5px">${ic('spark')} Ask an agent… e.g. “Analyze my furniture e-commerce project and list the 5 most important improvements”</div></div>
    <div class="row" style="margin-top:8px">${sel(av('D', 'c1', 'sm') + ' Dev Assistant')}${sel(ic('folder') + ' E-commerce')}${btn('', 'ghost sm', 'clip')}<span class="grow"></span><span class="mut xs">Enter to run</span>${btn('Run', 'pri', 'play')}</div></div>`;
  const activeTable = (n = 5) => `<table class="wt"><tr><th>Agent · workspace</th><th>Status</th><th>Now</th><th></th></tr>
    ${AGENTS.slice(0, n).map((a) => `<tr><td><div class="row">${av(a.l, a.c, 'sm')}<div class="col" style="gap:0"><b class="xs">${a.n}</b><span class="mut" style="font-size:10px">${a.ws}</span></div></div></td><td>${status(a.s)}</td><td class="mut xs">${a.step}</td><td>${a.s === 'run' ? btn('Stop', 'sm danger') : btn('Open', 'sm ghost')}</td></tr>`).join('')}</table>`;
  const approvalsMini = (n = 3) => [['Dev Assistant', 'Edit 2 files in /src', 'c1', 'D'], ['Code Reviewer', 'Run: npm test', 'c2', 'R'], ['SEO Agent', 'Post to Slack #marketing', 'c5', 'S']].slice(0, n)
    .map(([n, t, c, l]) => `<div class="approve" style="padding:8px 10px"><div class="row">${av(l, c, 'sm')}<div class="grow col" style="gap:0"><b class="xs">${t}</b><span class="mut xs">${n} · 2m ago</span></div>${btn('Review', 'sm')}</div></div>`).join('');
  const areaChart = (h = 130) => {
    const w = 600, a = [20, 28, 26, 35, 40, 38, 52, 49, 60, 66, 63, 75, 80, 78], c = [3, 2, 4, 3, 2, 5, 3, 2, 3, 2, 4, 2, 1, 2];
    const pts = (arr, mx) => arr.map((v, i) => `${(i / (arr.length - 1)) * w},${h - (v / mx) * (h - 10)}`).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px;display:block">
      <polygon points="0,${h} ${pts(a, 90)} ${w},${h}" style="fill:color-mix(in oklab,var(--w-acc) 18%,transparent)"/>
      <polyline points="${pts(a, 90)}" vector-effect="non-scaling-stroke" style="fill:none;stroke:var(--w-acc);stroke-width:2"/>
      <polyline points="${pts(c, 30)}" vector-effect="non-scaling-stroke" style="fill:none;stroke:var(--bad);stroke-width:1.5;stroke-dasharray:4 3"/></svg>`;
  };
  pages.home = (S) => {
    const v = S.d('ui_home');
    if (v === 'analytics') {
      return shell(S, 'home', `
        ${pageHead('Overview', 'Last 7 days · all workspaces', sel(ic('clock') + ' Last 7 days') + btn('New task', 'pri', 'plus'))}
        <div class="g4">${pin(2)}${kpi('Tasks completed', '247', '↑ 18% vs last week', 0, [3, 4, 4, 6, 5, 7, 8])}${kpi('Success rate', '96%', '↑ 3.4%', 0, [90, 92, 91, 94, 95, 96, 96])}${kpi('Needs approval', '3', 'oldest 12m', 1, [1, 2, 1, 3, 2, 4, 3])}${kpi('Time saved (est.)', '18h', '↑ 4h', 0, [1, 2, 3, 3, 4, 5, 6])}</div>
        <div class="g3" style="flex:1;min-height:0"><div class="panel col" style="grid-column:span 2"><div class="ph"><b class="h3">Agent activity</b><span class="mut xs">— completed · - - failed</span></div>${areaChart(170)}</div>
          <div class="panel col"><div class="ph"><b class="h3">Needs you</b>${pin(4)}</div>${approvalsMini()}</div></div>
        <div class="g2"><div class="panel">${pin(3)} <b class="h3">Active agents</b>${activeTable().replace('<table', '<table style="margin-top:6px"')}</div>${composer(1)}</div>`);
    }
    if (v === 'launcher') {
      return shell(S, 'home', `
        <div class="col" style="align-items:center;text-align:center;gap:10px;padding-top:26px">
          <div class="h1" style="font-size:22px">What should your agents do?</div><span class="mut">Pick an agent and describe the task. It works on your files, inside the permissions you set.</span>
          <div style="width:640px;text-align:left">${composer(1)}</div>
          <div class="row" style="flex-wrap:wrap;justify-content:center">${pin(2)}${['Review my last commit', 'Write tests for cart', 'Weekly SEO audit', 'Summarize competitor news', 'Organize Downloads'].map((t) => chip(t, 'plain')).join('')}</div>
        </div>
        <div class="g3" style="margin-top:8px"><div class="panel">${pin(3)} <b class="h3">Running now</b>${AGENTS.slice(0, 2).map((a) => `<div class="row" style="margin-top:8px">${av(a.l, a.c, 'sm')}<span class="grow">${a.n}</span>${status(a.s)}</div>`).join('')}</div>
          <div class="panel">${pin(4)} <b class="h3">Needs you (3)</b><div class="col" style="margin-top:8px">${approvalsMini()}</div></div>
          <div class="panel">${pin(5)} <b class="h3">Recent sessions</b>${['Analyze e-commerce project', 'Fix flaky cart test', 'Competitor pricing table', 'Blog: AI agents 101'].map((t) => `<div class="row" style="margin-top:8px">${ic('spark')}<span class="grow">${t}</span><span class="mut xs">2h</span></div>`).join('')}</div></div>`);
    }
    return shell(S, 'home', `
      ${pageHead('Good evening', '2 agents running · 3 need your approval', btn('New agent', '', 'plus') + btn('New workflow', '', 'flow'))}
      ${composer(1)}
      <div class="g4">${pin(2)}${kpi('Running', '2', 'Dev Assistant, Tester')}${kpi('Needs approval', '3', 'oldest 12 min', 1)}${kpi('Completed today', '14', '↑ 5 vs yesterday')}${kpi('Failed', '1', 'File Organizer', 1)}</div>
      <div style="display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:10px;flex:1;min-height:0">
        <div class="panel col"><div class="ph"><div class="row">${pin(3)}<b class="h3">Active agents</b></div>${btn('All agents', 'ghost sm')}</div>${activeTable()}</div>
        <div class="col">
          <div class="panel col stream"><div class="ph"><div class="row">${pin(4)}<b class="h3">Needs you</b></div>${btn('All 3', 'ghost sm')}</div>${approvalsMini(2)}</div>
          <div class="panel col stream"><div class="row">${pin(5)}<b class="h3">Up next</b></div>
            ${[['clock', 'Weekly SEO audit', 'Today 09:00'], ['clock', 'Blog post pipeline', 'Mon 09:00']].map(([i, t, m]) => `<div class="row">${ic(i)}<span class="grow">${t}</span><span class="mut xs">${m}</span></div>`).join('')}</div>
        </div></div>`);
  };

  /* ---------- Agents ---------- */
  const agentCard = (a) => `<div class="panel col" style="gap:8px">
    <div class="row top">${av(a.l, a.c, 'lg')}<div class="grow col" style="gap:1px"><b class="h3">${a.n}</b><span class="mut xs">${a.r}</span></div>${status(a.s)}</div>
    <div class="row" style="gap:5px">${chip(a.ws, 'plain')}${perm(a.p)}</div>
    <div class="g4" style="gap:5px">${[['Runs', a.runs], ['Success', a.ok], ['Approvals', a.ap], ['Avg', a.t]].map(([k, v]) => `<div style="background:var(--w-panel-2);border-radius:7px;padding:4px 7px"><div class="mut" style="font-size:9.5px">${k}</div><b class="xs">${v}</b></div>`).join('')}</div>
    <div class="row" style="gap:4px">${a.tags.map((t) => chip(t, 'plain')).join('')}</div>
    <div class="divider"></div><div class="row">${btn('Chat', 'sm', 'spark')}${btn('Edit', 'sm ghost')}<span class="grow"></span>${btn('', 'sm ghost', 'dots')}</div></div>`;
  const teamsPanel = () => `<div class="panel col" style="gap:2px;padding:10px 8px"><div class="row sb" style="padding:0 6px 6px"><b class="h3">Teams ${pin(1)}</b>${ic('plus')}</div>
    ${[['All agents', 12, 1], ['Development', 4], ['Marketing', 3], ['Research', 2], ['Personal', 3]].map(([t, n, on]) => `<div class="nav ${on ? 'on' : ''}">${ic('folder')}${t}<span class="grow"></span><span class="mut xs">${n}</span></div>`).join('')}
    <div class="divider" style="margin:8px 0"></div><div class="nav">${ic('users')}Install a team…</div></div>`;
  const agentsToolbar = () => `<div class="row"><div class="inp grow">${ic('search')} Filter agents by name or tag…</div>${pin(2)}${sel('Workspace: All')}${sel('Status: All')}${sel('Permission: All')}${btn('New agent', 'pri', 'plus')}</div>`;
  pages.agents = (S) => {
    const v = S.d('ui_agents');
    if (v === 'table') {
      return shell(S, 'agents', `${agentsToolbar()}
        <div style="display:grid;grid-template-columns:180px minmax(0,1fr);gap:10px;flex:1;min-height:0">${teamsPanel()}
        <div class="panel p0">${pin(3)}<table class="wt"><tr><th>Agent</th><th>Team</th><th>Workspace</th><th>Permission</th><th>Status</th><th>Runs</th><th>Success</th><th>Last run</th><th></th></tr>
          ${AGENTS.concat(AGENTS.slice(0, 4).map((a) => ({ ...a, n: a.n + ' 2', s: 'idle' }))).map((a, i) => `<tr class="${i === 0 ? 'cur' : ''}"><td><div class="row">${av(a.l, a.c, 'sm')}<b>${a.n}</b></div></td><td class="mut">${i % 3 === 0 ? 'Development' : i % 3 === 1 ? 'Marketing' : 'Research'}</td><td>${a.ws}</td><td>${perm(a.p)}</td><td>${status(a.s)}</td><td>${a.runs}</td><td>${a.ok}</td><td class="mut">${i + 2}m ago</td><td>${pin(4).repeat(i === 0 ? 1 : 0)}${btn('', 'sm ghost', 'dots')}</td></tr>`).join('')}</table></div></div>`);
    }
    if (v === 'kanban') {
      const col = (t, s, list) => `<div class="kcol"><div class="row sb"><b class="h3">${t}</b><span class="mut xs">${list.length}</span></div>${list.map((a) => `<div class="panel col" style="gap:6px;padding:9px"><div class="row">${av(a.l, a.c, 'sm')}<b class="xs grow">${a.n}</b>${perm(a.p)}</div><span class="mut xs">${a.step}</span><div class="row">${chip(a.ws, 'plain')}<span class="grow"></span>${btn('', 'sm ghost', 'dots')}</div></div>`).join('')}</div>`;
      return shell(S, 'agents', `${agentsToolbar()}<div class="row">${pin(1)}<span class="mut xs">Columns = live status. Drag a card to Paused to pause its schedules.</span>${pin(3)}${pin(4)}</div>
        <div class="g4" style="flex:1;min-height:0">${col('Idle', 'idle', [AGENTS[3], AGENTS[5]])}${col('Running', 'run', [AGENTS[0], AGENTS[2]])}${col('Needs approval', 'wait', [AGENTS[1]])}${col('Queued / scheduled', 'queue', [AGENTS[4]])}</div>`);
    }
    return shell(S, 'agents', `${agentsToolbar()}
      <div style="display:grid;grid-template-columns:180px minmax(0,1fr);gap:10px;flex:1;min-height:0">${teamsPanel()}
      <div class="g3" style="align-content:start">${AGENTS.map((a, i) => (i === 0 ? agentCard(a).replace('<b class="h3">', `${pin(3)}<b class="h3">`).replace('Chat</span>', `Chat</span>${pin(4)}`) : agentCard(a))).join('')}</div></div>`);
  };

  /* ---------- Agent builder ---------- */
  const accessTree = () => `<div class="tree">
    ${[[0, 'furniture-shop', 'Read'], [1, 'frontend', 'Write'], [2, 'src', 'Write'], [2, 'public', 'Read'], [1, 'backend', 'Read'], [1, '.env', 'None · protected'], [1, 'docs', 'Write']]
      .map(([d, n, a]) => `<div class="tr"><span style="width:${d * 14}px"></span>${ic(n.startsWith('.') ? 'lock' : 'folder')}<span>${n}</span><span class="sp"></span>${a.startsWith('None') ? chip(a, 'fail plain') : pillt(['None', 'Read', 'Write'], a === 'Read' ? 1 : 2)}</div>`).join('')}</div>`;
  const testPanel = () => `<div class="panel col" style="height:100%"><div class="ph"><div class="row">${pin(5)}<b class="h3">Test this agent</b></div>${chip('read-only sandbox', 'perm-r plain')}</div>
    <div class="msg-u">Explain how authentication works in this project</div>
    <div class="tool">${ic('file')}<b>Read</b> backend/auth/*.ts · 6 files<span class="ok">✓</span></div>
    <div class="col" style="gap:5px">${bars(92, 85, 70, 88, 40)}</div><div style="flex:1"></div>
    <div class="inp">${ic('spark')} Try a prompt…</div></div>`;
  pages.builder = (S) => {
    const v = S.d('ui_builder');
    const dp = S.d('default_perm');
    const lvl = dp === 'assisted' ? 1 : 0;
    const head = `<div class="row sb"><div class="row">${av('D', 'c1', 'lg')}<div class="col" style="gap:0"><span class="h1">Dev Assistant</span><span class="mut xs">Full-stack developer · from template “Full-Stack Dev Team”</span></div></div><div class="row">${btn('Discard', 'ghost')}${btn('Test', '', 'play')}${btn('Save agent', 'pri')}</div></div>`;
    const permBlock = `<div class="panel col"><div class="row">${pin(3)}<b class="h3">Permission level</b></div>
        <div class="g3">${[['Read-only', 'Read & search files. No edits, no commands.'], ['Assisted', 'Edits & commands allowed, each one needs your approval.'], ['Autonomous', 'Allowlisted actions run without asking. Hard limits still apply.']]
          .map(([t, d], i) => `<div class="opt-card ${i === lvl ? 'on' : ''}" style="padding:9px"><b class="xs">${t}</b><span class="mut xs">${d}</span></div>`).join('')}</div>
        <div class="row">${pin(4)}<b class="h3">Always ask before</b></div>
        ${[['Deleting files', 1], ['Running terminal commands (not in allowlist)', 1], ['Sending anything outside (email, Slack, web forms)', 1], ['Writing outside allowed folders', 1]].map(([t, on]) => `<div class="row sb"><span>${t}</span>${tg(on)}</div>`).join('')}
        ${lbl('Command allowlist')}<div class="row" style="flex-wrap:wrap;gap:4px">${['git status', 'git diff', 'npm test', 'npm run lint', 'ls'].map((c) => chip(c, 'plain')).join('')}${btn('Add', 'sm ghost', 'plus')}</div></div>`;
    if (v === 'wizard') {
      return shell(S, 'agents', `${head}
        <div class="row" style="gap:4px">${pin(1)}${['Template', 'Identity', 'Instructions', 'Workspace & access', 'Tools', 'Permissions', 'Review'].map((t, i) => `<div class="step ${i < 3 ? 'd' : i === 3 ? 'on' : ''}" style="padding:4px 8px"><span class="n">${i < 3 ? '✓' : i + 1}</span>${t}</div>`).join('<span class="mut">›</span>')}</div>
        <div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:10px;flex:1;min-height:0">
          <div class="panel col"><div class="row">${pin(2)}<b class="h2">Which folders can Dev Assistant use?</b></div><span class="mut">Workspace: E-commerce · C:\\projects\\furniture-shop</span>${accessTree()}
            <div style="flex:1"></div><div class="row sb">${btn('Back', 'ghost')}${btn('Next: Tools', 'pri')}</div></div>
          <div class="col">${permBlock.replace(pin(3), '').replace(pin(4), '')}<div class="row">${pin(3)}${pin(4)}${pin(5)}<span class="mut xs">Permissions & test come in later steps</span></div></div>
        </div>`);
    }
    return shell(S, 'agents', `${head}
      <div class="row">${pin(1)}${tabs(['Profile', 'Instructions', 'Workspace & access', 'Tools', 'Permissions', 'Memory', 'Triggers'], 2)}</div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 280px;gap:10px;flex:1;min-height:0">
        <div class="panel col"><div class="row">${pin(2)}<b class="h3">Folder access</b></div>${lbl('Workspace')}${sel(ic('folder') + ' E-commerce · C:\\projects\\furniture-shop')}${accessTree()}</div>
        ${permBlock}
        ${testPanel()}
      </div>`);
  };

  /* ---------- Agent session ---------- */
  const chatStream = () => `
    <div class="msg-u">Analyze my furniture e-commerce project and identify the five most important improvements.</div>
    <div class="row">${av('D', 'c1', 'sm')}<b>Dev Assistant</b><span class="mut xs">· working 2m</span></div>
    <div class="panel" style="padding:9px 11px"><div class="row" style="margin-bottom:4px">${pin(3)}<b class="h3">Plan</b></div>
      <div class="check d"><i></i><span>Map project structure</span></div><div class="check d"><i></i><span>Read checkout & cart flow</span></div>
      <div class="check r"><i></i><span>Write improvement report</span></div><div class="check"><i></i><span>Propose fixes for the top 2</span></div></div>
    <div class="col" style="gap:5px">${pin(4)}
      <div class="tool">${ic('file')}<b>Read</b> src/** · 214 files<span class="ok">✓</span></div>
      <div class="tool">${ic('search')}<b>Grep</b> "useCart" · 31 matches<span class="ok">✓</span></div>
      <div class="tool">${ic('term')}<b>Bash</b> npm run lint · allowlisted<span class="ok">✓</span></div></div>
    <div class="approve"><div class="row sb" style="margin-bottom:6px"><div class="row">${pin(5)}${ic('alert')}<b>Edit 2 files</b><span class="mut xs">src/checkout/Checkout.tsx · src/lib/price.ts</span></div>${chip('Assisted policy', 'wait plain')}</div>
      <div class="code"><span class="r">-  const total = items.reduce((s, i) =&gt; s + i.price, 0)</span><span class="a">+  const total = sumLineItems(items, { taxes, discount })</span>   if (!total) return &lt;EmptyCart /&gt;</div>
      <div class="row" style="margin-top:8px">${btn('Approve', 'ok sm', 'check')}${btn('Deny', 'sm danger', 'x')}${btn('Always allow in /src', 'sm ghost')}<span class="grow"></span><span class="mut xs">auto-deny 23h</span></div></div>
    <div class="col" style="gap:5px">${bars(95, 88, 76, 90, 55)}</div>
    <span class="mono mut">in 41.2k · out 3.1k tokens (est.) · 2m 10s</span>`;
  const terminal = () => `<div class="term"><span class="o">╭─ Claude Code ─────────────────────────────────────────────╮</span>
<span class="o">│</span> cwd: C:\\projects\\furniture-shop      mode: manual (Orqivo approvals)
<span class="o">╰───────────────────────────────────────────────────────────╯</span>
<span class="m">&gt;</span> Analyze my furniture e-commerce project and identify the five…

<span class="g">⏺</span> Read(src/**)                <span class="m">214 files</span>
<span class="g">⏺</span> Grep("useCart")             <span class="m">31 matches</span>
<span class="g">⏺</span> Bash(npm run lint)          <span class="m">0 errors, 14 warnings</span>
<span class="y">⏺</span> Edit(src/checkout/Checkout.tsx)
  <span class="y">⎿ waiting for approval in Orqivo…</span>
<span class="m">✻ Thinking… (2m 10s · ↓ 3.1k tokens)</span></div>`;
  const composerSession = (p) => `<div class="panel" style="padding:8px 10px"><div class="row">${p ? pin(p) : ''}<div class="inp grow">Reply, or give Dev Assistant a new task…</div></div>
    <div class="row" style="margin-top:7px">${btn('', 'ghost sm', 'clip')}${btn('', 'ghost sm', 'mic')}${sel(av('D', 'c1', 'sm') + ' Dev Assistant')}${sel(ic('folder') + ' E-commerce')}${sel('Default model · high')}<span class="grow"></span>${btn('Send', 'pri', 'play')}</div></div>`;
  const sessionList = () => `<div class="col" style="background:var(--w-panel);border-right:1px solid var(--w-line);padding:10px 8px;gap:4px;min-height:0">
    <div class="row sb" style="padding:0 4px 4px"><b class="h3">Sessions ${pin(1)}</b>${ic('plus')}</div><div class="inp">${ic('search')} Filter…</div>
    <div class="mut xs mono" style="padding:8px 4px 2px">RUNNING</div>
    ${[['D', 'c1', 'Analyze e-commerce project', 'run', 1], ['T', 'c3', 'Fix flaky cart test', 'run']].map(([l, c, t, s, on]) => `<div class="nav ${on ? 'on' : ''}" style="white-space:normal">${av(l, c, 'sm')}<span class="grow xs">${t}</span><span style="width:7px;height:7px;border-radius:50%;background:var(--info)"></span></div>`).join('')}
    <div class="mut xs mono" style="padding:8px 4px 2px">TODAY</div>
    ${[['R', 'c2', 'Review PR #88'], ['R', 'c4', 'Competitor pricing table'], ['S', 'c5', 'SEO audit: /products']].map(([l, c, t]) => `<div class="nav">${av(l, c, 'sm')}<span class="grow xs">${t}</span></div>`).join('')}
    <div class="mut xs mono" style="padding:8px 4px 2px">THIS WEEK</div>
    ${[['D', 'c1', 'Add Stripe webhook'], ['F', 'c6', 'Sort invoices 2026']].map(([l, c, t]) => `<div class="nav">${av(l, c, 'sm')}<span class="grow xs">${t}</span></div>`).join('')}
    <div style="flex:1"></div>${btn('Run another in parallel', 'sm', 'plus')}</div>`;
  const changesPanel = () => `<div class="col" style="background:var(--w-panel);border-left:1px solid var(--w-line);padding:10px;gap:8px;min-height:0">
    <div class="row">${pin(6)}${tabs(['Files', 'Changes 3', 'Activity', 'Memory'], 1)}</div>
    <div class="row sb">${chip('Checkpoint · before task #142', 'plain')}${btn('Revert all', 'sm danger')}</div>
    <div class="tree">${[['M', 'file-mod', 'src/checkout/Checkout.tsx', '+24 −9'], ['M', 'file-mod', 'src/lib/price.ts', '+6 −2'], ['A', 'file-add', 'docs/improvements.md', '+88']]
      .map(([k, c, f, d]) => `<div class="tr"><b class="${c}">${k}</b><span>${f}</span><span class="sp"></span><span class="mut">${d}</span>${ic('eye')}</div>`).join('')}</div>
    <div class="code" style="font-size:9.5px"><span class="a">+ export function sumLineItems(items, opts) {</span><span class="a">+   const sub = items.reduce(…)</span>    return applyDiscount(sub, opts)</div>
    <div style="flex:1"></div><div class="inp">fix(checkout): price calc from Dev Assistant</div><div class="row">${btn('Commit', 'sm', 'git')}${btn('Commit & push', 'pri sm')}</div></div>`;
  pages.session = (S) => {
    const lay = S.d('ui_session'), out = S.d('ui_output');
    const header = `<div class="row sb" style="padding:9px 14px;border-bottom:1px solid var(--w-line)"><div class="row">${pin(2)}${av('D', 'c1')}<div class="col nowrap" style="gap:0"><b>Dev Assistant</b><span class="mut xs">E-commerce · #142</span></div>${status('run')}</div>
      <div class="row">${pillt(['Chat', 'Terminal', 'Split'], out === 'terminal' ? 1 : out === 'split' ? 2 : 0)}${btn('Stop', 'sm danger', 'stop')}</div></div>`;
    let center;
    if (out === 'terminal') center = `<div class="col" style="padding:12px 14px;flex:1;min-height:0;gap:8px">${terminal()}<div class="row">${pin(3)}${pin(4)}${pin(5)}<span class="mut xs">Terminal view renders the session’s event stream (headless) or the real TUI when using Claude Code sign-in.</span></div></div>`;
    else if (out === 'split') center = `<div style="display:grid;grid-template-rows:minmax(0,1fr) 170px;flex:1;min-height:0"><div class="col stream" style="padding:12px 14px;gap:8px;overflow:hidden">${chatStream()}</div><div style="padding:0 14px 8px">${terminal().replace('class="term"', 'class="term" style="height:160px"')}</div></div>`;
    else center = `<div class="col stream" style="padding:12px 14px;gap:8px;flex:1;min-height:0;overflow:hidden">${chatStream()}</div>`;
    const conv = `<div class="col" style="gap:0;min-width:0;min-height:0">${header}${center}<div style="padding:0 14px 12px">${composerSession(7)}</div></div>`;
    let grid;
    if (lay === 'two') grid = `<div style="display:grid;grid-template-columns:minmax(0,1fr) 300px;height:100%">${conv.replace(pin(2), pin(1) + pin(2))}${changesPanel()}</div>`;
    else if (lay === 'focus') grid = `<div style="display:grid;grid-template-columns:1fr minmax(0,720px) 1fr;height:100%"><div class="col" style="padding:10px;gap:6px">${pin(1)}<span class="mut xs">Sessions: Ctrl+[</span></div>${conv}<div class="col" style="padding:10px;gap:6px;align-items:flex-end">${pin(6)}${btn('Changes 3', 'sm', 'git')}${btn('Files', 'sm', 'folder')}</div></div>`;
    else grid = `<div style="display:grid;grid-template-columns:190px minmax(0,1fr) 265px;height:100%">${sessionList()}${conv}${changesPanel()}</div>`;
    return shell(S, 'agents', grid, { np: true, ws: 'E-commerce', tall: true });
  };

  /* ---------- Workspaces ---------- */
  pages.workspaces = (S) => shell(S, 'workspaces', `
    ${pageHead('Workspaces', 'Local folders your agents work in', btn('Add folder', 'pri', 'plus'))}
    <div style="display:grid;grid-template-columns:260px minmax(0,1fr);gap:10px;flex:1;min-height:0">
      <div class="col">${pin(1)}${[['E-commerce', 'C:\\projects\\furniture-shop', 3, 1], ['SaaS', 'C:\\projects\\crm-saas', 2], ['Marketing', 'D:\\marketing', 2], ['Company site', 'C:\\sites\\company', 1], ['Personal', 'C:\\Users\\me\\Documents', 1]]
        .map(([n, p, a, on]) => `<div class="panel ${on ? '' : ''}" style="${on ? 'border-color:var(--w-acc)' : ''};padding:9px 11px"><div class="row sb"><b>${n}</b><span class="mut xs">${a} agents</span></div><span class="mono mut">${p}</span></div>`).join('')}</div>
      <div class="col">
        <div class="row sb"><div class="col" style="gap:0"><span class="h2">E-commerce</span><span class="mono mut">C:\\projects\\furniture-shop · git: main · 2 uncommitted</span></div><div class="row">${btn('Open folder', 'sm', 'folder')}${btn('', 'sm ghost', 'dots')}</div></div>
        <div class="g2" style="flex:1;min-height:0">
          <div class="panel col"><div class="row">${pin(2)}<b class="h3">Folder access (defaults for all agents)</b></div>${accessTree()}</div>
          <div class="col">
            <div class="panel"><div class="ph"><div class="row">${pin(3)}<b class="h3">Assigned agents</b></div>${btn('Add', 'sm ghost', 'plus')}</div>${AGENTS.slice(0, 3).map((a) => `<div class="row" style="margin-bottom:6px">${av(a.l, a.c, 'sm')}<span class="grow">${a.n}</span>${perm(a.p)}${btn('Override', 'sm ghost')}</div>`).join('')}</div>
            <div class="panel col"><div class="ph"><div class="row">${pin(4)}<b class="h3">Workspace instructions</b><span class="mono mut">CLAUDE.md</span></div>${btn('Edit', 'sm ghost')}</div>
              <div class="code"># Furniture shop
Stack: Next.js 15, Node/Express API, MongoDB, Redux Toolkit
- Use TypeScript strict; tests with Vitest
- Never touch /payments without approval</div></div>
            <div class="panel"><div class="row">${pin(5)}<b class="h3">Recent activity</b></div>${[['Dev Assistant edited 2 files', '3m'], ['Tester added 12 tests', '1h'], ['Reviewer reviewed PR #88', '2h']].map(([t, m]) => `<div class="row" style="margin-top:6px">${ic('clock')}<span class="grow">${t}</span><span class="mut xs">${m}</span></div>`).join('')}</div>
          </div></div></div></div>`);

  /* ---------- Tasks ---------- */
  pages.tasks = (S) => shell(S, 'tasks', `
    ${pageHead('Tasks & runs', 'Everything your agents did, across workspaces', sel('Workspace: All') + sel('Agent: All') + btn('Export', '', 'download'))}
    <div class="row">${pin(1)}${tabs(['All 1,284', 'Running 2', 'Needs approval 3', 'Completed', 'Failed 9'], 0)}</div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:10px;flex:1;min-height:0">
      <div class="panel p0">${pin(2)}<table class="wt"><tr><th>#</th><th>Task</th><th>Agent</th><th>Workspace</th><th>Trigger</th><th>Duration</th><th>Status</th></tr>
        ${[[142, 'Analyze e-commerce project', 0, 'Manual', '2m 10s', 'run'], [141, 'Run npm test after fix', 1, 'Workflow', '—', 'wait'], [140, 'Add tests for cart reducer', 2, 'Manual', '3m 40s', 'ok'], [139, 'Weekly SEO audit', 4, 'Schedule', '—', 'queue'], [138, 'Sort Downloads folder', 5, 'Schedule', '0m 12s', 'fail'], [137, 'Competitor pricing table', 3, 'Manual', '4m 05s', 'ok'], [136, 'Blog post: research step', 3, 'Workflow', '3m 12s', 'ok'], [135, 'Review PR #88', 1, 'Workflow', '1m 02s', 'ok'], [134, 'Generate API docs', 0, 'Manual', '5m 30s', 'ok']]
          .map(([n, t, a, tr, d, s], i) => `<tr class="${i === 4 ? 'cur' : ''}"><td class="mut">${n}</td><td><b>${t}</b></td><td><div class="row">${av(AGENTS[a].l, AGENTS[a].c, 'sm')}${AGENTS[a].n}</div></td><td class="mut">${AGENTS[a].ws}</td><td>${chip(tr, 'plain')}</td><td class="mut">${d}</td><td>${status(s)}</td></tr>`).join('')}</table></div>
      <div class="panel col"><div class="row sb"><b class="h3">#138 Sort Downloads folder</b>${status('fail')}</div><span class="mut xs">File Organizer · Personal · schedule “Daily 18:00”</span>
        <div class="row">${pin(3)}<b class="h3">Timeline</b></div>
        ${[['18:00:01', 'Session started', 'ok'], ['18:00:03', 'Read ~/Downloads (412 files)', 'ok'], ['18:00:09', 'Move → ~/Documents/Invoices', 'ok'], ['18:00:12', 'Denied: write outside allowed folders', 'fail']].map(([t, m, s]) => `<div class="row top"><span class="mono mut" style="width:56px">${t}</span><span style="width:8px;height:8px;border-radius:50%;margin-top:4px;background:${s === 'fail' ? 'var(--bad)' : 'var(--ok)'}"></span><span class="grow ${s === 'fail' ? '' : 'mut'}">${m}</span></div>`).join('')}
        <div class="approve" style="border-color:color-mix(in oklab,var(--bad) 50%,transparent);background:color-mix(in oklab,var(--bad) 7%,var(--w-panel))"><b class="xs">Why it failed</b><div class="mut xs">~/Documents/Invoices is not in this agent’s allowed folders. Grant access or change the target folder.</div><div class="row" style="margin-top:6px">${btn('Grant write access', 'sm')}${btn('Edit agent', 'sm ghost')}</div></div>
        <div class="row">${pin(4)}<b class="h3">Artifacts</b></div><div class="row">${chip('3 files moved', 'plain')}${chip('0 commands', 'plain')}${chip('log.json', 'plain')}</div>
        <div style="flex:1"></div><div class="row">${pin(5)}${btn('Retry', 'pri sm', 'refresh')}${btn('Open session', 'sm')}${btn('Export report', 'sm ghost')}</div></div>
    </div>`);

  /* ---------- Workflows ---------- */
  function wfCanvas() {
    const H = 58;
    const N = {
      trig: { x: 10, y: 181, w: 96, t: 'Schedule', s: 'Mon · 09:00', k: 'trigger', st: 'ok' },
      res: { x: 126, y: 181, w: 118, t: 'Research Agent', s: '✓ 3m 12s', k: 'agent', st: 'ok' },
      wri: { x: 262, y: 181, w: 118, t: 'Writing Agent', s: '● running 1m 40s', k: 'agent', st: 'run', sel: 1 },
      seo: { x: 398, y: 91, w: 118, t: 'SEO Agent', s: 'waiting', k: 'agent' },
      fact: { x: 398, y: 271, w: 118, t: 'Fact Checker', s: 'waiting', k: 'agent' },
      rev: { x: 534, y: 181, w: 118, t: 'Review Agent', s: 'waiting', k: 'agent' },
      app: { x: 670, y: 181, w: 118, t: 'Approval', s: 'You · 24h timeout', k: 'human' },
      pub: { x: 806, y: 181, w: 96, t: 'Publish', s: 'Save /content', k: 'action' },
    };
    const E = [['trig', 'res', 'done'], ['res', 'wri', 'done'], ['wri', 'seo', 'live'], ['wri', 'fact', 'live'], ['seo', 'rev'], ['fact', 'rev'], ['rev', 'app'], ['app', 'pub']];
    const col = { trigger: 'var(--teal)', agent: 'var(--w-acc)', human: 'var(--warn)', action: 'var(--ok)' };
    const icn = { trigger: 'clock', agent: 'bot', human: 'user', action: 'check' };
    const path = (a, c) => { const x1 = a.x + a.w, y1 = a.y + H / 2, x2 = c.x, y2 = c.y + H / 2, dx = (x2 - x1) / 2; return `M${x1} ${y1} C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`; };
    const edges = E.map(([a, c, st]) => `<path d="${path(N[a], N[c])}" style="fill:none;stroke:${st === 'done' ? 'var(--w-acc)' : st === 'live' ? 'var(--info)' : 'var(--w-line)'};stroke-width:${st ? 2.4 : 2};${st === 'live' ? 'stroke-dasharray:6 5' : ''}"/>`).join('');
    const loop = `<path d="M729 239 C729 410, 321 410, 321 239" style="fill:none;stroke:var(--bad);stroke-width:1.8;stroke-dasharray:5 5"/><text x="525" y="384" text-anchor="middle" class="m" style="font-size:12px">↺ changes requested</text>`;
    const nodes = Object.values(N).map((n) => `<g>
      <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${H}" rx="10" class="wfnode" style="${n.sel ? 'stroke:var(--w-acc);stroke-width:2.5' : 'stroke-width:1.2'}"/>
      <rect x="${n.x}" y="${n.y + 8}" width="4" height="${H - 16}" rx="2" style="fill:${col[n.k]}"/>
      <foreignObject x="${n.x + 10}" y="${n.y + 8}" width="18" height="18"><div xmlns="http://www.w3.org/1999/xhtml" style="color:${col[n.k]}">${ic(icn[n.k])}</div></foreignObject>
      <text x="${n.x + 30}" y="${n.y + 23}" style="font-size:13px;font-weight:650">${n.t}</text>
      <text x="${n.x + 12}" y="${n.y + 44}" class="m" style="font-size:11px">${n.s}</text>
      <circle cx="${n.x + n.w - 9}" cy="${n.y + 9}" r="3.5" style="fill:${n.st === 'ok' ? 'var(--ok)' : n.st === 'run' ? 'var(--info)' : 'var(--w-line)'}"/>
      <circle cx="${n.x}" cy="${n.y + H / 2}" r="3.5" style="fill:var(--w-panel-2);stroke:var(--w-ink-2)"/><circle cx="${n.x + n.w}" cy="${n.y + H / 2}" r="3.5" style="fill:var(--w-panel-2);stroke:var(--w-ink-2)"/>
    </g>`).join('');
    const pin4 = `<circle cx="420" cy="379" r="10" style="fill:var(--pink)"/><text x="420" y="383" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#fff">4</text>`;
    return `<svg viewBox="0 0 912 420" style="width:100%;height:auto;display:block">${edges}${loop}${nodes}${pin4}</svg>`;
  }
  const inspector = () => `<div class="col" style="background:var(--w-panel);border-left:1px solid var(--w-line);padding:10px 12px;gap:7px;min-height:0">
    <div class="row sb"><div class="row">${pin(5)}${av('W', 'c4', 'sm')}<b>Writing Agent</b></div>${ic('x')}</div>
    ${tabs(['Config', 'Output', 'Logs'], 0)}
    ${lbl('Agent')}${sel(av('W', 'c4', 'sm') + ' Writing Agent')}
    ${lbl('Prompt template')}<div class="inp ta mono" style="font-size:10px;line-height:1.5">Write a 1,200-word post from:<br>{{research.output}}<br>Tone: {{workflow.inputs.tone}}</div>
    ${lbl('Workspace')}${sel(ic('folder') + ' Marketing')}
    ${lbl('Permission override')}${pillt(['Inherit', 'Read-only', 'Assisted'], 0)}
    <div class="g2" style="gap:6px"><div>${lbl('Retries')}${sel('2 × backoff')}</div><div>${lbl('Timeout')}${sel('20 min')}</div></div>
    ${lbl('Output')}${sel(ic('file') + ' drafts/{{date}}.md')}
    <div style="flex:1"></div>${btn('Test this step', 'pri', 'play')}</div>`;
  const runLog = () => `<div style="border-top:1px solid var(--w-line);background:var(--w-panel);padding:8px 12px" class="col"><div class="row sb"><div class="row">${pin(6)}<b class="h3">Run #18</b><span class="mut xs">started 09:00 · step 3 of 8</span></div>${btn('Open as tasks', 'sm ghost')}</div>
    <div class="row" style="flex-wrap:wrap;gap:5px">${chip('Schedule 0s', 'ok')}${chip('Research 3m 12s', 'ok')}${chip('Writing 1m 40s…', 'run')}${chip('SEO', 'idle')}${chip('Fact check', 'idle')}${chip('Review', 'idle')}${chip('Approval', 'idle')}${chip('Publish', 'idle')}</div></div>`;
  const wfToolbar = (mode) => `<div class="row sb" style="padding:8px 12px;border-bottom:1px solid var(--w-line);background:var(--w-panel)"><div class="row">${pin(1)}<b class="h2">Blog post pipeline</b>${ic('note')}${tg(1)}<span class="mut xs">Active</span>${chip('v7', 'plain')}${mode ? pillt(['Steps', 'Canvas'], 0) : ''}</div>
    <div class="row">${pin(2)}${['Trigger', 'Agent', 'Approval', 'Condition', 'Action', 'Delay', 'Notify'].map((t) => btn('+ ' + t, 'sm ghost')).join('')}${btn('Run now', 'sm', 'play')}${btn('Save', 'pri sm')}</div></div>`;
  pages.workflows = (S) => {
    const v = S.d('ui_workflow');
    if (v === 'steps' || v === 'hybrid') {
      const step = (n, t, s, k, extra = '') => `<div class="panel" style="width:430px;${k === 'on' ? 'border-color:var(--w-acc)' : ''}"><div class="row">${n !== '' ? `<span class="av sm c6">${n}</span>` : ''}<b class="grow">${t}</b>${extra}</div><span class="mut xs">${s}</span></div>`;
      const arrow = `<div class="mut" style="text-align:center;line-height:1">↓<br><span class="xs">${btn('+', 'sm ghost')}</span></div>`;
      return shell(S, 'workflows', `${wfToolbar(v === 'hybrid')}
        <div style="display:grid;grid-template-columns:minmax(0,1fr) 270px;flex:1;min-height:0">
          <div class="col dotgrid" style="align-items:center;padding:14px;gap:4px;overflow:hidden">${pin(3)}
            ${step('', 'When: Every Monday 09:00', 'Schedule trigger · runs while Orqivo is open or in tray', '', chip('Trigger', 'plain'))}${arrow}
            ${step(1, 'Research Agent', 'Find 5 sources on {{topic}} → research.output', '', status('ok'))}${arrow}
            ${step(2, 'Writing Agent', 'Draft post from {{research.output}}', 'on', status('run'))}${arrow}
            <div class="row" style="gap:8px">${pin(4)}<div class="panel" style="width:210px"><b>3a · SEO Agent</b><div class="mut xs">in parallel</div></div><div class="panel" style="width:210px"><b>3b · Fact Checker</b><div class="mut xs">in parallel</div></div></div>${arrow}
            ${step(4, 'Approval: You', 'Approve → Publish · Request changes → back to step 2', '', chip('Human', 'wait plain'))}
          </div>${inspector()}</div>${runLog()}`, { np: true, collapse: true });
    }
    return shell(S, 'workflows', `${wfToolbar(false)}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 250px;flex:1;min-height:0">
        <div class="dotgrid" style="position:relative;padding:10px;overflow:hidden">
          <div class="row" style="position:absolute;top:10px;left:12px">${pin(3)}<span class="mut xs">Canvas</span></div>
          <div style="padding-top:26px">${wfCanvas()}</div>
          <div class="row" style="position:absolute;bottom:10px;left:12px">${btn('', 'sm', 'refresh')}${btn('−', 'sm')}${btn('+', 'sm')}${btn('Fit', 'sm')}<span class="mut xs">Sidebar collapses to icons in editors for canvas space</span></div>
        </div>${inspector()}</div>${runLog()}`, { np: true, collapse: true });
  };

  /* ---------- Approvals ---------- */
  const APPROVALS = [
    ['alert', 'Edit 2 files in /src', 'Dev Assistant', 'E-commerce', 'Med', 'c1', 'D', '2m'],
    ['term', 'Run: npm test', 'Code Reviewer', 'E-commerce', 'Low', 'c2', 'R', '5m'],
    ['mail', 'Post message to Slack #marketing', 'SEO Agent', 'Company site', 'High', 'c5', 'S', '12m'],
    ['trash', 'Delete 14 files in /tmp-exports', 'File Organizer', 'Personal', 'High', 'c6', 'F', '1h'],
  ];
  const risk = (r) => chip(r + ' risk', r === 'High' ? 'fail' : r === 'Med' ? 'wait' : 'ok');
  const approvalDetail = () => `<div class="col" style="gap:9px">
    <div class="row sb"><div class="row">${av('D', 'c1')}<div class="col" style="gap:0"><span class="h2">Dev Assistant wants to edit 2 files</span><span class="mut xs">E-commerce · task #142 · step 4 of 7 · 2 minutes ago</span></div></div>${risk('Med')}</div>
    <div class="panel"><div class="row">${pin(2)}<b class="h3">Why</b></div><div class="mut" style="margin-top:4px">“Checkout recalculates totals in 3 places with different rounding. I’m moving it into one tested helper (improvement #1 in the report).”</div>
      <div class="row" style="margin-top:6px">${chip('Policy: Assisted → edits need approval', 'plain')}${chip('Within allowed folder /src', 'ok plain')}</div></div>
    <div class="panel col"><div class="row sb"><div class="row">${pin(3)}<b class="h3">Preview</b></div>${tabs(['Checkout.tsx', 'price.ts'], 0)}</div>
      <div class="code"><span class="r">-  const total = items.reduce((s, i) =&gt; s + i.price * i.qty, 0)</span><span class="r">-  const withTax = Math.round(total * 1.2)</span><span class="a">+  const { total, withTax } = sumLineItems(items, { taxRate })</span>   return &lt;Summary total={withTax} /&gt;</div></div>
    <div class="row">${pin(4)}${btn('Approve', 'ok lg', 'check')}${btn('Deny…', 'danger lg', 'x')}${btn('Always allow /src edits', 'lg')}</div>
    <div class="row">${pin(5)}<span class="mut xs">Auto-denies in 23h 58m if unanswered (Settings › Security). Denials are sent back to the agent with your note.</span></div></div>`;
  pages.approvals = (S) => {
    const v = S.d('ui_approvals');
    if (v === 'queue') {
      return shell(S, 'approvals', `${pageHead('Approvals', '4 pending · triage with the keyboard', pillt(['Pending 4', 'History'], 0))}
        <div class="col" style="align-items:center;flex:1;justify-content:center;position:relative">
          <div class="row" style="margin-bottom:10px">${pin(1)}<span class="mut">1 of 4</span><div class="hbar" style="width:160px"><i style="width:25%"></i></div></div>
          <div style="position:relative;width:660px">
            <div class="stack-card" style="inset:16px -16px -16px 16px;opacity:.35"></div><div class="stack-card" style="inset:8px -8px -8px 8px;opacity:.6"></div>
            <div class="panel" style="position:relative;padding:16px">${approvalDetail().replace('lg', '')}</div>
          </div>
          <div class="row" style="margin-top:26px;gap:16px"><span class="mut"><kbd>A</kbd> approve</span><span class="mut"><kbd>D</kbd> deny</span><span class="mut"><kbd>S</kbd> skip</span><span class="mut"><kbd>R</kbd> always allow</span></div>
        </div>`);
    }
    if (v === 'table') {
      return shell(S, 'approvals', `${pageHead('Approvals', '4 pending', btn('Approve selected', 'ok', 'check') + btn('Deny selected', 'danger', 'x'))}
        <div class="row">${pin(1)}${tabs(['Pending 4', 'Approved', 'Denied', 'Expired'], 0)}</div>
        <div class="panel p0"><table class="wt"><tr><th></th><th>Action</th><th>Agent</th><th>Workspace</th><th>Risk</th><th>Age</th><th></th></tr>
          ${APPROVALS.map(([i, t, a, w, r, c, l, age], k) => `<tr class="${k < 2 ? 'cur' : ''}"><td><span class="check ${k < 2 ? 'd' : ''}"><i></i></span></td><td><div class="row">${ic(i)}<b>${t}</b></div></td><td><div class="row">${av(l, c, 'sm')}${a}</div></td><td class="mut">${w}</td><td>${risk(r)}</td><td class="mut">${age}</td><td>${btn('Preview', 'sm ghost', 'eye')}</td></tr>`).join('')}</table></div>
        <div class="row">${pin(2)}${pin(3)}${pin(4)}${pin(5)}<span class="mut xs">Preview opens the same detail drawer as the inbox layout. Bulk approve is disabled for High-risk rows.</span></div>`);
    }
    return shell(S, 'approvals', `${pageHead('Approvals', 'Human-in-the-loop for risky actions', pillt(['Pending 4', 'Approved', 'Denied', 'Expired'], 0))}
      <div style="display:grid;grid-template-columns:330px minmax(0,1fr);gap:10px;flex:1;min-height:0">
        <div class="col">${pin(1)}${APPROVALS.map(([i, t, a, w, r, c, l, age], k) => `<div class="panel" style="padding:9px 11px;${k === 0 ? 'border-color:var(--w-acc)' : ''}"><div class="row">${ic(i)}<b class="grow xs">${t}</b><span class="mut xs">${age}</span></div><div class="row" style="margin-top:5px">${av(l, c, 'sm')}<span class="mut xs grow">${a} · ${w}</span>${risk(r)}</div></div>`).join('')}</div>
        <div class="panel">${approvalDetail()}</div></div>`);
  };

  /* ---------- Integrations ---------- */
  const INTEG = [
    ['folder', 'Filesystem', 'Read/write inside allowed folders', 1, 'Built-in · used by 6 agents'],
    ['term', 'Terminal', 'Run commands under command policy', 1, 'Built-in · used by 3 agents'],
    ['gh', 'GitHub', 'Repos, issues, pull requests', 1, 'OAuth connected · 3 agents'],
    ['globe', 'Browser', 'Research the web (Playwright MCP)', 1, 'Local · 2 agents'],
    ['mail', 'Gmail', 'Search, read, draft emails', 0, 'Needs setup'],
    ['file', 'Google Drive', 'Search & read documents', 0, 'Needs setup'],
    ['hash', 'Slack', 'Read channels, post messages', 1, 'Connected · 1 agent'],
    ['note', 'Notion', 'Pages & databases', 0, 'Not connected'],
    ['db', 'PostgreSQL', 'Query databases (read-only default)', 0, 'Not connected'],
    ['plug', 'internal-api (custom)', 'stdio · node ./mcp/server.js', 1, 'Custom · 1 agent'],
  ];
  pages.integrations = (S) => {
    const v = S.d('ui_integrations');
    const head = `${pageHead('Integrations & MCP servers', 'Tools your agents can use', btn('Browse catalog', '', 'store') + btn('Add custom MCP server', 'pri', 'plus'))}
      <div class="row">${pin(1)}${tabs(['All', 'Enabled 6', 'Dev tools', 'Productivity', 'Communication', 'Data', 'Custom'], 0)}</div>`;
    const customForm = `<div class="panel col" style="gap:6px"><div class="row">${pin(4)}<b class="h3">Add custom MCP server</b></div>
      ${lbl('Name')}<div class="inp">internal-api</div>${lbl('Transport')}${pillt(['stdio', 'HTTP'], 0)}
      ${lbl('Command')}<div class="inp mono">node ./mcp/server.js --readonly</div>
      ${lbl('Environment')}<div class="inp mono">API_TOKEN = ${ic('key')} keychain:internal-api</div>
      <div class="mut xs">Third-party servers run with the agent’s permissions. Review the source before enabling.</div>
      <div class="row">${btn('Test connection', 'sm', 'refresh')}${btn('Save', 'pri sm')}</div></div>`;
    if (v === 'list') {
      const groups = [['Built-in', [0, 1]], ['Dev tools', [2, 3, 8]], ['Productivity & communication', [4, 5, 6, 7]], ['Custom', [9]]];
      return shell(S, 'integrations', `${head}<div style="display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:10px;flex:1;min-height:0"><div class="panel p0" style="overflow:hidden">
        ${groups.map(([g, ids]) => `<div class="mut xs mono" style="padding:8px 12px;background:var(--w-panel-2)">${g.toUpperCase()}</div>` + ids.map((i, k) => { const [icn, n, d, on, m] = INTEG[i]; return `<div class="row" style="padding:7px 12px;border-bottom:1px solid var(--w-line)">${ic(icn)}<b style="width:150px">${n}</b><span class="mut grow">${d}</span><span class="mut xs" style="width:170px">${m}</span>${i === 2 ? pin(2) + pin(3) : ''}${tg(on)}</div>`; }).join('')).join('')}</div>${customForm}</div>`);
    }
    return shell(S, 'integrations', `${head}<div style="display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:10px;flex:1;min-height:0">
      <div class="g2" style="align-content:start">${INTEG.slice(0, 8).map(([icn, n, d, on, m], k) => `<div class="panel row top" style="gap:10px"><div class="av" style="background:var(--w-panel-2);color:var(--w-ink)">${ic(icn)}</div><div class="grow col" style="gap:2px"><div class="row sb"><b>${n} ${k === 0 ? pin(3) : ''}</b>${k === 2 ? pin(2) : ''}${tg(on)}</div><span class="mut xs">${d}</span><span class="xs" style="color:${on ? 'var(--ok)' : 'var(--w-ink-2)'}">${m}</span></div></div>`).join('')}</div>
      ${customForm}</div>`);
  };

  /* ---------- Memory ---------- */
  pages.memory = (S) => shell(S, 'memory', `
    ${pageHead('Memory & knowledge', 'What your agents remember: you can read, edit and delete all of it', btn('Add memory', 'pri', 'plus'))}
    <div class="row">${pin(1)}${tabs(['Global', 'Workspace: E-commerce', 'Agent: Dev Assistant'], 1)}<span class="grow"></span><div class="inp" style="width:260px">${ic('search')} Search memory…</div></div>
    <div class="approve"><div class="row sb"><div class="row">${pin(2)}${ic('spark')}<b>2 suggestions from agents</b></div>${btn('Review all', 'sm ghost')}</div>
      <div class="row" style="margin-top:6px">${av('D', 'c1', 'sm')}<span class="grow">“Backend uses Node.js + Express + MongoDB; frontend uses Redux Toolkit.” <span class="mut xs">from task #142</span></span>${btn('Save to workspace', 'ok sm')}${btn('Edit', 'sm')}${btn('Dismiss', 'sm ghost')}</div></div>
    <div style="display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:10px;flex:1;min-height:0">
      <div class="panel p0">${pin(3)}${[['Stack: Next.js 15, Express API, MongoDB, Redux Toolkit', 'Workspace', 'You', 1], ['Prices are stored in cents; never use floats', 'Workspace', 'Dev Assistant · #128', 1], ['Run tests with “pnpm vitest --run”', 'Workspace', 'Tester · #119', 0], ['Payments folder needs approval for any change', 'Workspace', 'You', 1], ['Staging URL: staging.furniture.test', 'Workspace', 'You', 0], ['Prefers short commit messages (conventional commits)', 'Global', 'You', 0]]
        .map(([t, s, src, p]) => `<div class="row" style="padding:9px 12px;border-bottom:1px solid var(--w-line)">${p ? `<span style="color:var(--w-acc)">${ic('pin2')}</span>` : ic('note')}<div class="grow col" style="gap:1px"><span>${t}</span><span class="mut xs">${s} · ${src}</span></div>${btn('', 'sm ghost', 'note')}${btn('', 'sm ghost', 'trash')}</div>`).join('')}</div>
      <div class="col">
        <div class="panel col"><div class="row">${pin(4)}<b class="h3">Knowledge documents</b></div><div class="drop">${ic('upload', 'lg2')}<div>Drop PDF, Markdown, text</div><div class="xs">Indexed locally · never uploaded</div></div>
          ${[['architecture.pdf', 'indexed · 42 chunks'], ['api-spec.md', 'indexed · 18 chunks'], ['brand-voice.md', 'indexing…']].map(([f, s]) => `<div class="row">${ic('file')}<span class="grow">${f}</span><span class="mut xs">${s}</span></div>`).join('')}</div>
        <div class="panel col"><div class="row">${pin(5)}<b class="h3">Who can read this workspace memory</b></div>${AGENTS.slice(0, 3).map((a, i) => `<div class="row">${av(a.l, a.c, 'sm')}<span class="grow">${a.n}</span>${tg(i !== 1)}</div>`).join('')}</div>
      </div></div>`);

  /* ---------- Marketplace ---------- */
  pages.marketplace = (S) => shell(S, 'marketplace', `
    <div style="display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;height:100%">
      <div class="col">
        ${pageHead('Marketplace', 'Ready-made agents, teams and workflows', '<div class="inp" style="width:260px">' + ic('search') + ' Search templates…</div>')}
        <div class="row" style="gap:5px">${pin(1)}${['All', 'Teams', 'Development', 'Marketing', 'Research', 'Business', 'Personal'].map((t, i) => chip(t, i === 0 ? 'acc plain' : 'plain')).join('')}</div>
        <div class="row">${pin(2)}<b class="h3">Featured teams</b></div>
        <div class="g3">${[['Full-Stack Dev Team', '4 agents · 2 workflows', 'GitHub · Terminal', 'c1', 1], ['Content Agency', '5 agents · 3 workflows', 'Browser · Notion · Slack', 'c5'], ['Research Desk', '3 agents · 1 workflow', 'Browser · Drive', 'c4']]
          .map(([t, d, r, c, on]) => `<div class="panel col" style="gap:6px;${on ? 'border-color:var(--w-acc)' : ''}"><div class="row">${['', '', ''].map((_, i) => av('', ['c1', 'c2', 'c3', 'c4', 'c5'][(i + (c === 'c5' ? 3 : 0)) % 5], 'sm')).join('')}</div><b class="h3">${t}</b><span class="mut xs">${d}</span><span class="xs">Needs: ${r}</span><div class="row sb">${chip('Free', 'ok plain')}${btn(on ? 'Installing…' : 'Install', on ? 'pri sm' : 'sm')}</div></div>`).join('')}</div>
        <div class="row">${pin(3)}<b class="h3">Agents & workflows</b></div>
        <div class="g4">${[['Code Reviewer', 'Agent', 'Orqivo', '12k'], ['SEO Auditor', 'Agent', 'Orqivo', '8k'], ['Daily standup notes', 'Workflow', 'Community', '2k'], ['Invoice organizer', 'Agent', 'Community', '1k'], ['PR → changelog', 'Workflow', 'Orqivo', '3k'], ['Competitor monitor', 'Workflow', 'Orqivo', '4k'], ['Cold email drafter', 'Agent', 'Community', '900'], ['Client report pack', 'Team', 'Creator', '—', 1]]
          .map(([t, k, a, n, pro]) => `<div class="panel col" style="gap:4px;padding:9px"><div class="row sb"><b class="xs">${t}</b>${pro ? chip('Premium · later', 'pro plain') : chip(k, 'plain')}</div><span class="mut xs">by ${a} · ${n} installs</span></div>`).join('')}</div>
      </div>
      <div class="panel col" style="gap:8px"><div class="row sb"><div class="row">${pin(4)}<b class="h2">Install: Full-Stack Dev Team</b></div>${ic('x')}</div>
        ${['Choose workspace', 'Review agents & permissions', 'Connect tools', 'Install'].map((t, i) => `<div class="step ${i === 0 ? 'd' : i === 1 ? 'on' : ''}" style="padding:4px 6px"><span class="n">${i === 0 ? '✓' : i + 1}</span>${t}</div>`).join('')}
        <div class="divider"></div>
        ${[['D', 'c1', 'Dev Assistant', 'a', 1], ['R', 'c2', 'Code Reviewer', 'r', 1], ['T', 'c3', 'Tester', 'a', 1], ['W', 'c4', 'Docs Writer', 'r', 0]].map(([l, c, n, p, on]) => `<div class="row"><span class="check ${on ? 'd' : ''}"><i></i></span>${av(l, c, 'sm')}<span class="grow">${n}</span>${perm(p)}</div>`).join('')}
        <div class="mut xs">Workflows: “PR review on push” (manual), “Nightly tests” (schedule)</div>
        <div class="approve" style="padding:8px"><b class="xs">This team will be able to</b><div class="mut xs">Edit files in /src & /tests (with approval) · run npm test, npm run lint · read GitHub issues</div></div>
        <div style="flex:1"></div><div class="row sb">${btn('Back', 'ghost')}${btn('Next: Connect tools', 'pri')}</div></div>
    </div>`);

  /* ---------- Monitoring ---------- */
  pages.monitoring = (S) => shell(S, 'monitoring', `
    ${pageHead('Monitoring', 'All workspaces', sel(ic('clock') + ' Last 7 days') + sel('Agent: All') + btn('', 'ghost', 'refresh'))}
    <div class="g5">${pin(1)}${kpi('Tasks', '247', '↑ 18.6%', 0, [3, 4, 4, 6, 5, 7, 8])}${kpi('Success rate', '96%', '↑ 3.4%', 0, [90, 92, 91, 94, 95, 96, 96])}${kpi('Avg duration', '3m 12s', '↓ 22s', 0, [5, 4, 4, 3, 4, 3, 3])}${kpi('Approvals', '64', '12 denied', 1, [6, 8, 7, 9, 10, 11, 13])}${kpi('Tokens (est.)', '4.1M', 'client-side estimate', 0, [3, 5, 4, 6, 7, 6, 8])}</div>
    <div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:10px">
      <div class="panel"><div class="ph"><div class="row">${pin(2)}<b class="h3">Agent activity</b></div><span class="mut xs">— completed  - - failed</span></div>${areaChart(150)}</div>
      <div class="panel"><div class="ph"><div class="row">${pin(3)}<b class="h3">Tool calls by integration</b></div></div>
        ${[['Filesystem', 1245, 100], ['Terminal', 642, 52], ['GitHub', 412, 33], ['Browser', 308, 25], ['Slack', 61, 5]].map(([n, v, w]) => `<div class="row" style="margin-bottom:7px"><span style="width:76px" class="xs">${n}</span><div class="hbar grow"><i style="width:${w}%"></i></div><span class="mono mut" style="width:38px;text-align:right">${v}</span></div>`).join('')}</div>
    </div>
    <div style="display:grid;grid-template-columns:200px minmax(0,1fr) minmax(0,1fr);gap:10px;flex:1;min-height:0">
      <div class="panel col" style="align-items:center"><b class="h3">Error rate</b>${ring(96, '0.8%')}<span class="mut xs">2,412 ok · 21 failed</span></div>
      <div class="panel"><div class="row">${pin(5)}<b class="h3">Top agents</b></div>${AGENTS.slice(0, 4).map((a, i) => `<div class="row" style="margin-top:7px">${av(a.l, a.c, 'sm')}<span class="grow">${a.n}</span><span class="mono mut">${a.runs}</span><span class="xs" style="color:var(--ok);width:40px">↑${24 - i * 5}%</span>${spark([2, 3, 3, 5, 4, 6, 7 - i])}</div>`).join('')}</div>
      <div class="panel col"><div class="row">${pin(4)}<b class="h3">About usage numbers</b></div><span class="mut xs">Token and cost figures come from Claude Code’s session results. They are client-side estimates, not your Anthropic bill. With a Claude subscription, usage counts against your plan limits instead.</span>
        <b class="h3">Workspace activity</b><div class="row" style="gap:3px">${Array.from({ length: 28 }, (_, i) => `<span style="width:12px;height:12px;border-radius:3px;background:color-mix(in oklab,var(--w-acc) ${[10, 30, 55, 80, 20, 65, 40][i % 7]}%,var(--w-panel-2))"></span>`).join('')}</div></div>
    </div>`);

  /* ---------- Security ---------- */
  pages.security = (S) => {
    const dp = S.d('default_perm');
    const tel = S.d('telemetry');
    return shell(S, 'settings', `
    <div style="display:grid;grid-template-columns:190px minmax(0,1fr);gap:12px;height:100%">
      <div class="col" style="gap:2px">${['Account', 'Claude connection', 'Appearance', 'Notifications', 'Security & permissions', 'Data & privacy', 'Plan', 'Advanced'].map((t, i) => `<div class="nav ${i === 4 ? 'on' : ''}">${t}</div>`).join('')}</div>
      <div class="col" style="overflow:hidden">
        <span class="h1">Security & permissions</span>
        <div class="g2">
          <div class="panel col"><div class="row">${pin(1)}<b class="h3">Default level for new agents</b></div>${pillt(['Read-only', 'Assisted', 'From template'], dp === 'assisted' ? 1 : dp === 'template' ? 2 : 0)}
            <div class="row">${pin(2)}<b class="h3">Protected paths</b><span class="mut xs">never accessible</span></div>
            <div class="row" style="flex-wrap:wrap;gap:4px">${['**/.env*', '~/.ssh', '~/.aws', '~/.config/gcloud', '**/*.pem', 'Keychains', 'Browser profiles'].map((p) => chip(p, 'fail plain')).join('')}${btn('Add', 'sm ghost', 'plus')}</div></div>
          <div class="panel col"><div class="row">${pin(3)}<b class="h3">Command policy</b></div>${lbl('Always allowed (Assisted & Autonomous)')}
            <div class="row" style="flex-wrap:wrap;gap:4px">${['git status', 'git diff', 'git log', 'ls / dir', 'npm test', 'pnpm lint'].map((c) => chip(c, 'ok plain')).join('')}</div>${lbl('Always blocked')}
            <div class="row" style="flex-wrap:wrap;gap:4px">${['rm -rf', 'git push --force', 'format', 'curl | sh', 'shutdown', 'DROP DATABASE'].map((c) => chip(c, 'fail plain')).join('')}</div></div>
        </div>
        <div class="g2">
          <div class="panel col"><div class="row">${pin(4)}<b class="h3">Kill switch</b></div><div class="row sb"><span>Shortcut</span><span class="mono">Ctrl + Shift + .</span></div><div class="row sb"><span>Also pause all schedules</span>${tg(1)}</div><div class="row sb"><span>Revert uncommitted agent changes</span>${tg(0)}</div><span class="stopall" style="align-self:flex-start">${ic('stop')} Stop all agents now</span></div>
          <div class="panel col"><b class="h3">Data & privacy</b><div class="row sb"><span>Anonymous usage stats</span>${tg(tel === 'optout')}</div><div class="row sb"><span>Crash reports</span>${tg(1)}</div><span class="mut xs">${tel === 'none' ? 'Telemetry disabled.' : tel === 'optout' ? 'On by default; feature counts only, never content.' : 'Off until you opt in. Only feature counts, never content.'}</span><div class="row">${btn('Export my data', 'sm')}${btn('Delete local data', 'sm danger')}</div></div>
        </div>
        <div class="panel p0" style="flex:1;min-height:0"><div class="ph" style="padding:9px 12px 0"><div class="row">${pin(5)}<b class="h3">Audit log</b></div>${btn('Export CSV', 'sm ghost', 'download')}</div>
          <table class="wt"><tr><th>Time</th><th>Agent</th><th>Action</th><th>Decision</th><th>By</th></tr>
          ${[['18:02:11', 'Dev Assistant', 'Edit src/lib/price.ts', 'Approved', 'You'], ['18:00:12', 'File Organizer', 'Write ~/Documents/Invoices', 'Denied', 'Policy'], ['17:58:40', 'Code Reviewer', 'Bash: npm test', 'Allowed', 'Allowlist'], ['17:41:03', 'SEO Agent', 'Slack: post #marketing', 'Pending', '—']].map(([t, a, x, d, by]) => `<tr><td class="mono mut">${t}</td><td>${a}</td><td>${x}</td><td>${chip(d, d === 'Denied' ? 'fail' : d === 'Pending' ? 'wait' : 'ok')}</td><td class="mut">${by}</td></tr>`).join('')}</table></div>
      </div></div>`);
  };

  /* ---------- Settings: Claude connection ---------- */
  pages.settings = (S) => {
    const m = S.d('claude_mode');
    const usingCli = m === 'cli_sub';
    return shell(S, 'settings', `
    <div style="display:grid;grid-template-columns:190px minmax(0,1fr);gap:12px;height:100%">
      <div class="col" style="gap:2px">${pin(1)}${['Account', 'Claude connection', 'Appearance', 'Notifications', 'Security & permissions', 'Data & privacy', 'Plan', 'Advanced'].map((t, i) => `<div class="nav ${i === 1 ? 'on' : ''}">${t}</div>`).join('')}</div>
      <div class="col" style="overflow:hidden">
        <span class="h1">Claude connection</span>
        <div class="panel col"><div class="row sb"><div class="row">${pin(2)}${ic('term', 'lg2')}<div class="col" style="gap:0"><b>Claude Code runtime</b><span class="mono mut">v2.x · C:\\Users\\me\\.local\\bin\\claude.exe</span></div></div>${chip('Healthy', 'ok')}</div>
          <div class="g3">${[['Installed', 'claude --version ✓'], ['Auth', 'claude auth status → exit 0'], ['Last test', '1-turn prompt · 2.1s']].map(([k, v]) => `<div style="background:var(--w-panel-2);border-radius:8px;padding:7px 9px"><div class="mut xs">${k}</div><span class="mono">${v}</span></div>`).join('')}</div>
          <div class="row">${btn('Test connection', 'sm', 'refresh')}${btn('Check for updates', 'sm ghost')}<span class="mut xs">Orqivo supports Claude Code 2.x (contract-tested). Users install and update it from Anthropic.</span></div></div>
        <div class="panel col"><div class="row">${pin(3)}<b class="h3">Connection mode</b></div>
          <div class="g2"><div class="opt-card ${usingCli ? '' : 'on'}"><div class="row">${ic('key')}<b>Anthropic API key</b>${m === 'cli_sub' ? '' : chip('Active', 'ok plain')}</div><span class="mut xs">Stored in OS keychain. Passed as ANTHROPIC_API_KEY to agent processes only.</span><div class="row"><div class="inp grow">sk-ant-•••• 7Hq2</div>${btn('Replace', 'sm')}${btn('Remove', 'sm ghost')}</div></div>
          <div class="opt-card ${usingCli ? 'on' : ''}" style="${m === 'key_only' ? 'opacity:.45' : ''}"><div class="row">${ic('term')}<b>My Claude Code sign-in</b>${usingCli ? chip('Active', 'ok plain') : chip(m === 'key_only' ? 'Not offered' : 'Optional', 'plain')}</div><span class="mut xs">Uses the login you made in Claude Code yourself. Orqivo never reads it. Interactive sessions only; schedules need an API key.</span>${btn('Open Claude Code login', 'sm', 'term')}</div></div></div>
        <div class="g2">
          <div class="panel col"><div class="row">${pin(4)}<b class="h3">Limits</b></div><div class="row sb"><span>Max parallel sessions</span>${sel('3')}</div><div class="row sb"><span>Default model preference</span>${sel('Let Claude Code decide')}</div><div class="row sb"><span>Default effort</span>${sel('high')}</div><div class="row sb"><span>Stop a task after</span>${sel('30 min')}</div></div>
          <div class="panel col" style="border-color:color-mix(in oklab,var(--ok) 40%,transparent)"><div class="row">${pin(5)}${ic('lock')}<b class="h3">Privacy promise</b></div><span class="mut">Orqivo never reads, stores or proxies your Claude credentials. Prompts and file contents go from Claude Code on this computer directly to Anthropic.</span></div>
        </div>
      </div></div>`);
  };

  /* ---------- Plan & billing ---------- */
  pages.billing = (S) => {
    const price = { p9: '$9', p15: '$15', p19: '$19', tbd: 'TBD' }[S.d('pro_price')] || '$15';
    const f = S.d('founding');
    const perk = f === 'lifetime50' ? 'Founding member: 50% off Pro for life' : f === 'year' ? 'Founding member: 1 year of Pro free' : 'Thanks for joining the beta';
    return shell(S, 'settings', `
    <div style="display:grid;grid-template-columns:190px minmax(0,1fr);gap:12px;height:100%">
      <div class="col" style="gap:2px">${['Account', 'Claude connection', 'Appearance', 'Notifications', 'Security & permissions', 'Data & privacy', 'Plan', 'Advanced'].map((t, i) => `<div class="nav ${i === 6 ? 'on' : ''}">${t}</div>`).join('')}</div>
      <div class="col" style="overflow:hidden">
        <span class="h1">Plan</span>
        <div class="panel row sb" style="border-color:var(--w-acc);padding:14px"><div class="col" style="gap:3px"><div class="row">${pin(1)}<b class="h2">Free beta</b>${chip('Everything unlocked', 'acc plain')}${chip('★ ' + perk, 'wait plain')}</div><span class="mut">Orqivo is free while in beta. You’ll get 30 days’ notice before any paid plan starts. Free stays free.</span></div>${btn('What’s coming', 'ghost')}</div>
        <div class="g4">${pin(2)}${[['Agents', '7', '∞', 14], ['Active workflows', '3', '∞', 9], ['Parallel sessions', '3', '∞', 18], ['History kept', '30 days', '∞', 22]].map(([k, v, l, w]) => `<div class="panel"><div class="mut xs">${k}</div><div class="row sb"><b class="h2">${v}</b><span class="mut xs">limit ${l}</span></div><div class="hbar" style="margin-top:6px"><i style="width:${w}%"></i></div></div>`).join('')}</div>
        <div class="panel row sb"><div class="row">${pin(3)}${tg(1)}<div class="col" style="gap:0"><b>Tell me when Pro launches</b><span class="mut xs">We’ll also ask 3 quick questions about what you’d pay for.</span></div></div></div>
        <div class="row">${pin(4)}<b class="h3">Later: plans (not built yet)</b>${chip('Phase 3', 'pro plain')}</div>
        <div class="g3" style="opacity:.75">${[['Free', '$0', ['Local agents & workspaces', 'Permissions & approvals', 'Basic workflows', 'Community templates']], ['Pro', price + '/mo', ['Unlimited schedules', 'Event triggers', 'Cloud runners (your API key)', 'Encrypted sync', 'Premium templates']], ['Team', 'per seat', ['Shared agents & workspaces', 'Team audit log & roles', 'SSO', 'Central billing']]]
          .map(([t, p, list]) => `<div class="panel dash col" style="gap:5px"><div class="row sb"><b>${t}</b><b>${p}</b></div>${list.map((x) => `<div class="check d"><i></i><span>${x}</span></div>`).join('')}</div>`).join('')}</div>
      </div></div>`, {});
  };

  /* ================================================================ */
  /* component specimens                                               */
  const mini = (S, html, style = '') => `<div class="wf ${light(S) ? 'light' : ''}" style="min-width:0;${style}">${html}</div>`;
  WF.components = (S) => [
    ['Status chips', 'One color per state, used everywhere (tables, cards, nodes).', mini(S, `<div class="row" style="flex-wrap:wrap;gap:6px">${['run', 'ok', 'wait', 'fail', 'idle', 'queue', 'paused'].map(status).join('')}</div>`), 'StatusChip status=“running”'],
    ['Permission chips & selector', 'Same three words in every screen.', mini(S, `<div class="col"><div class="row">${perm('r')}${perm('a')}${perm('x')}</div>${pillt(['Read-only', 'Assisted', 'Autonomous'], 1)}</div>`), 'PermissionLevel'],
    ['Agent card', 'Avatar, role, status, workspace, permission, metrics, actions.', mini(S, agentCard(AGENTS[0]), 'padding:10px'), 'AgentCard'],
    ['Tool-call chips', 'Collapsed by default; click to expand input/output.', mini(S, `<div class="col" style="gap:5px"><div class="tool">${ic('file')}<b>Read</b> src/** · 214 files<span class="ok">✓</span></div><div class="tool">${ic('term')}<b>Bash</b> npm test<span class="ok" style="color:var(--warn)">needs approval</span></div><div class="tool">${ic('globe')}<b>WebFetch</b> competitor.com/pricing<span class="ok">✓</span></div></div>`, 'padding:10px'), 'ToolCall'],
    ['Inline approval card', 'Appears in the session and in the Approvals inbox.', mini(S, `<div class="approve"><div class="row" style="margin-bottom:6px">${ic('alert')}<b>Run: npm test</b>${chip('Low risk', 'ok')}</div><div class="code">$ npm test -- --run</div><div class="row" style="margin-top:8px">${btn('Approve', 'ok sm', 'check')}${btn('Deny', 'sm danger')}${btn('Always allow', 'sm ghost')}</div></div>`, 'padding:10px'), 'ApprovalCard'],
    ['Diff viewer', 'Monaco diff in the real app; per-file accept / revert.', mini(S, `<div class="code"><span class="r">- const total = calc(items)</span><span class="a">+ const total = sumLineItems(items, opts)</span>  return total</div>`, 'padding:10px'), 'DiffView'],
    ['Workflow node', 'Color bar = node type; dot = run state.', mini(S, `<svg viewBox="0 0 280 70" style="width:100%"><rect x="6" y="6" width="130" height="58" rx="10" class="wfnode" style="stroke:var(--w-acc);stroke-width:2.5"/><rect x="6" y="14" width="4" height="42" rx="2" style="fill:var(--w-acc)"/><text x="18" y="30" style="font-size:13px;font-weight:650">Writing Agent</text><text x="18" y="50" class="m" style="font-size:11px">● running</text><circle cx="127" cy="15" r="3.5" style="fill:var(--info)"/><path d="M136 35 C160 35,160 35,170 35" style="stroke:var(--info);stroke-width:2.4;stroke-dasharray:6 5;fill:none"/><rect x="170" y="6" width="104" height="58" rx="10" class="wfnode" style="stroke-width:1.2"/><rect x="170" y="14" width="4" height="42" rx="2" style="fill:var(--warn)"/><text x="182" y="30" style="font-size:13px;font-weight:650">Approval</text><text x="182" y="50" class="m" style="font-size:11px">You · 24h</text></svg>`, 'padding:10px'), 'FlowNode'],
    ['KPI tile', 'Value, delta, sparkline.', mini(S, `<div class="g2">${kpi('Tasks', '247', '↑ 18.6%', 0, [3, 4, 4, 6, 5, 7, 8])}${kpi('Failed', '9', '↑ 2', 1, [1, 2, 1, 2, 3, 2, 3])}</div>`, 'padding:10px'), 'KpiTile'],
    ['Integration card', 'Toggle + auth state + usage.', mini(S, `<div class="panel row top" style="gap:10px"><div class="av" style="background:var(--w-panel-2);color:var(--w-ink)">${ic('gh')}</div><div class="grow col" style="gap:2px"><div class="row sb"><b>GitHub</b>${tg(1)}</div><span class="mut xs">Repos, issues, pull requests</span><span class="xs" style="color:var(--ok)">OAuth connected · 3 agents</span></div></div>`, 'padding:10px'), 'IntegrationCard'],
    ['Folder access tree', 'Per-folder None / Read / Write; protected paths locked.', mini(S, accessTree(), 'padding:10px'), 'FolderAccessTree'],
    ['Runtime pill states', 'Always in the top bar.', mini(S, `<div class="col"><span class="rt"><i></i>Claude · API key · healthy</span><span class="rt" style="border-color:color-mix(in oklab,var(--warn) 50%,transparent);background:color-mix(in oklab,var(--warn) 10%,transparent)"><i style="background:var(--warn)"></i>Claude Code · not signed in</span><span class="rt" style="border-color:color-mix(in oklab,var(--bad) 50%,transparent);background:color-mix(in oklab,var(--bad) 10%,transparent)"><i style="background:var(--bad)"></i>Claude Code not found · Install</span></div>`, 'padding:10px'), 'RuntimePill'],
    ['Stop-all + confirm', 'Two-step only when uncommitted changes exist.', mini(S, `<div class="col"><span class="stopall" style="align-self:flex-start">${ic('stop')} Stop all</span><div class="panel col" style="gap:6px"><b>Stop 2 running agents?</b><span class="mut xs">Sessions end now. Schedules pause. Uncommitted changes are kept (you can revert from each task).</span><div class="row">${btn('Stop all', 'sm danger')}${btn('Cancel', 'sm ghost')}</div></div></div>`, 'padding:10px'), 'KillSwitch'],
    ['Composer', 'Agent / workspace / model / effort pickers + attachments.', mini(S, composerSession(), 'padding:10px'), 'Composer'],
    ['Memory suggestion', 'Agents propose; the user decides.', mini(S, `<div class="approve"><div class="row">${ic('spark')}<b class="xs">Remember this?</b></div><div class="mut xs" style="margin:4px 0">“Prices are stored in cents; never use floats.”</div><div class="row">${btn('Save to workspace', 'ok sm')}${btn('Dismiss', 'sm ghost')}</div></div>`, 'padding:10px'), 'MemorySuggestion'],
    ['Command palette', 'Ctrl K, everything reachable by keyboard.', mini(S, `<div class="panel col" style="gap:4px"><div class="inp">${ic('search')} new task…</div>${[['spark', 'New task with Dev Assistant'], ['flow', 'Run workflow: Blog post pipeline'], ['stop', 'Stop all agents'], ['folder', 'Go to workspace: E-commerce']].map(([i, t], k) => `<div class="nav ${k === 0 ? 'on' : ''}">${ic(i)}${t}</div>`).join('')}</div>`, 'padding:10px'), 'CommandPalette'],
    ['Approval toast', 'OS notification + in-app toast when an agent waits.', mini(S, `<div class="panel row" style="gap:10px;box-shadow:0 10px 30px rgba(0,0,0,.3)">${av('R', 'c2')}<div class="grow col" style="gap:0"><b class="xs">Code Reviewer needs approval</b><span class="mut xs">Run: npm test · E-commerce</span></div>${btn('Review', 'pri sm')}</div>`, 'padding:10px'), 'Toast'],
    ['Plan gate (Phase 3 only)', 'Hidden during free beta. Later: lock + “Pro” on paid features.', mini(S, `<div class="panel row sb"><div class="row">${ic('lock')}<span>Event triggers</span></div>${chip('Pro', 'pro plain')}</div><div class="mut xs" style="margin-top:6px">can("workflows.eventTriggers") → false ⇒ show upgrade sheet</div>`, 'padding:10px'), 'PlanGate'],
    ['Empty state', 'Every list has one, with a primary action.', mini(S, `<div class="panel dash col" style="align-items:center;text-align:center;gap:6px">${ic('flow', 'lg2')}<b>No workflows yet</b><span class="mut xs">Chain agents into an automation that runs on schedule.</span><div class="row">${btn('Create workflow', 'pri sm', 'plus')}${btn('From template', 'sm')}</div></div>`, 'padding:10px'), 'EmptyState'],
  ];

  WF.icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.dot}</svg>`;
  WF.page = (key, S) => (pages[key] ? pages[key](S) : `<div class="empty">No wireframe for ${key}</div>`);
  WF.keys = Object.keys(pages);
})();
