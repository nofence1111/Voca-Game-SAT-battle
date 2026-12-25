/* 문제 엔진
 * 같은 (자료 판, 범위, 유형, 문항 수, 씨앗)이면 누구에게나 같은 문제가 같은 순서로 나온다.
 * 그래서 도전장 링크와 실시간 배틀은 설정값만 주고받으면 된다.
 * 브라우저(window.Engine)와 node(require) 양쪽에서 쓴다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TYPES = { e: '영어 → 한글', k: '한글 → 영어', c: '예문 빈칸', x: '섞어서' };
  var LIMIT = { e: 10000, k: 10000, c: 15000 };   // 문항당 제한 시간(ms)
  var REV = 1;      // 엔진 판. 문제 구성이 달라지는 수정을 하면 1 올린다(예전 링크를 막는다)
  var BASE = 100, BONUS = 50;

  /* ---------- 씨앗 난수 ---------- */
  function hash(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- 뜻 낱말(겹침 판정용) ---------- */
  function stripGroups(s) {
    var out = '', depth = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') { if (depth) depth--; }
      else if (!depth) out += c;
    }
    return out;
  }
  function tokens(clean) {
    return stripGroups(clean).split(/[,;\/]/).map(function (t) {
      return t.replace(/[A-Za-z~\s…·.!?'"‘’]/g, '');
    }).filter(Boolean);
  }
  function key2(tok) {
    var h = tok.replace(/[^가-힣]/g, '');
    return h.length >= 2 ? h.slice(0, 2) : null;
  }

  /* ---------- 예문 속 낱말 꼴 ---------- */
  var IRR = {
    be: 'am is are was were been being', have: 'has had having', do: 'does did done doing', go: 'goes went gone going',
    say: 'said', get: 'got gotten getting', make: 'made', know: 'knew known', think: 'thought', take: 'took taken',
    see: 'saw seen', come: 'came', find: 'found', give: 'gave given', tell: 'told', feel: 'felt', become: 'became',
    leave: 'left', put: 'putting', mean: 'meant', keep: 'kept', let: 'letting', begin: 'began begun beginning',
    show: 'shown', hear: 'heard', run: 'ran running', bring: 'brought', write: 'wrote written', sit: 'sat sitting',
    stand: 'stood', lose: 'lost', pay: 'paid', meet: 'met', set: 'setting', lead: 'led', understand: 'understood',
    speak: 'spoke spoken', read: 'reading', grow: 'grew grown', win: 'won winning', teach: 'taught', buy: 'bought',
    send: 'sent', build: 'built', fall: 'fell fallen', cut: 'cutting', sell: 'sold', break: 'broke broken',
    spend: 'spent', drive: 'drove driven', eat: 'ate eaten', draw: 'drew drawn', choose: 'chose chosen',
    rise: 'rose risen', catch: 'caught', hold: 'held', wear: 'wore worn', throw: 'threw thrown', fly: 'flew flown',
    forget: 'forgot forgotten forgetting', hide: 'hid hidden', sing: 'sang sung', swim: 'swam swum swimming',
    sleep: 'slept', fight: 'fought', seek: 'sought', deal: 'dealt', lay: 'laid', lie: 'lay lain lying',
    bear: 'bore borne born', bind: 'bound', bite: 'bit bitten', blow: 'blew blown', breed: 'bred', cling: 'clung',
    creep: 'crept', dig: 'dug digging', drink: 'drank drunk', feed: 'fed', flee: 'fled', forbid: 'forbade forbidden',
    forgive: 'forgave forgiven', freeze: 'froze frozen', hang: 'hung', hit: 'hitting', hurt: 'hurting',
    kneel: 'knelt', lend: 'lent', light: 'lit', ride: 'rode ridden', ring: 'rang rung', shake: 'shook shaken',
    shine: 'shone', shoot: 'shot', shrink: 'shrank shrunk', shut: 'shutting', sink: 'sank sunk', slide: 'slid',
    spin: 'spun spinning', split: 'splitting', spread: 'spreading', steal: 'stole stolen', stick: 'stuck',
    sting: 'stung', strike: 'struck stricken', swear: 'swore sworn', sweep: 'swept', swing: 'swung',
    tear: 'tore torn', wake: 'woke woken', weave: 'wove woven', weep: 'wept', wind: 'wound',
    withdraw: 'withdrew withdrawn', undergo: 'underwent undergone', overcome: 'overcame',
    undertake: 'undertook undertaken', arise: 'arose arisen', mistake: 'mistook mistaken', foresee: 'foresaw foreseen',
    withhold: 'withheld', upset: 'upsetting', quit: 'quitting', bet: 'betting', strive: 'strove striven',
    sow: 'sown', sew: 'sewn', prove: 'proven', swell: 'swollen', tread: 'trod trodden', dwell: 'dwelt',
    speed: 'sped', spring: 'sprang sprung', string: 'strung', awake: 'awoke awoken', overtake: 'overtook overtaken',
    undo: 'undid undone', overrun: 'overran overrunning', redraw: 'redrew redrawn',
    man: 'men', woman: 'women', child: 'children', foot: 'feet', tooth: 'teeth', mouse: 'mice', life: 'lives',
    knife: 'knives', leaf: 'leaves', half: 'halves', self: 'selves', wolf: 'wolves', shelf: 'shelves',
    thief: 'thieves', wife: 'wives', analysis: 'analyses', crisis: 'crises', basis: 'bases',
    hypothesis: 'hypotheses', phenomenon: 'phenomena', criterion: 'criteria', medium: 'media',
    bacterium: 'bacteria', stimulus: 'stimuli', fungus: 'fungi', nucleus: 'nuclei', curriculum: 'curricula'
  };
  function forms(w) {
    var f = [w];
    if (!/^[a-z]+$/.test(w)) return f;
    var last = w[w.length - 1], vow = /[aeiou]/;
    f.push(w + 's', w + 'ed', w + 'ing', w + 'er', w + 'est');
    if (/(s|x|z|ch|sh|o)$/.test(w)) f.push(w + 'es');
    if (/[^aeiou]y$/.test(w)) { var st = w.slice(0, -1); f.push(st + 'ies', st + 'ied', st + 'ier', st + 'iest'); }
    if (last === 'e') {
      var s2 = w.slice(0, -1);
      f.push(w + 'd', w + 'r', w + 'st', s2 + 'ing');
      if (/ie$/.test(w)) f.push(w.slice(0, -2) + 'ying');
    }
    if (w.length >= 3 && !vow.test(last) && !/[wxy]/.test(last) && vow.test(w[w.length - 2]) && !vow.test(w[w.length - 3]))
      f.push(w + last + 'ed', w + last + 'ing', w + last + 'er', w + last + 'est');
    if (last === 'c') f.push(w + 'ked', w + 'king');
    if (IRR[w]) f = f.concat(IRR[w].split(' '));
    return f;
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* 예문에서 표제어 자리를 찾는다. 꼭 한 번 나올 때만, 그리고 찾은 꼴이
     다른 표제어(예: leave의 left, be의 being)와 겹치지 않을 때만 빈칸 문제로 쓴다. */
  function findCloze(word, sentence, headwords) {
    var fs = forms(word.toLowerCase());
    var re = new RegExp('(^|[^A-Za-z\\-])(' + fs.map(esc).join('|') + ')(?![A-Za-z\\-])', 'gi');
    var hits = [], m;
    while ((m = re.exec(sentence))) {
      hits.push({ at: m.index + m[1].length, len: m[2].length, form: m[2] });
      re.lastIndex = m.index + m[1].length + m[2].length;
    }
    if (hits.length !== 1) return null;
    var h = hits[0], lf = h.form.toLowerCase();
    if (lf !== word.toLowerCase() && headwords[lf]) return null;
    return [h.at, h.len];
  }

  /* 해석에 정답 낱말이 영어로 들어 있는가 */
  function hasWord(word, tr) {
    return new RegExp('(^|[^A-Za-z])(' + forms(word.toLowerCase()).map(esc).join('|') + ')(?![A-Za-z])', 'i').test(tr);
  }

  /* ---------- 자료 준비 ---------- */
  function prepare(data) {
    var db = { v: data.v + 'e' + REV, date: data.date, levels: data.levels, days: data.days, review: data.review, W: [], M: [] };
    var headwords = {};
    data.W.forEach(function (w, i) {
      db.W.push({ i: i, word: w[0], pron: w[1], links: w[2], id: w[3], diff: w[4] || 0,
                  rank: parseInt(String(w[3]).slice(1), 10), ms: [], tok: {}, k2: {}, lk: {}, sem: {} });
      headwords[w[0].toLowerCase()] = true;
    });
    data.M.forEach(function (m, i) {
      var W = db.W[m[0]];
      var o = { i: i, w: m[0], lv: m[1], day: m[2], pos: m[3], clean: m[4], full: m[5], ex: m[6], tr: m[7], id: m[8], sem: sems(m[9]), pron: m[10], form: m[11] === 2 };   // form: 괄호 속 꼴(the movies 등)에서만 성립하는 뜻 → 예문 빈칸으로만 낸다
      o.cloze = m[11] === 1 || hasWord(W.word, o.tr) ? null : findCloze(W.word, o.ex, headwords);
      db.M.push(o); W.ms.push(i);
      tokens(o.clean).concat(tokens(o.full)).forEach(function (t) { W.tok[t] = 1; var k = key2(t); if (k) W.k2[k] = 1; });
    });
    db.X = (data.X || []).map(function (m) {
      return { w: m[0], lv: m[1], day: m[2], pos: m[3], clean: m[4], full: m[5], ex: m[6], tr: m[7], id: m[8], sem: sems(m[9]), pron: m[10], hidden: !!m[11] };
    });
    db.M.concat(db.X).forEach(function (m) { for (var k in m.sem) db.W[m.w].sem[k] = 1; });
    // 학습 전용 뜻도 겹침 판정에는 넣는다
    db.X.forEach(function (m) { tokens(m.clean).concat(tokens(m.full)).forEach(function (t) { db.W[m.w].tok[t] = 1; var k = key2(t); if (k) db.W[m.w].k2[k] = 1; }); });
    db.byId = {}; db.M.forEach(function (m) { db.byId[m.id] = m.i; });
    db.W.forEach(function (W) {
      W.lk[W.word.toLowerCase()] = 1;
      W.links.forEach(function (l) { W.lk[l] = 1; });
    });
    // 단계·품사별 뜻 목록(오답 후보)
    db.byLvPos = {}; db.byLv = [[], [], []];
    db.M.forEach(function (m) {
      var k = m.lv + '|' + m.pos.split('/')[0];
      (db.byLvPos[k] = db.byLvPos[k] || []).push(m.i);
      db.byLv[m.lv].push(m.i);
    });
    db.packs = buildPacks(db);
    return db;
  }

  function sems(s) { var o = {}; (s || '').split(' ').forEach(function (c) { if (c) o[c] = 1; }); return o; }
  function meet(a, b) { for (var k in a) if (b[k]) return true; return false; }
  /* 의미 갈래가 겹치면 오답으로 쓰지 않는다.
     낱말이 가진 다른 뜻까지 본다: 정답 뜻 ↔ 오답 낱말의 모든 뜻, 정답 낱말의 모든 뜻 ↔ 오답 뜻 */
  function sameField(db, m, c) { return meet(m.sem, db.W[c.w].sem) || meet(db.W[m.w].sem, c.sem); }

  /* 두 낱말이 같은 보기에 함께 나오면 안 되는가(복수정답 위험) */
  function conflict(A, B) {
    if (A.i === B.i) return true;
    var k;
    for (k in A.lk) if (B.lk[k]) return true;        // 같은 낱말, 서로 동의어·반의어·혼동어휘, 같은 동의어를 공유
    for (k in A.tok) if (B.tok[k]) return true;      // 뜻 낱말이 겹침
    for (k in A.k2) if (B.k2[k]) return true;        // 뜻 낱말의 앞 두 글자가 겹침(증가하다 / 증가)
    return false;
  }

  /* ---------- 배틀 묶음 ---------- */
  function topWords(db, lv, n, pred) {
    var seen = {}, list = [];
    db.M.forEach(function (m) {
      if (m.lv !== lv || seen[m.w]) return;
      if (pred && !pred(db.W[m.w], m)) return;
      seen[m.w] = 1; list.push(db.W[m.w]);
    });
    list.sort(function (a, b) { return a.rank - b.rank; });
    return list.slice(0, n);
  }
  function buildPacks(db) {
    function ms(words, lv, pos) {
      var out = [];
      words.forEach(function (W) {
        W.ms.forEach(function (mi) { var m = db.M[mi]; if (m.lv === lv && (!pos || m.pos.indexOf(pos) === 0)) out.push(mi); });
      });
      return out;
    }
    function cnt(W, lv) { return W.ms.filter(function (mi) { return db.M[mi].lv === lv; }).length; }
    var hasVerb = function (W) { return W.ms.some(function (mi) { return db.M[mi].lv === 1 && db.M[mi].pos.indexOf('v') === 0; }); };
    var defs = [
      ['b200', '기초 어휘 200', '기초 단계에서 가장 자주 나온 낱말 200개', ms(topWords(db, 0, 200), 0)],
      ['m200', '기본 어휘 200', '기본 단계에서 가장 자주 나온 낱말 200개', ms(topWords(db, 1, 200), 1)],
      ['v200', '동사 200', '기본 단계 동사 가운데 자주 나온 200개', ms(topWords(db, 1, 200, hasVerb), 1, 'v')],
      ['p100', '다의어 100', '기본 단계에서 뜻이 3개 이상인 낱말 100개', ms(topWords(db, 1, 100, function (W) { return cnt(W, 1) >= 3; }), 1)],
      ['c50', '수능 핵심 50', '심화 단계에서 가장 자주 나온 낱말 50개', ms(topWords(db, 2, 50), 2)],
      ['h50', '수능 고난도 50', '심화 단계 난이도 5(10년간 1~2회 출제) 낱말 50개', ms(topWords(db, 2, 50, function (W) { return W.diff === 5; }), 2)]
    ];
    /* 대학 도전: 15개 대학을 세 곳씩 다섯 묶음으로 나누고, 묶음마다 난이도가 다른 낱말을 쓴다.
       같은 묶음의 세 대학은 빈도순으로 번갈아 나눠 난이도는 같고 낱말은 서로 다르다.
       대학 순서와 난이도 기준은 2026-12-25에 확정했다. 바꿀 때는 이 자리만 고친다. */
    function words(lv, lo, hi) { return topWords(db, lv, 99999, function (W) { return W.diff >= lo && W.diff <= hi; }); }
    var d4 = words(2, 4, 4), half = Math.ceil(d4.length / 2);
    var tiers = [
      ['심화 난이도 5', 2, words(2, 5, 5), [['u_snu', '서울대'], ['u_yonsei', '연세대'], ['u_korea', '고려대']]],
      ['심화 난이도 4, 드물게 나온 절반', 2, d4.slice(half), [['u_sogang', '서강대'], ['u_skku', '성균관대'], ['u_hanyang', '한양대']]],
      ['심화 난이도 4, 자주 나온 절반', 2, d4.slice(0, half), [['u_ewha', '이화여대'], ['u_cau', '중앙대'], ['u_khu', '경희대']]],
      ['심화 난이도 3 이하', 2, words(2, 1, 3), [['u_hufs', '한국외대'], ['u_uos', '서울시립대'], ['u_konkuk', '건국대']]],
      ['기본 난이도 2 이상', 1, words(1, 2, 5), [['u_dongguk', '동국대'], ['u_hongik', '홍익대'], ['u_sook', '숙명여대']]]
    ];
    var univ = [];
    tiers.forEach(function (T, ti) {
      T[3].forEach(function (u, k) {
        var list = T[2].filter(function (w, i) { return i % 3 === k; });
        univ.push([u[0], u[1] + ' 도전', T[0] + ' 낱말 ' + list.length + '개', ms(list, T[1]), u[1], ti]);
      });
    });
    var packs = {};
    defs.forEach(function (d) { packs[d[0]] = { id: d[0], name: d[1], desc: d[2], ms: d[3], g: 'set' }; });
    univ.forEach(function (d) { packs[d[0]] = { id: d[0], name: d[1], desc: d[2], ms: d[3], g: 'univ', univ: d[4], tier: d[5] }; });
    packs._univ = univ.map(function (d) { return d[0]; });
    packs._tiers = tiers.map(function (T) { return T[0]; });
    packs._order = defs.map(function (d) { return d[0]; });
    return packs;
  }

  /* ---------- 범위 → 뜻 목록 ---------- */
  function poolOf(db, cfg) {
    if (cfg.p) return db.packs[cfg.p] ? db.packs[cfg.p].ms.slice() : [];
    return db.M.filter(function (m) { return m.lv === cfg.l && m.day >= cfg.a && m.day <= cfg.b; })
               .map(function (m) { return m.i; });
  }
  function describe(db, cfg) {
    var range = cfg.p ? (db.packs[cfg.p] ? db.packs[cfg.p].name : '알 수 없는 묶음')
      : db.levels[cfg.l] + ' DAY ' + (cfg.a === cfg.b ? cfg.a : cfg.a + '~' + cfg.b);
    return { range: range, type: TYPES[cfg.t], count: cfg.n + '문항' };
  }
  function cfgKey(db, cfg) {
    return [db.v, cfg.p || '', cfg.p ? '' : cfg.l, cfg.p ? '' : cfg.a, cfg.p ? '' : cfg.b, cfg.t, cfg.n, cfg.s].join('|');
  }
  function has(o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }
  function whole(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }
  function sameCfg(a, b) { return ['v', 'p', 'l', 'a', 'b', 't', 'n', 's'].every(function (k) { return a[k] === b[k]; }); }
  function validCfg(db, cfg) {
    if (!cfg || typeof cfg !== 'object') return false;
    if (cfg.v !== db.v || !has(TYPES, cfg.t) || [5, 10, 20].indexOf(cfg.n) < 0 || !whole(cfg.s)) return false;
    if (cfg.p !== undefined) return typeof cfg.p === 'string' && cfg.p[0] !== '_' && has(db.packs, cfg.p);
    return [0, 1, 2].indexOf(cfg.l) >= 0 && whole(cfg.a) && whole(cfg.b) && cfg.a >= 1 && cfg.b >= cfg.a && cfg.b <= db.days[cfg.l];
  }

  /* ---------- 문제 만들기 ---------- */
  function pickDistractors(db, m, r, used) {
    var A = db.W[m.w], pos = m.pos.split('/')[0], chosen = [], lists = [
      db.byLvPos[m.lv + '|' + pos] || [], db.byLv[m.lv], db.M.map(function (x) { return x.i; })
    ];
    for (var li = 0; li < lists.length && chosen.length < 3; li++) {
      var list = lists[li], tries = 0;
      while (chosen.length < 3 && tries < 400 && list.length) {
        tries++;
        var c = db.M[list[Math.floor(r() * list.length)]], B = db.W[c.w];
        if (conflict(A, B) || sameField(db, m, c)) continue;
        if (chosen.some(function (x) { return conflict(db.W[x.w], B) || x.clean === c.clean; })) continue;
        chosen.push(c);
      }
    }
    return chosen.length === 3 ? chosen : null;
  }

  function makeQuestion(db, mi, type, r) {
    var m = db.M[mi], W = db.W[m.w];
    if (type === 'c' ? !m.cloze : m.form) return null;
    var ds = pickDistractors(db, m, r);
    if (!ds) return null;
    var opts = shuffle([m].concat(ds), r);
    var q = { mi: mi, type: type, limit: LIMIT[type], pos: m.pos, answer: opts.indexOf(m),
              optMi: opts.map(function (o) { return o.i; }) };
    if (type === 'e') {
      // 뜻마다 발음이 다르면 그 뜻의 발음을, 발음 칸에 적힌 한글 뜻은 정답이 드러나므로 지우고 보여 준다
      q.prompt = W.word; q.sub = m.pron || W.pron.replace(/\([^)]*[가-힣][^)]*\)/g, '');
      q.options = opts.map(function (o) { return o.clean; });
    } else if (type === 'k') {
      q.prompt = m.clean; q.sub = m.pos;
      q.options = opts.map(function (o) { return db.W[o.w].word; });
    } else {
      q.full = m.ex.slice(0, m.cloze[0]);
      // 긴 예문은 읽을 시간을 5초 더 주고, 화면에서는 글자를 줄인다(영어 + 해석 길이 기준)
      q.len = m.ex.length + m.tr.length; if (q.len > 230) q.limit += 5000;
      // a/an이 정답의 첫소리를 알려 주지 않도록 a(n)으로 보여 주고, 답을 고른 뒤 원문으로 되돌린다
      q.before = q.full.replace(/(^|[^A-Za-z])([aA])n?(\s+)$/, '$1$2(n)$3');
      q.after = m.ex.slice(m.cloze[0] + m.cloze[1]);
      q.blankForm = m.ex.substr(m.cloze[0], m.cloze[1]);
      q.sub = m.tr;
      q.options = opts.map(function (o) { return db.W[o.w].word; });
    }
    return q;
  }

  function makeGame(db, cfg) {
    return build(db, poolOf(db, cfg), cfg.t, cfg.n, rng(hash(cfgKey(db, cfg))));
  }
  /* 틀린 단어 복습: 뜻 번호 목록에서 바로 만든다 */
  function makeReview(db, list, n, seed) { return build(db, list, 'x', n, rng(seed)); }

  function build(db, list, t, n, r) {
    var pool = shuffle(list, r);
    var qs = [], usedW = {}, cyc = shuffle(['e', 'k', 'c'], r), ci = 0;
    for (var i = 0; i < pool.length && qs.length < n; i++) {
      var m = db.M[pool[i]];
      if (usedW[m.w]) continue;
      var type = t;
      if (type === 'x' && m.form) type = 'c';
      if (type === 'x') { type = cyc[ci % 3]; if (type === 'c' && !m.cloze) type = cyc[(ci + 1) % 3] === 'c' ? cyc[(ci + 2) % 3] : cyc[(ci + 1) % 3]; }
      var q = makeQuestion(db, pool[i], type, r);
      if (!q) continue;
      usedW[m.w] = 1; qs.push(q); ci++;
    }
    return qs;
  }

  /* 한 문항 점수: 정답 100점 + 빠르기 가산 최대 50점 */
  function score(correct, ms, limit) {
    if (!correct) return 0;
    var left = Math.max(0, Math.min(1, 1 - ms / limit));
    return BASE + Math.round(BONUS * left);
  }

  /* 승패: 점수 → 총 풀이 시간 */
  function judge(me, op) {
    if (me.score !== op.score) return me.score > op.score ? 1 : -1;
    if (me.time !== op.time) return me.time < op.time ? 1 : -1;
    return 0;
  }

  return { TYPES: TYPES, LIMIT: LIMIT, prepare: prepare, makeGame: makeGame, makeReview: makeReview, makeQuestion: makeQuestion,
           poolOf: poolOf, describe: describe, validCfg: validCfg, conflict: conflict, sameCfg: sameCfg, sameField: sameField, score: score, judge: judge,
           rng: rng, hash: hash, shuffle: shuffle, tokens: tokens, forms: forms, findCloze: findCloze };
});
