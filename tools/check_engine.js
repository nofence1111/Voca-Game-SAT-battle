/* 문제 엔진 전수 점검:  node tools/check_engine.js
 * 모든 뜻에 대해 세 유형 문제를 만들어 보고, 보기 4개가 규칙을 지키는지 확인한다. */
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const db = E.prepare(require(path.join(__dirname, '..', 'data', 'voca.json')));

let fail = 0;
const bad = (msg) => { fail++; if (fail <= 30) console.log('  실패:', msg); };
const stat = { e: 0, k: 0, c: 0, noCloze: 0, form: 0, clozeInflected: 0 };
const r = E.rng(12345);

db.M.forEach((m) => {
  ['e', 'k', 'c'].forEach((t) => {
    const q = E.makeQuestion(db, m.i, t, r);
    if (!q) { if (t === 'c' && !m.cloze && !m.form) stat.noCloze++; else if (t !== 'c' && m.form) stat.form++; else bad(`${m.id} ${t} 문제를 만들지 못함`); return; }
    stat[t]++;
    if (q.options.length !== 4 || new Set(q.options).size !== 4) bad(`${m.id} ${t} 보기 4개가 서로 다르지 않음: ${q.options}`);
    if (q.optMi[q.answer] !== m.i) bad(`${m.id} ${t} 정답 번호 오류`);
    const A = db.W[m.w];
    q.optMi.forEach((oi, idx) => {
      if (idx === q.answer) return;
      const B = db.W[db.M[oi].w];
      if (E.conflict(A, B)) bad(`${m.id} ${t} 오답 ${B.word}가 정답 ${A.word}와 겹침`);
      if (E.sameField(db, m, db.M[oi])) bad(`${m.id} ${t} 오답 ${B.word}의 의미 갈래가 정답과 겹침`);
      if (db.M[oi].lv !== m.lv) bad(`${m.id} ${t} 오답 단계가 다름`);
    });
    q.options.forEach((o) => { if (!o || /undefined|null/.test(o)) bad(`${m.id} ${t} 빈 보기`); });
    if (t === 'e' && q.options.some((o) => /[A-Za-z]/.test(o))) bad(`${m.id} 한글 보기에 영어가 섞임`);
    if (t === 'e' && /[가-힣]/.test(q.sub) && !/^동\[/.test(q.sub)) bad(`${m.id} 발음 칸에 한글`);
    if (t === 'c' && /(^|[^A-Za-z])an?\s+$/i.test(q.before)) bad(`${m.id} 관사 노출`);
    if (t === 'c') {
      if (q.full + q.blankForm + q.after !== m.ex) bad(`${m.id} 빈칸 자리 오류`);
      if (q.blankForm.toLowerCase() !== A.word.toLowerCase()) stat.clozeInflected++;
      const fs = E.forms(A.word.toLowerCase());
      if (fs.indexOf(q.blankForm.toLowerCase()) < 0) bad(`${m.id} 빈칸 꼴이 표제어 꼴이 아님`);
    }
  });
});

// 같은 설정 → 같은 문제(결정성), 묶음·DAY 범위 전부
const cfgs = [];
db.packs._order.concat(db.packs._univ).forEach((p) => ['e', 'k', 'c', 'x'].forEach((t) => [10, 20].forEach((n) => cfgs.push({ p, t, n, s: 7 }))));
db.days.forEach((d, l) => { for (let a = 1; a <= d; a++) ['e', 'k', 'c', 'x'].forEach((t) => cfgs.push({ l, a, b: a, t, n: 10, s: a * 31 + l })); });
let short = 0; const small = [];
cfgs.forEach((c) => {
  c.v = db.v;
  if (!E.validCfg(db, c)) bad('설정 검증 실패 ' + JSON.stringify(c));
  const g1 = JSON.stringify(E.makeGame(db, c)), g2 = JSON.stringify(E.makeGame(db, JSON.parse(JSON.stringify(c))));
  if (g1 !== g2) bad('같은 설정인데 문제가 다름 ' + JSON.stringify(c));
  const g = JSON.parse(g1);
  const words = new Set(E.poolOf(db, c).filter((mi) => (c.t === 'c' ? db.M[mi].cloze : c.t === 'x' || !db.M[mi].form)).map((mi) => db.M[mi].w)).size;
  if (g.length < Math.min(c.n, words)) { short++; bad('문항 수 부족 ' + JSON.stringify(c) + ' → ' + g.length); }
  else if (g.length < c.n) small.push(E.describe(db, c).range + ' ' + c.t + ' ' + g.length);
  if (new Set(g.map((q) => db.M[q.mi].w)).size !== g.length) bad('한 게임에 같은 낱말이 두 번 ' + JSON.stringify(c));
});

console.log('뜻', db.M.length, '| 영→한', stat.e, '| 한→영', stat.k, '| 예문 빈칸', stat.c,
  '(빈칸을 만들지 않은 뜻 ' + stat.noCloze + ', 빈칸으로만 내는 뜻 ' + stat.form / 2 + ', 변한 꼴 빈칸 ' + stat.clozeInflected + ')');
console.log('묶음:', db.packs._order.map((p) => db.packs[p].name + ' = 뜻 ' + db.packs[p].ms.length + '개').join(' / '));
console.log('묶음(대학):', db.packs._univ.map((p) => db.packs[p].name + ' = 뜻 ' + db.packs[p].ms.length + '개').join(' / '));
console.log('낱말이 적어 10문항이 안 되는 범위:', small.join(', ') || '없음');
console.log('설정', cfgs.length, '가지 점검, 문항 수 부족', short);
console.log(fail ? '실패 ' + fail + '건' : '모두 통과');
process.exit(fail ? 1 : 0);
