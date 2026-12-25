/* 캐릭터 — 시험장 책상 위 문구 친구들. 모두 이 앱을 위해 직접 그린 SVG.
 * Chars.svg(id, mood)  mood: 'idle' | 'happy' | 'sad' */
(function (root) {
  'use strict';

  function face(cx, cy, mood, s) {
    s = s || 1;
    var ex = 7 * s, ey = cy, r = 2.6 * s, eyes, mouth;
    if (mood === 'happy') {
      eyes = '<path d="M' + (cx - ex - 3 * s) + ' ' + ey + ' q' + 3 * s + ' ' + -4 * s + ' ' + 6 * s + ' 0" /><path d="M' + (cx + ex - 3 * s) + ' ' + ey + ' q' + 3 * s + ' ' + -4 * s + ' ' + 6 * s + ' 0" />';
      mouth = '<path d="M' + (cx - 5 * s) + ' ' + (cy + 6 * s) + ' q' + 5 * s + ' ' + 7 * s + ' ' + 10 * s + ' 0 z" fill="#14161F" />';
    } else if (mood === 'sad') {
      eyes = '<circle cx="' + (cx - ex) + '" cy="' + (ey + 1) + '" r="' + r + '" fill="#14161F" stroke="none"/><circle cx="' + (cx + ex) + '" cy="' + (ey + 1) + '" r="' + r + '" fill="#14161F" stroke="none"/>' +
             '<path d="M' + (cx - ex - 4 * s) + ' ' + (ey - 6 * s) + ' l' + 6 * s + ' ' + 2 * s + '" /><path d="M' + (cx + ex + 4 * s) + ' ' + (ey - 6 * s) + ' l' + -6 * s + ' ' + 2 * s + '" />';
      mouth = '<path d="M' + (cx - 4 * s) + ' ' + (cy + 10 * s) + ' q' + 4 * s + ' ' + -5 * s + ' ' + 8 * s + ' 0" />';
    } else {
      eyes = '<circle class="ch-eye" cx="' + (cx - ex) + '" cy="' + ey + '" r="' + r + '" fill="#14161F" stroke="none"/><circle class="ch-eye" cx="' + (cx + ex) + '" cy="' + ey + '" r="' + r + '" fill="#14161F" stroke="none"/>';
      mouth = '<path d="M' + (cx - 4 * s) + ' ' + (cy + 7 * s) + ' q' + 4 * s + ' ' + 4 * s + ' ' + 8 * s + ' 0" />';
    }
    var blush = '<ellipse cx="' + (cx - ex - 5 * s) + '" cy="' + (cy + 6 * s) + '" rx="' + 3 * s + '" ry="' + 2 * s + '" fill="#F0437A" opacity=".35" stroke="none"/>' +
                '<ellipse cx="' + (cx + ex + 5 * s) + '" cy="' + (cy + 6 * s) + '" rx="' + 3 * s + '" ry="' + 2 * s + '" fill="#F0437A" opacity=".35" stroke="none"/>';
    return '<g fill="none" stroke="#14161F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + blush + eyes + mouth + '</g>';
  }

  var INK = 'stroke="#14161F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  var LIST = [
    { id: 'pen', name: '사인펜', body: function (m) {
      return '<path d="M38 14 h24 v10 h-24 z" fill="#F0437A" ' + INK + '/>' +
             '<rect x="34" y="24" width="32" height="56" rx="6" fill="#2A2E3D" ' + INK + '/>' +
             '<rect x="34" y="40" width="32" height="26" fill="#FAFBFD" ' + INK + '/>' +
             '<path d="M42 80 h16 l-4 10 h-8 z" fill="#C9CEDA" ' + INK + '/>' + face(50, 50, m, 0.8);
    } },
    { id: 'eraser', name: '지우개', body: function (m) {
      return '<rect x="18" y="26" width="64" height="52" rx="10" fill="#FAFBFD" ' + INK + '/>' +
             '<path d="M18 52 h64 v16 a10 10 0 0 1 -10 10 h-44 a10 10 0 0 1 -10 -10 z" fill="#0FA3A3" ' + INK + '/>' +
             '<path d="M24 60 h8 M68 60 h8" stroke="#FAFBFD" stroke-width="3" stroke-linecap="round"/>' + face(50, 38, m, 0.9);
    } },
    { id: 'marker', name: '형광펜', body: function (m) {
      return '<path d="M40 10 h20 l4 14 h-28 z" fill="#FFE14A" ' + INK + '/>' +
             '<rect x="30" y="24" width="40" height="62" rx="9" fill="#FFE14A" ' + INK + '/>' +
             '<rect x="30" y="64" width="40" height="10" fill="#14161F" stroke="none"/>' + face(50, 44, m, 0.9);
    } },
    { id: 'sharp', name: '샤프', body: function (m) {
      return '<rect x="43" y="8" width="14" height="12" rx="3" fill="#C9CEDA" ' + INK + '/>' +
             '<rect x="34" y="20" width="32" height="50" rx="7" fill="#0FA3A3" ' + INK + '/>' +
             '<path d="M34 70 h32 l-12 18 h-8 z" fill="#C9CEDA" ' + INK + '/>' +
             '<path d="M48 88 v6 h4 v-6" fill="#14161F" ' + INK + '/>' + face(50, 42, m, 0.85);
    } },
    { id: 'tape', name: '수정테이프', body: function (m) {
      return '<path d="M20 52 a30 30 0 1 1 60 0 q0 20 -18 30 l-28 6 q-14 -10 -14 -36 z" fill="#F0437A" ' + INK + '/>' +
             '<circle cx="50" cy="50" r="19" fill="#FAFBFD" ' + INK + '/>' +
             '<path d="M30 86 l-12 6" ' + INK + ' fill="none"/>' + face(50, 48, m, 0.8);
    } },
    { id: 'clock', name: '수험 시계', body: function (m) {
      return '<path d="M30 20 l-8 -8 M70 20 l8 -8" ' + INK + ' fill="none"/>' +
             '<circle cx="50" cy="54" r="34" fill="#FAFBFD" ' + INK + '/>' +
             '<circle cx="50" cy="54" r="27" fill="#FFE3EC" stroke="none"/>' +
             '<path d="M50 22 v5 M50 81 v5 M18 54 h5 M77 54 h5" stroke="#14161F" stroke-width="2.4" stroke-linecap="round"/>' + face(50, 52, m, 0.95);
    } }
  ];
  var BY = {};
  LIST.forEach(function (c) { BY[c.id] = c; });

  function svg(id, mood, cls) {
    var c = BY[id] || LIST[0];
    return '<svg class="ch ' + (cls || '') + ' ch-' + (mood || 'idle') + '" viewBox="0 0 100 100" role="img" aria-label="' + c.name + '">' + c.body(mood || 'idle') + '</svg>';
  }

  /* 대학 도전 휘장 — 대학 공식 로고가 아니라 글자만 넣은 자체 도안 */
  /* 대학 이름 응원 깃발. 앱에서 그린 그림이며 대학 공식 상징이 아니다. k = 무늬 번호 */
  function flag(name, color, k) {
    var p = '', i, w = 'stroke="#FAFBFD" stroke-opacity=".2" fill="none"';
    if (k === 0) for (i = 0; i < 12; i++) { var t = i * Math.PI / 6; p += '<path d="M100 56 L' + (100 + 130 * Math.cos(t)).toFixed(1) + ' ' + (56 + 130 * Math.sin(t)).toFixed(1) + '" ' + w + ' stroke-width="9"/>'; }
    if (k === 1) for (i = -2; i < 9; i++) p += '<path d="M' + i * 28 + ' 120 l60 -120" ' + w + ' stroke-width="11"/>';
    if (k === 2) for (i = 0; i < 6; i++) p += '<path d="M-10 ' + (i * 24 + 4) + ' l55 -18 l55 18 l55 -18 l55 18" ' + w + ' stroke-width="8"/>';
    var fs = name.length > 4 ? 35 : name.length > 3 ? 43 : 55, id = 'fl' + name.charCodeAt(0) + name.charCodeAt(1) + k + (++uid);
    return '<svg class="flag" viewBox="0 0 200 124" role="img" aria-label="' + name + '"><defs><clipPath id="' + id + '"><path d="M6 8 H194 V112 L100 96 L6 112 Z"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')"><rect width="200" height="124" fill="' + color + '"/>' + p + '</g>' +
      '<path d="M6 8 H194 V112 L100 96 L6 112 Z" fill="none" stroke="#14161F" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M100 14 l3.2 6.6 7.2 1 -5.2 5.1 1.2 7.2 -6.4 -3.4 -6.4 3.4 1.2 -7.2 -5.2 -5.1 7.2 -1z" fill="#FFE14A" stroke="#14161F" stroke-width="1.6"/>' +
      '<text x="100" y="' + (62 + fs * 0.36).toFixed(1) + '" text-anchor="middle" font-family="\'Black Han Sans\',\'Gothic A1\',sans-serif" font-size="' + fs + '" fill="#FAFBFD" stroke="#14161F" stroke-width="7" stroke-linejoin="round" paint-order="stroke">' + name + '</text></svg>';
  }
  var uid = 0;

  root.Chars = { list: LIST.map(function (c) { return { id: c.id, name: c.name }; }), svg: svg, flag: flag };
})(window);
