/* 효과음 — 음원 파일 없이 브라우저에서 바로 합성한다(저작권 걱정 없음).
 * 부품: note(음), noise(바람·타격), bell(실로폰·종), voice(사람 목소리 흉내), horn(나팔)
 * 휴대폰 스피커는 낮은 소리를 거의 내지 못하므로 주된 소리는 250Hz 위에 둔다.
 * 새 소리를 더할 때는 S에 넣고 NAMES에 이름을 적는다(이름은 '효과음' 화면에 나온다). */
(function (root) {
  'use strict';
  var live = null, C = null, OUT = null, T0 = 0, level = 2, opened = 0, last = {};
  var GAIN = [0, 0.38, 0.9];                      // 끄기, 작게, 크게

  /* 소리 크기를 고르게 하고, 겹쳐도 깨지지 않게 막는다 */
  function chain(c) {
    var g = c.createGain(), k = c.createDynamicsCompressor();
    k.threshold.value = -14; k.knee.value = 10; k.ratio.value = 8; k.attack.value = 0.003; k.release.value = 0.12;
    g.connect(k); k.connect(c.destination); return g;
  }
  function ac() {
    if (!live) {
      var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
      live = new AC(); live._out = chain(live);
    }
    return live;
  }
  /* 음량 곡선: 빠르게 올라가고 d초 동안 사라진다 */
  function env(t, d, vol, att, hold) {
    var g = C.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + (att || 0.008));
    if (hold) g.gain.setValueAtTime(vol, t + d * hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d); return g;
  }
  function osc(type, f, t, d) { var o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + d + 0.03); return o; }
  /* note(높이, 시작, 길이, { type, vol, to 끝 높이, vib [빠르기, 폭], lp 저역 통과, att }) */
  function note(f, s, d, o) {
    o = o || {}; var t = T0 + s, x = osc(o.type || 'sine', f, t, d), g = env(t, d, o.vol || 0.2, o.att, o.hold), n = x;
    if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + d * (o.at || 1));
    if (o.vib) { var v = osc('sine', o.vib[0], t, d), vg = C.createGain(); vg.gain.value = o.vib[1]; v.connect(vg); vg.connect(x.frequency); }
    if (o.lp) { var q = C.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.lp; x.connect(q); n = q; }
    n.connect(g); g.connect(OUT);
  }
  function noise(s, d, o) {
    var t = T0 + s, n = Math.ceil(C.sampleRate * d), b = C.createBuffer(1, n, C.sampleRate), a = b.getChannelData(0), i;
    for (i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    var src = C.createBufferSource(), q = C.createBiquadFilter(), g = env(t, d, o.vol, o.att); src.buffer = b;
    q.type = o.type || 'bandpass'; q.Q.value = o.q || 1; q.frequency.setValueAtTime(o.f, t);
    if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d);
    src.connect(q); q.connect(g); g.connect(OUT); src.start(t);
  }
  function bell(f, s, d, vol) { note(f, s, d, { vol: vol }); note(f * 3.93, s, d * 0.35, { vol: vol * 0.35 }); note(f * 2, s, d * 0.5, { vol: vol * 0.18, type: 'triangle' }); }
  /* 입 모양(모음)을 바꿔 가며 내는 목소리. pts = [[시각 비율, 높이, 모음], …] */
  var VOW = { a: [800, 1200], e: [530, 1850], i: [300, 2300], o: [480, 850], u: [330, 780] };
  function voice(s, d, pts, vol, type) {
    var t = T0 + s, x = osc(type || 'sawtooth', pts[0][1], t, d), g = env(t, d, vol * 0.8, 0.03, 0.55);
    var hold = C.createGain(); hold.gain.value = 1;
    pts.forEach(function (p) { if (p[0]) x.frequency.linearRampToValueAtTime(p[1], t + d * p[0]); });
    [0, 1].forEach(function (k) {
      var q = C.createBiquadFilter(), m = C.createGain(); q.type = 'bandpass'; q.Q.value = 5 + k * 3; m.gain.value = k ? 1.2 : 2.2;
      q.frequency.setValueAtTime(VOW[pts[0][2]][k], t);
      pts.forEach(function (p) { if (p[0]) q.frequency.linearRampToValueAtTime(VOW[p[2]][k], t + d * p[0]); });
      x.connect(q); q.connect(m); m.connect(hold);
    });
    hold.connect(g); g.connect(OUT);
  }
  function crowd(s, d, pts, vol) { [0.75, 1, 1.26, 1.52].forEach(function (r, i) { voice(s + i * 0.025, d, pts.map(function (p) { return [p[0], p[1] * r, p[2]]; }), vol); }); }
  function horn(f, s, d, vol) { note(f, s, d, { type: 'sawtooth', vol: vol, lp: 2600, att: 0.02, hold: 0.5 }); note(f * 1.005, s, d, { type: 'square', vol: vol * 0.35, lp: 1800, att: 0.02, hold: 0.5 }); }
  function claps(s, n, gap) { for (var i = 0; i < n; i++) noise(s + i * gap + Math.random() * 0.02, 0.07, { f: 1500 + Math.random() * 900, q: 1.3, vol: 0.32 }); }
  function boing(s, f) { note(f || 300, s, 0.45, { type: 'triangle', vol: 0.3, to: (f || 300) * 1.9, vib: [17, 60] }); }
  function thud(s, vol) { note(320, s, 0.2, { type: 'triangle', vol: vol, to: 70 }); noise(s, 0.09, { f: 700, q: 0.7, vol: vol }); }
  function pick(a) {                              // 바로 앞과 다른 것을 고른다
    var k = a[0], i; do { i = 1 + Math.floor(Math.random() * (a.length - 1)); } while (i === last[k]); last[k] = i; a[i]();
  }
  var SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];

  /* 캐릭터 울음소리 */
  var CRY = {
    dragon: function (s) { note(300, s, 0.5, { type: 'sawtooth', vol: 0.3, to: 150, vib: [27, 45], lp: 1300, att: 0.06, hold: 0.5 }); noise(s, 0.5, { f: 500, to: 1500, q: 1, vol: 0.34, att: 0.1 }); },          // 크르릉
    tiger: function (s) { voice(s, 0.17, [[0, 260, 'u'], [1, 330, 'u']], 0.3); voice(s + 0.17, 0.42, [[0, 420, 'a'], [0.3, 390, 'a'], [1, 170, 'u']], 0.34); noise(s + 0.17, 0.32, { f: 900, q: 0.8, vol: 0.26, att: 0.03 }); },   // 어흥
    phoenix: function (s) { note(900, s, 0.42, { vol: 0.24, to: 2500, vib: [13, 70], att: 0.04, hold: 0.5 }); bell(2093, s + 0.3, 0.3, 0.14); bell(2637, s + 0.37, 0.32, 0.12); },                              // 삐이익
    turtle: function (s) { voice(s, 0.95, [[0, 300, 'u'], [0.22, 620, 'u'], [0.65, 640, 'o'], [1, 380, 'u']], 0.36); note(310, s, 0.9, { type: 'triangle', vol: 0.14, to: 640, at: 0.3, vib: [6, 14], att: 0.08, hold: 0.5 }); },   // 울프: 아우우
    haetae: function (s) { [0, 0.17].forEach(function (d, i) { voice(s + d, 0.14, [[0, 620, 'a'], [0.4, 980 + i * 120, 'e'], [1, 560, 'a']], 0.6); }); bell(2349, s + 0.34, 0.24, 0.2); },                              // 폭스: 캥캥
    crow: function (s) { [0, 0.24].forEach(function (d) { voice(s + d, 0.2, [[0, 560, 'a'], [0.3, 640, 'a'], [1, 380, 'a']], 0.36); }); }                                                                     // 까악 까악
  };

  var S = {
    tap: function () { note(620, 0, 0.07, { type: 'triangle', vol: 0.3, to: 1050 }); },
    pick: function () { note(520, 0, 0.07, { type: 'triangle', vol: 0.4, to: 900 }); note(1050, 0.06, 0.08, { vol: 0.3 }); },
    cry: function (id) { (CRY[id] || CRY.dragon)(0); },
    good: function () { pick(['good',
      function () { [1047, 1319, 1568].forEach(function (f, i) { bell(f, i * 0.075, 0.26, 0.3); }); },                                     // 딩동댕
      function () { note(380, 0, 0.14, { type: 'triangle', vol: 0.36, to: 1700 }); bell(1760, 0.13, 0.22, 0.24); },                       // 뾰롱
      function () { note(988, 0, 0.08, { type: 'square', vol: 0.2 }); note(1319, 0.075, 0.34, { type: 'square', vol: 0.2 }); }            // 동전
    ]); },
    combo: function (n) {
      var b = Math.min((n || 2) - 2, SCALE.length - 4);
      [0, 1, 3].forEach(function (k, i) { bell(SCALE[b + k], i * 0.065, 0.24, 0.3); });                                                    // 이어 맞힐수록 높아진다
      if (n === 3) voice(0.16, 0.24, [[0, 330, 'o'], [1, 560, 'o']], 0.32);                                                               // 오!
      else if (n === 5 || n === 7) crowd(0.14, 0.55, [[0, 230, 'u'], [0.45, 400, 'a'], [1, 300, 'a']], 0.15);                              // 우와
      else if (n >= 10) { crowd(0.14, 0.7, [[0, 230, 'u'], [0.4, 470, 'a'], [1, 330, 'a']], 0.15); claps(0.2, 7, 0.085); }                 // 우와 + 박수
      else if (n > 3) boing(0.14, 340 + n * 20);
    },
    bad: function () { pick(['bad',
      function () { [392, 415, 1010].forEach(function (f, i) { note(f, 0, 0.5, { type: i < 2 ? 'triangle' : 'sine', vol: i < 2 ? 0.26 : 0.12 }); }); noise(0, 0.03, { f: 1800, q: 1, vol: 0.4 }); },   // 땡
      function () { note(300, 0, 0.42, { type: 'sawtooth', vol: 0.3, to: 130, vib: [31, 55], lp: 1100, att: 0.02, hold: 0.5 }); },                    // 뿌우웅
      function () { voice(0, 0.3, [[0, 420, 'e'], [0.25, 520, 'a'], [1, 250, 'e']], 0.42); },                                              // 꽥
      function () { note(1500, 0, 0.42, { vol: 0.26, to: 300, vib: [9, 60] }); thud(0.42, 0.34); }                                        // 휘이익 쿵
    ]); },
    timeup: function () { for (var i = 0; i < 6; i++) bell(i % 2 ? 1397 : 1175, i * 0.05, 0.1, 0.22); voice(0.34, 0.5, [[0, 340, 'e'], [0.5, 300, 'i'], [1, 200, 'i']], 0.22); },   // 따르릉 에이
    tick: function (left) { var f = left <= 1 ? 1500 : left <= 2 ? 1250 : 1050; note(f, 0, 0.045, { type: 'triangle', vol: 0.3 }); note(f * 0.75, 0.13, 0.045, { type: 'triangle', vol: 0.22 }); },   // 똑딱
    count: function (n) { thud(0, 0.5); note(n === 1 ? 784 : n === 2 ? 659 : 523, 0.01, 0.24, { type: 'square', vol: 0.16 }); },            // 둥
    go: function () { [2300, 2370].forEach(function (f) { note(f, 0, 0.34, { type: 'square', vol: 0.13, hold: 0.6, vib: [34, 130], lp: 4200 }); }); bell(1568, 0.02, 0.3, 0.14); },   // 호루라기
    vs: function () { noise(0, 0.18, { f: 500, to: 5000, q: 1.2, vol: 0.3, att: 0.14 }); thud(0.18, 0.6); noise(0.18, 0.6, { type: 'highpass', f: 3500, vol: 0.2 }); boing(0.24, 240); },   // 휙 쾅
    gift: function () {                                                                                                                 // 덜컹덜컹 뿅 짜잔
      [0, 0.13, 0.26, 0.39].forEach(function (s, i) { note(300 + i * 45, s, 0.09, { type: 'triangle', vol: 0.34, to: 190 }); noise(s, 0.05, { f: 1300, q: 1, vol: 0.3 }); });
      note(420, 0.56, 0.16, { type: 'triangle', vol: 0.34, to: 2100 });
      [784, 988, 1175, 1568].forEach(function (f, i) { bell(f, 0.74 + i * 0.07, 0.4, 0.24); }); [[784, 1.04, 0.14], [1047, 1.18, 0.6]].forEach(function (x) { horn(x[0], x[1], x[2], 0.13); });
      crowd(1.12, 0.7, [[0, 230, 'u'], [0.4, 440, 'a'], [1, 310, 'a']], 0.11);
    },
    stamp: function () { thud(0, 0.9); noise(0.02, 0.07, { f: 1800, q: 0.8, vol: 0.7 }); },
    invite: function () { [[587, 0, 0.12], [587, 0.14, 0.09], [587, 0.25, 0.09], [784, 0.36, 0.2], [988, 0.56, 0.45]].forEach(function (x) { horn(x[0], x[1], x[2], 0.17); }); },   // 빰 빠라 밤
    up: function () { note(400, 0, 0.3, { type: 'triangle', vol: 0.28, to: 1900 }); bell(1568, 0.26, 0.25, 0.24); bell(2093, 0.34, 0.35, 0.22); },   // 역전했을 때
    down: function () { voice(0, 0.5, [[0, 420, 'o'], [0.2, 500, 'o'], [1, 230, 'u']], 0.24); },                                          // 역전당했을 때 어어어
    win: function () {
      [[523, 0, 0.13], [523, 0.13, 0.1], [523, 0.24, 0.1], [698, 0.36, 0.2], [659, 0.56, 0.14], [784, 0.7, 0.14], [1047, 0.84, 0.75]].forEach(function (x) { horn(x[0], x[1], x[2], 0.16); });
      [1319, 1568, 2093].forEach(function (f, i) { bell(f, 0.88 + i * 0.09, 0.4, 0.18); });
      crowd(0.9, 1, [[0, 220, 'u'], [0.35, 420, 'a'], [1, 300, 'a']], 0.12); claps(0.95, 13, 0.085);                                      // 팡파르, 환호, 박수
    },
    lose: function () { [[466, 0, 0.3], [440, 0.33, 0.3], [415, 0.66, 0.3], [392, 0.99, 0.95]].forEach(function (x, i) { voice(x[1], x[2], [[0, x[0] * 0.97, 'u'], [0.35, x[0], 'a'], [1, i === 3 ? x[0] * 0.8 : x[0] * 0.98, 'u']], 0.24); }); },   // 와 와 와 와아앙
    draw: function () { boing(0, 280); boing(0.32, 280); voice(0.72, 0.32, [[0, 300, 'o'], [1, 520, 'o']], 0.36); },                       // 띠용 띠용 어?
    level: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { bell(f, i * 0.07, 0.35, 0.24); }); crowd(0.42, 0.7, [[0, 230, 'u'], [0.4, 430, 'a'], [1, 300, 'a']], 0.12); }
  };
  var NAMES = [['good', '정답'], ['combo', '10연속 정답', 10], ['bad', '오답'], ['timeup', '시간 초과'], ['tick', '3초 남음', 2], ['vs', '대결 시작'], ['go', '출발'], ['invite', '도전 도착'], ['gift', '선물 열기'], ['up', '역전'], ['down', '역전당함'], ['win', '승리'], ['lose', '패배'], ['draw', '무승부'], ['level', '등급 오름']];

  function run(c, out, name, arg, s) { C = c; OUT = out; T0 = c.currentTime + (s || 0); S[name](arg); }
  root.Sfx = {
    names: NAMES, all: Object.keys(S), cries: Object.keys(CRY),
    play: function (name, arg) {
      try {
        if (!level || !opened || !S[name]) return;    // 화면을 한 번도 누르지 않았으면 브라우저가 소리를 막는다
        var c = ac(); if (!c) return;
        if (c.state !== 'running') {                  // 다른 앱에 다녀온 뒤: 이어지면 내고, 늦으면 버린다(밀린 소리가 한꺼번에 나지 않게)
          var t = Date.now(); c.resume().then(function () { if (Date.now() - t < 400) go(c, name, arg); }, function () {}); return;
        }
        go(c, name, arg);
      } catch (e) { /* 소리가 안 나도 게임은 계속 */ }
    },
    unlock: function () { opened = 1; try { var c = ac(); if (c && c.state !== 'running') c.resume(); } catch (e) { /* 위와 같음 */ } },
    setLevel: function (n) { level = GAIN[n] === undefined ? 2 : n; },
    level: function () { return level; },
    /* 점검용: 소리를 파일로 뽑는다(tools에서 크기·길이·깨짐 확인) */
    render: function (name, arg) {
      var c = new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(1, 44100 * 3, 44100), g = chain(c);
      g.gain.value = GAIN[2]; run(c, g, name, arg); return c.startRendering();
    }
  };
  function go(c, name, arg) { c._out.gain.value = GAIN[level]; run(c, c._out, name, arg, 0.005); }
})(window);
