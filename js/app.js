/* 수능 보카 배틀 — 화면과 게임 진행 */
(function () {
  'use strict';
  var E = window.Engine, RT = window.RT, Chars = window.Chars, Goods = window.Goods, Sfx = window.Sfx;
  var $app = document.getElementById('app'), $layer = document.getElementById('layer'), $toast = document.getElementById('toast');
  var db = null, KIND = { e: '알맞은 뜻을 고르세요', k: '알맞은 영어 단어를 고르세요', c: '빈칸에 들어갈 낱말(원형)을 고르세요' };
  var NICK_MAX = 10;

  /* ==================== 도구 ==================== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function obj(v, d) { return v && typeof v === 'object' && !Array.isArray(v) ? v : d; }
  function cnt(v) { return int(v, 0, 1e9) ? v : 0; }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 공간이 없어도 게임은 계속 */ } }
  function seed() { return Math.floor(Math.random() * 1e9); }
  function sec(ms) { return (ms / 1000).toFixed(1) + '초'; }
  function nick(s) { return (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, NICK_MAX) || '이름 없음'; }
  function charId(a) { return Chars.list.some(function (c) { return c.id === a; }) ? a : Chars.list[0].id; }
  function int(v, lo, hi) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= lo && v <= hi; }
  var toastT;
  function toast(msg) { $toast.textContent = msg; $toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { $toast.classList.remove('on'); }, 2600); }

  function enc(o) {
    var b = new TextEncoder().encode(JSON.stringify(o)), s = '';
    b.forEach(function (x) { s += String.fromCharCode(x); });
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function dec(t) {
    try {
      var s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(b));
    } catch (e) { return null; }
  }
  function linkTo(hash) { return location.href.split('#')[0] + '#' + hash; }

  /* ==================== 내 정보 ==================== */
  var me = obj(load('vb_me', null), {}); me = { n: me.n ? nick(me.n) : '', a: charId(me.a) };
  var last = obj(load('vb_last', null), { p: 'b200', t: 'x', n: 10, l: 0, a: 1, b: 1, tab: 'set' });
  var rec, wrong, xp, daily;
  /* 다른 탭에서 바뀐 기록을 덮어쓰지 않도록, 고치기 직전마다 저장된 값을 다시 읽는다 */
  function sync() {
    var r = obj(load('vb_rec', null), {}), w = obj(load('vb_wrong', null), {}), d = obj(load('vb_daily', null), {});
    rec = { play: cnt(r.play), w: cnt(r.w), l: cnt(r.l), d: cnt(r.d) };
    wrong = {};                                // { 뜻ID: { s 단계, due 복습 날짜(자정, ms) } }
    Object.keys(w).forEach(function (id) { var x = w[id]; if (x && int(x.s, 1, 9) && typeof x.due === 'number') wrong[id] = { s: x.s, due: x.due }; });
    xp = cnt(load('vb_xp', 0));
    daily = { k: cnt(d.k), score: cnt(d.score), run: cnt(d.run) };
  }
  sync();
  function hist() { var h = load('vb_hist', []); return Array.isArray(h) ? h.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  Sfx.setLevel(load('vb_snd', load('vb_mute', false) ? 0 : 2));
  function buzz(p) { try { if (Sfx.level() && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* 진동이 없는 기기 */ } }

  function dayStart(plus) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + (plus || 0)); return d.getTime(); }
  /* 배틀 등급: 모든 게임에서 얻은 점수를 쌓아 9등급에서 1등급까지 오른다 */
  var STEP = [0, 3000, 8000, 16000, 28000, 45000, 70000, 110000, 170000], gradeUp = 0;
  function grade(x) { for (var i = STEP.length - 1; i > 0; i--) if (x >= STEP[i]) return 9 - i; return 9; }
  function addXp(n) { sync(); var a = grade(xp); xp += n; save('vb_xp', xp); gradeUp = grade(xp) < a ? grade(xp) : 0; }
  function gradeNote() { var n = settle(); return n + gradeNow(); }
  function gradeNow() { return gradeUp ? '<p class="up">배틀 등급이 ' + gradeUp + '등급으로 올랐습니다</p>' : ''; }
  function gradeBar() {
    var g = grade(xp), i = 9 - g, lo = STEP[i], hi = STEP[i + 1], pct = hi ? Math.round((xp - lo) / (hi - lo) * 100) : 100;
    return '<div class="grade"><b>배틀 ' + g + '등급</b><div class="gbar"><i style="width:' + pct + '%"></i></div><span>' + (hi ? (g - 1) + '등급까지 ' + (hi - xp).toLocaleString('ko-KR') + '점' : '최고 등급') + '</span></div>';
  }
  /* 오늘의 도전: 날짜가 씨앗이라 그날은 모두 같은 문제를 푼다 */
  function dateKey(t) { var d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function dailyCfg() {
    var d = new Date(), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), o = db.packs._order;
    return { v: db.v, p: o[n % o.length], t: 'x', n: 10, s: dateKey(d) };
  }
  function dailyRun() { return daily.k === dateKey(Date.now()) || daily.k === dateKey(dayStart(-1)) ? daily.run : 0; }
  function interval(stage) { var r = db.review.filter(function (x) { return x[0] === stage; })[0]; return r ? r[1] : 1; }
  function wrongIds() { return Object.keys(wrong).filter(function (id) { return db.byId[id] !== undefined; }); }
  function dueIds() { var t = dayStart(); return wrongIds().filter(function (id) { return wrong[id].due <= t; }); }
  function markWrong(id) { wrong[id] = { s: 1, due: dayStart(interval(1)) }; }
  function markReview(id, ok) {                 // 복습 결과를 엑셀 '복습 설정' 표대로 반영
    var w = wrong[id]; if (!w) return;
    if (!ok) { markWrong(id); return; }
    if (w.s >= db.review.length) { delete wrong[id]; return; }
    w.s += 1; w.due = dayStart(interval(w.s));
  }

  /* ==================== 화면 틀 ==================== */
  var acts = {}, layActs = {}, screen = '', silent = false, backTo = null;
  var $live = document.getElementById('live');
  function say(t) { $live.textContent = t; }
  function mark(el) {                            // 다시 그린 뒤 같은 단추를 찾기 위한 표시
    if (!el || !$app.contains(el)) return null;
    if (el.id) return '#' + el.id;
    return el.dataset && el.dataset.a ? '[data-a="' + el.dataset.a + '"]' + (el.dataset.v !== undefined ? '[data-v="' + el.dataset.v.replace(/["\\]/g, '\\$&') + '"]' : '') : null;
  }
  function show(name, html, handlers) {
    if (name !== 'result') { gradeUp = 0; fresh = false; }
    if (name !== 'setup') choosing = null;
    var same = screen === name, keep = same ? mark(document.activeElement) : null, el;
    screen = name; acts = handlers || {};
    $app.innerHTML = html;
    if (!same) window.scrollTo(0, 0);
    if (keep) { el = $app.querySelector(keep); if (el) el.focus({ preventScroll: true }); }
    else if (!same && (el = $app.querySelector('h1'))) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
    if (name !== 'home') pushIn();
    syncPresence();
  }
  function pushIn() { if (history.state !== 'in') history.pushState('in', ''); }
  function cleanHash() { if (location.hash) history.replaceState(history.state, '', location.href.split('#')[0]); }
  /* 창이 떠 있는 동안 뒤쪽 화면은 눌리지 않게 한다 */
  function layer(html, handlers) {
    if (!$layer.innerHTML) backTo = document.activeElement;
    layActs = handlers || {}; $layer.innerHTML = html; $app.inert = true;
    var f = $layer.querySelector('input, button'); if (f) { f.focus(); if (screen === 'home') pushIn(); }
  }
  function closeLayer() {
    if (!$layer.innerHTML) return;
    layActs = {}; $layer.innerHTML = ''; $app.inert = false;
    if (backTo && backTo.isConnected && $app.contains(backTo)) backTo.focus({ preventScroll: true });
    backTo = null;
  }
  function escapable() { return !!$layer.innerHTML && (layActs.vol || layActs.x === closeLayer || layActs.no === closeLayer); }
  var OWN = { opt: 1, av: 1, pk: 1, vol: 1, hear: 1, gift: 1 };   // 자기 소리가 따로 있는 단추
  var EVERY = { gift: function () { openGift(); }, my: function () { keepNick(); myView(); } };   // 여러 화면에 나오는 단추
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    Sfx.unlock();
    var set = $layer.contains(b) ? layActs : acts, f = set[b.dataset.a] || (set === acts && EVERY[b.dataset.a]);
    if (f) { if (!OWN[b.dataset.a]) Sfx.play('tap'); f(b.dataset.v, b); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    Sfx.unlock();
    if (e.key === 'Escape' && escapable()) { closeLayer(); return; }
    if (e.key === 'Enter' && e.target.id === 'nk') { layActs.ok(); return; }
    if (e.key === 'Enter' && e.target.id === 'code') { acts.join(); return; }
    if (!G || G.locked || $layer.innerHTML || !/^[1-4]$/.test(e.key)) return;
    answer(+e.key - 1);
  });
  window.addEventListener('popstate', function () {
    if (history.state === null && /^#[cvr]=/.test(location.hash)) return;   // 새 링크가 들어온 것: hashchange에서 연다
    cleanHash();
    if (silent) { silent = false; if (screen !== 'home') pushIn(); return; }
    if (escapable()) { closeLayer(); if (screen !== 'home') pushIn(); return; }
    leaveAll(); home();
  });
  window.addEventListener('hashchange', function () { if (/^#[cvr]=/.test(location.hash)) { leaveAll(); route(); } });

  function top(title) { return '<header class="top"><button class="back" data-a="back" aria-label="뒤로">←</button><h1>' + esc(title) + '</h1></header>'; }
  function cfgLine(cfg) { var d = E.describe(db, cfg); return '<div class="cfgline"><span>' + esc(d.range) + '</span><span>' + d.type + '</span><span>' + d.count + '</span></div>'; }
  function cfgText(cfg) { var d = E.describe(db, cfg); return d.range + ', ' + d.type + ', ' + d.count; }

  function leaveAll() { making = null; stopGame(); closeLayer(); leaveRoom(true); cancelPending(true); }

  /* ==================== 홈 ==================== */
  function home() {
    if (room || pending || asking || making) leaveAll();
    goOffline(); cleanHash(); sync();
    if (history.state === 'in' && !silent) { silent = true; history.back(); }
    var due = dueIds().length, all = wrongIds().length;
    var plays = rec.w + rec.l + rec.d;
    show('home',
      '<section class="hero">' + Chars.scene() + doll() + '<h1><span>수능 보카 배틀</span></h1></section>' +
      '<div class="me">' + Chars.svg(me.a) + '<div style="flex:1;min-width:0"><label for="nick">닉네임</label>' + titleChip() +
      '<input id="nick" maxlength="' + NICK_MAX + '" placeholder="닉네임 입력" autocomplete="off" value="' + esc(me.n) + '"></div>' +
      '<button class="mine" data-a="my">' + (wear() ? Goods.svg('jacket', db.packs[wear()].univ, UNIV[wear()]).replace('role="img"', 'aria-hidden="true"') : '') + '<span>내 페이지</span></button></div>' +
      gradeBar() +
      '<div class="avs" role="group" aria-label="캐릭터 고르기">' + Chars.list.map(function (c) {
        return '<button data-a="av" data-v="' + c.id + '" aria-pressed="' + (c.id === me.a) + '">' + Chars.svg(c.id).replace('role="img"', 'aria-hidden="true"') + '<small>' + c.name + '</small></button>'; }).join('') + '</div>' +
      '<button class="daily" data-a="daily"><span><strong>오늘의 도전</strong><small>' + (daily.k === dateKey(Date.now()) ? '오늘 기록 ' + daily.score + '점' : db.packs[dailyCfg().p].name + ' 10문항, 하루 한 번') + '</small></span>' +
      '<em>' + (dailyRun() ? '연속 ' + dailyRun() + '일' : '도전하기') + '</em></button>' +
      '<section class="sec"><h2>오늘의 미션</h2>' + weekRow() + '<div class="list mis">' + missions().map(function (m) {
        return '<button data-a="mis" data-v="' + m[0] + '"' + (m[2] >= m[3] ? ' class="ok"' : '') + '><b>' + m[1] + '</b><span>' + (m[2] >= m[3] ? '완료' : m[2] + '/' + m[3]) + '</span></button>'; }).join('') + '</div>' +
      '<p class="note" style="margin-top:8px">미션 하나에 300점, 셋을 모두 마치면 500점을 더 받아 배틀 등급이 오릅니다.</p></section>' +
      '<section class="sec"><h2>배틀</h2><div class="duel">' +
      '<button class="tile live" data-a="live"><strong>실시간 접속자와 배틀</strong><small>지금 들어온 사람에게 도전</small>' + Chars.icon('swords') + '</button>' +
      '<button class="tile link" data-a="link"><strong>친구에게 도전장</strong><small>먼저 풀고 링크 보내기</small>' + Chars.icon('phone') + '</button></div></section>' +
      '<section class="sec"><h2>대학 도전</h2><div class="univ">' + db.packs._univ.slice(0, 3).map(univTile).join('') + '</div><button class="btn alt" data-a="univs" style="margin-top:14px">15개 대학 모두 보기 (합격 ' + db.packs._univ.filter(passed).length + ')</button>' +
      '<p class="note" style="margin-top:8px">대학 이름은 앱에서 정한 난이도 이름이며, 해당 대학이 만들거나 인증한 어휘가 아닙니다.</p></section>' +
      '<section class="sec"><h2>혼자 하기</h2><div class="duel">' +
      '<button class="tile surv" data-a="surv"><strong>서바이벌</strong><small>' + (stats().exam ? '최고 ' + RANK[stats().exam] : '하트 3개로 어디까지 갈까') + '</small>' + Chars.icon('heart') + '</button>' +
      '<button class="tile speed" data-a="speed"><strong>60초 스피드</strong><small>' + (topSpeed() ? '최고 ' + topSpeed() + '개' : '1분 동안 몇 개나 맞힐까') + '</small>' + Chars.icon('watch') + '</button></div><div class="list" style="margin-top:12px">' +
      '<button data-a="study"><b>단어 학습</b><span>DAY별 카드</span></button>' +
      '<button data-a="solo"><b>혼자 게임</b><span>10문항·20문항</span></button>' +
      '<button data-a="wrong"><b>틀린 단어</b>' + (due ? '<span class="badge">오늘 복습 ' + due + '</span>' : '<span>' + all + '개</span>') + '</button></div></section>' +
      '<div class="foot"><button class="ghost" data-a="hist">' + (plays ? '배틀 ' + plays + '전 ' + rec.w + '승 ' + rec.l + '패' + (rec.d ? ' ' + rec.d + '무' : '') : '배틀 기록') + '</button><button class="ghost" data-a="help">게임 방법</button>' +
      '<button class="ghost" data-a="sound">효과음 ' + VOL[Sfx.level()] + '</button></div>',
      {
        av: function (v) { keepNick(); me.a = v; save('vb_me', me); Sfx.play('cry', v); home(); },
        live: function () { if (needNick()) lobby(); },
        link: function () { if (needNick()) setup({ kind: 'link' }); },
        univ: univMenu, univs: function () { keepNick(); univView(); },
        daily: function () { keepNick(); startDaily(); },
        surv: function () { keepNick(); survMenu(); }, speed: function () { keepNick(); speedMenu(); },
        mis: function (v) {
          keepNick();
          if (v === 'univ') univView(); else if (v === 'exam') survMenu(); else if (v === 'speed') speedMenu(); else if (v === 'daily') startDaily();
          else if (v === 'link') { if (needNick()) setup({ kind: 'link' }); } else setup({ kind: 'solo' });
        },
        hist: function () { keepNick(); histView(); },
        help: help,
        solo: function () { keepNick(); setup({ kind: 'solo' }); },
        study: function () { keepNick(); study(); },
        wrong: function () { keepNick(); wrongView(); },
        sound: function () { keepNick(); soundView(); }
      });
    document.getElementById('nick').addEventListener('change', keepNick);
  }
  function keepNick() { var i = document.getElementById('nick'); if (i) { me.n = i.value.trim() ? nick(i.value) : ''; save('vb_me', me); } }
  function needNick() {
    keepNick();
    if (me.n) return true;
    toast('닉네임을 먼저 적어 주세요');
    var i = document.getElementById('nick'); if (i) i.focus();
    return false;
  }
  /* 명패 색(앱에서 정한 색). img/univ.js에 사진이 있으면 명패 대신 사진을 쓴다 */
  var UNIV = { u_snu: '#1F3A8A', u_yonsei: '#2A74C0', u_korea: '#A3172F', u_sogang: '#B4283C', u_skku: '#1B6B41', u_hanyang: '#1B5FA8',
    u_ewha: '#0E6B4F', u_cau: '#3350B5', u_khu: '#96263A', u_hufs: '#0F6A85', u_uos: '#3A6FC4', u_konkuk: '#2E7D4F', u_dongguk: '#C2610C', u_hongik: '#2B4570', u_sook: '#4F56C0' };
  var pass = obj(load('vb_pass', null), {});     // { 대학 묶음: 가장 높은 정답률(%) } — PASS 이상만 합격으로 친다
  var PASS = 90;
  function passed(id) { return cnt(pass[id]) >= PASS; }
  function passMark(n) { return Math.ceil(n * PASS / 100); }
  function univRun(cfg, r) { return !!(cfg && cfg.p && db.packs[cfg.p].g === 'univ' && r.qs.length >= 10); }
  function univArt(id) {
    var img = (window.VB_UNIV_IMG || {})[id];
    if (img) return '<img class="uimg" src="' + esc(img) + '" alt="" loading="lazy">';
    return Chars.flag(db.packs[id].univ, UNIV[id], db.packs._univ.indexOf(id) % 3);
  }
  function univTile(id) {
    return '<button class="tile" data-a="univ" data-v="' + id + '">' + univArt(id) + ((window.VB_UNIV_IMG || {})[id] ? '<strong>' + db.packs[id].univ + '</strong>' : '') + (passed(id) ? '<em class="pass">합격</em>' : '') + '</button>';
  }
  function univView() {
    show('univ', top('대학 도전') + '<p class="note">10문항 이상을 풀어 ' + PASS + '% 이상 맞히면 합격입니다. 합격하면 그 대학의 과잠과 기념품을 받습니다. 위로 갈수록 드물게 나온 어려운 낱말입니다.</p>' +
      '<button class="btn alt" data-a="my" style="margin-top:14px">내 기념품 보기 (' + goodsCount() + '/' + db.packs._univ.length * Goods.list.length + ')</button>' +
      db.packs._tiers.map(function (t, i) {
        return '<section class="sec"><h2>' + esc(t) + '</h2><div class="univ">' + db.packs._univ.filter(function (id) { return db.packs[id].tier === i; }).map(univTile).join('') + '</div></section>';
      }).join('') + '<p class="note" style="margin-top:22px">대학 이름은 앱에서 정한 난이도 이름이며, 해당 대학이 만들거나 인증한 어휘가 아닙니다. 합격 도장은 실제 입시 결과를 예측하지 않습니다. ' + VIRTUAL + '</p>', { back: home, univ: univMenu });
  }
  /* ---------- 합격 선물과 기념품 ----------
   * vb_goods = { 대학 묶음: { 기념품: 받은 날(YYYYMMDD) } }, vb_wear = 대표 과잠의 대학 묶음 */
  var VIRTUAL = '기념품은 앱 안에서 모으는 그림이며 실물은 드리지 않습니다. 대학 공식 상품이 아닙니다.';
  var goods = {}, gift = null;                   // gift = { u, got: [기념품…], r: 그 게임의 결과 }
  function readGoods() {
    var g = obj(load('vb_goods', goods), {}), old = false; goods = {};
    db.packs._univ.forEach(function (id) {
      var x = obj(g[id], {}), y = {};
      Goods.list.forEach(function (k) { if (cnt(x[k[0]])) y[k[0]] = x[k[0]]; });
      if (passed(id) && !y.jacket) { y.jacket = dateKey(Date.now()); old = true; }   // 선물이 생기기 전에 합격한 대학
      goods[id] = y;
    });
    if (old) save('vb_goods', goods);
    return goods;
  }
  function has(id) { return Object.keys(goods[id] || {}).length; }
  function goodsCount() { readGoods(); return db.packs._univ.reduce(function (n, id) { return n + has(id); }, 0); }
  function wear() {                              // 고른 과잠이 없으면 가진 것 가운데 첫 번째
    readGoods(); var w = load('vb_wear', '');
    return goods[w] && goods[w].jacket ? w : db.packs._univ.filter(function (id) { return goods[id].jacket; })[0] || '';
  }
  /* 합격할 때마다 한 상자: 처음에는 과잠과 기념품 하나, 그다음부터는 아직 없는 기념품 하나.
   * 같은 문제(같은 도전장)를 다시 풀어 받은 합격에는 선물이 없다 */
  function award(cfg, r) {
    if (gift && gift.r === r) return gift;
    var id = cfg.p, key = E.hash(JSON.stringify([cfg.v, id, cfg.t, cfg.n, cfg.s])).toString(36);
    if (seen('vb_gift', key)) return null;
    readGoods(); note('vb_gift', key);
    var left = Goods.list.map(function (k) { return k[0]; }).filter(function (k) { return !goods[id][k]; }), got = [];
    if (left[0] === 'jacket') got.push(left.shift());
    if (left.length) got.push(left[Math.floor(Math.random() * left.length)]);
    if (!got.length) return null;
    got.forEach(function (k) { goods[id][k] = dateKey(Date.now()); });
    save('vb_goods', goods);
    return gift = { u: id, got: got, r: r };
  }
  function goodName(k) { return Goods.list.filter(function (x) { return x[0] === k; })[0][1]; }
  function good(id, k, locked) { return Goods.svg(k, db.packs[id].univ, UNIV[id], locked); }

  /* 합격 도장: 대학 묶음에서 10문항 이상, 정답률 PASS% 이상 */
  function univPass(cfg, r) { return univRun(cfg, r) && r.ok >= passMark(r.qs.length); }
  function passNote(cfg, r) {
    if (!univRun(cfg, r)) return '';
    did('univ');
    var id = cfg.p, u = db.packs[id].univ;
    if (!univPass(cfg, r)) return '<p class="note">' + u + ' 합격까지 ' + (passMark(r.qs.length) - r.ok) + '문항 더 맞히면 됩니다.</p>';
    readGoods();
    var g = award(cfg, r), n;
    pass = obj(load('vb_pass', null), {}); pass[id] = Math.max(cnt(pass[id]), Math.floor(r.ok / r.qs.length * 100)); save('vb_pass', pass);
    setTimeout(function () { Sfx.play('stamp'); }, 260);
    n = has(id);
    return '<div class="stamp pass">' + u + ' 도전 합격</div>' + (g
      ? '<button class="gift" data-a="gift">' + Goods.box(UNIV[id]) + '<span><b>합격 선물이 도착했습니다</b><small>눌러서 열어 보세요</small></span></button>'
      : '<p class="note">' + (n === Goods.list.length ? u + ' 기념품 ' + n + '개를 이미 모두 모았습니다.' : '같은 문제로는 선물을 한 번만 받습니다. 새 문제로 도전해 보세요.') + '</p>');
  }
  function openGift() {
    if (!gift) return;
    var id = gift.u, u = db.packs[id].univ, n = has(id), all = Goods.list.length;
    layer('<div class="modal"><div class="sheet open" role="dialog" aria-modal="true" aria-label="' + u + ' 합격 선물, ' + gift.got.map(goodName).join(', ') + '">' + Goods.box(UNIV[id]) +
      '<div class="got">' + gift.got.map(function (k, i) { return '<figure style="animation-delay:' + (0.75 + i * 0.22) + 's">' + good(id, k) + '<figcaption>' + u + ' ' + goodName(k) + '</figcaption></figure>'; }).join('') + '</div>' +
      '<p class="up">' + (n === all ? u + ' 기념품 ' + all + '개를 모두 모았습니다' : u + ' 기념품 ' + n + '/' + all) + '</p>' +
      '<button class="btn" data-a="see">내 페이지에서 보기</button><button class="btn alt" data-a="x">닫기</button><p class="note" style="margin-top:12px">' + VIRTUAL + '</p></div></div>', {
      see: function () { closeLayer(); myView(); }, x: closeLayer });
    Sfx.play('gift'); buzz([30, 60, 30, 60, 120]);
  }

  /* ---------- 출석, 오늘의 미션, 칭호 ----------
   * vb_day = 오늘 한 일, vb_att = 출석한 날(1970년부터 센 날수), vb_stat = 쌓인 기록, vb_title = { 칭호: 받은 날 }, vb_tl = 달고 있는 칭호 */
  /* 서바이벌 기록은 vb_stat.exam에 0~4로 남는다(RANK의 번호) */
  var fresh = false, RANK = ['없음', '라운드 1 클리어', '라운드 2 클리어', '올 클리어', '노 미스 클리어'];
  var ROUND = [['라운드 1', '기초'], ['라운드 2', '기본'], ['라운드 3', '심화']];
  function dayNo() { var d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function stats() {
    var x = obj(load('vb_stat', null), {}), sp = Array.isArray(x.sp) ? x.sp : [];
    return { g: cnt(x.g), ok: cnt(x.ok), best: cnt(x.best), full: cnt(x.full), rv: cnt(x.rv), exam: Math.min(4, cnt(x.exam)), sp: [cnt(sp[0]), cnt(sp[1]), cnt(sp[2])], run: cnt(x.run) };
  }
  function topSpeed() { return Math.max.apply(null, stats().sp); }
  function today() {
    var x = obj(load('vb_day', null), {}), n = dayNo();
    return x.k === n ? { k: n, ok: cnt(x.ok), best: cnt(x.best), did: obj(x.did, {}), paid: obj(x.paid, {}) } : { k: n, ok: 0, best: 0, did: {}, paid: {} };
  }
  function did(what, n) { var d = today(); d.did[what] = Math.max(cnt(d.did[what]), n || 1); save('vb_day', d); }
  function att() { var a = load('vb_att', []); return Array.isArray(a) ? a.filter(function (x) { return int(x, 0, 1e6); }) : []; }
  function attRun() { var a = att(), n = dayNo(), c = 0; if (a.indexOf(n) < 0) n--; while (a.indexOf(n - c) >= 0) c++; return c; }
  /* 게임 한 판이 끝날 때마다: 쌓인 기록과 오늘 한 일을 적고 출석을 적는다. rv = 이번에 복습을 마친 낱말 수 */
  function tally(r, rv) {
    var a = att(), n = dayNo(); if (a.indexOf(n) < 0) { a.push(n); save('vb_att', a.slice(-400)); }
    var s = stats(), d = today();
    s.g++; s.ok += r.ok; s.best = Math.max(s.best, r.best); s.rv += Math.max(0, rv || 0); s.run = Math.max(s.run, attRun());
    if (r.qs.length >= 10 && r.ok === r.qs.length) s.full++;
    save('vb_stat', s);
    d.ok += r.ok; d.best = Math.max(d.best, r.best); save('vb_day', d);
  }
  /* 미션 셋: 날마다 갈래별로 하나씩 고른다. [이름표, 할 일, 한 만큼, 채울 만큼] */
  function missions() {
    var d = today(), pick = function (list, s) { return list[E.hash(d.k + s) % list.length]; }, g = function (k) { return cnt(d.did[k]); };
    return [
      pick([['ok20', '게임에서 정답 20개 맞히기', d.ok, 20], ['ok30', '게임에서 정답 30개 맞히기', d.ok, 30], ['combo', '7문항 연속으로 맞히기', d.best, 7]], 'a'),
      pick([['univ', '대학 도전 한 판 풀기', g('univ'), 1], ['exam', '서바이벌에서 라운드 1 깨기', g('exam'), 1], ['speed', '60초 스피드에서 10개 맞히기', g('speed'), 10]], 'b'),
      pick([['daily', '오늘의 도전 마치기', g('daily'), 1], ['link', '친구에게 보낼 도전장 만들기', g('link'), 1]], 'c')
    ];
  }
  function weekRow() {                           // 이번 주 월요일부터 일요일까지
    var a = att(), n = dayNo(), w = (n + 3) % 7, run = attRun();
    return '<div class="week" role="img" aria-label="연속 출석 ' + run + '일">' + ['월', '화', '수', '목', '금', '토', '일'].map(function (t, i) {
      var on = a.indexOf(n - w + i) >= 0; return '<span class="' + (on ? 'on' : '') + (i === w ? ' now' : '') + '"><small>' + t + '</small><i>' + (on ? Chars.tick() : '') + '</i></span>'; }).join('') + '</div>' +
      '<p class="note run">' + (run ? '연속 출석 <b>' + run + '일</b>' : '게임을 한 판 끝내면 출석이 체크됩니다') + '</p>';
  }
  /* [이름표, 칭호, 배지에 넣을 글자, 받는 방법, 조건, 배지 색] */
  var TITLE = [
    ['first', '첫 판', '첫판', '게임을 한 판 끝까지 풀기', function (s) { return s.g >= 1; }, '#4C8DFF'],
    ['combo', '10콤보', '10', '10문항을 연속으로 맞히기', function (s) { return s.best >= 10; }, '#FF7A3D'],
    ['full', '퍼펙트', '100', '10문항 이상을 풀어 모두 맞히기', function (s) { return s.full >= 1; }, '#FFC23D'],
    ['fast', '스피드 스타', '20', '60초 스피드에서 20개 맞히기', function (s) { return Math.max.apply(null, s.sp) >= 20; }, '#22C7E8'],
    ['pass', '올 클리어', 'ALL', '서바이벌 세 라운드를 모두 깨기', function (s) { return s.exam >= 3; }, '#FF4F8E'],
    ['jang', '노 미스', '30', '서바이벌 30문항을 하나도 틀리지 않고 깨기', function (s) { return s.exam >= 4; }, '#B45CFF'],
    ['week', '7일 연속', '7일', '7일 연속 출석하기', function (s) { return s.run >= 7; }, '#35C98A'],
    ['rev', '복습 마스터', '복습', '틀린 단어 10개를 끝까지 복습해 목록에서 빼기', function (s) { return s.rv >= 10; }, '#7A8CFF'],
    ['words', '정답 1000', '1000', '정답을 모두 1,000개 맞히기', function (s) { return s.ok >= 1000; }, '#E8A33D'],
    ['win', '배틀 에이스', '10승', '배틀에서 10번 승리하기', function () { return rec.w >= 10; }, '#F0435E'],
    ['coat', '과잠 컬렉터', '과잠', '대학 5곳에 합격하기', function () { return db.packs._univ.filter(passed).length >= 5; }, '#3FB6A8'],
    ['all', '15관왕', '15', '대학 15곳에 모두 합격하기', function () { return db.packs._univ.every(passed); }, '#E6C15A']
  ];
  function titles() { return obj(load('vb_title', null), {}); }
  function titleOf(id) { return TITLE.filter(function (t) { return t[0] === id; })[0]; }
  function titleChip() { var id = load('vb_tl', ''), t = titleOf(id); return t && titles()[id] ? '<span class="chip">' + t[1] + '</span>' : ''; }
  function bonus(n) { var g = gradeUp; addXp(n); gradeUp = gradeUp || g; }
  /* 결과 화면마다 한 번: 새로 마친 미션에 점수를 주고, 새로 얻은 칭호를 알린다 */
  function settle() {
    var out = [], d = today(), all = missions(), have = titles(), s = stats(), pay = 0;
    fresh = false;
    all.forEach(function (m) { if (m[2] >= m[3] && !d.paid[m[0]]) { d.paid[m[0]] = 1; pay += 300; out.push('<li><b>미션 완료</b><span>' + m[1] + '</span><em>+300점</em></li>'); } });
    if (all.every(function (m) { return d.paid[m[0]]; }) && !d.paid.all) { d.paid.all = 1; pay += 500; out.push('<li><b>오늘의 미션 끝</b><span>세 미션을 모두 마쳤습니다</span><em>+500점</em></li>'); }
    if (pay) { save('vb_day', d); bonus(pay); }
    TITLE.forEach(function (t) {
      if (have[t[0]] || !t[4](s)) return;
      have[t[0]] = dateKey(Date.now()); save('vb_title', have); if (load('vb_tl', '') === '') save('vb_tl', t[0]);   // 처음 얻은 칭호만 저절로 단다
      out.push('<li>' + Goods.medal(t[2], t[1], false, t[5]) + '<b>새 칭호</b><span>' + t[1] + '</span></li>');
    });
    fresh = out.length > 0;
    return out.length ? '<ul class="news">' + out.join('') + '</ul>' : '';
  }
  function medalView(id) {
    var t = titleOf(id), on = titles()[id], now = load('vb_tl', '') === id, d = String(on || '');
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="칭호 ' + t[1] + '"><div class="big">' + Goods.medal(t[2], t[1], !on, t[5]) + '</div><h2>' + t[1] + '</h2><p class="note" style="margin-bottom:18px">' + t[3] + (on ? '<br>' + +d.slice(4, 6) + '월 ' + +d.slice(6) + '일에 받음' : '') + '</p>' +
      (on ? '<button class="btn" data-a="on">' + (now ? '칭호 떼기' : '이 칭호 달기') + '</button>' : '') + '<button class="btn alt" data-a="x">닫기</button></div></div>', {
      on: function () { save('vb_tl', now ? '-' : id); closeLayer(); myView(); toast(now ? '칭호를 뗐습니다' : t[1] + ' 칭호를 달았습니다'); }, x: closeLayer });
  }

  /* ---------- 서바이벌, 60초 스피드 ---------- */
  function survMenu() {
    var best = stats().exam;
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="서바이벌">' + Chars.icon('heart') + '<h2>서바이벌</h2><ol class="gates">' + ROUND.map(function (x, i) { return '<li' + (best > i ? ' class="on"' : '') + '><b>' + x[0] + '</b><span>' + x[1] + ' 10문항</span></li>'; }).join('') + '</ol>' +
      '<div class="lives" aria-hidden="true">' + Chars.heart(1) + Chars.heart(1) + Chars.heart(1) + '</div><p class="note" style="margin-bottom:18px">틀릴 때마다 하트를 하나씩 잃고, 셋을 모두 잃으면 게임이 끝납니다. 라운드가 오를수록 단어가 어려워집니다.' + (best ? '<br>최고 기록은 ' + RANK[best] + '입니다.' : '') + '</p>' +
      '<button class="btn" data-a="go">시작</button><button class="btn alt" data-a="x">닫기</button></div></div>', { go: function () { closeLayer(); startSurv(); }, x: closeLayer });
  }
  function levelGame(l, t, n) { return E.makeGame(db, { v: db.v, l: l, a: 1, b: db.days[l], t: t, n: n, s: seed() }); }
  function startSurv() {
    var used = {}, qs = [];
    ROUND.forEach(function (x, l) {               // 라운드가 달라도 같은 낱말은 한 번만 낸다
      qs = qs.concat(levelGame(l, 'x', 20).filter(function (q) { var w = db.M[q.mi].w; return !used[w]; }).slice(0, 10));
      qs.forEach(function (q) { used[db.M[q.mi].w] = 1; });
    });
    startGame({ qs: qs, op: null, per: 10, lives: 3, what: '라운드 1, 기초 단계 10문항', onEnd: function (r) {
      var n = r.out ? Math.floor((r.qs.length - 1) / 10) : r.ok === 30 ? 4 : 3, s, best;
      recordWrong(r); s = stats(); best = n > s.exam; if (best) { s.exam = n; save('vb_stat', s); }
      if (n) did('exam');
      soloResult(r, '서바이벌', startSurv, '<div class="stamp pass sv' + (n ? '' : ' lose') + '">' + (n ? RANK[n] : '라운드 1 탈락') + '</div>' + (n < 3 ? '<p class="note">' + ROUND[n][0] + '에서 하트를 모두 잃었습니다.</p>' : '') + (best ? '<p class="up">새 최고 기록</p>' : ''), null, n > 0);
    } });
  }
  function speedMenu() {
    var s = stats();
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="60초 스피드">' + Chars.icon('watch') + '<h2>60초 스피드</h2><p class="note" style="margin-bottom:18px">60초 동안 뜻과 단어를 번갈아 맞힙니다. 틀리면 정답 낱말을 보여 주고, 읽는 동안에는 시계가 멈춥니다.</p>' +
      db.levels.map(function (l, i) { return '<button class="btn alt lv" data-a="go" data-v="' + i + '"><span>' + l + '</span><small>' + (s.sp[i] ? '최고 ' + s.sp[i] + '개' : '기록 없음') + '</small></button>'; }).join('') + '<button class="ghost" data-a="x" style="margin-top:12px">닫기</button></div></div>', {
      go: function (v) { closeLayer(); startSpeed(+v); }, x: closeLayer });
  }
  function startSpeed(l) {
    var qs = levelGame(l, 'x', 120).filter(function (q) { return q.type !== 'c'; });
    startGame({ qs: qs, op: null, clock: 60000, what: '60초 스피드, ' + db.levels[l] + ' 단계', onEnd: function (r) {
      recordWrong(r); if (r.ok) did('speed', r.ok);
      var s = stats(), was = s.sp[l], best = r.ok > was; if (best) { s.sp[l] = r.ok; save('vb_stat', s); }
      soloResult(r, '60초 스피드', function () { startSpeed(l); }, '<div class="stamp pass">' + db.levels[l] + ' ' + r.ok + '개</div>' + (best ? '<p class="up">새 최고 기록</p>' : '<p class="note">최고 기록은 ' + was + '개입니다.</p>'), null, best);
    } });
  }

  /* 과잠(없으면 기본 점퍼)을 입은 내 캐릭터 */
  function doll() {
    var w = wear();
    return '<div class="doll' + (w ? '' : ' bare') + '">' + (w ? good(w, 'jacket') : Goods.plain(Chars.list.filter(function (c) { return c.id === me.a; })[0].color)) + Chars.bare(me.a, 'happy') + '</div>';
  }
  /* 내 페이지: 캐릭터와 대표 과잠, 기록, 대학별 기념품 */
  function myView() {
    sync(); pass = obj(load('vb_pass', null), {});
    var w = wear(), ids = db.packs._univ, all = Goods.list.length, plays = rec.w + rec.l + rec.d;
    show('my', top('내 페이지') +
      '<section class="prof">' + doll() +
      '<h2>' + esc(me.n || '이름 없음') + '</h2>' + titleChip() + '<p class="note">' + (w ? db.packs[w].univ + ' 과잠을 입고 있습니다' : '대학 도전에 합격하면 과잠을 입습니다') + '</p>' + gradeBar() +
      '<dl class="stat"><div><dt>합격한 대학</dt><dd>' + ids.filter(passed).length + '<small>/' + ids.length + '</small></dd></div><div><dt>모은 기념품</dt><dd>' + goodsCount() + '<small>/' + ids.length * all + '</small></dd></div><div><dt>배틀 승리</dt><dd>' + rec.w + '<small>/' + plays + '</small></dd></div>' +
      '<div><dt>서바이벌</dt><dd class="t">' + ['없음', '1라운드', '2라운드', '올 클리어', '노 미스'][stats().exam] + '</dd></div><div><dt>60초 최고</dt><dd>' + topSpeed() + '<small>개</small></dd></div><div><dt>연속 출석</dt><dd>' + attRun() + '<small>일</small></dd></div></dl></section>' +
      '<section class="sec"><h2>칭호</h2><div class="medals">' + TITLE.map(function (t) { var on = titles()[t[0]]; return '<button data-a="medal" data-v="' + t[0] + '"' + (on ? ' class="on"' : '') + '>' + Goods.medal(t[2], t[1], !on, t[5]) + '<b>' + t[1] + '</b></button>'; }).join('') + '</div></section>' +
      '<section class="sec"><h2>기념품 모음</h2><p class="note" style="margin-bottom:12px">대학 도전에서 ' + PASS + '% 이상 맞히면 선물 상자를 받습니다. 처음 합격하면 과잠과 기념품 하나, 그다음부터는 합격할 때마다 새 기념품이 하나씩 나옵니다.</p><div class="shelf">' +
      ids.map(function (id) { var n = has(id); return '<button data-a="case" data-v="' + id + '"' + (n ? ' class="on"' : '') + '>' + good(id, 'jacket', !goods[id].jacket) + '<b>' + db.packs[id].univ + '</b><small>' + (n === all ? '모두 모음' : n + '/' + all) + '</small></button>'; }).join('') + '</div></section>' +
      '<div class="sec"><button class="btn" data-a="univs">대학 도전하러 가기</button><button class="btn alt" data-a="hist">배틀 기록 보기</button></div>' +
      '<p class="note" style="margin-top:18px">' + VIRTUAL + ' 모은 기념품은 이 기기에만 저장되며, 브라우저 기록을 지우면 함께 지워집니다.</p>',
      { back: home, univs: univView, hist: function () { histView(myView); }, 'case': caseView, medal: medalView });
  }
  function caseView(id) {
    var u = db.packs[id].univ, g = readGoods()[id], n = has(id), on = wear() === id;
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + u + ' 기념품"><h2>' + u + ' 기념품</h2><p class="note">' + (passed(id) ? '최고 정답률 ' + pass[id] + '%, ' : '') + n + '/' + Goods.list.length + '</p>' +
      '<div class="got all">' + Goods.list.map(function (k) { var d = String(g[k[0]] || ''); return '<figure>' + good(id, k[0], !d) + '<figcaption>' + k[1] + '<small>' + (d ? +d.slice(4, 6) + '월 ' + +d.slice(6) + '일' : '아직 없음') + '</small></figcaption></figure>'; }).join('') + '</div>' +
      (g.jacket ? '<button class="btn alt" data-a="wear"' + (on ? ' disabled' : '') + '>' + (on ? '입고 있는 과잠입니다' : '이 과잠 입기') + '</button>' : '') +
      '<button class="btn" data-a="go">' + u + ' 도전하기</button><button class="ghost" data-a="x" style="margin-top:12px">닫기</button></div></div>', {
      wear: function () { save('vb_wear', id); closeLayer(); myView(); window.scrollTo(0, 0); toast(u + ' 과잠을 입었습니다'); },
      go: function () { closeLayer(); univMenu(id); }, x: closeLayer });
  }
  function univMenu(id) {
    keepNick();
    var p = db.packs[id], base = { p: id, t: last.t, n: last.n };
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + p.name + '">' + univArt(id) +
      '<h2>' + p.name + '</h2><p class="note">' + esc(p.desc) + '</p><p class="note" style="margin-bottom:16px">' + PASS + '% 이상 맞히면 합격 선물을 받습니다. 모은 기념품 ' + Object.keys(readGoods()[id]).length + '/' + Goods.list.length + '</p>' +
      '<button class="btn" data-a="solo">혼자 도전</button><button class="btn alt" data-a="link">친구에게 도전장 보내기</button>' +
      '<button class="btn alt" data-a="live">실시간 접속자에게 도전</button><button class="ghost" data-a="x" style="margin-top:12px">닫기</button></div></div>', {
      solo: function () { closeLayer(); setup({ kind: 'solo', preset: base }); },
      link: function () { closeLayer(); if (needNick()) setup({ kind: 'link', preset: base }); },
      live: function () { closeLayer(); if (needNick()) { preset = base; lobby(); } },
      x: closeLayer
    });
  }
  var preset = null;                             // 대학 도전 → 실시간으로 넘어갈 때 기억할 범위

  /* 효과음: 크기를 고르고 하나씩 들어 본다 */
  var VOL = ['꺼짐', '작게', '크게'];
  function soundView() {
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="효과음"><h2>효과음</h2>' +
      '<div class="tabs" role="group" aria-label="소리 크기">' + ['끄기', '작게', '크게'].map(function (t, i) { return '<button data-a="vol" data-v="' + i + '" aria-pressed="' + (Sfx.level() === i) + '">' + t + '</button>'; }).join('') + '</div>' +
      (Sfx.level() ? '<p class="note">눌러서 들어 보세요. 소리가 안 나면 휴대폰의 무음 설정과 음량을 확인하세요.</p><div class="chips mid">' +
        Sfx.names.map(function (x, i) { return '<button data-a="hear" data-v="' + i + '">' + x[1] + '</button>'; }).join('') + '</div>' : '<p class="note">효과음과 진동이 모두 꺼졌습니다.</p>') +
      '<button class="btn" data-a="x">닫기</button></div></div>', {
      x: function () { closeLayer(); home(); },
      vol: function (v) { Sfx.setLevel(+v); save('vb_snd', +v); Sfx.play('good'); soundView(); var b = $layer.querySelector('[data-v="' + v + '"]'); if (b) b.focus(); },
      hear: function (v) { var x = Sfx.names[v]; Sfx.play(x[0], x[2]); }
    });
  }
  function help() {
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="게임 방법"><h2>게임 방법</h2><ul class="how">' +
      '<li>네 보기 중 하나를 고릅니다. 컴퓨터에서는 숫자 1~4로도 고를 수 있습니다.</li>' +
      '<li>한 문항은 10초, 예문 빈칸은 15초(긴 예문은 20초)입니다.</li>' +
      '<li>맞히면 100점, 빨리 맞힐수록 최대 50점을 더 받습니다. 틀리거나 시간이 지나면 0점입니다.</li>' +
      '<li>틀리면 정답 낱말의 뜻과 예문이 보기 아래에 나옵니다. 읽는 시간은 풀이 시간에 들어가지 않고, 실시간 배틀에서는 8초 뒤 저절로 넘어갑니다.</li>' +
      '<li>점수가 같으면 풀이 시간이 짧은 쪽이 이깁니다.</li>' +
      '<li>도전을 받으면 수락하거나 다른 배틀을 제안할 수 있습니다.</li>' +
      '<li>대학 도전은 ' + PASS + '% 이상 맞히면 합격입니다. 합격하면 과잠과 기념품을 받아 내 페이지에 모읍니다. ' + VIRTUAL + '</li>' +
      '<li>서바이벌은 기초, 기본, 심화를 10문항씩 세 라운드로 풉니다. 하트 3개를 모두 잃으면 끝납니다.</li>' +
      '<li>60초 스피드는 60초 동안 맞힌 낱말 수를 겨룹니다. 정답 낱말을 읽는 동안에는 시계가 멈춥니다.</li>' +
      '<li>게임을 한 판 끝내면 그날 출석이 체크됩니다. 칭호는 내 페이지에서 골라 답니다.</li>' +
      '<li>배틀 등급은 이 앱에서 얻은 점수로 오르며, 수능 등급을 예측하지 않습니다.</li>' +
      '<li>기록은 이 기기에만 저장됩니다. 브라우저 기록을 지우면 함께 지워집니다.</li></ul><button class="btn" data-a="x">알겠습니다</button></div></div>', { x: closeLayer });
  }
  function histView(from) {
    var h = hist();
    show('hist', top('배틀 기록') + (h.length ? '<div class="review"><ul>' + h.map(function (x) {
      return '<li><span class="mk ' + (x.w > 0 ? 'o' : 'x') + '">' + (x.w > 0 ? '승' : x.w < 0 ? '패' : '무') + '</span><span><b>' + esc(x.n) + '</b> <span class="note">' + esc(x.t) + '</span></span><span class="tr">' + (+x.my) + ' 대 ' + (+x.op) + ', ' + esc(x.r) + '</span></li>'; }).join('') + '</ul></div>'
      : '<div class="empty">' + Chars.icon('swords') + '아직 배틀 기록이 없습니다. 친구에게 도전장을 보내 보세요.</div>'), { back: from || home });
  }

  /* ==================== 범위 선택 ==================== */
  /* opt.kind: solo | link | prop(실시간 제안) | room(방 만들기) | alt(방 링크 역제안) */
  function setup(opt) {
    var s = Object.assign({ tab: 'set' }, last);
    if (opt.preset) { s.p = opt.preset.p; s.tab = db.packs[s.p].g; if (opt.preset.t) s.t = opt.preset.t; if (opt.preset.n) s.n = opt.preset.n; }
    if (!db.packs[s.p]) s.p = 'b200';
    if (!int(s.l, 0, 2)) s.l = 0;
    if (!int(s.a, 1, db.days[s.l])) s.a = 1;
    if (!int(s.b, s.a, db.days[s.l])) s.b = s.a;
    if (!E.TYPES[s.t]) s.t = 'x';
    if ([10, 20].indexOf(s.n) < 0) s.n = 10;
    var title = { solo: '혼자 게임', link: '도전장 만들기', prop: opt.counter ? '다른 배틀 제안' : '배틀 제안', room: '배틀 방 만들기', alt: '다른 배틀 제안' }[opt.kind];
    var go = { solo: '게임 시작', link: '먼저 풀기', prop: esc(opt.name || '상대') + '에게 제안 보내기', room: '방 만들기', alt: '이걸로 제안하기' }[opt.kind];
    function pressed(b) { return ' aria-pressed="' + !!b + '"'; }
    function draw() {
      var ids = s.tab === 'univ' ? db.packs._univ : db.packs._order;
      var days = ''; for (var i = 1; i <= db.days[s.l]; i++) days += '<option value="' + i + '">' + i + '</option>';
      show('setup', top(title) +
        '<div class="tabs"><button data-a="tab" data-v="set"' + pressed(s.tab === 'set') + '>묶음</button><button data-a="tab" data-v="univ"' + pressed(s.tab === 'univ') + '>대학 도전</button><button data-a="tab" data-v="day"' + pressed(s.tab === 'day') + '>단계·DAY</button></div>' +
        (s.tab === 'day'
          ? '<div class="chips">' + db.levels.map(function (l, i) { return '<button data-a="lv" data-v="' + i + '"' + pressed(s.l === i) + '>' + l + '</button>'; }).join('') + '</div>' +
            '<div class="field"><h3>DAY 범위 (1~' + db.days[s.l] + ')</h3><div class="days"><select id="da" aria-label="시작 DAY">' + days + '</select><span>부터</span><select id="dz" aria-label="끝 DAY">' + days + '</select><span>까지</span></div></div>'
          : '<div class="packs">' + ids.map(function (id) { var p = db.packs[id]; return '<button class="pack" data-a="pk" data-v="' + id + '"' + pressed(s.p === id) + '><i></i><span><b>' + p.name + '</b><small>' + esc(p.desc) + '</small></span></button>'; }).join('') + '</div>') +
        '<div class="field"><h3>문제 유형</h3><div class="chips">' + ['e', 'k', 'c', 'x'].map(function (t) { return '<button data-a="ty" data-v="' + t + '"' + pressed(s.t === t) + '>' + E.TYPES[t] + '</button>'; }).join('') + '</div></div>' +
        '<div class="field"><h3>문항 수</h3><div class="chips">' + [10, 20].map(function (n) { return '<button data-a="n" data-v="' + n + '"' + pressed(s.n === n) + '>' + n + '문항</button>'; }).join('') + '</div></div>' +
        '<div class="sticky"><button class="btn" data-a="go">' + go + '</button></div>', {
        back: function () { if (opt.onBack) opt.onBack(); else { leaveAll(); home(); } },
        tab: function (v) { s.tab = v; if (v !== 'day' && db.packs[s.p].g !== v) s.p = (v === 'univ' ? db.packs._univ : db.packs._order)[0]; draw(); },
        lv: function (v) { s.l = +v; s.a = s.b = 1; draw(); },
        pk: function (v) { s.p = v; Sfx.play('pick'); draw(); },
        ty: function (v) { s.t = v; draw(); },
        n: function (v) { s.n = +v; draw(); },
        go: function () {
          var cfg = s.tab === 'day' ? { l: s.l, a: s.a, b: s.b } : { p: s.p };
          cfg.v = db.v; cfg.t = s.t; cfg.n = s.n; cfg.s = seed();
          var real = E.makeGame(db, cfg).length;
          if (!real) { toast('이 범위로는 문제를 만들 수 없습니다'); return; }
          if (real < cfg.n && opt.kind !== 'solo') { toast('이 범위는 ' + real + '문항뿐입니다. DAY를 더 넓혀 주세요'); return; }
          last = { p: s.p, t: s.t, n: s.n, l: s.l, a: s.a, b: s.b, tab: s.tab }; save('vb_last', last);
          if (real < cfg.n) toast('낱말이 적어 ' + real + '문항만 냅니다');
          if (opt.kind === 'solo') startSolo(cfg); else if (opt.kind === 'link') startLink(cfg); else opt.onCfg(cfg);
        }
      });
      if (s.tab === 'day') {
        var A = document.getElementById('da'), Z = document.getElementById('dz'); A.value = s.a; Z.value = s.b;
        A.onchange = function () { s.a = +A.value; if (s.b < s.a) s.b = s.a; Z.value = s.b; };
        Z.onchange = function () { s.b = +Z.value; if (s.a > s.b) s.a = s.b; A.value = s.a; };
      }
    }
    draw();
  }

  /* ==================== 게임 ==================== */
  var G = null;
  /* 혼자 하는 특별 게임: per = 한 라운드의 문항 수, lives = 하트 수(다 잃으면 끝), clock = 모든 문항이 함께 쓰는 시간(ms) */
  /* o: { qs, op: null | { n, a, log:[[점수,ms]…] } | { n, a, live:true }, cfg, onEnd(result), onStep, onQuit } */
  function startGame(o) {
    stopGame();
    G = { qs: o.qs, op: o.op, o: o, i: 0, score: 0, time: 0, ok: 0, combo: 0, best: 0, lives: o.lives || 0, end: false, log: [], picks: [], locked: true, timers: [], opState: { s: 0, i: 0, log: '' } };
    var g = G;
    show('game', '<div class="hud"><div class="side" id="sideMe">' + Chars.svg(me.a) + '<div><div class="nm">' + esc(me.n || '나') + '</div><div class="sc" id="sc">0</div></div></div>' +
      '<button class="ghost quit" data-a="quit">그만하기</button>' +
      (o.op ? '<div class="side op" id="sideOp">' + Chars.svg(o.op.a) + '<div><div class="nm">' + esc(o.op.n) + '</div><div class="sc" id="osc">0</div></div></div>' : '<div class="side op"><div><div class="nm">' + (o.clock ? '맞힌 낱말' : '문항') + '</div><div class="sc" id="qn"></div></div></div>') + '</div>' +
      (o.lives ? '<div class="lives" id="lives" role="img"></div>' : '') +
      '<div class="strip" id="strip" aria-hidden="true">' + (o.clock ? '' : o.qs.slice(0, o.per).map(function () { return '<span></span>'; }).join('')) + '</div>' +
      (o.op ? '<div class="strip op" id="ostrip" aria-hidden="true">' + o.qs.map(function () { return '<span></span>'; }).join('') + '</div>' : '') +
      '<div class="timer" id="timer"><i></i></div><div id="qbox"></div>', {
      quit: function () {
        if ((g.end || g.i >= g.qs.length) && !(o.op && o.op.live)) { if (g.go) g.go(); return; }   // 다 푼 뒤에는 결과로 간다
        layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true"><h2>게임을 그만할까요?</h2><p class="note" style="margin-bottom:16px">' + (o.op && o.op.live ? (g.i >= g.qs.length ? '결과를 보지 않고 나갑니다. 내 전적에는 남지 않습니다.' : room && room.opGone ? '상대가 나갔습니다. 끝까지 풀면 승리합니다.' : '지금 나가면 패배로 기록됩니다.') : o.daily ? '지금까지의 점수가 오늘 기록이 됩니다.' : '지금까지 푼 기록은 남지 않습니다.') + '</p>' +
          '<button class="btn" data-a="no">계속 풀기</button><button class="btn alt" data-a="yes">그만하기</button></div></div>', {
          no: closeLayer, yes: function () { if (o.onQuit) o.onQuit(); leaveAll(); home(); } });
      },
      opt: function (v) { answer(+v); }
    });
    drawLives(g);
    intro(o, function () { if (G === g) nextQ(); });
  }
  function drawLives(g) {
    var el = document.getElementById('lives'), h = ''; if (!el) return;
    for (var i = 0; i < g.o.lives; i++) h += Chars.heart(i < g.lives);
    el.innerHTML = h; el.setAttribute('aria-label', '남은 하트 ' + g.lives + '개');
  }
  function stopGame() { if (!G) return; G.timers.forEach(clearTimeout); clearInterval(G.tick); G = null; }
  function later(g, fn, ms) { g.timers.push(setTimeout(function () { if (G === g) fn(); }, ms)); }

  function intro(o, done) {
    var g = G, end = o.startAt ? o.startAt - rt.now() : (o.op ? 4600 : 2700), t0 = performance.now();
    layer('<div class="vs"><div class="in">' +
      (o.op ? '<div class="p a">' + Chars.svg(me.a, 'happy') + '<b>' + esc(me.n || '나') + '</b></div>' : '') +
      '<div class="mid" id="mid">' + (o.op ? '<em>VS</em>' : '') + '</div>' +
      (o.op ? '<div class="p b">' + Chars.svg(o.op.a, 'happy') + '<b>' + esc(o.op.n) + '</b></div>' : '') +
      (o.cfg || o.what ? '<p class="what">' + esc(o.what || cfgText(o.cfg)) + '</p>' : '') + '</div></div>', {});
    if (o.op) { Sfx.play('cry', me.a); later(g, function () { Sfx.play('cry', o.op.a); }, 330); later(g, function () { Sfx.play('vs'); }, 650); }
    [3, 2, 1].forEach(function (n) {
      var at = end - n * 850;
      if (at >= 0) later(g, function () { var m = document.getElementById('mid'); if (m) m.innerHTML = '<em class="n">' + n + '</em>'; Sfx.play('count', n); }, at);
    });
    later(g, function () { closeLayer(); Sfx.play('go'); done(); }, Math.max(0, end - (performance.now() - t0)));
  }

  function nextQ() {
    var g = G;
    if (g.end || g.i >= g.qs.length) { finish(); return; }
    if (g.o.per && g.i && g.i % g.o.per === 0 && g.gate !== g.i) { g.gate = g.i; gate(g); return; }
    var q = g.qs[g.i], body, lim = g.o.clock ? g.o.clock - g.time : q.limit;
    if (q.type === 'e') body = '<div class="word' + (q.prompt.length >= 12 ? ' long' : '') + '" lang="en">' + esc(q.prompt) + '</div>' + (q.sub ? '<div class="pron">' + esc(q.sub) + '</div>' : '') + '<div class="pron">' + esc(q.pos) + '</div>';
    else if (q.type === 'k') body = '<div class="mean">' + esc(q.prompt) + '</div><div class="pron">' + esc(q.pos) + '</div>';
    else body = '<div class="sent' + (q.len > 330 ? ' s3' : q.len > 230 ? ' s2' : q.len > 150 ? ' s1' : '') + '" lang="en"><span id="bf">' + esc(q.before) + '</span><span class="blank" id="blank" aria-label="빈칸">&nbsp;</span>' + esc(q.after) + '</div><div class="tr">' + esc(q.sub) + '</div>';
    document.getElementById('qbox').innerHTML = '<section class="q in" id="q"><div class="kind">' + KIND[q.type] + '</div>' + body + '</section>' +
      '<div class="opts' + (q.type === 'c' ? ' two' : '') + '" id="opts">' + q.options.map(function (t, i) { return '<button class="opt' + (q.type === 'e' ? '' : ' en') + '" data-a="opt" data-v="' + i + '"' + (q.type === 'e' ? '' : ' lang="en"') + '><i>' + (i + 1) + '</i><span>' + esc(t) + '</span></button>'; }).join('') + '</div>';
    var qn = document.getElementById('qn'); if (qn) qn.textContent = g.o.clock ? g.ok : (g.i + 1) + '/' + g.qs.length;
    cell(g, g.i, 'cur');
    say((g.i + 1) + '번. ' + (q.type === 'c' ? q.before + '빈칸' + q.after + ' ' + q.sub : q.prompt));
    var bar = document.querySelector('#timer i'), box = document.getElementById('timer'), lastTick = 0;
    g.t0 = performance.now(); g.locked = false;
    clearInterval(g.tick);
    g.tick = setInterval(function () {
      if (G !== g || g.locked) return;
      var left = lim - (performance.now() - g.t0);
      bar.style.transform = 'scaleX(' + Math.max(0, left / (g.o.clock || lim)) + ')';
      box.classList.toggle('low', left < 3000);
      var s = Math.ceil(left / 1000);
      if (left < 3000 && left > 0 && s !== lastTick) { lastTick = s; Sfx.play('tick', s); }
      if (left <= 0) answer(-1);
    }, 60);
    bar.style.transform = 'scaleX(' + lim / (g.o.clock || lim) + ')'; box.classList.toggle('low', lim < 3000);
  }
  function strip(id) { return document.getElementById(id).children; }
  function cell(g, i, cls) { var el = strip('strip')[g.o.per ? i % g.o.per : i]; if (el) el.className = cls; }
  /* 다음 라운드로 넘어가는 장면 */
  function gate(g) {
    var x = ROUND[g.i / g.o.per];
    layer('<div class="gate"><div>' + Chars.icon('heart') + '<div class="stamp">' + ROUND[g.i / g.o.per - 1][0] + ' 클리어</div><p>다음은 <b>' + x[0] + '</b>, ' + x[1] + ' 단계입니다</p></div></div>', {});
    Sfx.play('level'); buzz([40, 60, 40]); confetti(20); say(x[0] + ', ' + x[1] + ' 단계');
    later(g, function () { closeLayer(); Array.prototype.forEach.call(strip('strip'), function (el) { el.className = ''; }); nextQ(); }, 1900);
  }

  function answer(k) {
    var g = G; if (!g || g.locked || k > 3) return;
    g.locked = true; clearInterval(g.tick);
    var q = g.qs[g.i], lim = g.o.clock ? g.o.clock - g.time : q.limit, ms = Math.min(lim, Math.round(performance.now() - g.t0));
    if (k >= 0 && ms >= lim) k = -1;
    if (g.o.clock && k < 0) {                     // 60초가 끝났다. 풀던 문항은 세지 않는다
      g.time = g.o.clock; g.end = true; g.go = finish; document.getElementById('opts').classList.add('locked');
      document.getElementById('q').insertAdjacentHTML('beforeend', '<div class="combo">시간 끝</div>'); Sfx.play('timeup'); buzz([60, 60, 60]); say('시간 끝'); later(g, finish, 1300); return;
    }
    var ok = k === q.answer, gain = E.score(ok, Math.min(ms, q.limit), q.limit);
    g.score += gain; g.time += ms; g.log.push([gain, ms]); g.picks.push(k);
    if (ok) { g.ok++; g.combo++; g.best = Math.max(g.best, g.combo); } else { g.combo = 0; if (g.lives && !--g.lives) g.end = true; drawLives(g); }
    var opts = document.getElementById('opts'), btn = opts.children; opts.classList.add('locked');
    for (var i = 0; i < 4; i++) {
      if (i === k) btn[i].classList.add('picked');
      btn[i].classList.add(i === q.answer ? 'right' : i === k ? 'wrong' : 'dim');
    }
    if (q.type === 'c') { document.getElementById('bf').textContent = q.full; document.getElementById('blank').textContent = q.blankForm; }
    cell(g, g.i, ok ? 'o' : 'x'); if (g.o.clock) document.getElementById('qn').textContent = g.ok;
    document.getElementById('sc').textContent = g.score;
    var box = document.getElementById('q');
    if (ok) {
      box.insertAdjacentHTML('beforeend', '<div class="gain">+' + gain + '</div>' + (g.combo >= 2 ? '<div class="combo">' + g.combo + '연속</div>' : ''));
      if (g.combo >= 2) Sfx.play('combo', g.combo); else Sfx.play('good');
      if (g.combo === 5 || g.combo % 10 === 0) confetti(16);
    } else {
      box.classList.remove('in'); box.classList.add('shake'); Sfx.play(k < 0 ? 'timeup' : 'bad'); buzz(k < 0 ? [60, 60, 60] : 90);
      if (k < 0) box.insertAdjacentHTML('beforeend', '<div class="combo">시간 초과</div>');
    }
    say(ok ? '정답, ' + gain + '점' : (k < 0 ? '시간 초과' : '오답') + ', 정답은 ' + q.options[q.answer]);
    react('sideMe', me.a, ok);
    g.i++;
    if (g.op && g.op.log) {                       // 도전장: 상대가 그 문항에서 낸 결과를 함께 보여 준다
      var h = g.op.log[g.i - 1], s = g.opState; s.s += h[0]; s.i = g.i; s.log += h[0] > 0 ? 'o' : 'x'; drawOp();
    }
    lead();
    if (g.o.onStep) g.o.onStep(g);
    if (ok) later(g, nextQ, 850); else learn(g, q);
  }
  /* 틀리거나 시간이 지난 문항: 보기 아래에 정답 낱말의 학습 내용을 펴고, 읽은 뒤 단추로 넘어간다.
   * 풀이 시간에는 들어가지 않는다. 실시간 배틀은 상대가 기다리므로 LEARN 뒤에 저절로 넘어간다 */
  var LEARN = 8000;
  function learnHtml(q) {
    var m = db.M[q.mi], W = db.W[m.w], had = {}, ex = esc(m.ex), more;
    had[m.pos + m.full] = 1;
    if (m.cloze) ex = esc(m.ex.slice(0, m.cloze[0])) + '<b>' + esc(m.ex.substr(m.cloze[0], m.cloze[1])) + '</b>' + esc(m.ex.slice(m.cloze[0] + m.cloze[1]));
    more = db.M.concat(db.X).filter(function (x) { var k = x.pos + x.full; if (x.w !== m.w || x.lv !== m.lv || x.hidden || had[k]) return false; return had[k] = 1; })
      .sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    return '<div class="w"><b lang="en">' + esc(W.word) + '</b><span>' + esc(m.pron || W.pron) + '</span></div>' +
      '<dl><dt><em>' + esc(m.pos) + '</em>' + esc(m.full) + '</dt>' +
      // 예문 빈칸 문항은 위의 문제 칸에 완성된 예문과 해석이 이미 보인다
      (q.type === 'c' ? '' : '<dd><div class="ex" lang="en">' + ex + '</div><div class="tr">' + esc(m.tr) + '</div></dd>') + '</dl>' +
      (more.length ? '<div class="more"><h3>다른 뜻</h3>' + more.map(function (x) { return '<p><em>' + esc(x.pos) + '</em>' + esc(x.full) + '</p>'; }).join('') + '</div>' : '');
  }
  function learn(g, q) {
    var live = g.op && g.op.live, name = g.end || g.i >= g.qs.length ? '결과 보기' : '다음 문항', t0 = performance.now(), gone = false, tip = live ? '읽는 시간은 풀이 시간에 들어가지 않습니다.' : g.o.clock ? '읽는 동안 시계가 멈춥니다.' : g.o.lives ? (g.lives ? '하트가 ' + g.lives + '개 남았습니다.' : '하트를 모두 잃었습니다.') : '';
    document.getElementById('opts').insertAdjacentHTML('afterend', '<section class="card learn" id="learn" aria-label="정답 낱말 학습"><div class="kind">정답 낱말 익히기</div>' + learnHtml(q) +
      '<button class="btn" data-a="next">' + name + '</button>' + (tip ? '<p class="note">' + tip + '</p>' : '') + '</section>');
    var box = document.getElementById('learn'), b = box.querySelector('.btn');
    function go() { if (gone || G !== g) return; gone = true; acts.next = null; g.go = null; window.scrollTo(0, 0); nextQ(); }
    acts.next = function () { if (performance.now() - t0 > 400) go(); };      // 보기를 두 번 두드려 곧바로 넘어가는 일을 막는다
    g.go = go;
    if (!$layer.innerHTML) b.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (live) (function count() {
      var left = Math.ceil((LEARN - (performance.now() - t0)) / 1000);
      if (left <= 0) { go(); return; }
      b.textContent = name + ' (' + left + ')'; later(g, count, 250);
    })();
  }
  function react(side, id, ok) {
    var el = document.querySelector('#' + side + ' .ch'); if (!el) return;
    el.outerHTML = Chars.svg(id, ok ? 'happy' : 'sad', ok ? 'react' : 'droop');
    var g = G; later(g, function () { var e2 = document.querySelector('#' + side + ' .ch'); if (e2) e2.outerHTML = Chars.svg(id); }, 900);
  }
  function drawOp() {
    var g = G, s = g.opState, sc = document.getElementById('osc'); if (!sc) return;
    sc.textContent = s.s;
    var st = strip('ostrip');
    for (var i = 0; i < st.length; i++) st[i].className = s.log[i] === 'o' ? 'o' : s.log[i] === 'x' ? 'x' : '';
    if (s.i && s.i !== g.opSeen) { g.opSeen = s.i; react('sideOp', g.op.a, s.log[s.i - 1] === 'o'); }
    lead();
  }
  /* 역전: 두 사람이 같은 문항까지 풀었을 때만 견준다. 마지막 문항은 결과 화면이 알려 준다 */
  function lead() {
    var g = G; if (!g || !g.op || !g.i || g.opState.i !== g.i || g.i >= g.qs.length) return;
    var now = Math.sign(g.score - g.opState.s), was = g.lead; if (!now) return;
    g.lead = now; if (!was || was === now) return;
    later(g, function () {
      Sfx.play(now > 0 ? 'up' : 'down');
      var q = document.getElementById('q'); if (!q) return;
      q.insertAdjacentHTML('beforeend', '<div class="flip' + (now < 0 ? ' op' : '') + '">' + (now > 0 ? '역전!' : '역전당함') + '</div>');
      var el = q.lastChild; setTimeout(function () { el.remove(); }, 1100);
    }, 420);
  }
  function finish() {
    var g = G; clearInterval(g.tick); closeLayer();
    g.o.onEnd({ score: g.score, time: g.time, ok: g.ok, log: g.log, picks: g.picks, qs: g.qs.slice(0, g.picks.length), best: g.best, out: g.o.lives && !g.lives });
  }

  /* ==================== 결과 ==================== */
  function recordWrong(r) { addXp(r.score); r.qs.forEach(function (q, i) { if (r.picks[i] !== q.answer) markWrong(db.M[q.mi].id); }); save('vb_wrong', wrong); tally(r); }
  function reviewHtml(r) {
    if (!r.qs.length) return '';
    return '<section class="sec"><h2>문항 다시 보기</h2><div class="review"><ul>' + r.qs.map(function (q, i) {
      var m = db.M[q.mi], W = db.W[m.w], ok = r.picks[i] === q.answer;
      return '<li><span class="mk ' + (ok ? 'o' : 'x') + '" aria-label="' + (ok ? '맞음' : '틀림') + '">' + (ok ? 'O' : 'X') + '</span><span class="w"><span lang="en">' + esc(W.word) + '</span><small>' + esc(m.pron || W.pron) + '</small></span>' +
        '<span class="m">' + esc(m.pos) + ' ' + esc(m.full) + '</span>' +
        (ok ? '' : '<span class="tr">내 답: ' + (r.picks[i] < 0 ? '시간 초과' : esc(q.options[r.picks[i]])) + '</span>') +
        '<span class="ex" lang="en">' + esc(m.ex) + '</span><span class="tr">' + esc(m.tr) + '</span></li>';
    }).join('') + '</ul></div></section>';
  }
  function confetti(n) {
    var c = ['#2FA4FF', '#FFD12E', '#fff', '#FF4D7E'], h = '';
    for (var i = 0; i < (n || 46); i++) h += '<i style="left:' + Math.random() * 100 + '%;background:' + c[i % 4] + ';animation-duration:' + (1.8 + Math.random() * 1.8) + 's;animation-delay:' + Math.random() * 0.6 + 's"></i>';
    var d = document.createElement('div'); d.className = 'confetti'; d.innerHTML = h; document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 4500);
  }
  function duoHtml(a, b, w) {
    function who(p, cls, mood) { return '<div class="who ' + cls + '">' + Chars.svg(p.a, mood) + '<b>' + esc(p.n) + '</b><div class="sc">' + p.score + '</div><small>' + p.ok + '개 맞힘, ' + sec(p.time) + '</small></div>'; }
    return gradeNote() + '<div class="duo">' + who(a, '', w > 0 ? 'happy' : w < 0 ? 'sad' : 'idle') + '<div class="mid">VS</div>' + who(b, 'op', w < 0 ? 'happy' : w > 0 ? 'sad' : 'idle') + '</div>';
  }
  function stamp(w) { return w > 0 ? '<div class="stamp">승리</div>' : w < 0 ? '<div class="stamp lose">패배</div>' : '<div class="stamp draw">무승부</div>'; }
  function levelUp() { if (gradeUp || fresh) setTimeout(function () { if (screen === 'result') Sfx.play('level'); }, 2100); }
  function cheer(w) { levelUp(); if (w > 0) { Sfx.play('win'); confetti(); } else Sfx.play(w < 0 ? 'lose' : 'draw'); }
  function addRec(w, my, op, cfg) {
    sync(); var h = hist();
    var d = new Date();
    h.unshift({ n: op.n, my: my.score, op: op.score, w: w, r: E.describe(db, cfg).range, t: (d.getMonth() + 1) + '월 ' + d.getDate() + '일' });
    save('vb_hist', h.slice(0, 30)); rec.play++; if (w > 0) rec.w++; else if (w < 0) rec.l++; else rec.d++; save('vb_rec', rec); }
  function mine(r) { return { n: me.n || '나', a: me.a, score: r.score, ok: r.ok, time: r.time }; }

  /* ---------- 혼자 ---------- */
  function startSolo(cfg) {
    startGame({ qs: E.makeGame(db, cfg), op: null, cfg: cfg, onEnd: function (r) {
      recordWrong(r); soloResult(r, '게임 결과', function () { startSolo(Object.assign({}, cfg, { s: seed() })); }, '', cfg);
    } });
  }
  function startDaily() {
    sync(); var k = dateKey(Date.now()), cfg = dailyCfg(), run = dailyRun() + 1;
    if (daily.k === k) { toast('오늘은 마쳤습니다. 내일 새 문제로 만나요'); return; }
    function keep(score) { daily = { k: k, score: score, run: run }; save('vb_daily', daily); }
    startGame({ qs: E.makeGame(db, cfg), op: null, cfg: cfg, daily: true, onStep: function (g) { keep(g.score); }, onEnd: function (r) {
      recordWrong(r); keep(r.score); did('daily'); soloResult(r, '오늘의 도전', null, '<p class="up">' + daily.run + '일 연속 도전</p>', cfg);
    } });
  }
  function soloResult(r, title, again, extra, cfg, win) {
    stopGame();
    var good = win !== undefined ? win : univRun(cfg, r) ? univPass(cfg, r) : r.ok / r.qs.length >= 0.8;
    show('result', top(title) + '<section class="res">' + Chars.svg(me.a, good ? 'happy' : 'idle').replace('class="ch', 'style="width:110px;height:110px" class="ch') +
      '<div class="solo-sc">' + r.score + '</div><p>' + r.qs.length + '문항 중 ' + r.ok + '개 맞힘, ' + sec(r.time) + '</p>' + passNote(cfg, r) + (extra || '') + gradeNote() + '</section>' +
      '<div class="sec">' + (again ? '<button class="btn" data-a="again">한 번 더</button>' : '') + (cfg ? '<button class="btn alt" data-a="send">이 기록으로 도전장 보내기</button>' : '') + '<button class="btn alt" data-a="home">처음으로</button></div>' + reviewHtml(r),
      { back: home, home: home, again: again, send: function () { askNick(function () { linkResult(cfg, r); }); } });
    levelUp(); if (good) { Sfx.play('win'); confetti(); } else Sfx.play('draw');
  }

  /* ---------- 도전장 링크 ---------- */
  function pack(p, log) { return { n: p.n, a: p.a, g: log }; }
  function startLink(cfg) {
    startGame({ qs: E.makeGame(db, cfg), op: null, cfg: cfg, onEnd: function (r) {
      recordWrong(r); linkResult(cfg, r); levelUp(); Sfx.play('up');
    } });
  }
  /* 도전장마다 이름표를 붙여, 같은 도전장이 전적에 두 번 들어가지 않게 한다 */
  function tag(c, g) { return E.hash(JSON.stringify([c.v, c.s, g])).toString(36); }
  function seen(k, id) { var l = load(k, []); return Array.isArray(l) && l.indexOf(id) >= 0; }
  function note(k, id) { var l = load(k, []); l = Array.isArray(l) ? l : []; l.unshift(id); save(k, l.slice(0, 200)); }
  function linkResult(cfg, r) {
      did('link');
      stopGame(); note('vb_sent', tag(cfg, r.log));
      var url = linkTo('c=' + enc({ v: db.v, c: cfg, A: pack(me, r.log) }));
      show('result', top('도전장 완성') + '<section class="res">' + Chars.svg(me.a, 'happy').replace('class="ch', 'style="width:96px;height:96px" class="ch') +
        '<div class="solo-sc">' + r.score + '</div><p>' + r.qs.length + '문항 중 ' + r.ok + '개 맞힘, ' + sec(r.time) + '</p>' + passNote(cfg, r) + gradeNote() + cfgLine(cfg) + '</section>' +
        linkBox('친구가 이 링크를 열면 같은 문제로 내 기록과 겨룹니다.', url) + '<div class="sec"><button class="btn alt" data-a="home">처음으로</button></div>' + reviewHtml(r),
        Object.assign({ back: home, home: home }, linkActs(url, me.n + '의 단어 도전장! ' + cfgText(cfg) + '. 내 점수는 ' + r.score + '점.')));
  }
  function linkBox(msg, url) {
    return '<div class="linkbox"><p>' + msg + '</p><input id="lk" readonly aria-label="링크" value="' + esc(url) + '"><div class="row">' + (navigator.share ? '<button class="btn" data-a="share">보내기</button>' : '') + '<button class="btn alt" data-a="copy">링크 복사</button></div>' +
      (location.protocol === 'file:' || window.self !== window.top ? '<p class="note" style="margin:10px 0 0;font-weight:400;color:inherit">지금은 파일이나 미리보기로 연 상태라 이 링크는 다른 기기에서 열리지 않습니다. 웹 주소로 게시한 뒤 보내세요.</p>' : '') + '</div>';
  }
  function linkActs(url, text) {
    return {
      share: function () { navigator.share({ title: '수능 보카 배틀', text: text, url: url }).catch(function () {}); },
      copy: function () {
        function old() { var i = document.getElementById('lk'); i.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* 아래에서 안내 */ } toast(ok ? '링크를 복사했습니다' : '링크를 길게 눌러 복사해 주세요'); }
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(function () { toast('링크를 복사했습니다'); }, old); else old();
      }
    };
  }
  /* 링크 속 기록 검사: 문항 수·점수 범위가 맞지 않으면 열지 않는다 */
  function unpack(P, qs) {
    if (!P || !Array.isArray(P.g) || P.g.length !== qs.length) return null;
    var o = { n: nick(P.n), a: charId(P.a), log: P.g, score: 0, time: 0, ok: 0 };
    for (var i = 0; i < qs.length; i++) {
      var x = P.g[i];
      if (!Array.isArray(x) || !int(x[1], 0, qs[i].limit) || (x[0] !== 0 && x[0] !== E.score(true, x[1], qs[i].limit))) return null;
      o.score += x[0]; o.time += x[1]; if (x[0]) o.ok++;
    }
    return o;
  }
  function badLink(msg) { show('msg', top('링크를 열 수 없습니다') + '<div class="empty">' + Chars.icon('broken') + esc(msg) + '</div><button class="btn" data-a="home">처음으로</button>', { back: home, home: home }); }
  function openLink(raw, isResult) {
    var d = dec(raw);
    if (!d || typeof d !== 'object') return badLink('링크가 잘렸거나 잘못되었습니다. 친구에게 링크를 다시 받아 주세요.');
    if (d.v !== db.v) return badLink('단어 자료가 새로 바뀌어 예전 링크는 열 수 없습니다. 새 도전장을 주고받아 주세요.');
    if (!E.validCfg(db, d.c)) return badLink('링크가 잘렸거나 잘못되었습니다. 친구에게 링크를 다시 받아 주세요.');
    var qs = E.makeGame(db, d.c), A = unpack(d.A, qs), B = isResult ? unpack(d.B, qs) : null;
    if (!A || (isResult && !B)) return badLink('링크가 잘렸거나 잘못되었습니다. 친구에게 링크를 다시 받아 주세요.');
    if (isResult) {
      gradeUp = 0;
      var w = E.judge(A, B), both = tag(d.c, [d.A.g, d.B.g]);
      if (seen('vb_sent', tag(d.c, d.A.g)) && !seen('vb_done', both)) { note('vb_done', both); addRec(w, A, B, d.c); }
      show('result', top('도전장 결과') + '<section class="res"><div class="stamp name' + (w ? '' : ' draw') + '">' + (w ? esc((w > 0 ? A : B).n) + ' 승' : '무승부') + '</div>' + duoHtml(A, B, w) + cfgLine(d.c) + '</section><div class="sec"><button class="btn" data-a="re">다시 도전장 보내기</button><button class="btn alt" data-a="home">처음으로</button></div>',
        { back: home, home: home, re: function () { askNick(function () { setup({ kind: 'link' }); }); } });
      return;
    }
    show('challenge', top('도전장이 왔습니다') + '<section class="wait" style="padding-top:10px">' + Chars.svg(A.a, 'happy') + '<h2>' + esc(A.n) + '의 도전</h2>' + cfgLine(d.c) + '<p class="note">같은 문제를 풀어 ' + esc(A.n) + '의 기록과 겨룹니다. 점수는 풀면서 공개됩니다.</p></section>' +
      '<div class="sec"><button class="btn" data-a="ok">도전 받기</button><button class="btn alt" data-a="alt">다른 걸로 도전장 보내기</button></div>', {
      back: home,
      alt: function () { askNick(function () { setup({ kind: 'link' }); }); },
      ok: function () { askNick(function () {
        startGame({ qs: qs, op: { n: A.n, a: A.a, log: A.log }, cfg: d.c, onEnd: function (r) {
          recordWrong(r); stopGame();
          var M = mine(r), w = E.judge(M, A), url = linkTo('v=' + enc({ v: db.v, c: d.c, A: d.A, B: pack(me, r.log) })); var id = tag(d.c, d.A.g), again = seen('vb_done', id); cleanHash();
          if (!again) { note('vb_done', id); addRec(w, M, A, d.c); }
          var won = passNote(d.c, r);              // 합격을 먼저 적어야 칭호가 바로 나온다
          show('result', top('배틀 결과') + '<section class="res">' + stamp(w) + duoHtml(M, A, w) + won + (again ? '<p class="note">이미 겨룬 도전장이라 전적에는 넣지 않았습니다.</p>' : '') + '</section>' + linkBox(esc(A.n) + '에게 결과를 알려 주세요.', url) +
            '<div class="sec"><button class="btn" data-a="re">내가 도전장 보내기</button><button class="btn alt" data-a="home">처음으로</button></div>' + reviewHtml(r),
            Object.assign({ back: home, home: home, re: function () { setup({ kind: 'link' }); } }, linkActs(url, '도전장 결과가 나왔습니다. ' + A.n + ' ' + A.score + '점, ' + M.n + ' ' + M.score + '점.')));
          cheer(w);
        } });
      }); }
    });
  }
  /* 링크로 바로 들어온 사람은 홈을 거치지 않으므로 닉네임을 여기서 받는다 */
  function askNick(next) {
    if (me.n) return next();
    layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true">' + Chars.svg(me.a, 'happy') + '<h2>닉네임을 적어 주세요</h2><div class="me" style="margin:12px 0 18px"><input id="nk" maxlength="' + NICK_MAX + '" autocomplete="off" aria-label="닉네임"></div><button class="btn" data-a="ok">시작</button></div></div>', {
      ok: function () { var v = document.getElementById('nk').value; if (!v.trim()) { toast('닉네임을 적어 주세요'); return; } me.n = nick(v); save('vb_me', me); closeLayer(); next(); } });
    document.getElementById('nk').focus();
  }

  /* ==================== 학습·틀린 단어 ==================== */
  function study() {
    var s = obj(load('vb_study', null), { l: 0, d: 1 }); if (!int(s.l, 0, 2)) s.l = 0; if (!int(s.d, 1, db.days[s.l])) s.d = 1;
    save('vb_study', s);
    var by = {}, order = [];
    db.M.concat(db.X).forEach(function (m) { if (m.lv !== s.l || m.day !== s.d || m.hidden) return; if (!by[m.w]) { by[m.w] = []; order.push(m.w); } by[m.w].push(m); });
    order.sort(function (a, b) { return db.W[a].rank - db.W[b].rank; });
    var days = ''; for (var i = 1; i <= db.days[s.l]; i++) days += '<option value="' + i + '"' + (i === s.d ? ' selected' : '') + '>DAY ' + i + '</option>';
    show('study', top('단어 학습') + '<div class="tabs">' + db.levels.map(function (l, i) { return '<button data-a="lv" data-v="' + i + '" aria-pressed="' + (i === s.l) + '">' + l + '</button>'; }).join('') + '</div>' +
      '<div class="days"><select id="sd" aria-label="DAY">' + days + '</select><span class="note">낱말 ' + order.length + '개</span></div>' +
      order.map(function (w) {
        var W = db.W[w];
        return '<article class="card"><div class="w"><b lang="en">' + esc(W.word) + '</b><span>' + esc(W.pron) + '</span></div><dl>' +
          by[w].sort(function (a, b) { return a.id < b.id ? -1 : 1; }).map(function (m) { return '<dt><em>' + esc(m.pos) + '</em>' + esc(m.full) + (m.pron && m.pron !== W.pron ? ' <small>' + esc(m.pron) + '</small>' : '') + '</dt><dd><div class="ex" lang="en">' + esc(m.ex) + '</div><div class="tr">' + esc(m.tr) + '</div></dd>'; }).join('') + '</dl></article>';
      }).join('') + '<div class="sticky"><button class="btn" data-a="play">이 DAY로 게임하기</button></div>', {
      back: home,
      lv: function (v) { save('vb_study', { l: +v, d: 1 }); study(); },
      play: function () { startSolo({ v: db.v, l: s.l, a: s.d, b: s.d, t: 'x', n: order.length > 15 ? 20 : 10, s: seed() }); }
    });
    document.getElementById('sd').onchange = function () { save('vb_study', { l: s.l, d: +this.value }); study(); };
  }
  function wrongView() {
    var ids = wrongIds(), due = dueIds(), t = dayStart();
    ids.sort(function (a, b) { return wrong[a].due - wrong[b].due; });
    show('wrong', top('틀린 단어') + (ids.length
      ? '<p class="note" style="margin-bottom:14px">맞히면 ' + db.review.map(function (r) { return r[1]; }).join('일, ') + '일 간격으로 다시 나오고, ' + db.review.length + '번 이어서 맞히면 목록에서 빠집니다. 틀리면 처음 간격으로 돌아갑니다.</p>' +
        '<button class="btn" data-a="due"' + (due.length ? '' : ' disabled') + '>오늘 복습 ' + due.length + '개</button><button class="btn alt" data-a="all">전체 연습 (간격은 그대로)</button>' +
        '<div class="sec review"><ul>' + ids.map(function (id) {
          var m = db.M[db.byId[id]], W = db.W[m.w], left = Math.round((wrong[id].due - t) / 864e5);
          return '<li><span class="mk x">' + wrong[id].s + '</span><span class="w"><span lang="en">' + esc(W.word) + '</span><small>' + (left <= 0 ? '오늘' : left + '일 뒤') + '</small></span><span class="m">' + esc(m.pos) + ' ' + esc(m.full) + '</span></li>'; }).join('') + '</ul></div>'
      : '<div class="empty">' + Chars.icon('trophy') + '틀린 단어가 없습니다. 게임에서 틀린 단어가 여기에 모입니다.</div><button class="btn" data-a="solo">게임하러 가기</button>'), {
      back: home, solo: function () { setup({ kind: 'solo' }); },
      due: function () { review(due, true); }, all: function () { review(ids, false); }
    });
  }
  function review(ids, count) {
    var qs = E.makeReview(db, ids.map(function (id) { return db.byId[id]; }), 20, seed());
    startGame({ qs: qs, op: null, onEnd: function (r) {
      addXp(r.score);
      var had = wrongIds().length;
      if (count) { r.qs.forEach(function (q, i) { markReview(db.M[q.mi].id, r.picks[i] === q.answer); }); save('vb_wrong', wrong); }
      tally(r, had - wrongIds().length);
      soloResult(r, '복습 결과', null, '<button class="ghost" data-a="wr">틀린 단어 목록 보기</button>');
      acts.wr = wrongView;
    } });
  }

  /* ==================== 실시간 ==================== */
  var rt = null, online = false, offs = [], inboxSeen = {}, sent = {}, pending = null, room = null, peers = {}, asking = null;
  var linked = null;                             // 서버 연결: null 아직 모름, true 이어짐, false 끊김
  var visit = 0;                                 // 대기실을 떠나면 바뀌는 번호(늦게 끝난 연결을 버리기 위함)
  var making = null;                             // 방을 여는 중(서버 대답 전)
  var choosing = null, askOpen = false, askT;    // 배틀을 골라 줄 상대 / 도전 창이 떠 있는지 / 도전 창 만료
  var OFF = '연결이 끊겼습니다. 다시 연결하는 중입니다';
  function need() { if (linked !== false) return true; toast(OFF); return false; }

  function connect() {
    if (!rt) rt = RT.create();
    return rt.ready();
  }
  function connectFail(retry) {
    show('msg', top('연결하지 못했습니다') + '<div class="empty">' + Chars.icon('broken') + '인터넷 연결을 확인하고 다시 시도해 주세요.</div><button class="btn" data-a="re">다시 연결</button><button class="btn alt" data-a="home">처음으로</button>', { back: home, home: home, re: retry });
    if (rt) rt._ready = null;
  }
  function goOnline() {
    var n = visit;
    return connect().then(function () {
      if (online || n !== visit) return;
      online = true; sweep();
      offs.push(rt.onLink(function (v) { if (v) linked = true; else if (linked) linked = false; drawPeers(); }));
      offs.push(rt.onConnect(function () { if (!online) return; rt.onDisconnect('presence/' + rt.uid, null); putPresence(); }));
      // 같은 브라우저의 다른 창이 닫히면서 내 표시까지 지워지면 다시 올린다
      offs.push(rt.on('presence/' + rt.uid, function (v) { if (online && !v && linked !== false && Date.now() - pAt > 2000) putPresence(); }));
      offs.push(rt.on('inbox/' + rt.uid, onInbox));
    });
  }
  function goOffline() {
    visit++;
    if (!online) return;
    online = false; linked = null; offs.forEach(function (f) { f(); }); offs = []; pState = '';
    rt.cancelDisconnect('presence/' + rt.uid); quiet(rt.remove('presence/' + rt.uid));
  }
  /* 내가 연 방의 번호를 적어 두었다가, 지우지 못하고 남은 오래된 방을 다음 접속 때 지운다 */
  function myRooms() { var a = load('vb_rooms', []); return Array.isArray(a) ? a.filter(function (x) { return x && /^[A-Z0-9]{6}$/.test(x.id) && typeof x.t === 'number'; }) : []; }
  function noteRoom(id) { save('vb_rooms', myRooms().concat({ id: id, t: Date.now() }).slice(-20)); }
  function sweep() {
    var a = myRooms(), old = a.filter(function (x) { return Date.now() - x.t > 36e5; }); if (!old.length) return;
    old.forEach(function (x) { quiet(rt.remove('rooms/' + x.id)); });
    save('vb_rooms', a.filter(function (x) { return old.indexOf(x) < 0; }));
  }
  function quiet(p) { if (p && p.catch) p.catch(function () {}); return p; }
  var pState = '', pAt = 0;
  function idle() { return (screen === 'lobby' || screen === 'result') && !pending && !room && !asking && !making; }
  function putPresence() { pAt = Date.now(); pState = idle() ? 'idle' : 'busy'; quiet(rt.set('presence/' + rt.uid, { n: me.n, a: me.a, st: pState, t: rt.now() })); }
  function syncPresence() { if (online && pState !== (idle() ? 'idle' : 'busy')) putPresence(); }

  /* ---------- 대기실 ---------- */
  function lobby() {
    show('lobby', top('실시간 배틀') + '<div class="wait">' + Chars.svg(me.a) + '<p class="note">연결하는 중입니다.</p></div>', { back: home });
    var n = visit;
    goOnline().then(function () {
      if (screen !== 'lobby') return;
      show('lobby', top('실시간 배틀') +
        (rt.mode === 'local' ? '<p class="mode">시험 모드입니다. 서버를 연결하기 전이라 이 브라우저의 다른 창끼리만 만날 수 있습니다. 창을 하나 더 열어 시험해 보세요.</p>' : '') +
        '<section><div class="list" id="peers"></div></section>' +
        '<section class="sec"><h2>친구와 바로 붙기</h2><button class="btn" data-a="mk">방 만들고 링크 보내기</button>' +
        '<div class="me" style="margin-top:18px"><input id="code" maxlength="6" placeholder="방 코드 6자리" aria-label="방 코드" autocapitalize="characters" autocomplete="off"><button class="ghost" data-a="join">들어가기</button></div></section>', {
        back: home,
        ask: function (uid) {
          if (!need()) return;
          var p = peers[uid]; if (!p || p.st !== 'idle') { toast('지금은 배틀할 수 없는 상대입니다'); return; }
          choose(uid, nick(p.n), charId(p.a), false);
        },
        mk: function () { if (need()) setup({ kind: 'room', preset: preset, onBack: lobby, onCfg: makeRoom }); },
        join: function () { var c = document.getElementById('code').value.trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) { toast('방 코드 6자리를 확인해 주세요'); return; } if (need()) joinRoom(c); }
      });
      drawPeers();
      if (!lobby.on) { lobby.on = true; offs.push(rt.on('presence', function (v) { peers = v || {}; drawPeers(); }), function () { lobby.on = false; }); }
    }).catch(function () { if (n === visit && screen === 'lobby') connectFail(lobby); else if (rt) rt._ready = null; });
  }
  function drawPeers() {
    var el = document.getElementById('peers'); if (!el || screen !== 'lobby') return;
    if (linked === false) { el.innerHTML = '<div class="empty">' + Chars.icon('broken') + OFF + '.</div>'; return; }
    var ids = Object.keys(peers).filter(function (u) { return u !== rt.uid && peers[u] && peers[u].n; });
    ids.sort(function (a, b) { return (peers[a].st === 'idle' ? 0 : 1) - (peers[b].st === 'idle' ? 0 : 1) || (peers[b].t || 0) - (peers[a].t || 0); });
    el.innerHTML = ids.length ? ids.slice(0, 50).map(function (u) {
      var p = peers[u];
      return '<div class="peer">' + Chars.svg(charId(p.a)) + '<b>' + esc(nick(p.n)) + '</b>' + (p.st === 'idle' ? '<button data-a="ask" data-v="' + esc(u) + '" style="width:auto;display:inline-block">도전</button>' : '<span class="st">배틀 중</span>') + '</div>'; }).join('')
      : '<div class="empty">' + Chars.icon('swords') + '지금 들어온 사람이 없습니다. 아래에서 방을 만들어 친구를 불러 보세요.</div>';
  }

  /* ---------- 제안 주고받기 ---------- */
  function send(to, k, more) { return rt.set('inbox/' + to + '/' + rt.uid, Object.assign({ k: k, n: me.n, a: me.a, t: rt.now() }, more || {})); }
  function choose(uid, name, a, counter) {
    setup({ kind: 'prop', counter: counter, name: name, preset: preset,
      onBack: function () { if (counter) quiet(send(uid, 'decline')); endAsk(); lobby(); },
      onCfg: function (cfg) { if (need()) propose(uid, name, a, cfg, counter); } });
    choosing = uid;
  }
  function endAsk() { clearTimeout(askT); asking = null; askOpen = false; }
  function dropPending() {
    if (!pending) return;
    clearTimeout(pending.timer); clearTimeout(pending.gone); if (pending.off) pending.off(); pending = null;
  }
  function propose(uid, name, a, cfg, counter) {
    endAsk(); dropPending();
    var p = pending = { to: uid, n: name, a: a, cfg: cfg }; sent[uid] = cfg;
    waitTimer(name);
    show('wait', top('대답을 기다리는 중') + '<section class="wait">' + Chars.svg(a) + '<h2>' + esc(name) + '</h2>' + cfgLine(cfg) + '<p class="note" id="wmsg">상대가 수락하거나 다른 배틀을 제안할 수 있습니다.</p></section><button class="btn alt" data-a="x">제안 취소</button>', {
      back: stop, x: stop });
    function stop() { cancelPending(true); lobby(); }
    function lose(msg) { if (pending !== p) return; if (askOpen) closeLayer(); cancelPending(true); toast(msg); lobby(); }
    send(uid, 'prop', { cfg: cfg, re: !!counter }).catch(function () { lose('제안을 보내지 못했습니다'); });
    // 상대가 나가면 60초를 다 기다리지 않는다(잠깐 끊긴 것은 4초까지 봐준다)
    p.off = rt.on('presence/' + uid, function (v) {
      clearTimeout(p.gone);
      if (!v && pending === p && linked !== false) p.gone = setTimeout(function () { lose(name + ' 님이 나갔습니다'); }, 4000);
    });
  }
  function waitTimer(name) { clearTimeout(pending.timer); pending.timer = setTimeout(function () { cancelPending(true); toast(name + ' 님이 대답하지 않았습니다'); lobby(); }, 60000); }
  function cancelPending(tell) {
    if (pending && tell && rt) quiet(send(pending.to, 'cancel'));
    if (asking && rt) quiet(send(asking, 'decline'));
    dropPending(); endAsk();
  }
  function onInbox(v) {
    if (!v) return;
    Object.keys(v).forEach(function (from) {
      var m = v[from]; if (!m || typeof m !== 'object') return;
      var key = m.k + m.t; if (inboxSeen[from] === key) return; inboxSeen[from] = key;
      quiet(rt.remove('inbox/' + rt.uid + '/' + from));
      if (rt.now() - m.t > 90000) return;
      handle(from, m);
    });
  }
  function handle(from, m) {
    var name = nick(m.n), a = charId(m.a), mineP = pending && pending.to === from;
    if (m.k === 'prop') {
      if (!E.validCfg(db, m.cfg)) return void quiet(send(from, 'decline', { ver: true }));
      // 서로 동시에 도전해 제안이 엇갈리면 이름표가 앞선 쪽의 제안만 남긴다(역제안은 엇갈림이 아니다)
      if (mineP && !m.re && rt.uid < from) return;
      if (G || room || making || (pending && !mineP) || (asking && asking !== from) || (['lobby', 'result', 'wait'].indexOf(screen) < 0 && !(screen === 'setup' && choosing === from))) return void quiet(send(from, 'decline', { busy: true }));
      endAsk(); asking = from; askOpen = true; if (mineP) clearTimeout(pending.timer); syncPresence(); Sfx.play('invite');
      askT = setTimeout(function () {             // 오래된 도전 창은 닫는다(보낸 쪽도 60초 뒤 그만 기다린다)
        if (asking !== from || !askOpen) return;
        closeLayer(); endAsk(); dropPending(); toast(name + ' 님의 도전이 만료되었습니다'); if (screen === 'wait') lobby(); else syncPresence();
      }, 60000);
      layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true">' + Chars.svg(a, 'happy') + '<h2>' + esc(name) + (mineP ? '의 다른 제안' : '의 도전') + '</h2>' + cfgLine(m.cfg) +
        '<button class="btn" data-a="ok">수락하고 배틀</button><button class="btn alt" data-a="alt">다른 배틀 제안하기</button><button class="ghost" data-a="no" style="margin-top:12px">거절</button></div></div>', {
        ok: function () { if (!need()) return; closeLayer(); endAsk(); dropPending(); accept(from, name, a, m.cfg); },
        alt: function () { closeLayer(); clearTimeout(askT); askOpen = false; dropPending(); quiet(send(from, 'think')); choose(from, name, a, true); },
        no: function () { closeLayer(); endAsk(); dropPending(); quiet(send(from, 'decline')); if (screen === 'wait') lobby(); else syncPresence(); }
      });
    } else if (m.k === 'think') {
      if (mineP) { waitTimer(name); var w = document.getElementById('wmsg'); if (w) w.textContent = name + ' 님이 다른 배틀을 고르고 있습니다.'; }
    } else if (m.k === 'accept') {
      if (typeof m.room !== 'string' || !/^[A-Z0-9]{6}$/.test(m.room)) return;
      if (mineP) { closeLayer(); endAsk(); dropPending(); enterRoom(m.room, false, sent[from] || {}); }
      else if (!room || room.id !== m.room) quiet(rt.remove('rooms/' + m.room));   // 이미 거둔 제안: 상대가 기다리지 않게 방을 닫는다
    } else if (m.k === 'decline') {
      if (mineP) { dropPending(); toast(name + (m.busy ? ' 님은 지금 배틀 중입니다' : m.ver ? ' 님과 앱 버전이 다릅니다. 두 사람 모두 새로고침해 주세요' : ' 님이 거절했습니다')); lobby(); }
    } else if (m.k === 'cancel') {
      if (asking === from) {
        var open = askOpen; if (open) closeLayer(); endAsk(); dropPending(); toast(name + ' 님이 제안을 취소했습니다');
        if (open && screen !== 'wait') syncPresence(); else lobby();   // 결과를 보던 중이면 그 화면을 그대로 둔다
      }
    }
  }
  /* 방을 서버에 올린다. 10초 안에 대답이 없거나 그사이 그만두면, 늦게 올라간 방은 지운다 */
  function openRoom(id, data, title, done) {
    var tk = making = {};
    show('wait', top(title) + '<div class="wait">' + Chars.svg(me.a) + '</div>', { back: stop });
    function stop() { if (making === tk) making = null; lobby(); }
    noteRoom(id);
    setTimeout(function () { if (making === tk) { making = null; connectFail(lobby); } }, 10000);
    rt.set('rooms/' + id, data).then(function () {
      if (making !== tk) { quiet(rt.remove('rooms/' + id)); return; }
      making = null; done();
    }, function () { if (making === tk) { making = null; toast('방을 만들지 못했습니다'); lobby(); } });
  }
  /* 수락한 쪽이 방을 열고, 제안한 쪽이 들어와 시작 시각을 적어야 배틀이 시작된다 */
  function accept(uid, name, a, cfg) {
    var id = RT.roomId(), pl = {}; pl[rt.uid] = { n: me.n, a: me.a }; pl[uid] = { n: name, a: a };
    openRoom(id, { cfg: cfg, host: rt.uid, guest: uid, t: rt.now(), pl: pl }, '배틀을 여는 중', function () {
      enterRoom(id, true, cfg);
      send(uid, 'accept', { room: id }).catch(function () { if (room && room.id === id) noStart(room); });
    });
  }

  /* ---------- 방 ---------- */
  function makeRoom(cfg) {
    if (!need()) return;
    var id = RT.roomId(), pl = {}; pl[rt.uid] = { n: me.n, a: me.a };
    openRoom(id, { cfg: cfg, host: rt.uid, hOn: true, t: rt.now(), pl: pl }, '방을 여는 중', function () {
      room = { id: id, host: true };
      // 방장이 잠깐 끊겨도(다른 앱으로 넘어가 링크를 보내는 동안) 방은 남기고 자리 비움만 표시한다
      room.offC = rt.onConnect(function () { rt.onDisconnect('rooms/' + id + '/hOn', false); quiet(rt.set('rooms/' + id + '/hOn', true)); });
      var url = linkTo('r=' + id);
      show('wait', top('친구를 기다리는 중') + '<section class="wait" style="padding-top:10px">' + Chars.svg(me.a) + '<h2>방 코드</h2><div class="code">' + id + '</div>' + cfgLine(cfg) + '</section>' +
        linkBox('이 링크로 친구가 들어오면 바로 시작합니다. 이 화면을 켜 두세요.', url) + '<div class="sec"><button class="btn alt" data-a="x">방 닫기</button></div>',
        Object.assign({ back: stop, x: stop }, linkActs(url, me.n + '의 실시간 단어 배틀 방입니다. ' + cfgText(cfg) + '.')));
      function stop() { leaveRoom(true); lobby(); }
      watchRoom(id);
    });
  }
  function joinRoom(id) {
    if (id === (room && room.id)) return;
    show('wait', top('방에 들어가는 중') + '<div class="wait">' + Chars.svg(me.a) + '</div>', { back: home });
    var tk = making = {};
    setTimeout(function () { if (making === tk && screen === 'wait') { making = null; connectFail(function () { joinRoom(id); }); } }, 10000);
    goOnline().then(function () {
      if (making !== tk) return;
      var off = rt.on('rooms/' + id, function (v) {
        setTimeout(function () { off(); }, 0);
        if (making !== tk) return;
        making = null;
        if (!v || !v.pl || !v.pl[v.host]) return badLink('방이 닫혔거나 코드가 다릅니다. 친구에게 새 방을 만들어 달라고 해 주세요.');
        if (v.guest || v.host === rt.uid) return badLink('이미 다른 사람이 들어간 방입니다.');
        if (!E.validCfg(db, v.cfg)) return badLink('친구와 앱 버전이 다릅니다. 두 사람 모두 새로고침해 주세요.');
        var h = v.pl[v.host]; room = { id: id, host: false, op: v.host };
        room.v = v; guestView(v, nick(h.n), charId(h.a)); watchRoom(id);
      });
    }).catch(function () { if (making !== tk) return; making = null; connectFail(function () { joinRoom(id); }); });
  }
  function guestView(v, name, a) {
    show('guest', top('배틀 방') + '<section class="wait" style="padding-top:10px">' + Chars.svg(a, 'happy') + '<h2>' + esc(name) + '의 도전</h2>' + cfgLine(v.cfg) + '<p class="note" id="wmsg"></p></section><div class="sec" id="gb"><button class="btn" data-a="ok">수락하고 배틀</button><button class="btn alt" data-a="alt">다른 배틀 제안하기</button></div>', {
      back: function () { leaveRoom(true); home(); },
      ok: function () { if (need()) seat(); },
      alt: function () { setup({ kind: 'alt', onBack: function () { guestView((room && room.v) || v, name, a); }, onCfg: function (cfg) {
        if (!need()) return;
        guestView(room.v || v, name, a); document.getElementById('gb').innerHTML = ''; document.getElementById('wmsg').textContent = '제안을 보냈습니다. ' + name + ' 님의 대답을 기다립니다. (' + cfgText(cfg) + ')';
        var r = room, path = 'rooms/' + r.id + '/alt', back = function (msg) { if (room !== r || r.view !== back) return; r.view = null; clearTimeout(r.altW); toast(msg); guestView(r.v || v, name, a); };
        r.view = back; r.altSeen = false; r.want = cfg;
        clearTimeout(r.altW); r.altW = setTimeout(function () { if (r.view !== back || (r.v && r.v.guest)) return; quiet(rt.remove(path)); back(name + ' 님이 대답하지 않았습니다'); }, 60000);
        rt.set(path, { by: rt.uid, n: me.n, a: me.a, cfg: cfg, t: rt.now() }).then(function () {
          if (room === r && r.view === back) quiet(rt.onDisconnect(path, null));   // 내 제안이 올라간 뒤에야 예약할 수 있다(규칙)
        }, function () { back('제안을 보내지 못했습니다'); });
      } }); }
    });
    hostAway(v);
  }
  function hostAway(v) {
    var b = document.querySelector('#gb [data-a="ok"]'), w = document.getElementById('wmsg'); if (screen !== 'guest' || !b) return;
    b.disabled = v.hOn === false; w.textContent = v.hOn === false ? '친구가 잠시 자리를 비웠습니다. 돌아오면 시작할 수 있습니다.' : '';
  }
  /* 손님이 자리에 앉으면 시작 시각이 정해진다 */
  function seat() {
    if (!room || room.busy || room.started) return;   // 두 번 누른 경우
    room.want = null;
    document.getElementById('gb').innerHTML = ''; document.getElementById('wmsg').textContent = '들어가는 중입니다.';
    var u = { guest: rt.uid, startAt: rt.now() + 6000 }; u['pl/' + rt.uid] = { n: me.n, a: me.a };
    claim(u, function () { leaveRoom(false); badLink('이미 다른 사람이 들어간 방입니다.'); });
  }
  /* 자리 정하기: 서버가 받아 준 것을 확인한 뒤에만 게임을 시작한다(그동안 도착한 방 소식은 미뤄 둔다) */
  function claim(u, fail) {
    var r = room; r.busy = true;
    rt.update('rooms/' + r.id, u).then(function () { if (room !== r) return; r.busy = false; onRoom(r.v); },
      function () { if (room !== r || r.started) return; r.busy = false; fail(); });
  }
  function watchRoom(id) { if (room.off) room.off(); room.off = rt.on('rooms/' + id, function (v) { if (room && room.id === id) onRoom(v); }); }
  function enterRoom(id, host, want) {
    if (room && room.off) room.off(); closeLayer(); room = { id: id, host: host, want: want };
    show('wait', top('상대를 기다리는 중') + '<section class="wait">' + Chars.svg(me.a) + cfgLine(want) + '</section><button class="btn alt" data-a="x">그만두기</button>', { back: stop, x: stop });
    function stop() { leaveRoom(true); lobby(); }
    hold(); watchRoom(id);
  }
  /* 두 사람이 모두 들어온 것을 확인하지 못하면 10초 뒤 없던 일로 한다 */
  function hold() { var r = room; clearTimeout(r.hold); r.hold = setTimeout(function () { noStart(r); }, 10000); }
  function noStart(r) { if (room !== r || r.started) return; leaveRoom(true); closeLayer(); toast('상대가 들어오지 않아 시작하지 못했습니다'); lobby(); }

  function onRoom(v) {
    var r = room; r.v = v;
    if (r.busy) return;
    if (!v) {                                    // 방이 사라짐
      if (r.over) return;
      if (r.started) { if (!r.opGone) vanished(); return; }   // 상대가 이미 기권했으면 끝까지 풀게 둔다
      if (!r.seen) return;                       // 아직 첫 자료가 도착하기 전
      var asked = r.host || r.want; leaveRoom(false); closeLayer();
      if (asked) { toast('상대가 배틀을 거두었습니다'); lobby(); } else badLink('상대가 방을 닫았습니다.');
      return;
    }
    r.seen = true;
    if (v.guest && !r.started) {
      if (v.host !== rt.uid && v.guest !== rt.uid) { leaveRoom(false); badLink('이미 다른 사람이 들어간 방입니다.'); return; }
      r.op = v.host === rt.uid ? v.guest : v.host;
      var o = (v.pl || {})[r.op] || {};
      if (!E.validCfg(db, v.cfg)) { leaveRoom(true); badLink('친구와 앱 버전이 다릅니다. 두 사람 모두 새로고침해 주세요.'); return; }
      if (r.want && !E.sameCfg(v.cfg, r.want)) { leaveRoom(true); badLink('상대가 제안과 다른 배틀을 열어 시작하지 않았습니다.'); return; }
      if (!v.startAt) {                          // 초대받은 쪽이 들어왔다는 뜻으로 시작 시각을 적는다
        if (v.guest === rt.uid) claim({ startAt: rt.now() + 6000 }, function () { noStart(r); });
        return;
      }
      if (Math.abs(v.startAt - rt.now()) > 15000) { leaveRoom(true); badLink('시작 시각이 지난 방입니다. 새로 도전해 주세요.'); return; }
      startLive(v, { n: nick(o.n), a: charId(o.a), live: true }); return;
    }
    if (r.started && v.out === rt.uid && !r.over) { liveEnd(true); return; }
    if (r.started) { onOp((v.p || {})[r.op]); return; }
    hostAway(v);
    if (r.view) {                                // 내 역제안이 다른 친구의 제안에 밀리거나 지워졌는지
      if (v.alt && v.alt.by === rt.uid) r.altSeen = true;
      else if (r.altSeen) { r.view(v.alt ? '다른 친구의 제안이 먼저 전달되었습니다' : '제안이 취소되었습니다. 다시 골라 주세요'); return; }
    }
    if (r.altOpen && (!v.alt || v.alt.t !== r.altOpen)) { closeLayer(); r.altOpen = 0; if (!v.alt) toast('제안한 친구가 나갔습니다'); }
    if (v.alt) {
      if (v.host === rt.uid && !v.alt.no && r.altT !== v.alt.t && E.validCfg(db, v.alt.cfg)) {
        r.altT = r.altOpen = v.alt.t; Sfx.play('invite');
        layer('<div class="modal"><div class="sheet" role="dialog" aria-modal="true">' + Chars.svg(charId(v.alt.a), 'happy') + '<h2>' + esc(nick(v.alt.n)) + '의 다른 제안</h2>' + cfgLine(v.alt.cfg) + '<button class="btn" data-a="ok">수락하고 배틀</button><button class="btn alt" data-a="no">원래 배틀로 하자고 하기</button></div></div>', {
          ok: function () {
            if (!need()) return;
            closeLayer(); r.altOpen = 0; var u = { cfg: v.alt.cfg, guest: v.alt.by }; u['pl/' + v.alt.by] = { n: nick(v.alt.n), a: charId(v.alt.a) };
            hold(); claim(u, function () { clearTimeout(r.hold); r.altT = 0; toast('제안한 사람이 아닌 다른 친구가 먼저 들어왔습니다'); if (r.v) onRoom(r.v); });
          },
          no: function () { closeLayer(); r.altOpen = 0; quiet(rt.set('rooms/' + r.id + '/alt/no', true)); }
        });
      } else if (v.alt.by === rt.uid && v.alt.no && r.noT !== v.alt.t) { r.noT = v.alt.t; if (r.view) r.view('상대가 원래 배틀로 하자고 합니다'); }
    }
  }
  function startLive(v, op) {
    var r = room, base = 'rooms/' + r.id + '/p/' + rt.uid; r.started = true; clearTimeout(r.hold);
    if (r.view) { clearTimeout(r.altW); r.view = null; rt.cancelDisconnect('rooms/' + r.id + '/alt'); } r.opInfo = op; r.cfg = v.cfg;
    if (r.offC) { r.offC(); rt.cancelDisconnect('rooms/' + r.id + '/hOn'); }
    r.offC = rt.onConnect(function () { if (room !== r || r.over) return; rt.onDisconnect(base + '/on', false); quiet(rt.set(base + '/on', true)); });
    var qs = E.makeGame(db, v.cfg);
    // 두 사람 모두 이 시각까지는 끝난다(제한 시간 + 틀린 낱말 읽는 시간 + 여유)
    r.deadline = v.startAt + qs.reduce(function (t, q) { return t + q.limit + LEARN + 500; }, 0) + 8000;
    startGame({ qs: qs, op: op, cfg: v.cfg, startAt: v.startAt,
      onStep: function (g) { r.now = { score: g.score, ok: g.ok, time: g.time }; var end = g.i >= g.qs.length, up = rt.update(base, { s: g.score, i: g.i, k: g.ok, tm: g.time, log: g.log.map(function (x) { return x[0] ? 'o' : 'x'; }).join(''), done: end }); quiet(up);
        // 내 마지막 답이 서버에 닿은 뒤에만 승패를 정한다(끊긴 채 끝내면 상대 쪽 판정과 갈릴 수 있다)
        if (end && up && up.then) up.then(function () { if (room !== r) return; r.sent = true; if (r.opDone && r.mine) liveEnd(); }, function () {});
      },
      onQuit: function () { quiet(rt.set(base + '/left', true)); },
      onEnd: function (res) {
        r.mine = res; recordWrong(res);
        if ((r.opDone && r.sent) || r.opGone) return liveEnd();
        document.getElementById('timer').style.visibility = 'hidden';
        document.getElementById('qbox').innerHTML = '<section class="wait">' + Chars.svg(me.a) + '<h2>다 풀었습니다</h2><p class="note">' + (r.opDone ? '결과를 확인하는 중입니다.' : esc(op.n) + ' 님이 마칠 때까지 기다립니다.') + '</p></section>';
        r.dl = setTimeout(function () { late(r); }, Math.max(3000, r.deadline - rt.now()));
      } });
  }
  function onOp(p) {
    var r = room; if (r.over || r.opGone) return;
    if (p) {
      r.opSeen = true;
      r.opP = { s: +p.s || 0, i: +p.i || 0, k: +p.k || 0, tm: +p.tm || 0, log: String(p.log || '') };
      if (G) { G.opState = { s: r.opP.s, i: r.opP.i, log: r.opP.log }; drawOp(); }
      if (p.done) r.opDone = true;
      else if (p.left) { r.left = true; opGone(r); return; }
    }
    // 끊긴 순간부터 12초를 센다(그사이 내가 문제를 풀어도 다시 세지 않는다)
    if (p && (p.done || p.on === true)) { clearTimeout(r.gone); r.gone = null; }
    else if (!r.gone) r.gone = setTimeout(function () { r.gone = null; judgeOut(r); }, 12000);
    if (r.opDone && r.mine && r.sent) liveEnd();
  }
  /* 상대가 끊겼을 때: 서버에 기권을 한 번만 적고, 서버가 받아 준 쪽만 이긴다(두 사람 모두 승리가 되지 않게) */
  function judgeOut(r) {
    if (room !== r || r.over || r.opDone || r.opGone || r.judging || linked === false) return;
    if (!r.opSeen) {                             // 한 번도 들어오지 않은 상대: 없던 일로 한다
      stopGame(); closeLayer(); leaveRoom(false); quiet(rt.remove('rooms/' + r.id));
      toast('상대가 들어오지 않아 배틀을 취소했습니다. 전적에는 남지 않습니다'); lobby(); return;
    }
    r.judging = true;
    rt.set('rooms/' + r.id + '/out', r.op).then(function () { r.judging = false; if (room === r) opGone(r); },
      function () { r.judging = false; });
  }
  function late(r) {                             // 마감이 지나도 결과가 없으면 될 때까지 다시 확인한다
    if (room !== r || r.over) return;
    judgeOut(r); r.dl = setTimeout(function () { late(r); }, 3000);
  }
  function opGone(r) {
    if (r.over || r.opGone) return; r.opGone = true; clearTimeout(r.gone);
    if (r.mine) liveEnd(); else toast(r.opInfo.n + ' 님이 나갔습니다. 끝까지 풀면 승리합니다');
  }
  function vanished() {                          // 끊긴 동안 상대가 끝내고 방이 지워짐: 결과를 알 수 없으므로 전적에 넣지 않는다
    stopGame(); closeLayer(); leaveRoom(false);
    show('msg', top('배틀 결과') + '<div class="empty">' + Chars.icon('broken') + '연결이 끊긴 동안 배틀이 끝나 결과를 확인하지 못했습니다. 전적에는 넣지 않았습니다.</div><button class="btn" data-a="lob">다른 상대 찾기</button><button class="btn alt" data-a="home">처음으로</button>', { back: home, home: home, lob: lobby });
  }
  function liveEnd(cut) {
    var r = room; if (r.over) return; r.over = true;
    var res = r.mine, M = mine(res || G || { score: 0, ok: 0, time: 0 }), o = r.opP || { s: 0, k: 0, tm: 0 }, O = { n: r.opInfo.n, a: r.opInfo.a, score: o.s, ok: o.k, time: o.tm };
    var forfeit = !cut && r.opGone, w = cut ? -1 : forfeit ? 1 : E.judge(M, O), op = r.op, cfgOf = r.cfg;
    cleanHash(); addRec(w, M, O, r.cfg); stopGame(); closeLayer();
    leaveRoom(false);
    var won = res && !cut ? passNote(cfgOf, res) : '';
    show('result', top('배틀 결과') + '<section class="res">' + stamp(w) + duoHtml(M, O, w) + won +
      (cut ? '<p class="note">연결이 끊겨 제시간에 끝까지 풀지 못했습니다.</p>' : forfeit ? '<p class="note">' + esc(O.n) + ' 님이 끝까지 풀지 않아 승리했습니다.</p>' : M.score === O.score && w ? '<p class="note">점수가 같아 풀이 시간이 짧은 쪽이 이겼습니다.</p>' : '') + '</section>' +
      '<div class="sec">' + (forfeit ? '' : '<button class="btn" data-a="re">' + esc(O.n) + '에게 다시 도전</button>') + '<button class="btn alt" data-a="lob">다른 상대 찾기</button><button class="btn alt" data-a="home">처음으로</button></div>' + (res ? reviewHtml(res) : ''), {
      back: home, home: home, lob: lobby, re: function () { if (need()) choose(op, O.n, O.a, false); } });
    cheer(w);
  }
  /* tell: 상대에게 알려야 하는 퇴장(방 닫기·기권) */
  function leaveRoom(tell) {
    var r = room; if (!r) return; room = null;
    if (r.off) r.off(); if (r.offC) r.offC();
    clearTimeout(r.gone); clearTimeout(r.dl); clearTimeout(r.hold); clearTimeout(r.altW);
    var path = 'rooms/' + r.id, del = function () { quiet(rt.remove(path)); };
    if (r.started) {
      var base = path + '/p/' + rt.uid; rt.cancelDisconnect(base + '/on');
      if (!r.over) {
        if (!tell) return;
        if (r.opGone) { del(); return; }
        quiet(rt.set(base + '/left', true));
        if (!r.mine) { var o = r.opP || { s: 0 }; addRec(-1, r.now || { score: 0 }, { n: r.opInfo.n, score: o.s }, r.cfg); }   // 도중에 나가면 패배
        return;
      }
      // 끝난 방은 두 사람이 모두 결과를 본 뒤 지운다(잠깐 다른 앱에 간 상대도 돌아와 결과를 본다). 남은 방은 sweep이 지운다
      if (r.left) { del(); return; }
      quiet(rt.set(base + '/seen', true));
      var off = rt.on(path + '/p/' + r.op + '/seen', function (v) { if (v) { setTimeout(function () { off(); }, 0); del(); } });
      setTimeout(function () { off(); }, 6e5);
      return;
    }
    if (r.host) { rt.cancelDisconnect(path + '/hOn'); if (tell) del(); return; }
    if (r.view) { rt.cancelDisconnect(path + '/alt'); if (r.altSeen && tell) quiet(rt.remove(path + '/alt')); }
    if (tell && r.v && r.v.guest === rt.uid) del();
  }

  /* ==================== 시작 ==================== */
  function route() {
    var h = location.hash, m;
    if (history.state === null) history.replaceState('base', '');
    if ((m = /^#([cvr])=([A-Za-z0-9_\-]+)/.exec(h))) {
      if (m[1] === 'r') { askRoom(m[2].toUpperCase()); return; }
      try { openLink(m[2], m[1] === 'v'); } catch (e) { console.error(e); badLink('링크가 잘렸거나 잘못되었습니다. 친구에게 링크를 다시 받아 주세요.'); }
      return;
    }
    home();
  }
  function askRoom(id) { if (!/^[A-Z0-9]{6}$/.test(id)) return badLink('방 코드가 잘못되었습니다.'); show('msg', top('배틀 방') + '<div class="wait">' + Chars.svg(me.a) + '</div>', { back: home }); askNick(function () { joinRoom(id); }); }

  function boot(data) { db = E.prepare(data); route(); }
  if (window.VB_DATA) boot(window.VB_DATA);
  else fetch('data/voca.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(boot).catch(function (e) {
    if (e && e.stack) console.error(e);
    $app.innerHTML = '<div class="empty" style="padding-top:35vh">단어 자료를 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.</div>';
  });

  window.VB = { state: function () { return { G: G, room: room, pending: pending, asking: asking, screen: screen, rt: rt, online: online, wrong: wrong, rec: rec }; }, db: function () { return db; } };
})();
