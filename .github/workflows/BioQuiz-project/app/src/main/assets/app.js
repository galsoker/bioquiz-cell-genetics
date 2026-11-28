/* BioQuiz – cell biology & genetics quiz game (RTL, Hebrew). All data stays on the device (localStorage). */
(function () {
  'use strict';
  const Q = window.QUESTIONS || [];
  const LETTERS = ['א', 'ב', 'ג', 'ד'];
  const COLORS = ['#0D8A6A', '#064E3B', '#0E7490', '#7C3AED', '#DB2777', '#EA580C', '#16A34A', '#334155'];
  const KEY = 'bioquiz_v1';
  const IS_APP = /BioQuizApp/.test(navigator.userAgent);
  const app = document.getElementById('app');
  const CRS = { CELL: { name: 'ביולוגיה של התא', short: 'ביולוגיה של התא' }, GEN: { name: 'גנטיקה כללית ומולקולרית', short: 'גנטיקה' } };
  const LEC = { CELL: {}, GEN: {} };
  Q.forEach(q => { const L = LEC[q.lv]; (L[q.p] || (L[q.p] = { t: q.t, n: 0 })).n++; });
  const MAXP = { CELL: Math.max(...Object.keys(LEC.CELL).map(Number)), GEN: Math.max(...Object.keys(LEC.GEN).map(Number)) };
  const lkey = (lv, p) => lv + p;

  /* ------------------------------------------------ storage */
  const blank = () => ({ profile: null, points: 0, quizzes: [], seen: {}, topic: {}, level: { CELL: { a: 0, c: 0 }, GEN: { a: 0, c: 0 } }, friends: {}, bestStreak: 0, answered: 0, prefs: { mode: 'CELL', n: 10, scope: 'upto', order: 'rand', upto: { CELL: 0, GEN: 0 } } });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
  S.prefs = Object.assign(blank().prefs, S.prefs || {}); S.prefs.upto = Object.assign({ CELL: 0, GEN: 0 }, S.prefs.upto || {});
  const upto = lv => { const v = S.prefs.upto[lv]; return v >= 1 && v <= MAXP[lv] ? v : MAXP[lv]; };
  const inRange = q => S.prefs.scope === 'only' ? q.p === upto(q.lv) : q.p <= upto(q.lv);
  const poolFor = mode => Q.filter(q => (mode === 'MIX' || q.lv === mode) && inRange(q));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

  /* ------------------------------------------------ helpers */
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const md = s => esc(s)
    .replace(/&lt;(\/?)sup&gt;/g, '<$1sup>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^\w>])([A-Za-z][A-Za-z0-9.\-]*\+)(?![\w+])/g, '$1<bdi>$2</bdi>');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = n => Math.round(n).toLocaleString('he-IL');
  const avg = () => S.quizzes.length ? S.quizzes.reduce((s, q) => s + q.pct, 0) / S.quizzes.length : 0;
  const initial = n => (n || '?').trim().charAt(0).toUpperCase();
  const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); };
  const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };

  /* ------------------------------------------------ icons */
  const I = {
    logo: `<svg width="30" height="30" viewBox="0 0 32 32"><path d="M10 3c0 7 12 7 12 13S10 22 10 29" fill="none" stroke="#0D8A6A" stroke-width="2.8" stroke-linecap="round"/><path d="M22 3c0 7-12 7-12 13s12 6 12 13" fill="none" stroke="#064E3B" stroke-width="2.8" stroke-linecap="round"/><path d="M12.5 7.5h7M11.6 12h8.8M11.6 20h8.8M12.5 24.5h7" stroke="#14A67F" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="16" r="2.6" fill="#F5B301"/></svg>`,
    home: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#98A2B3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>`,
    trophy: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#98A2B3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>`,
    chart: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#98A2B3" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>`,
    x: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    ok: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>`,
    bad: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    clock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>`,
    share: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>`,
    plus: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    users: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0D8A6A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></svg>`,
    target: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0D8A6A" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="#0D8A6A"/></svg>`,
    bolt: `<svg width="14" height="14" viewBox="0 0 24 24" fill="#FFD34D"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`,
    crown: `<svg width="26" height="20" viewBox="0 0 26 20"><path d="M2 6l5.5 5L13 2l5.5 9L24 6l-2.5 12h-17z" fill="#F5B301" stroke="#C98A00" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
    trash: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>`,
    modeA: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0D8A6A" stroke-width="2" stroke-linecap="round"><ellipse cx="12" cy="12" rx="9.5" ry="8"/><circle cx="12.5" cy="11.5" r="3.2" fill="#B8E6D3"/><path d="M5.5 9.5c1 .8 1.6.2 2.4 1M16.8 16.2c.6-.9 1.4-.6 2-1.4M7 15.5h.01M17.5 8h.01"/></svg>`,
    modeP: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10s10 4 10 10"/><path d="M9 6h6M8.5 18h7" stroke-width="1.6"/></svg>`,
    modeM: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#064E3B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>`,
    bigTrophy: `<svg width="150" height="120" viewBox="0 0 150 120"><g fill="none" stroke-linecap="round"><path d="M22 30l8 6M128 30l-8 6M18 62h10M122 62h10M34 12l4 9M116 12l-4 9" stroke="#14A67F" stroke-width="4"/></g><circle cx="26" cy="46" r="4" fill="#F5B301"/><circle cx="125" cy="48" r="4" fill="#0D8A6A"/><circle cx="40" cy="92" r="3" fill="#0D8A6A"/><circle cx="112" cy="90" r="3" fill="#F5B301"/><path d="M52 18h46v26a23 23 0 0 1-46 0z" fill="#F5B301"/><path d="M98 24h12v8a14 14 0 0 1-14 14M52 24H40v8a14 14 0 0 0 14 14" fill="none" stroke="#F5B301" stroke-width="6"/><path d="M60 18h12v30a12 12 0 0 1-12-12z" fill="#FFD966"/><rect x="69" y="66" width="12" height="16" fill="#E0A100"/><rect x="56" y="82" width="38" height="10" rx="3" fill="#064E3B"/><rect x="50" y="92" width="50" height="12" rx="4" fill="#0D8A6A"/></svg>`
  };

  /* ------------------------------------------------ profile code (friends league, serverless) */
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36).slice(-6).padStart(6, '0'); }
  function b64e(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function myCode() {
    const p = S.profile;
    const body = b64e(JSON.stringify({ i: p.id, n: p.name, c: p.color, a: Math.round(avg() * 10) / 10, p: Math.round(S.points), q: S.quizzes.length, t: Date.now() }));
    return 'BQ1.' + body + '.' + hash(body);
  }
  function readCodes(text) {
    const re = /BQ1\.([A-Za-z0-9_-]+)\.([0-9a-z]{6})/g; let m, added = 0, updated = 0, bad = 0;
    while ((m = re.exec(text))) {
      if (hash(m[1]) !== m[2]) { bad++; continue; }
      try {
        const d = JSON.parse(b64d(m[1]));
        if (!d.i || d.i === S.profile.id) continue;
        const old = S.friends[d.i];
        if (old && old.t >= d.t) continue;
        S.friends[d.i] = { name: String(d.n).slice(0, 24), color: d.c, avg: +d.a || 0, pts: +d.p || 0, q: +d.q || 0, t: d.t };
        old ? updated++ : added++;
      } catch (e) { bad++; }
    }
    save();
    return { added, updated, bad };
  }
  function shareText(extra) {
    const lines = [];
    if (extra) lines.push(extra);
    lines.push(`🧬 אני מתחרה בביוקוויז – תרגול ביולוגיה של התא וגנטיקה!`);
    lines.push(`הממוצע שלי: ${Math.round(avg())}% · ${fmt(S.points)} נקודות · ${S.quizzes.length} מבחנים`);
    lines.push(`בוא להתחרות בי: פתח את ביוקוויז ← ליגת חברים ← "הוספת חבר", והדבק את הקוד הזה:`);
    lines.push(myCode());
    return lines.join('\n');
  }
  function doShare(text) {
    if (IS_APP) { location.href = 'app-share:' + encodeURIComponent(text); return; }
    if (navigator.share) { navigator.share({ text }).catch(() => copy(text)); return; }
    copy(text);
  }
  function copy(text) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { }
    ta.remove();
    if (!ok && navigator.clipboard) { navigator.clipboard.writeText(text).then(() => toast('הועתק ללוח')).catch(() => toast('לא הצלחנו להעתיק')); return; }
    toast(ok ? 'הועתק ללוח – הדבק בוואטסאפ או בהודעה' : 'לא הצלחנו להעתיק');
  }

  /* ------------------------------------------------ router */
  let screen = 'home', quiz = null, timerId = null, statsCourse = 'CELL';
  function go(s) { clearInterval(timerId); screen = s; render(); window.scrollTo(0, 0); }
  window.appBack = function () {
    if (document.querySelector('.overlay')) { document.querySelector('.overlay').remove(); return; }
    if (screen === 'quiz') { confirmQuit(); return; }
    if (screen !== 'home' && S.profile) { go('home'); return; }
    if (IS_APP) location.href = 'app-exit:';
  };

  function nav() {
    const b = (id, ic, t) => `<button class="${screen === id ? 'on' : ''}" data-go="${id}">${ic}<span>${t}</span></button>`;
    return `<nav class="nav">${b('home', I.home, 'בית')}${b('league', I.trophy, 'ליגת חברים')}${b('stats', I.chart, 'התקדמות')}</nav>`;
  }

  function render() {
    if (!S.profile) { app.innerHTML = welcome(); bindWelcome(); return; }
    if (screen === 'home') app.innerHTML = home() + nav();
    else if (screen === 'quiz') app.innerHTML = quizView();
    else if (screen === 'result') app.innerHTML = resultView();
    else if (screen === 'league') app.innerHTML = leagueView() + nav();
    else if (screen === 'stats') app.innerHTML = statsView() + nav();
    bind();
  }

  /* ------------------------------------------------ welcome */
  function welcome() {
    const nA = Q.filter(q => q.lv === 'CELL').length, nP = Q.length - nA;
    return `<div class="welcome screen">
      <div class="big">${I.logo.replace(/width="30" height="30"/, 'width="62" height="62"')}</div>
      <h1>ביוקוויז</h1>
      <p>שאלות אמריקאיות בביולוגיה של התא ובגנטיקה כללית ומולקולרית – לפי סדר המצגות<br>צוברים נקודות, לומדים מכל טעות ומתחרים בחברים</p>
      <div class="feat"><div><b>${Q.length}</b>שאלות</div><div><b>${nA}</b>תא</div><div><b>${nP}</b>גנטיקה</div></div>
      <div class="panel">
        <label>איך לקרוא לך בליגה?</label>
        <input class="field" id="nm" maxlength="20" placeholder="למשל: גל" autocomplete="off">
        <label>בחר צבע</label>
        <div class="colors">${COLORS.map((c, i) => `<button data-c="${c}" class="${i === 0 ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
        <button class="btn primary" id="startApp" disabled>יוצאים לדרך</button>
      </div></div>`;
  }
  function bindWelcome() {
    let color = COLORS[0];
    const nm = $('#nm'), b = $('#startApp');
    nm.addEventListener('input', () => b.disabled = nm.value.trim().length < 2);
    app.querySelectorAll('.colors button').forEach(el => el.onclick = () => { app.querySelectorAll('.colors button').forEach(x => x.classList.remove('on')); el.classList.add('on'); color = el.dataset.c; });
    b.onclick = () => { S.profile = { id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4), name: nm.value.trim(), color, created: Date.now() }; save(); go('home'); };
  }

  /* ------------------------------------------------ home */
  function rangeCard(lv) {
    const u = upto(lv), only = S.prefs.scope === 'only';
    const n = Q.filter(q => q.lv === lv && (only ? q.p === u : q.p <= u)).length;
    const all = !only && u === MAXP[lv];
    return `<button class="rng" data-pickrange="${lv}"><span class="num"><small>מצגת</small>${u}</span>
      <span class="tx"><b>${CRS[lv].short} · ${all ? 'כל המצגות' : only ? 'רק מצגת ' + u : 'מצגות 1–' + u}</b><small>${esc(LEC[lv][u].t)} · ${n} שאלות</small></span><span class="ed">שינוי</span></button>`;
  }
  function home() {
    const p = S.profile, nA = Q.filter(q => q.lv === 'CELL').length, nP = Q.length - nA;
    const m = S.prefs.mode, n = S.prefs.n, pool = poolFor(m).length;
    const hour = new Date().getHours(), greet = hour < 12 ? 'בוקר טוב' : hour < 18 ? 'צהריים טובים' : 'ערב טוב';
    const mode = (id, ic, cls, title, sub) => `<button class="mode ${m === id ? 'sel' : ''}" data-mode="${id}"><span class="ic ${cls}">${ic}</span><span class="tx"><b>${title}</b><small>${sub}</small></span><span class="chk">${m === id ? I.check : ''}</span></button>`;
    const ranges = m === 'MIX' ? rangeCard('CELL') + rangeCard('GEN') : rangeCard(m);
    return `<div class="screen">
      <div class="hero"><div class="topbar"><div class="brand"><div class="logo">${I.logo}</div><div><h1>ביוקוויז</h1><small>ביולוגיה של התא · גנטיקה</small></div></div>
      <div class="avatar" style="background:${p.color}" data-act="profile">${esc(initial(p.name))}</div></div>
      <div class="hello">${greet},<b>${esc(p.name)} 👋</b></div></div>
      <div class="stats"><div class="stat"><div class="v gold">${fmt(S.points)}</div><div class="k">נקודות</div></div>
      <div class="stat"><div class="v">${S.quizzes.length ? Math.round(avg()) + '%' : '—'}</div><div class="k">ממוצע ציונים</div></div>
      <div class="stat"><div class="v">${S.quizzes.length}</div><div class="k">מבחנים</div></div></div>
      <div class="section"><div class="sec-title"><h2>בחר קורס</h2><span>${Q.length} שאלות במאגר</span></div>
      ${mode('CELL', I.modeA, 'a', 'ביולוגיה של התא', `${nA} שאלות · ${MAXP.CELL} מצגות · אברונים, שלד התא, מחזור התא`)}
      ${mode('GEN', I.modeP, 'p', 'גנטיקה כללית ומולקולרית', `${nP} שאלות · ${MAXP.GEN} מצגות · הורשה, DNA, PCR, מוטציות`)}
      ${mode('MIX', I.modeM, 'm', 'מעורב', 'שאלות משני הקורסים בסדר אקראי')}</div>
      <div class="section"><div class="sec-title"><h2>אילו מצגות לתרגל?</h2><span>${pool} שאלות בטווח</span></div>
      <div class="seg sm" style="margin-bottom:10px"><button data-scope="upto" class="${S.prefs.scope !== 'only' ? 'on' : ''}">עד מצגת…</button><button data-scope="only" class="${S.prefs.scope === 'only' ? 'on' : ''}">רק מצגת אחת</button></div>
      ${ranges}</div>
      <div class="section"><div class="sec-title"><h2>מספר שאלות</h2><span>ללא הגבלת זמן</span></div>
      <div class="seg">${[10, 20, 30, 50].map(k => `<button data-n="${k}" class="${n === k ? 'on' : ''}">${k}</button>`).join('')}<button data-n="999" class="${n === 999 ? 'on' : ''}">הכל</button></div>
      <div class="seg sm" style="margin-top:10px"><button data-order="rand" class="${S.prefs.order !== 'seq' ? 'on' : ''}">סדר אקראי</button><button data-order="seq" class="${S.prefs.order === 'seq' ? 'on' : ''}">לפי סדר המצגות</button></div></div>
      <div class="section"><button class="btn primary" data-act="start">התחל מבחן ←</button></div>
      <div class="section"><div class="tile-grid">
        <button class="tile" data-act="weak"><div class="ic">${I.target}</div><b>חיזוק נקודות חולשה</b><small>10 שאלות מהמצגות שבהן טעית הכי הרבה (בטווח שבחרת)</small></button>
        <button class="tile" data-go="league"><div class="ic">${I.users}</div><b>ליגת חברים</b><small>${Object.keys(S.friends).length ? Object.keys(S.friends).length + ' חברים בליגה' : 'הזמן חברים להתחרות'}</small></button>
      </div></div></div>`;
  }
  function rangeSheet(lv) {
    const only = S.prefs.scope === 'only', u = upto(lv);
    const rows = Object.keys(LEC[lv]).map(Number).sort((a, b) => a - b).map(k => {
      const L = LEC[lv][k], st = S.topic[lkey(lv, k)], seen = Q.filter(q => q.lv === lv && q.p === k && S.seen[q.id]).length;
      const cls = (k === u ? 'cur ' : '') + ((only ? k === u : k <= u) ? 'in' : '');
      return `<button class="lec ${cls}" data-lec="${k}"><span class="n">${k}</span><span class="tx"><b>${esc(L.t)}</b><small>${L.n} שאלות · נענו ${seen}</small></span><span class="pc">${st && st.a ? Math.round(st.c / st.a * 100) + '%' : ''}</span></button>`;
    }).join('');
    sheet(`<h3>${CRS[lv].name}</h3><p>${only ? 'בחר מצגת אחת לתרגול.' : 'בחר עד איזו מצגת לתרגל – יוצגו שאלות מהמצגת הראשונה ועד המצגת שבחרת (כולל).'}</p>
      <div class="lec-list">${rows}</div><button class="btn soft" data-close>סגירה</button>`,
      el => {
        el.querySelectorAll('[data-lec]').forEach(b => b.onclick = () => { S.prefs.upto[lv] = +b.dataset.lec; save(); el.remove(); render(); });
        const cur = $('.lec.cur', el); cur && cur.scrollIntoView({ block: 'center' });
      });
  }

  /* ------------------------------------------------ quiz engine */
  function pick(mode, n, weak) {
    let pool = poolFor(mode);
    if (weak) {
      const keys = [...new Set(pool.map(q => lkey(q.lv, q.p)))];
      const acc = k => { const s = S.topic[k]; return s.c / s.a; };
      const worst = keys.filter(k => S.topic[k] && S.topic[k].a).sort((a, b) => acc(a) - acc(b)).slice(0, 4);
      if (!worst.length) return [];
      pool = pool.filter(q => worst.includes(lkey(q.lv, q.p)));
    }
    const ord = a => S.prefs.order === 'seq' && !weak ? a.slice().sort((x, y) => (x.lv === y.lv ? 0 : x.lv === 'CELL' ? -1 : 1) || x.p - y.p || Q.indexOf(x) - Q.indexOf(y)) : a;
    let unseen = shuffle(pool.filter(q => !S.seen[q.id])), seen = shuffle(pool.filter(q => S.seen[q.id]));
    if (!unseen.length && pool.length) { pool.forEach(q => delete S.seen[q.id]); save(); }
    let list = S.prefs.order === 'seq' && !weak ? ord(unseen).concat(ord(seen)).slice(0, n) : unseen.concat(seen).slice(0, n);
    list = S.prefs.order === 'seq' && !weak ? ord(list) : shuffle(list);
    return list.map(q => { const opts = shuffle([q.c, ...q.w]); return { q, opts, ci: opts.indexOf(q.c) }; });
  }
  function startQuiz(weak) {
    const mode = S.prefs.mode, n = weak ? 10 : S.prefs.n;
    const items = pick(mode, n, weak);
    if (!items.length) { toast(weak ? 'אין עדיין מספיק נתונים לחיזוק – שחק מבחן רגיל קודם' : 'אין שאלות בטווח שנבחר'); return; }
    quiz = { mode: weak ? 'WEAK' : mode, items, i: 0, sel: -1, done: false, ans: [], streak: 0, best: 0, pts: 0, start: Date.now() };
    go('quiz');
  }
  const modeName = m => ({ CELL: 'ביולוגיה של התא', GEN: 'גנטיקה', MIX: 'מבחן מעורב', WEAK: 'חיזוק נקודות חולשה' })[m];

  function quizView() {
    const it = quiz.items[quiz.i], q = it.q, n = quiz.items.length;
    const pct = (quiz.i + (quiz.done ? 1 : 0)) / n * 100;
    const opts = it.opts.map((o, k) => {
      let cls = '';
      if (quiz.done) { if (k === it.ci) cls = 'ok'; else if (k === quiz.sel) cls = 'bad'; else cls = 'dim'; }
      else if (k === quiz.sel) cls = 'sel';
      const s = cls === 'ok' ? I.ok : cls === 'bad' ? I.bad : '';
      return `<button class="opt ${cls}" data-o="${k}" ${quiz.done ? 'disabled' : ''}><span class="L">${LETTERS[k]}</span><span class="T">${md(o)}</span><span class="S">${s}</span></button>`;
    }).join('');
    let ex = '';
    if (quiz.done) {
      const last = quiz.ans[quiz.ans.length - 1];
      if (last.ok) ex = `<div class="explain ok"><h4>✓ נכון! +${last.pts} נקודות</h4><div class="why">${md(q.e)}</div></div>`;
      else if (last.revealed) ex = `<div class="explain info"><h4>💡 התשובה הנכונה</h4><div class="ans">${LETTERS[it.ci]}. ${md(q.c)}</div><div class="why"><b>למה?</b> ${md(q.e)}</div></div>`;
      else ex = `<div class="explain bad"><h4>✗ תשובה שגויה</h4><div class="ans">התשובה הנכונה: ${LETTERS[it.ci]}. ${md(q.c)}</div><div class="why"><b>למה?</b> ${md(q.e)}</div></div>`;
    }
    const btn = quiz.done
      ? `<button class="btn primary" data-act="next">${quiz.i + 1 < n ? 'לשאלה הבאה ←' : 'לתוצאות ←'}</button>`
      : `<div class="row"><button class="btn reveal" data-act="reveal">💡 גלה לי את התשובה</button><button class="btn primary" data-act="check" ${quiz.sel < 0 ? 'disabled' : ''}>בדוק תשובה</button></div>`;
    return `<div class="screen" style="padding-bottom:20px">
      <div class="qhead"><div class="t"><h3>${modeName(quiz.mode)}</h3><button class="x" data-act="quit">${I.x}</button></div>
      <div class="qmeta"><span>שאלה ${quiz.i + 1} מתוך ${n}</span>${quiz.streak >= 2 ? `<span class="streak">${I.bolt} רצף ${quiz.streak}</span>` : `<span></span>`}
      <span class="timer">⭐ ${fmt(quiz.pts)}</span></div>
      <div class="pbar"><i style="width:${pct}%"></i></div></div>
      <div class="qcard" id="qc"><div class="chips"><span class="chip lv ${q.lv === 'GEN' ? 'g' : ''}" style="direction:rtl">${CRS[q.lv].short}</span><span class="chip">מצגת ${q.p} · ${esc(q.t)}</span></div>
      <div class="qtext"><span class="qnum">${quiz.i + 1}.</span>${md(q.q)}</div></div>
      <div class="opts">${opts}</div>${ex}<div class="qfoot">${btn}</div></div>`;
  }
  function answer(revealed) {
    const it = quiz.items[quiz.i], q = it.q;
    const ok = !revealed && quiz.sel === it.ci;
    let pts = 0;
    if (ok) {
      quiz.streak++; quiz.best = Math.max(quiz.best, quiz.streak);
      pts = 10;
      if (quiz.streak >= 3) pts += Math.min(10, (quiz.streak - 2) * 2);
      quiz.pts += pts;
    } else quiz.streak = 0;
    quiz.ans.push({ id: q.id, ok, sel: revealed ? -1 : quiz.sel, revealed: !!revealed, pts, it });
    S.seen[q.id] = 1; S.answered++;
    const tp = S.topic[lkey(q.lv, q.p)] || (S.topic[lkey(q.lv, q.p)] = { a: 0, c: 0 }); tp.a++; if (ok) tp.c++;
    const lvS = S.level[q.lv] || (S.level[q.lv] = { a: 0, c: 0 }); lvS.a++; if (ok) lvS.c++;
    save();
    quiz.done = true;
    render();
    if (ok) { const g = document.createElement('div'); g.className = 'gain'; g.textContent = '+' + pts; document.body.appendChild(g); setTimeout(() => g.remove(), 1000); $('#qc').classList.add('pop'); vib(30); }
    else if (revealed) { setTimeout(() => { const e = $('.explain'); e && e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120); }
    else { $('#qc').classList.add('shake'); vib([60, 40, 60]); setTimeout(() => { const e = $('.explain'); e && e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120); }
  }
  function next() {
    if (quiz.i + 1 < quiz.items.length) { quiz.i++; quiz.sel = -1; quiz.done = false; render(); window.scrollTo(0, 0); }
    else finish();
  }
  function finish() {
    const n = quiz.items.length, c = quiz.ans.filter(a => a.ok).length, pct = Math.round(c / n * 100);
    const bonus = pct === 100 ? 50 : pct >= 90 ? 20 : 0;
    quiz.pts += bonus; quiz.bonus = bonus;
    S.points += quiz.pts; S.bestStreak = Math.max(S.bestStreak, quiz.best);
    S.quizzes.push({ ts: Date.now(), mode: quiz.mode, n, c, pct, pts: quiz.pts });
    if (S.quizzes.length > 500) S.quizzes.shift();
    save();
    quiz.result = { n, c, pct };
    go('result');
    if (pct >= 70) confetti();
  }
  function confirmQuit() {
    sheet(`<h3>לצאת מהמבחן?</h3><p>ההתקדמות במבחן הנוכחי לא תישמר בממוצע. התשובות שכבר ענית נספרות בסטטיסטיקה.</p>
      <div class="row"><button class="btn soft" data-close>להמשיך</button><button class="btn primary" id="qq">לצאת</button></div>`,
      el => { $('#qq', el).onclick = () => { el.remove(); quiz = null; go('home'); }; });
  }

  /* ------------------------------------------------ result */
  function resultView() {
    const r = quiz.result;
    const title = r.pct >= 90 ? 'מצוין! אתה מוכן למבחן 🧬' : r.pct >= 70 ? 'כל הכבוד!' : r.pct >= 50 ? 'לא רע – ממשיכים להתאמן' : 'צריך עוד קצת תרגול';
    const wrong = quiz.ans.filter(a => !a.ok), revealedN = quiz.ans.filter(a => a.revealed).length;
    const rev = wrong.map(a => `<div class="review"><div class="q">${md(a.it.q.q)}</div>
      <div class="your">${a.revealed ? '💡 ביקשת לגלות את התשובה' : '✗ ענית: ' + md(a.it.opts[a.sel])}</div>
      <div class="right">✓ נכון: ${md(a.it.q.c)}</div><div class="why">${md(a.it.q.e)}</div></div>`).join('');
    return `<div class="screen" style="padding-bottom:30px"><div class="res-wrap">
      <div class="res" id="res"><div class="confetti" id="cf"></div>${I.bigTrophy}
      <h2>${title}</h2><div class="score">${r.pct}%</div>
      <div class="sub">ענית נכון על <b>${r.c} מתוך ${r.n}</b> שאלות${revealedN ? ` · ${revealedN} תשובות נחשפו` : ''}</div>
      <div class="res-grid"><div><b>+${fmt(quiz.pts)}</b><small>נקודות</small></div><div><b>${quiz.best}</b><small>רצף שיא</small></div><div><b>${Math.round(avg())}%</b><small>ממוצע כללי</small></div></div>
      ${quiz.bonus ? `<div class="sub" style="margin-top:6px">כולל בונוס של <b>${quiz.bonus}</b> נקודות על ציון גבוה 🎉</div>` : ''}</div>
      <div style="margin-top:14px" class="row"><button class="btn primary" data-act="again">מבחן נוסף</button><button class="btn ghost" data-act="shareRes">${I.share} שתף ואתגר</button></div>
      <button class="btn soft" style="margin-top:10px" data-go="home">לדף הבית</button>
      ${wrong.length ? `<div class="sec-title" style="margin-top:22px"><h2>סקירת טעויות ותשובות שנחשפו</h2><span>${wrong.length} שאלות</span></div>${rev}` : `<div class="empty">אין טעויות במבחן הזה – מושלם! 🏆</div>`}
      </div></div>`;
  }
  function confetti() {
    const cf = $('#cf'); if (!cf) return;
    const cols = ['#0D8A6A', '#14A67F', '#F5B301', '#064E3B', '#7DD3B5'];
    for (let i = 0; i < 40; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%'; s.style.background = cols[i % cols.length];
      s.style.animationDelay = Math.random() * .8 + 's'; s.style.transform = `rotate(${Math.random() * 180}deg)`;
      cf.appendChild(s);
    }
  }

  /* ------------------------------------------------ league */
  function leagueView() {
    const me = { id: S.profile.id, name: S.profile.name, color: S.profile.color, avg: avg(), pts: S.points, q: S.quizzes.length, me: true };
    const list = [me, ...Object.entries(S.friends).map(([id, f]) => Object.assign({ id }, f))]
      .sort((a, b) => (b.q ? b.avg : -1) - (a.q ? a.avg : -1) || b.pts - a.pts);
    const top = list.slice(0, 3);
    const pod = (p, k) => p ? `<div class="pod p${k + 1}"><div class="av" style="background:${p.color}">${k === 0 ? `<span class="crown">${I.crown}</span>` : ''}${esc(initial(p.name))}</div><div class="nm">${esc(p.name)}${p.me ? ' (אני)' : ''}</div><div class="bar">${p.q ? Math.round(p.avg) + '%' : '—'}</div></div>` : '<div class="pod"></div>';
    const rows = list.map((p, k) => `<div class="lb-row ${p.me ? 'me' : ''}"><div class="rk">${k + 1}</div><div class="av" style="background:${p.color}">${esc(initial(p.name))}</div>
      <div class="nm"><b>${esc(p.name)}${p.me ? ' (אני)' : ''}</b><small>${fmt(p.pts)} נק׳ · ${p.q} מבחנים${p.t ? ' · עודכן ' + ago(p.t) : ''}</small></div>
      <div class="sc"><b>${p.q ? Math.round(p.avg) + '%' : '—'}</b><small>ממוצע</small></div>${p.me ? '' : `<button class="del" data-del="${p.id}">${I.trash}</button>`}</div>`).join('');
    return `<div class="screen"><div class="page-head"><h2>ליגת חברים</h2><p>הדירוג לפי ממוצע הציונים מאז ההצטרפות. שלחו זה לזה את הקוד האישי – והטבלה מתעדכנת אצל כולם.</p>
      ${list.length > 1 ? `<div class="podium">${pod(top[1], 1)}${pod(top[0], 0)}${pod(top[2], 2)}</div>` : ''}</div>
      <div class="section"><div class="row"><button class="btn primary" data-act="invite">${I.share} הזמנת חברים</button><button class="btn ghost" data-act="addFriend">${I.plus} הוספת חבר</button></div></div>
      <div class="section"><div class="lb">${rows}</div>
      ${list.length === 1 ? `<div class="empty">עדיין אין חברים בליגה.<br>לחצו על <b>הזמנת חברים</b> ושלחו את ההזמנה בוואטסאפ. כשחבר ישלח לכם בחזרה את הקוד שלו – הדביקו אותו ב<b>הוספת חבר</b>.</div>` : ''}
      <div class="card" style="margin-top:12px"><h3>איך זה עובד?</h3><div class="why" style="font-size:13.5px;line-height:1.7;color:var(--ink-2)">
      1. לוחצים על <b>הזמנת חברים</b> ושולחים את ההודעה עם הקוד האישי.<br>2. החבר מתקין את ביוקוויז ומדביק את הקוד שלכם ב<b>הוספת חבר</b>.<br>3. הוא שולח לכם את הקוד שלו, ואתם מדביקים אותו אצלכם.<br>4. אחרי כל כמה מבחנים, שתפו שוב את הקוד – כך הציונים מתעדכנים בטבלה.</div></div></div></div>`;
  }
  function ago(t) {
    const d = (Date.now() - t) / 60000;
    if (d < 60) return 'לפני ' + Math.max(1, Math.round(d)) + ' דק׳';
    if (d < 1440) return 'לפני ' + Math.round(d / 60) + ' שע׳';
    return 'לפני ' + Math.round(d / 1440) + ' ימים';
  }
  function addFriendSheet() {
    sheet(`<h3>הוספת חבר לליגה</h3><p>הדביקו כאן את ההודעה או את הקוד שהחבר שלח (מתחיל ב־BQ1). אפשר להדביק כמה קודים בבת אחת.</p>
      <textarea class="field" id="fc" rows="4" placeholder="הדביקו כאן…" style="resize:none;direction:ltr;text-align:left"></textarea>
      <button class="btn primary" id="fadd">הוסף לליגה</button>
      <p style="margin-top:16px;margin-bottom:6px"><b>הקוד האישי שלך</b></p><div class="codebox">${myCode()}</div>
      <button class="btn soft" id="fcopy">העתקת הקוד שלי</button>`,
      el => {
        $('#fadd', el).onclick = () => {
          const r = readCodes($('#fc', el).value);
          if (r.added || r.updated) { el.remove(); toast(r.added ? `נוספו ${r.added} חברים לליגה 🎉` : 'הציונים עודכנו'); render(); }
          else toast(r.bad ? 'הקוד לא תקין – בדקו שהועתק במלואו' : 'לא נמצא קוד חדש');
        };
        $('#fcopy', el).onclick = () => copy(myCode());
      });
  }

  /* ------------------------------------------------ stats */
  function statsView() {
    const lvs = ['CELL', 'GEN'];
    const tot = lvs.reduce((s, l) => s + (S.level[l] ? S.level[l].a : 0), 0), cor = lvs.reduce((s, l) => s + (S.level[l] ? S.level[l].c : 0), 0);
    const bar = (lbl, c, a, sub) => `<div class="bar-row"><div class="lbl"><span>${esc(lbl)}</span><span>${a ? Math.round(c / a * 100) + '%' : '—'} · ${c}/${a}</span></div><div class="track"><i style="width:${a ? c / a * 100 : 0}%"></i></div>${sub ? `<div style="font-size:11.5px;color:var(--muted);margin-top:3px">${sub}</div>` : ''}</div>`;
    const lvBar = l => { const v = S.level[l] || { a: 0, c: 0 }, cov = Q.filter(q => q.lv === l && S.seen[q.id]).length, all = Q.filter(q => q.lv === l).length; return bar(CRS[l].name, v.c, v.a, `כיסוי: ${cov} מתוך ${all} שאלות`); };
    const lc = statsCourse;
    const lecRows = Object.keys(LEC[lc]).map(Number).sort((a, b) => a - b).map(k => {
      const v = S.topic[lkey(lc, k)] || { a: 0, c: 0 }, cov = Q.filter(q => q.lv === lc && q.p === k && S.seen[q.id]).length;
      return bar(`${k}. ${LEC[lc][k].t}`, v.c, v.a, `נענו ${cov} מתוך ${LEC[lc][k].n} שאלות`);
    }).join('');
    const weak = Object.entries(S.topic).filter(([k, v]) => v.a >= 2 && /^(CELL|GEN)\d+$/.test(k)).sort((x, y) => x[1].c / x[1].a - y[1].c / y[1].a).slice(0, 6);
    const last = S.quizzes.slice(-10);
    const lbl = k => { const m = k.match(/^(CELL|GEN)(\d+)$/); return `${CRS[m[1]].short} · מצגת ${m[2]}: ${LEC[m[1]][m[2]] ? LEC[m[1]][m[2]].t : ''}`; };
    return `<div class="screen"><div class="page-head"><h2>ההתקדמות שלי</h2><p>${esc(S.profile.name)} · הצטרפת ב־${new Date(S.profile.created).toLocaleDateString('he-IL')}</p></div>
      <div class="section"><div class="stats" style="margin:0"><div class="stat"><div class="v">${tot ? Math.round(cor / tot * 100) + '%' : '—'}</div><div class="k">דיוק כללי</div></div>
      <div class="stat"><div class="v">${S.answered}</div><div class="k">שאלות שנענו</div></div><div class="stat"><div class="v gold">${S.bestStreak}</div><div class="k">רצף שיא</div></div></div></div>
      <div class="section"><div class="card"><h3>לפי קורס</h3>${lvBar('CELL')}${lvBar('GEN')}</div>
      <div class="card"><h3>לפי מצגת</h3><div class="tabs2"><button data-stc="CELL" class="${lc === 'CELL' ? 'on' : ''}">ביולוגיה של התא</button><button data-stc="GEN" class="${lc === 'GEN' ? 'on' : ''}">גנטיקה</button></div>${lecRows}</div>
      <div class="card"><h3>10 המבחנים האחרונים</h3>${last.length ? `<div class="hist">${last.map(q => `<div style="height:${Math.max(4, q.pct)}%"><span>${q.pct}</span></div>`).join('')}</div>` : '<div class="empty">עוד לא נערכו מבחנים</div>'}</div>
      <div class="card"><h3>מצגות לחיזוק</h3>${weak.length ? weak.map(([k, v]) => bar(lbl(k), v.c, v.a)).join('') : '<div class="empty">ענו על כמה שאלות כדי לראות כאן ניתוח</div>'}</div>
      <div class="row"><button class="btn soft" data-act="profile">עריכת פרופיל</button><button class="btn ghost" data-act="reset">איפוס נתונים</button></div></div></div>`;
  }
  function profileSheet() {
    let color = S.profile.color;
    sheet(`<h3>עריכת פרופיל</h3><input class="field" id="pn" maxlength="20" value="${esc(S.profile.name)}">
      <div class="colors">${COLORS.map(c => `<button data-c="${c}" class="${c === color ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
      <button class="btn primary" id="ps">שמירה</button>`,
      el => {
        el.querySelectorAll('.colors button').forEach(b => b.onclick = () => { el.querySelectorAll('.colors button').forEach(x => x.classList.remove('on')); b.classList.add('on'); color = b.dataset.c; });
        $('#ps', el).onclick = () => { const v = $('#pn', el).value.trim(); if (v.length < 2) return toast('שם קצר מדי'); S.profile.name = v; S.profile.color = color; save(); el.remove(); render(); };
      });
  }

  /* ------------------------------------------------ sheet + binding */
  function sheet(html, onReady) {
    const o = document.createElement('div'); o.className = 'overlay';
    o.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`;
    o.addEventListener('click', e => { if (e.target === o || e.target.hasAttribute('data-close')) o.remove(); });
    document.body.appendChild(o); onReady && onReady(o);
  }
  function bind() {
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { S.prefs.mode = b.dataset.mode; save(); render(); });
    app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { S.prefs.n = +b.dataset.n; save(); render(); });
    app.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => { S.prefs.scope = b.dataset.scope; save(); render(); });
    app.querySelectorAll('[data-order]').forEach(b => b.onclick = () => { S.prefs.order = b.dataset.order; save(); render(); });
    app.querySelectorAll('[data-pickrange]').forEach(b => b.onclick = () => rangeSheet(b.dataset.pickrange));
    app.querySelectorAll('[data-stc]').forEach(b => b.onclick = () => { statsCourse = b.dataset.stc; render(); });
    app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      if (quiz.done) return; quiz.sel = +b.dataset.o;
      app.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel');
      const ck = $('[data-act="check"]'); if (ck) ck.disabled = false;
    });
    app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { delete S.friends[b.dataset.del]; save(); render(); });
    app.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'start') startQuiz(false);
      else if (a === 'weak') startQuiz(true);
      else if (a === 'check') answer(false);
      else if (a === 'reveal') answer(true);
      else if (a === 'next') next();
      else if (a === 'quit') confirmQuit();
      else if (a === 'again') startQuiz(quiz && quiz.mode === 'WEAK');
      else if (a === 'shareRes') doShare(shareText(`השגתי ${quiz.result.pct}% ב${modeName(quiz.mode)} (${quiz.result.c}/${quiz.result.n}) 💪`));
      else if (a === 'invite') doShare(shareText());
      else if (a === 'addFriend') addFriendSheet();
      else if (a === 'profile') profileSheet();
      else if (a === 'reset') sheet(`<h3>לאפס את כל הנתונים?</h3><p>הנקודות, ההיסטוריה והחברים יימחקו מהמכשיר. אי אפשר לבטל את הפעולה.</p><div class="row"><button class="btn soft" data-close>ביטול</button><button class="btn primary" id="rr" style="background:#D92D20;box-shadow:none">איפוס</button></div>`,
        el => { $('#rr', el).onclick = () => { const p = S.profile; S = blank(); S.profile = p; save(); el.remove(); go('home'); }; });
    });
  }

  // codes passed in the URL hash (e.g. opened from a link) are imported automatically
  if (S.profile && location.hash.indexOf('BQ1.') >= 0) { const r = readCodes(decodeURIComponent(location.hash)); if (r.added) screen = 'league'; }
  render();
})();
