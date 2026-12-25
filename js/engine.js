/* 문제 만들기 엔진 — 같은 (자료 판, 설정, 씨앗)이면 누구에게나 같은 문제가 같은 순서로 나온다. */
(function (root) {
  'use strict';

  const TYPES = { m: '뜻 고르기', w: '낱말 고르기', b: '예문 빈칸', x: '섞어서' };

  function rng(seed) {                       // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rand) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // 보기로 보여 줄 뜻: 영어가 든 괄호(구조 표시 등)는 정답을 드러내므로 뺀다.
  function shownMeaning(m) {
    const s = m.replace(/\s*\([^)]*[A-Za-z][^)]*\)/g, '').replace(/\s{2,}/g, ' ').trim();
    return s || m;
  }

  // 뜻을 낱말 조각으로: 괄호·물결표를 빼고 쉼표 등으로 나눈다(오답이 정답과 겹치는지 볼 때 씀).
  function tokens(m) {
    return m.replace(/\([^)]*\)/g, ' ').split(/[,;\/·]/)
      .map(t => t.replace(/[~…\s]/g, '')).filter(Boolean);
  }

  function prepare(data) {
    const words = data.words.map(w => ({ id: w[0], w: w[1], p: w[2], x: new Set(w[3]), tok: new Set(), senses: [] }));
    const senses = data.senses.map((s, i) => ({
      i, id: s[0], wi: s[1], lv: s[2], pos: s[3], mean: s[4], ex: s[5], tr: s[6], blank: !!s[7], day: s[8],
    }));
    const byId = {};
    for (const s of senses) {
      byId[s.id] = s;
      words[s.wi].senses.push(s);
      for (const t of tokens(s.mean)) words[s.wi].tok.add(t);
    }
    const days = data.levels.map((_, lv) => senses.reduce((mx, s) => (s.lv === lv && s.day > mx ? s.day : mx), 0));
    return { version: data.version, levels: data.levels, words, senses, byId, days };
  }

  function overlaps(a, b) {
    for (const t of a) if (b.has(t)) return true;
    return false;
  }

  // 정답 뜻 s에 대한 오답 뜻 3개. 같은 단계·같은 품사에서 고르고, 복수정답이 될 만한 낱말은 뺀다.
  function distractors(db, s, rand) {
    const W = db.words[s.wi];
    const picked = [], usedWords = new Set([s.wi]), usedText = new Set([shownMeaning(s.mean)]);
    const tryPool = pool => {
      for (let n = 0; n < 600 && picked.length < 3; n++) {
        const c = pool[Math.floor(rand() * pool.length)];
        if (usedWords.has(c.wi)) continue;
        const C = db.words[c.wi];
        if (W.x.has(c.wi) || C.x.has(s.wi)) continue;          // 동의어·반의어·혼동어휘
        if (C.w.toLowerCase() === W.w.toLowerCase()) continue;
        if (overlaps(C.tok, W.tok)) continue;                   // 어느 뜻이든 뜻 낱말이 겹침
        const shown = shownMeaning(c.mean);
        if (usedText.has(shown)) continue;
        usedWords.add(c.wi); usedText.add(shown); picked.push(c);
      }
    };
    tryPool(db.senses.filter(c => c.lv === s.lv && c.pos === s.pos));
    if (picked.length < 3) tryPool(db.senses.filter(c => c.lv === s.lv));
    return picked.length === 3 ? picked : null;
  }

  /* cfg = { lv: 단계 번호, d1·d2: DAY 범위(0이면 전체), type: m|w|b|x, n: 문항 수, seed }
     또는 { ids: [뜻ID…], type, n, seed } (틀린 낱말 복습) */
  function makeQuiz(db, cfg) {
    const rand = rng(cfg.seed);
    let pool;
    if (cfg.ids) pool = cfg.ids.map(id => db.byId[id]).filter(Boolean);
    else pool = db.senses.filter(s => s.lv === cfg.lv && (!cfg.d1 || (s.day >= cfg.d1 && s.day <= cfg.d2)));
    if (cfg.type === 'b') pool = pool.filter(s => s.blank);
    pool = shuffle(pool.slice(), rand);

    const out = [], seenWords = new Set();
    for (const s of pool) {
      if (out.length >= cfg.n) break;
      if (seenWords.has(s.wi)) continue;                        // 한 판에 같은 낱말은 한 번만
      let type = cfg.type;
      if (type === 'x') {
        const kinds = s.blank ? ['m', 'w', 'b'] : ['m', 'w'];
        type = kinds[Math.floor(rand() * kinds.length)];
      }
      const ds = distractors(db, s, rand);
      if (!ds) continue;
      const W = db.words[s.wi];
      const opts = shuffle([s].concat(ds), rand);
      const q = { type, sid: s.id, word: W.w, pron: W.p, pos: s.pos, mean: s.mean, ex: s.ex, tr: s.tr, answer: opts.indexOf(s) };
      if (type === 'm') {
        q.prompt = W.w; q.sub = s.pos;
        q.choices = opts.map(o => shownMeaning(o.mean));
      } else if (type === 'w') {
        q.prompt = shownMeaning(s.mean); q.sub = s.pos;
        q.choices = opts.map(o => db.words[o.wi].w);
      } else {
        const re = new RegExp('(^|[^A-Za-z\\-])' + W.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z\\-])', 'i');
        q.prompt = s.ex.replace(re, '$1_____'); q.sub = s.tr;
        q.choices = opts.map(o => db.words[o.wi].w);
      }
      seenWords.add(s.wi);
      out.push(q);
    }
    return out;
  }

  // 점수: 정답 100 + 빠르기 최대 50 + 연속 정답 10씩(최대 50)
  function points(correct, leftRatio, combo) {
    if (!correct) return 0;
    return 100 + Math.round(50 * Math.max(0, Math.min(1, leftRatio))) + 10 * Math.min(Math.max(combo - 1, 0), 5);
  }
  function timeLimit(type) { return type === 'b' ? 20 : 10; }

  // 승패: 점수 → 맞힌 수 → 걸린 시간(짧은 쪽). 1 = a 승, -1 = b 승, 0 = 무승부
  function compare(a, b) {
    if (a.sc !== b.sc) return a.sc > b.sc ? 1 : -1;
    if (a.c !== b.c) return a.c > b.c ? 1 : -1;
    if (a.ms !== b.ms) return a.ms < b.ms ? 1 : -1;
    return 0;
  }

  const api = { TYPES, rng, prepare, makeQuiz, points, timeLimit, compare, shownMeaning, tokens };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
