(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  $('#yr').textContent = new Date().getFullYear();

  /* theme */
  const root = document.documentElement;
  const saved = localStorage.getItem('theme');
  if (saved) root.dataset.theme = saved;
  const toggleTheme = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', root.dataset.theme);
    drawGrid();
  };
  $('#themeBtn').onclick = toggleTheme;

  /* mobile menu */
  const navEl = $('#nav'), menuBtn = $('#menuBtn');
  const setMenu = o => { navEl.classList.toggle('open', o); menuBtn.setAttribute('aria-expanded', o); };
  menuBtn.onclick = () => setMenu(!navEl.classList.contains('open'));
  $$('.nav nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('scroll', () => navEl.classList.contains('open') && setMenu(false), { passive: true });

  /* progress + nav + roadmap fill */
  const road = $('#road'), fill = $('#roadFill');
  const links = $$('.nav nav a');
  const onScroll = () => {
    const h = document.documentElement;
    $('#progress').style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 + '%';
    let cur = '';
    $$('main section[id]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; });
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
    const r = road.getBoundingClientRect();
    fill.style.height = Math.max(0, Math.min(r.height, innerHeight * .6 - r.top)) + 'px';
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* reveal + counters */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    $$('[data-count]', e.target).forEach(countUp);
  }), { threshold: .12 });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
  function countUp(el) {
    const to = +el.dataset.count, t0 = performance.now(), d = 1400;
    const step = t => { const p = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    reduce ? (el.textContent = to) : requestAnimationFrame(step);
  }

  /* cursor glow + card spotlight + tilt */
  const glow = $('#glow');
  addEventListener('pointermove', e => { glow.style.transform = `translate(${e.clientX - 260}px,${e.clientY - 260}px)`; });
  $$('.card').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
      if (!c.classList.contains('wide') && !reduce)
        c.style.transform = `perspective(800px) rotateX(${(.5 - y / r.height) * 6}deg) rotateY(${(x / r.width - .5) * 6}deg) translateY(-3px)`;
    });
    c.addEventListener('pointerleave', () => c.style.transform = '');
  });
  $$('.stop').forEach(s => s.addEventListener('click', () => s.classList.toggle('open')));

  /* Baku clock */
  const clock = $('#clock');
  const tickClock = () => clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit' });
  tickClock(); setInterval(tickClock, 20000);

  /* i18n (EN / AZ) */
  const AZ = window.AZ || {};
  const qLang = new URLSearchParams(location.search).get('lang');
  let lang = (qLang === 'az' || qLang === 'en') ? qLang : (localStorage.getItem('lang') || (/^az/i.test(navigator.language) ? 'az' : 'en'));
  const t = s => (lang === 'az' && AZ[s]) || s;
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const textNodes = new Map();   // text node -> original (english) string
  function collectTextNodes() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (/[A-Za-z]/.test(n.nodeValue) && !n.parentElement.closest('[data-h],pre,script,style,canvas,#typed,.caret,.palette'))
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    while (w.nextNode()) if (!textNodes.has(w.currentNode)) textNodes.set(w.currentNode, w.currentNode.nodeValue);
  }
  const meta = { title: document.title, desc: $('meta[name="description"]').content };
  function applyLang() {
    collectTextNodes();
    document.documentElement.lang = lang;
    $$('[data-h]').forEach(el => {
      if (!el._en) el._en = el.innerHTML;
      const az = lang === 'az' && AZ[norm(el._en)];
      el.innerHTML = az || el._en;
    });
    textNodes.forEach((orig, n) => {
      const m = orig.match(/^(\s*)([\s\S]*?)(\s*)$/);
      n.nodeValue = m[1] + t(norm(orig)) + m[3];
    });
    document.title = lang === 'az' ? 'Shamkhal Huseynzade — Proqram mühəndisi' : meta.title;
    $('meta[name="description"]').content = lang === 'az'
      ? 'Shamkhal Huseynzade — Bakıda full-stack proqram mühəndisi. ICPC Global 2024 1/4 finalçısı, PASHA Hackathon 2026 3-cü yer.' : meta.desc;
    $('#langBtn').textContent = lang === 'az' ? 'EN' : 'AZ';
    inp.placeholder = t('Jump to… or run a command');
    $('#vizStat').textContent = vizMsg || t('Start ● top-left · Target ◆ bottom-right');
    $('#runViz').textContent = t('Run ▶');
    roleIdx = 0; ci = 0; del = false;
    if (!pal.hidden) render();
    if (location.search.includes('i18ndump')) {
      const pre = document.createElement('pre'); pre.id = 'i18ndump';
      pre.textContent = JSON.stringify([...new Set([...textNodes.values()].map(norm).concat($$('[data-h]').map(e => norm(e._en))))], null, 1);
      document.body.appendChild(pre);
    }
  }
  $('#langBtn').onclick = () => { lang = lang === 'az' ? 'en' : 'az'; localStorage.setItem('lang', lang); applyLang(); };
  let vizMsg = '';

  /* typed role */
  const ROLES = { en: ['Software Engineer', 'Full-stack Developer', 'API & Database Architect', 'ICPC Quarterfinalist'],
                  az: ['Proqram mühəndisi', 'Full-stack developer', 'API və verilənlər bazası memarı', 'ICPC 1/4 finalçısı'] };
  let roleIdx = 0, ci = 0, del = false;
  const typed = $('#typed');
  (function tick() {
    const w = ROLES[lang][roleIdx];
    typed.textContent = w.slice(0, ci += del ? -1 : 1);
    let t = del ? 35 : 75;
    if (!del && ci === w.length) { del = true; t = 1500; }
    else if (del && ci === 0) { del = false; roleIdx = (roleIdx + 1) % ROLES[lang].length; t = 350; }
    setTimeout(tick, reduce ? 99999 : t);
  })();
  if (reduce) typed.textContent = ROLES[lang][0];

  /* hero terminal */
  const lines = [
    ['c', '# whoami'],
    ['', '<span class="k">const</span> shamkhal = {'],
    ['', '  role: <span class="s">"Software Engineer"</span>,'],
    ['', '  stack: [<span class="s">"React"</span>, <span class="s">"Next.js"</span>, <span class="s">"Prisma"</span>, <span class="s">"PostgreSQL"</span>],'],
    ['', '  icpc: <span class="s">"Global Quarterfinalist 2024"</span>,'],
    ['', '  hackathon: <span class="s">"PASHA 2026 — 3rd place"</span>,'],
    ['', '};'],
  ];
  const term = $('#term');
  let li = 0;
  (function addLine() {
    if (li >= lines.length) return;
    const d = document.createElement('div');
    d.innerHTML = lines[li][0] === 'c' ? `<span class="c">${lines[li][1]}</span>` : lines[li][1];
    term.appendChild(d); li++;
    setTimeout(addLine, reduce ? 0 : 420);
  })();

  /* background constellation */
  const cv = $('#bg'), cx = cv.getContext('2d');
  let W, H, pts = [], mouse = { x: -999, y: -999 };
  function size() {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    const n = Math.min(90, Math.floor(W * H / 16000));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3 }));
  }
  addEventListener('resize', size); size();
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  (function frame() {
    cx.clearRect(0, 0, W, H);
    const col = css('--a');
    cx.fillStyle = col;
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
      cx.globalAlpha = .5; cx.beginPath(); cx.arc(p.x, p.y, 1.4, 0, 7); cx.fill();
    }
    cx.strokeStyle = col;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < 130) { cx.globalAlpha = (1 - d / 130) * .22; cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[j].x, pts[j].y); cx.stroke(); }
      }
      const m = Math.hypot(pts[i].x - mouse.x, pts[i].y - mouse.y);
      if (m < 170) { cx.globalAlpha = (1 - m / 170) * .5; cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(mouse.x, mouse.y); cx.stroke(); }
    }
    if (!reduce) requestAnimationFrame(frame);
  })();

  /* pathfinding playground */
  const gc = $('#grid'), g = gc.getContext('2d');
  const COLS = 40, ROWS = 16, CS = gc.width / COLS;
  gc.height = ROWS * CS;
  const S = [1, 1], T = [COLS - 2, ROWS - 2];
  let walls = new Set(), visited = new Map(), path = [], running = 0;
  const key = (x, y) => x + ',' + y;
  function drawGrid() {
    g.clearRect(0, 0, gc.width, gc.height);
    const line = css('--line'), a = css('--a'), b = css('--b'), c = css('--c'), text = css('--text');
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const k = key(x, y);
      g.globalAlpha = 1;
      if (walls.has(k)) g.fillStyle = text, g.globalAlpha = .75;
      else if (visited.has(k)) g.fillStyle = visited.get(k) % 2 ? a : b, g.globalAlpha = .35;
      else { g.strokeStyle = line; g.strokeRect(x * CS + .5, y * CS + .5, CS, CS); continue; }
      g.beginPath(); g.roundRect(x * CS + 2, y * CS + 2, CS - 4, CS - 4, 5); g.fill();
    }
    g.globalAlpha = 1; g.fillStyle = c;
    path.forEach(([x, y]) => { g.beginPath(); g.roundRect(x * CS + 4, y * CS + 4, CS - 8, CS - 8, 5); g.fill(); });
    g.fillStyle = c; g.beginPath(); g.arc(S[0] * CS + CS / 2, S[1] * CS + CS / 2, CS / 3, 0, 7); g.fill();
    g.fillStyle = '#ff6b8b'; g.save(); g.translate(T[0] * CS + CS / 2, T[1] * CS + CS / 2); g.rotate(Math.PI / 4);
    g.fillRect(-CS / 3.2, -CS / 3.2, CS / 1.6, CS / 1.6); g.restore();
  }
  function cell(e) {
    const r = gc.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / r.width * COLS), Math.floor((e.clientY - r.top) / r.height * ROWS)];
  }
  let painting = null;
  gc.addEventListener('pointerdown', e => {
    const [x, y] = cell(e); painting = !walls.has(key(x, y)); gc.setPointerCapture(e.pointerId); paint(e);
  });
  gc.addEventListener('pointermove', e => painting !== null && paint(e));
  gc.addEventListener('pointerup', () => painting = null);
  function paint(e) {
    const [x, y] = cell(e);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
    if ((x === S[0] && y === S[1]) || (x === T[0] && y === T[1])) return;
    painting ? walls.add(key(x, y)) : walls.delete(key(x, y));
    reset(false); drawGrid();
  }
  function reset(clearWalls) {
    running++; visited = new Map(); path = [];
    if (clearWalls) walls = new Set();
    vizMsg = ''; $('#vizStat').textContent = t('Start ● top-left · Target ◆ bottom-right');
  }
  $('#clearViz').onclick = () => { reset(true); drawGrid(); };
  $('#maze').onclick = () => {
    reset(true);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
      if (Math.random() < .28 && !(x < 3 && y < 3) && !(x > COLS - 4 && y > ROWS - 4)) walls.add(key(x, y));
    drawGrid();
  };
  $('#runViz').onclick = async () => {
    reset(false); const id = running; drawGrid();
    const algo = $('#algo').value, t0 = performance.now();
    const h = (x, y) => Math.abs(x - T[0]) + Math.abs(y - T[1]);
    const dist = new Map([[key(...S), 0]]), prev = new Map();
    let open = [[0, ...S]], order = 0, found = false;
    while (open.length && !found) {
      // pick next node: BFS = FIFO, Dijkstra = min dist, A* = min dist+heuristic
      let bi = 0;
      if (algo !== 'bfs') for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, x, y] = open.splice(bi, 1)[0], k = key(x, y);
      if (visited.has(k)) continue;
      visited.set(k, order++);
      if (x === T[0] && y === T[1]) { found = true; break; }
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const nx = x + dx, ny = y + dy, nk = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || walls.has(nk) || visited.has(nk)) continue;
        const nd = dist.get(k) + 1;
        if (nd < (dist.get(nk) ?? Infinity)) { dist.set(nk, nd); prev.set(nk, [x, y]); open.push([algo === 'astar' ? nd + h(nx, ny) : nd, nx, ny]); }
      }
      if (order % 3 === 0) { drawGrid(); await new Promise(r => setTimeout(r, reduce ? 0 : 8)); if (id !== running) return; }
    }
    if (found) { let c = T; while (c) { path.unshift(c); c = prev.get(key(...c)); } }
    drawGrid();
    const ms = (performance.now() - t0).toFixed(0);
    const A = algo.toUpperCase(), az = lang === 'az';
    vizMsg = found
      ? (az ? `${A}: yolun uzunluğu ${path.length - 1} · ${visited.size} xana araşdırıldı · ${ms}ms`
            : `${A}: path length ${path.length - 1} · ${visited.size} cells explored · ${ms}ms`)
      : (az ? `${A}: yol tapılmadı — hədəf divarlarla əhatə olunub (${visited.size} xana araşdırıldı)`
            : `${A}: no path — the target is walled off (${visited.size} cells explored)`);
    $('#vizStat').textContent = vizMsg;
  };
  g.roundRect || (CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); });
  drawGrid();

  /* command palette */
  const pal = $('#palette'), inp = $('#palInput'), list = $('#palList');
  const cmds = [
    ['Go to About', '#about'], ['Go to Experience', '#experience'], ['Go to Projects', '#projects'],
    ['Go to Competitive programming', '#cp'], ['Go to Roadmap', '#roadmap'], ['Go to Contact', '#contact'],
    ['Toggle theme', toggleTheme, 'action'],
    ['Download CV', () => $('a[download]').click(), 'action'],
    ['Send email', () => location.href = 'mailto:huseynzada.shamkhal@gmail.com', 'action'],
    ['Open GitHub', () => open('https://github.com/Shuseynzada', '_blank'), 'action'],
    ['Open LinkedIn', () => open('https://linkedin.com/in/samxal-huseynzada', '_blank'), 'action'],
  ];
  let shown = [], sel = 0;
  function render() {
    const q = inp.value.toLowerCase();
    shown = cmds.filter(c => t(c[0]).toLowerCase().includes(q)); sel = Math.min(sel, Math.max(0, shown.length - 1));
    list.innerHTML = shown.map((c, i) => `<li class="${i === sel ? 'sel' : ''}" data-i="${i}">${t(c[0])}<small>${t(typeof c[1] === 'string' ? 'jump' : 'run')}</small></li>`).join('');
  }
  function run(i) {
    const c = shown[i]; if (!c) return; close();
    typeof c[1] === 'string' ? (location.hash = c[1]) : c[1]();
  }
  const openP = () => { pal.hidden = false; inp.value = ''; sel = 0; render(); inp.focus(); };
  const close = () => pal.hidden = true;
  $('#openPalette').onclick = openP;
  pal.addEventListener('click', e => e.target === pal && close());
  list.addEventListener('click', e => { const li = e.target.closest('li'); li && run(+li.dataset.i); });
  inp.addEventListener('input', () => { sel = 0; render(); });
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openP() : close(); }
    if (pal.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % shown.length; render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % shown.length; render(); }
    if (e.key === 'Enter') run(sel);
  });
  applyLang();
})();
