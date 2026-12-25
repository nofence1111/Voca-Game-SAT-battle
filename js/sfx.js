/* 효과음 — 음원 파일 없이 브라우저에서 바로 합성한다(저작권 걱정 없음). */
(function (root) {
  'use strict';
  var ctx = null, muted = false;

  function ac() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type, vol, slideTo) {
    var c = ac(); if (!c || muted) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + start;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  var S = {
    pick: function () { tone(520, 0, 0.06, 'triangle', 0.1); },
    good: function () { tone(660, 0, 0.1, 'triangle', 0.16); tone(990, 0.09, 0.16, 'triangle', 0.16); },
    bad: function () { tone(220, 0, 0.22, 'sawtooth', 0.1, 130); },
    combo: function (n) { var b = 660 + Math.min(n, 8) * 60; tone(b, 0, 0.08, 'square', 0.07); tone(b * 1.25, 0.07, 0.08, 'square', 0.07); tone(b * 1.5, 0.14, 0.14, 'square', 0.07); },
    tick: function () { tone(880, 0, 0.04, 'square', 0.05); },
    count: function () { tone(440, 0, 0.14, 'sine', 0.18); },
    go: function () { tone(880, 0, 0.3, 'sine', 0.2); tone(1320, 0, 0.3, 'sine', 0.08); },
    vs: function () { tone(110, 0, 0.5, 'sawtooth', 0.12, 55); tone(1200, 0, 0.08, 'square', 0.06); },
    invite: function () { tone(784, 0, 0.12, 'sine', 0.16); tone(1046, 0.13, 0.12, 'sine', 0.16); tone(1318, 0.26, 0.2, 'sine', 0.16); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, i * 0.12, 0.2, 'triangle', 0.17); }); tone(1318, 0.5, 0.5, 'triangle', 0.17); },
    lose: function () { [392, 349, 311, 262].forEach(function (f, i) { tone(f, i * 0.16, 0.24, 'sine', 0.14); }); },
    draw: function () { tone(523, 0, 0.2, 'sine', 0.14); tone(523, 0.24, 0.3, 'sine', 0.14); }
  };
  root.Sfx = {
    play: function (name, arg) { try { if (S[name]) S[name](arg); } catch (e) { /* 소리가 안 나도 게임은 계속 */ } },
    unlock: function () { ac(); },
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; }
  };
})(window);
