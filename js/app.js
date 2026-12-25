(function () {
  'use strict';
  const E = window.Engine, RT = window.RT;
  const $app = document.getElementById('app');
  let db = null;

  /* ───────── 공통 도구 ───────── */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem('vb.' + k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('vb.' + k, JSON.stringify(v)); } catch (e) { /* 저장 공간이 없어도 게임은 계속 */ } },
  };
  const cleanName = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 12);
  const myName = () => cleanName(store.get('name', ''));
  const newSeed = () => (crypto.getRandomValues(new Uint32Array(1))[0] >>> 0) || 1;
  const sec = ms => (ms / 1000).toFixed(1) + '초';

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function b64e(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(str) {
    const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0))));
  }
  const baseUrl = () => location.origin + location.pathname + location.search;
  async function share(url, text) {
    if (navigator.share) {
      try { await navigator.share({ title: '카이로스 Voca 배틀', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); toast('링크를 복사했습니다. 상대에게 붙여 넣어 보내세요.'); }
    catch (e) { window.prompt('아래 링크를 복사해 보내세요.', url); }
  }

  let cleanup = null;                              // 화면을 떠날 때 멈출 것(타이머·방 연결)
  function show(html, onLeave) {
    if (cleanup) { const c = cleanup; cleanup = null; c(); }
    cleanup = onLeave || null;
    $app.innerHTML = html;
    document.getElementById('who').textContent = myName();
    window.scrollTo(0, 0);
  }
  function setLeave(fn) { cleanup = fn; }

  /* ───────── 설정 설명 ───────── */
  function cfgLabel(cfg) {
    if (cfg.ids) return '틀린 낱말 복습 · ' + E.TYPES[cfg.type];
    const day = cfg.d1 ? (cfg.d1 === cfg.d2 ? 'DAY ' + cfg.d1 : 'DAY ' + cfg.d1 + '~' + cfg.d2) : '전체';
    return db.levels[cfg.lv] + ' · ' + day + ' · ' + E.TYPES[cfg.type];
  }
  function validCfg(c) {
    return c && Number.isInteger(c.lv) && c.lv >= 0 && c.lv < db.levels.length &&
      Number.isInteger(c.d1) && Number.isInteger(c.d2) && c.d1 >= 0 && c.d2 >= c.d1 && c.d2 <= db.days[c.lv] &&
      Object.prototype.hasOwnProperty.call(E.TYPES, c.type) && [10, 20, 30].includes(c.n) && Number.isInteger(c.seed);
  }
  function validResult(r) {
    return r && typeof r.n === 'string' && Number.isFinite(r.sc) && Number.isFinite(r.c) && Number.isFinite(r.ms);
  }

  /* ───────── 처음 화면 ───────── */
  function home() {
    const wrong = Object.keys(store.get('wrong', {})).length;
    show(`
      <section class="hero">
        <h1>수능 영어 어휘, <em>게임</em>으로 겨루기</h1>
        <p>평가원 6월·9월·수능 빈도순 어휘 · 기초 / 기본 / 심화</p>
      </section>
      <label class="field">별명 <input id="name" maxlength="12" placeholder="배틀에서 상대에게 보이는 이름" value="${esc(myName())}"></label>
      <nav class="menu">
        <button class="card primary" data-go="solo"><b>혼자 하기</b><span>단계·DAY를 골라 내 기록에 도전</span></button>
        <button class="card battle" data-go="battle"><b>배틀</b><span>도전장 링크 · 실시간 대결</span></button>
        <button class="card" data-go="wrong"><b>틀린 낱말 복습</b><span>${wrong ? wrong + '개가 쌓여 있습니다' : '아직 틀린 낱말이 없습니다'}</span></button>
        <button class="card" data-go="record"><b>내 기록</b><span>최고 점수와 최근 결과</span></button>
      </nav>`);
    document.getElementById('name').addEventListener('input', e => {
      store.set('name', cleanName(e.target.value));
      document.getElementById('who').textContent = myName();
    });
  }
  function needName() {
    if (myName()) return true;
    toast('배틀에서는 별명이 필요합니다. 먼저 별명을 적어 주세요.');
    home(); const el = document.getElementById('name'); if (el) el.focus();
    return false;
  }

  /* ───────── 문제 설정 ───────── */
  function setup(title, lead, startLabel, onStart) {
    const last = store.get('cfg', { lv: 1, d1: 1, d2: 1, type: 'm', n: 10 });
    const seg = (name, items, cur) => `<div class="seg" data-seg="${name}">` +
      items.map(([v, t]) => `<button type="button" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${t}</button>`).join('') + '</div>';
    show(`
      <h2>${title}</h2><p class="lead">${lead}</p>
      <div class="panel">
        <h3>단계</h3>${seg('lv', db.levels.map((l, i) => [i, l]), last.lv)}
        <h3>범위</h3>
        <div class="row">
          <select id="d1" aria-label="시작 DAY"></select><span>부터</span>
          <select id="d2" aria-label="끝 DAY"></select><span>까지</span>
        </div>
        <h3>문제 유형</h3>${seg('type', Object.entries(E.TYPES), last.type)}
        <p class="hint" id="typeHint"></p>
        <h3>문항 수</h3>${seg('n', [[10, '10문항'], [20, '20문항'], [30, '30문항']], last.n)}
      </div>
      <button class="btn big" id="go">${startLabel}</button>
      <button class="btn ghost" data-go="home">처음으로</button>`);
    const cur = { lv: last.lv, type: last.type, n: last.n };
    const d1 = document.getElementById('d1'), d2 = document.getElementById('d2');
    const hints = { m: '영어 낱말을 보고 알맞은 뜻을 고릅니다.', w: '뜻을 보고 알맞은 영어 낱말을 고릅니다.', b: '해석을 보고 예문의 빈칸에 들어갈 낱말을 고릅니다.', x: '세 가지 유형이 섞여 나옵니다.' };
    function fillDays(keep) {
      const max = db.days[cur.lv];
      let o = '<option value="0">전체</option>';
      for (let d = 1; d <= max; d++) o += `<option value="${d}">DAY ${d}</option>`;
      d1.innerHTML = o; d2.innerHTML = o.replace('<option value="0">전체</option>', '');
      d1.value = keep && last.d1 <= max ? last.d1 : 1;
      d2.value = keep && last.d2 <= max && last.d2 >= +d1.value ? last.d2 : (+d1.value || 1);
      syncDays();
    }
    function syncDays() {
      d2.disabled = d1.value === '0';
      if (+d2.value < +d1.value) d2.value = d1.value;
    }
    d1.addEventListener('change', syncDays); d2.addEventListener('change', () => { if (+d2.value < +d1.value) d1.value = d2.value; });
    $app.querySelectorAll('.seg').forEach(s => s.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      const k = s.dataset.seg; cur[k] = k === 'type' ? b.dataset.v : +b.dataset.v;
      if (k === 'lv') fillDays(false);
      if (k === 'type') document.getElementById('typeHint').textContent = hints[cur.type];
    }));
    fillDays(true); document.getElementById('typeHint').textContent = hints[cur.type];
    document.getElementById('go').addEventListener('click', () => {
      const a = +d1.value, cfg = { lv: cur.lv, d1: a, d2: a ? +d2.value : 0, type: cur.type, n: cur.n };
      store.set('cfg', cfg);
      cfg.seed = newSeed();
      const quiz = E.makeQuiz(db, cfg);
      if (quiz.length < 4) { toast('이 범위에서는 낼 수 있는 문제가 너무 적습니다. 범위를 넓혀 주세요.'); return; }
      onStart(cfg, quiz);
    });
  }

  /* ───────── 문제 풀기 ───────── */
  // opt = { label, rival: {name, total} | null, onProgress(state), onDone(result, log) }
  function play(quiz, opt) {
    const st = { i: 0, sc: 0, c: 0, combo: 0, ms: 0, log: [] };
    let timer = null, locked = false, t0 = 0, limit = 0, alive = true;
    show(`
      <div class="hud">
        <div><small>${esc(opt.label)}</small><b id="qno"></b></div>
        <div class="score"><small>점수</small><b id="sc">0</b></div>
      </div>
      ${opt.rival ? `<div class="rival"><span>${esc(opt.rival.name)}</span><div class="bar"><i id="rbar"></i></div><b id="rsc">0</b></div>` : ''}
      <div class="timebar"><i id="tbar"></i></div>
      <div id="q"></div>`, () => { alive = false; clearInterval(timer); });

    function render() {
      const q = quiz[st.i];
      limit = E.timeLimit(q.type) * 1000; locked = false;
      document.getElementById('qno').textContent = (st.i + 1) + ' / ' + quiz.length;
      const kind = { m: '알맞은 뜻은?', w: '알맞은 낱말은?', b: '빈칸에 들어갈 낱말은?' }[q.type];
      const head = q.type === 'b'
        ? `<p class="sent">${esc(q.prompt).replace('_____', '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>')}</p><p class="tr">${esc(q.sub)}</p>`
        : `<p class="word ${q.type === 'w' ? 'ko' : ''}">${esc(q.prompt)}</p><p class="pos">${esc(q.sub)}${q.type === 'm' && q.pron ? ' · ' + esc(q.pron) : ''}</p>`;
      document.getElementById('q').innerHTML = `
        <div class="qbox"><small class="kind">${kind}</small>${head}<p class="combo" id="combo"></p></div>
        <div class="choices">${q.choices.map((c, k) => `<button data-k="${k}"><i>${k + 1}</i><span>${esc(c)}</span></button>`).join('')}</div>`;
      document.querySelectorAll('.choices button').forEach(b => b.addEventListener('click', () => answer(+b.dataset.k)));
      t0 = performance.now();
      clearInterval(timer);
      timer = setInterval(() => {
        const left = Math.max(0, 1 - (performance.now() - t0) / limit);
        const bar = document.getElementById('tbar');
        if (bar) { bar.style.width = (left * 100) + '%'; bar.classList.toggle('low', left < 0.3); }
        if (left <= 0) answer(-1);
      }, 50);
    }

    function answer(k) {
      if (locked || !alive) return;
      locked = true; clearInterval(timer);
      const q = quiz[st.i], used = Math.min(performance.now() - t0, limit), ok = k === q.answer;
      st.combo = ok ? st.combo + 1 : 0;
      const got = E.points(ok, 1 - used / limit, st.combo);
      st.sc += got; st.c += ok ? 1 : 0; st.ms += Math.round(used);
      st.log.push({ q, pick: k, ok });
      document.querySelectorAll('.choices button').forEach(b => {
        const n = +b.dataset.k; b.disabled = true;
        if (n === q.answer) b.classList.add('right'); else if (n === k) b.classList.add('wrong');
      });
      document.getElementById('sc').textContent = st.sc;
      document.getElementById('combo').textContent = ok
        ? '+' + got + (st.combo > 1 ? ' · ' + st.combo + '연속 정답' : '')
        : (k < 0 ? '시간 초과' : '오답') + ' · ' + q.word + ' ' + q.pos + ' ' + q.mean;
      document.getElementById('combo').className = 'combo ' + (ok ? 'ok' : 'no');
      st.i++;
      if (opt.onProgress) opt.onProgress(st);
      setTimeout(() => {
        if (!alive) return;
        if (st.i < quiz.length) render();
        else opt.onDone({ sc: st.sc, c: st.c, ms: st.ms, total: quiz.length }, st.log);
      }, ok ? 700 : 1700);
    }

    window.addEventListener('keydown', onKey);
    function onKey(e) {
      if (!alive) { window.removeEventListener('keydown', onKey); return; }
      if (e.key >= '1' && e.key <= '4') answer(+e.key - 1);
    }
    render();
    return {
      rival(r) {                                    // 실시간 대결: 상대 진행 표시
        const bar = document.getElementById('rbar'), sc = document.getElementById('rsc');
        if (bar && r) { bar.style.width = Math.min(100, (r.idx || 0) / quiz.length * 100) + '%'; sc.textContent = r.sc || 0; }
      },
    };
  }

  /* ───────── 결과 저장·복습 목록 ───────── */
  function saveWrong(log) {
    const wrong = store.get('wrong', {});
    log.forEach(l => { if (l.ok) delete wrong[l.q.sid]; else wrong[l.q.sid] = (wrong[l.q.sid] || 0) + 1; });
    store.set('wrong', wrong);
  }
  function saveRecord(cfg, res, kind) {
    const label = cfgLabel(cfg);
    if (!cfg.ids) {
      const best = store.get('best', {}), key = [cfg.lv, cfg.d1, cfg.d2, cfg.type, cfg.n].join('|');
      if (!best[key] || res.sc > best[key].sc) best[key] = { sc: res.sc, c: res.c, total: res.total, label: label + ' · ' + cfg.n + '문항', at: Date.now() };
      store.set('best', best);
    }
    const hist = store.get('hist', []);
    hist.unshift({ kind, label, sc: res.sc, c: res.c, total: res.total, at: Date.now() });
    store.set('hist', hist.slice(0, 30));
  }
  function reviewList(log) {
    return '<h3>문제 다시 보기</h3><ol class="review">' + log.map(l => `
      <li class="${l.ok ? 'ok' : 'no'}">
        <div><b>${esc(l.q.word)}</b> <small>${esc(l.q.pos)}</small> ${esc(l.q.mean)}<span class="mark">${l.ok ? '정답' : '오답'}</span></div>
        <p>${esc(l.q.ex)}</p><p class="tr">${esc(l.q.tr)}</p>
      </li>`).join('') + '</ol>';
  }
  const scoreCard = (res, name) => `
    <div class="result">
      ${name ? `<small>${esc(name)}</small>` : ''}
      <b>${res.sc}<i>점</i></b>
      <span>${res.c} / ${res.total} 정답 · ${sec(res.ms)}</span>
    </div>`;
  function versus(a, b, total) {                   // a = 나, b = 상대
    const w = E.compare(a, b);
    const cell = (r, win) => `<div class="${win ? 'win' : ''}"><small>${esc(r.n)}</small><b>${r.sc}</b><span>${r.c} / ${total} 정답 · ${sec(r.ms)}</span></div>`;
    return `<p class="verdict ${w > 0 ? 'won' : w < 0 ? 'lost' : ''}">${w > 0 ? '승리!' : w < 0 ? '아쉽게 졌습니다' : '무승부'}</p>
      <div class="versus">${cell(a, w > 0)}<i>VS</i>${cell(b, w < 0)}</div>
      <p class="hint">점수가 같으면 맞힌 수, 그다음 걸린 시간이 짧은 쪽이 이깁니다.</p>`;
  }

  /* ───────── 혼자 하기 ───────── */
  function solo() {
    setup('혼자 하기', '단계와 범위를 고르고 시작하세요.', '시작', (cfg, quiz) => runSolo(cfg, quiz));
  }
  function runSolo(cfg, quiz) {
    play(quiz, {
      label: cfgLabel(cfg),
      onDone(res, log) {
        saveWrong(log); saveRecord(cfg, res, cfg.ids ? '복습' : '혼자');
        show(`<h2>결과</h2><p class="lead">${esc(cfgLabel(cfg))}</p>${scoreCard(res)}
          <button class="btn big" id="again">같은 설정으로 한 번 더</button>
          ${cfg.ids ? '' : '<button class="btn" id="chal">이 문제로 도전장 보내기</button>'}
          <button class="btn ghost" data-go="home">처음으로</button>${reviewList(log)}`);
        document.getElementById('again').addEventListener('click', () => {
          const c = Object.assign({}, cfg, { seed: newSeed() });
          if (c.ids) c.ids = Object.keys(store.get('wrong', {}));
          const q = E.makeQuiz(db, c);
          if (q.length < 1) { toast('남은 문제가 없습니다.'); home(); return; }
          runSolo(c, q);
        });
        const ch = document.getElementById('chal');
        if (ch) ch.addEventListener('click', () => { if (needName()) sendChallenge(cfg, res); });
      },
    });
  }
  function wrongReview() {
    const ids = Object.keys(store.get('wrong', {})).filter(id => db.byId[id]);
    if (!ids.length) { toast('틀린 낱말이 없습니다.'); return; }
    const cfg = { ids, type: 'm', n: Math.min(ids.length, 20), seed: newSeed() };
    const quiz = E.makeQuiz(db, cfg);
    if (!quiz.length) { toast('낼 수 있는 문제가 없습니다.'); return; }
    runSolo(cfg, quiz);
  }
  function record() {
    const best = Object.values(store.get('best', {})).sort((a, b) => b.at - a.at), hist = store.get('hist', []);
    const day = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate(); };
    show(`<h2>내 기록</h2>
      <h3>최고 점수</h3>${best.length ? '<ul class="list">' + best.map(b => `<li><span>${esc(b.label)}</span><b>${b.sc}점</b><small>${b.c}/${b.total}</small></li>`).join('') + '</ul>' : '<p class="hint">아직 기록이 없습니다.</p>'}
      <h3>최근 결과</h3>${hist.length ? '<ul class="list">' + hist.map(h => `<li><span>${day(h.at)} · ${esc(h.kind)} · ${esc(h.label)}</span><b>${h.sc}점</b><small>${h.c}/${h.total}</small></li>`).join('') + '</ul>' : '<p class="hint">아직 기록이 없습니다.</p>'}
      <p class="hint">기록은 이 기기의 브라우저에만 저장됩니다.</p>
      <button class="btn ghost" data-go="home">처음으로</button>`);
  }

  /* ───────── 배틀 메뉴 ───────── */
  function battle() {
    if (!needName()) return;
    const on = RT.available();
    show(`<h2>배틀</h2><p class="lead">같은 문제를 풀어 점수로 겨룹니다.</p>
      <nav class="menu">
        <button class="card battle" id="mk"><b>도전장 보내기</b><span>내가 먼저 풀고 링크를 보내면, 상대가 같은 문제로 도전합니다</span></button>
        <button class="card ${on ? 'battle' : 'off'}" id="rtHost"><b>실시간 대결 — 방 만들기</b><span>${on ? '방 번호를 알려 주고 동시에 시작합니다' : '준비 중 (실시간 서버 설정 전)'}</span></button>
        <button class="card ${on ? '' : 'off'}" id="rtJoin"><b>실시간 대결 — 방 들어가기</b><span>${on ? '상대가 알려 준 방 번호 6자리를 입력합니다' : '준비 중 (실시간 서버 설정 전)'}</span></button>
      </nav>
      <button class="btn ghost" data-go="home">처음으로</button>`);
    document.getElementById('mk').addEventListener('click', () =>
      setup('도전장 보내기', '먼저 풀어서 점수를 낸 뒤, 같은 문제를 상대에게 보냅니다.', '시작', (cfg, quiz) =>
        play(quiz, { label: '도전장 · ' + cfgLabel(cfg), onDone(res, log) { saveWrong(log); saveRecord(cfg, res, '도전장'); sendChallenge(cfg, res, log); } })));
    const off = () => toast('실시간 대결은 서버 설정을 마친 뒤에 열립니다.');
    document.getElementById('rtHost').addEventListener('click', () => (on ? rtHost() : off()));
    document.getElementById('rtJoin').addEventListener('click', () => (on ? rtJoinForm('') : off()));
  }

  /* ───────── 도전장 링크 ───────── */
  const pack = (cfg, a, b) => {
    const o = { v: db.version, s: cfg.seed, l: cfg.lv, d: [cfg.d1, cfg.d2], t: cfg.type, n: cfg.n, a };
    if (b) o.b = b;
    return baseUrl() + '#c=' + b64e(o);
  };
  function sendChallenge(cfg, res, log) {
    const a = { n: myName(), sc: res.sc, c: res.c, ms: res.ms, total: res.total };
    const url = pack(cfg, a);
    show(`<h2>도전장 준비 완료</h2><p class="lead">${esc(cfgLabel(cfg))} · ${res.total}문항</p>${scoreCard(res, myName())}
      <p class="hint">아래 링크를 받은 사람은 <b>같은 문제</b>를 같은 순서로 풉니다. 내 점수는 상대가 다 풀 때까지 보이지 않습니다.</p>
      <input class="link" id="link" readonly value="${esc(url)}">
      <button class="btn big" id="send">도전장 보내기 (공유·복사)</button>
      <button class="btn ghost" data-go="home">처음으로</button>${log ? reviewList(log) : ''}`);
    document.getElementById('send').addEventListener('click', () => share(url, myName() + '님이 어휘 배틀 도전장을 보냈습니다. 같은 문제로 겨뤄 보세요!'));
    document.getElementById('link').addEventListener('focus', e => e.target.select());
  }
  function openChallenge(code) {
    let p;
    try { p = b64d(code); } catch (e) { p = null; }
    const cfg = p && { lv: p.l, d1: p.d && p.d[0], d2: p.d && p.d[1], type: p.t, n: p.n, seed: p.s };
    if (!p || !validCfg(cfg) || !validResult(p.a) || (p.b && !validResult(p.b))) {
      show('<h2>도전장을 열 수 없습니다</h2><p class="lead">링크가 잘렸거나 잘못되었습니다. 보낸 사람에게 링크를 다시 받아 주세요.</p><button class="btn" data-go="home">처음으로</button>');
      return;
    }
    p.a.n = cleanName(p.a.n) || '도전자';
    const stale = p.v !== db.version
      ? '<p class="warn">이 도전장은 어휘 자료가 바뀌기 전에 만들어졌습니다. 보낸 사람과 문제가 다를 수 있으니, 새 도전장을 받아 겨루는 것이 정확합니다.</p>' : '';
    if (p.b) {                                       // 결과 회신 링크: 두 사람 결과만 보여 준다
      p.b.n = cleanName(p.b.n) || '상대';
      const mine = myName() && myName() === p.b.n ? [p.b, p.a] : [p.a, p.b];
      show(`<h2>배틀 결과</h2><p class="lead">${esc(cfgLabel(cfg))} · ${cfg.n}문항</p>${stale}${versus(mine[0], mine[1], p.a.total || cfg.n)}
        <button class="btn big" data-go="battle">새 도전장 만들기</button><button class="btn ghost" data-go="home">처음으로</button>`);
      return;
    }
    show(`<h2>도전장이 도착했습니다</h2>
      <div class="invite"><b>${esc(p.a.n)}</b>님이 보낸 도전장<br><span>${esc(cfgLabel(cfg))} · ${cfg.n}문항</span></div>${stale}
      <p class="hint">같은 문제를 풀고 나면 ${esc(p.a.n)}님의 점수와 비교합니다.</p>
      <label class="field">내 별명 <input id="name" maxlength="12" placeholder="결과에 표시될 이름" value="${esc(myName())}"></label>
      <button class="btn big" id="accept">도전 받기</button><button class="btn ghost" data-go="home">처음으로</button>`);
    document.getElementById('accept').addEventListener('click', () => {
      const name = cleanName(document.getElementById('name').value);
      if (!name) { toast('별명을 적어 주세요.'); return; }
      store.set('name', name);
      const quiz = E.makeQuiz(db, cfg);
      if (!quiz.length) { toast('문제를 만들 수 없습니다.'); return; }
      play(quiz, {
        label: p.a.n + '님의 도전장',
        onDone(res, log) {
          saveWrong(log); saveRecord(cfg, res, '도전장');
          const b = { n: name, sc: res.sc, c: res.c, ms: res.ms, total: res.total };
          const back = pack(cfg, p.a, b);
          show(`<h2>배틀 결과</h2><p class="lead">${esc(cfgLabel(cfg))} · ${res.total}문항</p>${stale}${versus(b, p.a, res.total)}
            <button class="btn big" id="back">결과를 ${esc(p.a.n)}님에게 보내기</button>
            <button class="btn" data-go="battle">내가 도전장 만들기</button>
            <button class="btn ghost" data-go="home">처음으로</button>${reviewList(log)}`);
          document.getElementById('back').addEventListener('click', () => share(back, name + '님이 도전장을 풀었습니다. 결과를 확인해 보세요!'));
        },
      });
    });
  }

  /* ───────── 실시간 대결 ───────── */
  const player = () => ({ name: myName(), idx: 0, sc: 0, c: 0, ms: 0, done: false, left: false });
  function rtError(msg) {
    show(`<h2>실시간 대결</h2><p class="warn">${esc(msg)}</p><button class="btn" data-go="battle">배틀 메뉴로</button>`);
  }
  function rtHost() {
    setup('실시간 대결 — 방 만들기', '문제 범위를 정하면 방 번호가 만들어집니다.', '방 만들기', async (cfg) => {
      try {
        let code, room;
        for (let k = 0; k < 5; k++) {
          code = String(100000 + (newSeed() % 900000));
          room = await RT.open(code);
          const old = await room.get();
          if (!old || !old.created || room.now() - old.created > 2 * 3600 * 1000) break;
          room = null;
        }
        if (!room) { rtError('방을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.'); return; }
        await room.set({ cfg: Object.assign({ v: db.version }, cfg), created: room.now(), startAt: 0, host: player() });
        rtLobby(room, code, 'host');
      } catch (e) { rtError('실시간 서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.'); }
    });
  }
  function rtJoinForm(code) {
    if (!needName()) return;
    show(`<h2>실시간 대결 — 방 들어가기</h2><p class="lead">상대가 알려 준 방 번호 6자리를 입력하세요.</p>
      <input class="code" id="code" inputmode="numeric" maxlength="6" placeholder="000000" value="${esc(code)}">
      <button class="btn big" id="join">들어가기</button><button class="btn ghost" data-go="battle">배틀 메뉴로</button>`);
    document.getElementById('join').addEventListener('click', async () => {
      const c = document.getElementById('code').value.replace(/\D/g, '');
      if (c.length !== 6) { toast('방 번호 6자리를 입력해 주세요.'); return; }
      try {
        const room = await RT.open(c), r = await room.get();
        if (!r || !r.cfg || !r.host) { toast('그 번호의 방이 없습니다. 번호를 다시 확인해 주세요.'); return; }
        if (r.cfg.v !== db.version) { rtError('방을 만든 기기와 어휘 자료 판이 다릅니다. 두 기기 모두 새로고침한 뒤 방을 다시 만들어 주세요.'); return; }
        if (r.guest || r.startAt) { toast('이미 두 사람이 들어가 있는 방입니다.'); return; }
        if (!validCfg(r.cfg)) { rtError('방 설정을 읽을 수 없습니다. 방을 다시 만들어 주세요.'); return; }
        await room.update({ guest: player() });
        rtLobby(room, c, 'guest');
      } catch (e) { rtError('실시간 서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.'); }
    });
  }
  function rtLobby(room, code, me) {
    const other = me === 'host' ? 'guest' : 'host';
    let started = false, cfg = null, tick = null;
    const link = baseUrl() + '#r=' + code;
    show(`<h2>실시간 대결 대기실</h2>
      <div class="invite">방 번호<br><b class="roomcode">${esc(code)}</b><span id="rcfg"></span></div>
      <div class="versus lobby"><div><small>나</small><b>${esc(myName())}</b></div><i>VS</i><div><small>상대</small><b id="opp">기다리는 중…</b></div></div>
      <p class="hint" id="rmsg"></p>
      ${me === 'host' ? '<button class="btn" id="inv">방 번호 보내기 (공유·복사)</button><button class="btn big" id="start" disabled>시작</button>' : ''}
      <button class="btn ghost" data-go="battle">나가기</button>`,
    () => { clearInterval(tick); if (!started) { room.update({ [me + '/left']: true }); room.off(); } });
    room.onLeave(me);
    if (me === 'host') {
      document.getElementById('inv').addEventListener('click', () => share(link, myName() + '님이 실시간 어휘 대결에 초대했습니다. 방 번호 ' + code));
      document.getElementById('start').addEventListener('click', () => room.update({ startAt: room.now() + 4000 }));
    }
    room.on(r => {
      if (!r || started) return;
      cfg = r.cfg;
      const opp = r[other], msg = document.getElementById('rmsg'); if (!msg) return;
      document.getElementById('rcfg').textContent = cfgLabel(cfg) + ' · ' + cfg.n + '문항';
      const here = opp && !opp.left;
      document.getElementById('opp').textContent = here ? opp.name : (opp ? '나갔습니다' : '기다리는 중…');
      const sb = document.getElementById('start'); if (sb) sb.disabled = !here || !!r.startAt;
      if (!r.startAt) {
        msg.textContent = me === 'host' ? (here ? '상대가 들어왔습니다. 시작을 누르세요.' : '상대에게 방 번호를 알려 주세요.') : '방장이 시작하기를 기다리는 중입니다.';
        return;
      }
      clearInterval(tick);
      tick = setInterval(() => {
        const left = r.startAt - room.now();
        if (left > 0) { msg.innerHTML = '<b class="count">' + Math.ceil(left / 1000) + '</b>'; return; }
        clearInterval(tick); started = true; room.off();
        rtPlay(room, me, other, cfg, opp);
      }, 100);
    });
  }
  function rtPlay(room, me, other, cfg, opp) {
    const quiz = E.makeQuiz(db, cfg);
    let mine = null, myLog = null, latest = { [other]: opp }, shownEnd = false;
    const ui = play(quiz, {
      label: '실시간 · ' + cfgLabel(cfg),
      rival: { name: cleanName(opp.name) || '상대' },
      onProgress(st) { room.update({ [me + '/idx']: st.i, [me + '/sc']: st.sc, [me + '/c']: st.c, [me + '/ms']: st.ms }); },
      onDone(res, log) {
        mine = res; myLog = log; saveWrong(log); saveRecord(cfg, res, '실시간');
        room.update({ [me + '/done']: true });
        finish();
      },
    });
    const stopPlay = cleanup;                      // play()가 걸어 둔 타이머 정리
    const leave = () => { room.update({ [me + '/left']: true }); room.off(); };
    setLeave(() => { stopPlay(); leave(); });
    room.on(r => { if (!r) return; latest = r; if (!mine) ui.rival(r[other]); else finish(); });

    function finish() {
      const o = latest[other] || {}, oppName = cleanName(o.name) || '상대';
      const a = { n: myName(), sc: mine.sc, c: mine.c, ms: mine.ms };
      const tail = `<button class="btn big" data-go="battle">배틀 메뉴로</button><button class="btn ghost" data-go="home">처음으로</button>${reviewList(myLog)}`;
      if (o.done) {
        if (shownEnd) return; shownEnd = true;
        stopPlay(); setLeave(null); room.off();
        show(`<h2>실시간 대결 결과</h2><p class="lead">${esc(cfgLabel(cfg))} · ${quiz.length}문항</p>
          ${versus(a, { n: oppName, sc: o.sc || 0, c: o.c || 0, ms: o.ms || 0 }, quiz.length)}${tail}`);
        return;
      }
      const el = document.getElementById('wait');
      const text = o.left ? esc(oppName) + '님이 대결에서 나갔습니다.' : esc(oppName) + '님이 푸는 중… ' + (o.idx || 0) + ' / ' + quiz.length + ' · ' + (o.sc || 0) + '점';
      if (el) { el.innerHTML = text; return; }
      stopPlay(); setLeave(null);
      show(`<h2>내 결과</h2>${scoreCard(mine, myName())}<p class="hint" id="wait">${text}</p>${tail}`, leave);
    }
  }

  /* ───────── 시작 ───────── */
  const routes = { home, solo, battle, wrong: wrongReview, record };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    if (location.hash) history.replaceState(null, '', baseUrl());
    routes[b.dataset.go]();
  });
  function route() {
    const h = location.hash;
    if (h.startsWith('#c=')) openChallenge(h.slice(3));
    else if (h.startsWith('#r=') && RT.available()) rtJoinForm(h.slice(3).replace(/\D/g, '').slice(0, 6));
    else home();
  }
  window.addEventListener('hashchange', route);

  fetch('data/voca.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => { db = E.prepare(data); route(); })
    .catch(() => { $app.innerHTML = '<p class="warn">어휘 자료를 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.</p>'; });
})();
