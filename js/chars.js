/* 그림 — 수호신 문장, 아이콘, 일월오봉도 배경, 대학 명패. 모두 이 앱을 위해 직접 그린 SVG.
 * Chars.svg(id, mood)  mood: 'idle' | 'happy'(기운이 빛남) | 'sad'(빛이 꺼짐)
 * 문장은 오른쪽 절반만 좌표로 적고 왼쪽은 뒤집어 그린다. 왼쪽을 한 단계 밝게 칠해 빛이 왼쪽 위에서 오게 한다. */
(function (root) {
  'use strict';
  var GOLD = ['#FFF3CF', '#F0D08A', '#C89B52', '#8E6830', '#573C1A'];
  var IVORY = '#FFF9E8';

  /* half([[색 번호 또는 '금'+번호, '점들'], …], 색 다섯 단계[밝음→어두움]) */
  function half(list, pal) {
    function side(shift) {
      return list.map(function (x) {
        var g = typeof x[0] === 'string', p = g ? GOLD : pal, i = Math.max(0, Math.min(4, (g ? +x[0].slice(1) : x[0]) + shift));
        return '<polygon points="' + x[1] + '" fill="' + p[i] + '" stroke="' + p[i] + '" stroke-width=".5" stroke-linejoin="round"/>';
      }).join('');
    }
    return side(1) + '<g transform="translate(100 0) scale(-1 1)">' + side(0) + '</g>';
  }
  function both(s) { return s + '<g transform="translate(100 0) scale(-1 1)">' + s + '</g>'; }
  function eyes(points, color) { return '<g class="ch-eye" style="--glow:' + color + '">' + both('<polygon points="' + points + '" fill="' + IVORY + '" stroke="' + color + '" stroke-width="1.2" stroke-linejoin="round"/>') + '</g>'; }
  function line(d, w, c) { return '<path d="' + d + '" fill="none" stroke="' + (c || GOLD[1]) + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }

  var LIST = [
    { id: 'dragon', name: '청룡', bg: ['#1E5E9E', '#081A35'], glow: '#6FD3FF', body: function () {
      var p = ['#C9EEFF', '#7CC4EE', '#3E8DCB', '#1F5C99', '#0F3560'];
      return half([[4, '64,38 87,29 76,42 90,47 76,51 85,63 71,59 76,74 62,68'], ['g1', '57,32 63,16 72,7 69,19 80,14 71,27 65,37'], [1, '50,27 58,31 66,38 62,45 50,39'],
        [3, '50,39 62,45 75,41 69,51 56,51 50,47'], [2, '56,51 69,51 71,59 62,67 57,61'], [0, '50,47 56,51 57,61 55,71 50,71'], [1, '57,61 62,67 65,73 55,71'],
        [4, '50,71 65,73 61,78 50,79'], [3, '50,79 61,78 57,86 50,91'], ['g0', '57,72.5 62,73 59.5,80']], p) +
        both(line('M63 69 C76 66 77 80 91 73', 1.8)) + '<polygon points="50,28 54,33 50,39 46,33" fill="' + GOLD[0] + '" stroke="' + GOLD[3] + '" stroke-width=".8"/>' +
        '<circle cx="53.4" cy="67.5" r="1.1" fill="' + p[4] + '"/><circle cx="46.6" cy="67.5" r="1.1" fill="' + p[4] + '"/>' + eyes('56.5,50 68,46.5 65,52 59,53', '#6FD3FF');
    } },
    { id: 'tiger', name: '백호', bg: ['#5C6B86', '#121A2B'], glow: '#9FD8FF', body: function () {
      var p = ['#FFFFFF', '#E3E9F2', '#B7C2D4', '#8290A9', '#4A5670'], k = '#1A2133';
      return half([[2, '61,27 77,17 80,37 70,38'], [4, '67,28 75,22 76.5,33'], [0, '50,24 61,27 70,38 58,45 50,41'], [2, '70,38 80,37 85,55 74,50'], [3, '74,50 85,55 78,72 66,65'],
        [3, '58,45 70,38 74,50 62,51'], [0, '50,41 58,45 56,60 50,62'], [1, '56,60 62,51 74,50 66,65 58,66'], [0, '50,66 56,60 58,66 66,65 64,75 55,78 50,75'], [2, '50,75 55,78 53,85 50,87'], [4, '66,65 78,72 69,82 63,75']], p) +
        both('<g fill="' + k + '"><polygon points="50,28 58,29.5 50,31.5"/><polygon points="50,33 60,35 50,36.8"/><polygon points="50,38.4 56,40 50,41.4"/><polygon points="83.5,47 73,49.5 83,51.5"/><polygon points="83.5,57 72,57.5 81,62"/><polygon points="79,68 68,65.5 75,73"/></g>' +
          '<polygon points="56.5,76 61,75 58.5,82" fill="' + IVORY + '"/>') + line('M50 27V42', 1.8, k) + '<polygon points="50,68 55.5,61 44.5,61" fill="#B4505F"/>' + line('M50 68V73 M50 73L57 76 M50 73L43 76', 1.3, k) + eyes('56.5,50.5 62,46 71,45.5 65,51.5', '#59B8F5');
    } },
    { id: 'phoenix', name: '주작', bg: ['#A32B2B', '#2E0A12'], glow: '#FFB45E', body: function () {
      var p = ['#FFE0A3', '#FF9C54', '#E8523A', '#B42A33', '#701525'];
      return half([[1, '55,47 62,22 71,10 69,34 60,51'], [2, '59,51 69,34 83,18 79,39 64,55'], [3, '63,55 79,39 93,30 86,48 66,60'], [4, '65,60 86,48 95,50 84,62 64,66'],
        [3, '55,72 66,78 72,91 60,86'], [2, '50,75 57,72 61,88 55,84 50,96'], [1, '50,38 56,46 61,60 57,72 50,78'], [0, '50,46 54,52 55,62 50,70'], [2, '50,21 55,27 56,37 50,43'], ['g1', '52,22 58,9 55.5,25'], ['g0', '50,20 50,5 52.5,21']], p) +
        '<polygon points="50,43 53,34.5 47,34.5" fill="' + GOLD[0] + '"/>' + both(line('M60 48 L68 22 M65 53 L78 30 M68 58 L85 42', 0.9)) + eyes('51.8,31 55,28.5 54.6,31.6', '#FFD27A');
    } },
    { id: 'turtle', name: '현무', bg: ['#1C6A5A', '#06201F'], glow: '#7CF0C8', body: function () {
      var p = ['#C6F2DE', '#77CDAF', '#3A9A82', '#1E6759', '#0E3B38'];
      return half([[2, '66,32 80,21 88,31 75,42'], [3, '75,62 88,71 80,82 66,73'], [3, '50,80 54,81 50,93'], [1, '50,6 56,10 57,20 50,26'], [4, '50,20 79,36 79,67 50,84'],
        [1, '50,24 75,38 63,45 50,38'], [2, '75,38 75,65 63,59 63,45'], [3, '63,59 75,65 50,79 50,66'], [0, '50,38 63,45 63,59 50,66']], p) +
        '<polygon points="50,43 58.5,47.7 58.5,56.6 50,61 41.5,56.6 41.5,47.7" fill="none" stroke="' + GOLD[2] + '" stroke-width="1.6"/>' +
        line('M17 86 C4 66 22 55 34 63 S62 80 72 66 S96 60 88 42 S80 24 92 17', 6.4, '#0A2A28') + line('M17 86 C4 66 22 55 34 63 S62 80 72 66 S96 60 88 42 S80 24 92 17', 4.2, GOLD[2]) + line('M16 84 C6 66 22 56 34 62.4 S62 78.6 71.4 65', 1.2, GOLD[0]) +
        '<polygon points="88,20 90,11 97,8 98,15 93,21" fill="' + GOLD[1] + '" stroke="' + GOLD[4] + '" stroke-width=".8"/><circle cx="94.3" cy="13" r="1.1" fill="#7A1622"/>' + eyes('52.5,14.5 55.5,12.6 55.2,15.6', '#7CF0C8');
    } },
    { id: 'haetae', name: '해태', bg: ['#7A5420', '#22140A'], glow: '#FFD98A', body: function () {
      var p = ['#FFF0C9', '#EBCB8C', '#C4975A', '#8F6336', '#573716'], c = [[66, 27, 8], [77, 37, 8.5], [82, 51, 8.5], [79, 65, 8.5], [69, 77, 8.5], [57, 85, 7]];
      return both(c.map(function (o) { return '<circle cx="' + o[0] + '" cy="' + o[1] + '" r="' + o[2] + '" fill="#2C7A86" stroke="#0F3C47" stroke-width="1.4"/>' + line('M' + (o[0] - 3.6) + ' ' + o[1] + ' a3.6 3.6 0 1 1 3.6 3.6 a2 2 0 0 1 -1.6 -3', 1.5, '#8FE0DC'); }).join('')) +
        half([['g0', '50,3 55.5,22 50,27'], [1, '50,25 61,28 68,42 58,45 50,41'], [2, '58,45 68,42 75,50 73,64 63,68 57,57'], [0, '50,41 58,45 57,57 50,56'], [3, '50,56 57,57 63,64 50,66'], [1, '50,66 63,64 73,64 66,72 50,70'],
          [4, '50,70 66,72 62,79 50,81'], [2, '50,81 62,79 57,87 50,89'], ['g1', '53,44 70,38 74,44 57,49']], p) +
        both('<polygon points="50,70 63,71.6 62,75 50,74.6" fill="' + IVORY + '"/><polygon points="60,71.5 65.5,72 62.5,80" fill="' + IVORY + '"/>') + line('M54 70.4V74.4 M58 70.8V74.6 M50 70V74.4 M46 70.4V74.4 M42 70.8V74.6', 0.8, p[4]) + eyes('58,51 69,48 68,54.5 60,55.5', '#FFC65A');
    } },
    { id: 'crow', name: '삼족오', bg: ['#4A2F78', '#140B28'], glow: '#C9A2FF', body: function () {
      var p = ['#8E7BC4', '#5B4A93', '#3A2D68', '#241B47', '#130E2A'], r = '', i;
      for (i = 0; i < 24; i++) r += '<polygon points="48.6,10 50,3.5 51.4,10" fill="' + GOLD[i % 2 ? 2 : 1] + '" transform="rotate(' + i * 15 + ' 50 50)"/>';
      return r + '<circle cx="50" cy="50" r="37.5" fill="url(#cg-sun)" stroke="' + GOLD[1] + '" stroke-width="1.4"/>' + line('M50 62V84 M45 87L50 82L55 87 M46 62L38 80 M32 81L38.6 78.6L41 85 M54 62L62 80 M68 81L61.4 78.6L59 85', 2.4, '#1B1236') +
        half([[2, '55,42 66,24 79,16 75,34 60,50'], [3, '59,50 75,34 90,30 82,46 62,57'], [4, '61,57 82,46 91,50 78,60 58,63'], [1, '50,33 56,42 59,56 50,68'], [3, '50,17 55,23 56,33 50,38'], ['g1', '50,16 50,6 54,18'], [0, '50,43 53.5,49 50,60']], p) +
        '<polygon points="50,40 53,31 47,31" fill="' + GOLD[0] + '"/>' + eyes('51.6,27.6 55,25 54.4,28.4', '#FFD27A');
    } }
  ];
  var BY = {}; LIST.forEach(function (c) { BY[c.id] = c; });
  var OCT = '29,2 71,2 98,29 98,71 71,98 29,98 2,71 2,29', IN = '31,6.5 69,6.5 93.5,31 93.5,69 69,93.5 31,93.5 6.5,69 6.5,31';

  /* 여러 그림이 함께 쓰는 색 번짐은 한 번만 넣는다 */
  function defs() {
    var d = '<linearGradient id="cg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0C4"/><stop offset=".32" stop-color="#D2A65C"/><stop offset=".55" stop-color="#7E5A28"/><stop offset=".78" stop-color="#E3BE78"/><stop offset="1" stop-color="#8E6830"/></linearGradient>' +
      '<linearGradient id="cg-text" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF4"/><stop offset=".55" stop-color="#F4DDA6"/><stop offset="1" stop-color="#C99E57"/></linearGradient>' +
      '<radialGradient id="cg-sun" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".6" stop-color="#E0A548"/><stop offset="1" stop-color="#A5662A"/></radialGradient>' +
      '<clipPath id="cg-plate"><polygon points="16,4 184,4 196,16 196,108 184,120 16,120 4,108 4,16"/></clipPath>' +
      '<linearGradient id="cg-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".66"/></linearGradient>';
    LIST.forEach(function (c) { d += '<radialGradient id="cg-' + c.id + '" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="' + c.bg[0] + '"/><stop offset="1" stop-color="' + c.bg[1] + '"/></radialGradient>'; });
    var b = document.createElement('div'); b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<svg width="0" height="0" style="position:absolute"><defs>' + d + '</defs></svg>'; document.body.insertBefore(b, document.body.firstChild);
  }

  function svg(id, mood, cls) {
    var c = BY[id] || LIST[0]; mood = mood || 'idle';
    return '<svg class="ch ch-' + mood + (cls ? ' ' + cls : '') + '" style="--glow:' + c.glow + '" viewBox="0 0 100 100" role="img" aria-label="' + c.name + '"><polygon points="' + OCT + '" fill="url(#cg-gold)"/><polygon points="' + IN + '" fill="url(#cg-' + c.id + ')" stroke="#0A0D16" stroke-width="1.4"/>' +
      '<g transform="translate(50 50) scale(.86) translate(-50 -50)">' + c.body() + '</g></svg>';
  }

  /* 안내 화면과 단추에 쓰는 금속 아이콘 */
  var G = 'url(#cg-gold)', ICON = {
    swords: ['배틀', function () {
      var s = '<g transform="rotate(42 50 50)"><polygon points="50,2 55,12 54,62 46,62 45,12" fill="#DDE5F2"/><polygon points="50,2 55,12 54,62 50,62" fill="#93A1BC"/><polygon points="33,62 67,62 64,69 36,69" fill="' + G + '"/><rect x="46.5" y="69" width="7" height="19" fill="#5A2230"/><polygon points="50,87 56,92 50,98 44,92" fill="' + G + '"/></g>';
      return s + '<g transform="translate(100 0) scale(-1 1)">' + s + '</g>'; }],
    scroll: ['도전장', function () {
      return '<rect x="24" y="16" width="52" height="68" fill="#EFE0BC"/><rect x="50" y="16" width="26" height="68" fill="#D9C393"/><rect x="16" y="9" width="68" height="11" rx="2" fill="' + G + '"/><rect x="16" y="80" width="68" height="11" rx="2" fill="' + G + '"/>' +
        line('M34 32H66 M34 41H66 M34 50H54', 2.6, '#8C7446') + '<polygon points="62,52 74,58 74,70 62,76 50,70 50,58" fill="#B3263C" stroke="#6E1323" stroke-width="1.5"/>' + line('M57 64L61 68L68 60', 2.6, IVORY); }],
    laurel: ['완료', function () {
      var l = '', i; for (i = 0; i < 6; i++) l += '<ellipse cx="' + (56 + 28 * Math.sin((i + 0.6) * 0.45)).toFixed(1) + '" cy="' + (84 - i * 12) + '" rx="9.5" ry="4.2" fill="' + G + '" transform="rotate(' + (-20 - i * 13) + ' ' + (56 + 28 * Math.sin((i + 0.6) * 0.45)).toFixed(1) + ' ' + (84 - i * 12) + ')"/>';
      return both(l) + '<polygon points="50,28 56,43 72,44 59.5,54 64,70 50,61 36,70 40.5,54 28,44 44,43" fill="' + G + '"/>'; }],
    /* 어사화를 꽂은 관모 */
    exam: ['과거 시험', function () {
      var f = '', i, P = [[30, 30], [20, 20], [34, 14], [48, 7], [64, 6], [79, 12], [88, 25]];
      for (i = 0; i < 7; i++) f += '<g transform="translate(' + P[i] + ')">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-4" rx="2.7" ry="4" transform="rotate(' + a + ')" fill="' + (i % 2 ? '#F0B8C4' : '#D8364F') + '"/>'; }).join('') + '<circle r="1.9" fill="#FFE9A8"/></g>';
      return line('M28 66C14 40 30 6 62 6C80 6 88 16 90 30', 2, '#7DA35A') + f + '<polygon points="4,58 30,62 30,72 6,72" fill="#1A2236" stroke="' + GOLD[2] + '" stroke-width="1.4"/><polygon points="96,58 70,62 70,72 94,72" fill="#1A2236" stroke="' + GOLD[2] + '" stroke-width="1.4"/>' +
        '<path d="M32 58C32 38 40 30 52 30C64 30 70 40 69 58Z" fill="#2A3653"/><path d="M52 30C64 30 70 40 69 58H58C60 46 58 36 52 30Z" fill="#151C30"/><path d="M24 60C24 52 76 52 76 60V82C76 90 24 90 24 82Z" fill="#1F2942"/><path d="M64 54.6C72 55.8 76 57.6 76 60V82C76 85 70 87 62 87.8Z" fill="#111829"/>' +
        '<path d="M24 76C24 84 76 84 76 76V82C76 90 24 90 24 82Z" fill="' + G + '"/><polygon points="50,60 58,68 50,76 42,68" fill="' + G + '"/><circle cx="50" cy="68" r="3" fill="#B3263C"/>'; }],
    glass: ['60초', function () {
      return '<path d="M26 14H74C74 34 56 42 54 50C56 58 74 66 74 86H26C26 66 44 58 46 50C44 42 26 34 26 14Z" fill="#CFE2F7" fill-opacity=".2" stroke="#CFE2F7" stroke-width="2"/><path d="M32 28H68C64 38 54 42 50 48C46 42 36 38 32 28Z" fill="#F0B95A"/><path d="M29 84C30 72 44 70 50 62C56 70 70 72 71 84Z" fill="#E0A03E"/>' + line('M50 47V66', 2, '#F0B95A') +
        '<path d="M32 18C32 30 42 37 45 43" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/><rect x="18" y="6" width="64" height="10" rx="2" fill="' + G + '"/><rect x="18" y="84" width="64" height="10" rx="2" fill="' + G + '"/>'; }],
    broken: ['끊김', function () {
      return '<g fill="none" stroke="' + G + '" stroke-width="9"><path d="M44 34L34 24a13 13 0 0 0-18 18l14 14"/><path d="M56 66l10 10a13 13 0 0 0 18-18L70 44"/></g>' + line('M52 18V30 M66 22L60 32 M34 78L40 68 M48 82V70', 3.4, '#C6455A'); }]
  };
  function icon(name) { var i = ICON[name]; return '<svg class="ch ic" viewBox="0 0 100 100" role="img" aria-label="' + i[0] + '">' + i[1]() + '</svg>'; }

  /* 과거 시험의 등불: 켜짐·꺼짐 */
  function lamp(on) {
    return '<svg class="lamp' + (on ? ' on' : '') + '" viewBox="0 0 40 52" aria-hidden="true">' + line('M20 2V9', 2, GOLD[2]) + '<rect x="12" y="8" width="16" height="5" rx="1" fill="' + G + '"/><path d="M12 13H28C36 20 36 34 28 41H12C4 34 4 20 12 13Z" fill="' + (on ? '#E8503A' : '#2A3551') + '"/>' +
      (on ? '<ellipse cx="20" cy="27" rx="8" ry="11" fill="#FFD98A"/><ellipse cx="20" cy="29" rx="4" ry="6.5" fill="#FFF9E8"/>' : '') + '<path d="M15 13C11 20 11 34 15 41M25 13C29 20 29 34 25 41" fill="none" stroke="' + (on ? '#8E1830' : '#46506A') + '" stroke-width="1.3"/><rect x="12" y="41" width="16" height="4" rx="1" fill="' + G + '"/>' + line('M20 45V51', 2, on ? '#D8364F' : '#46506A') + '</svg>';
  }

  /* 일월오봉도(해와 달, 다섯 봉우리, 물결)를 밤 풍경으로 바꾼 첫 화면 배경 */
  function scene() {
    var pk = [[70, 118, 92, 0], [450, 118, 92, 0], [158, 84, 96, 1], [362, 84, 96, 1], [260, 38, 112, 2]], sh = [['#1C3A52', '#0A1626'], ['#1D4A5C', '#0A1A2A'], ['#26606C', '#0B1E2D']], d = '', m = '', w = '', i, j;
    sh.forEach(function (c, k) { d += '<linearGradient id="sc' + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>'; });
    pk.forEach(function (p) {
      var x = p[0], y = p[1], r = p[2], a = 'M' + (x - r) + ' 262 C' + (x - r * 0.72) + ' 236 ' + (x - r * 0.62) + ' ' + (y + 74) + ' ' + (x - r * 0.36) + ' ' + (y + 40) + ' C' + (x - r * 0.26) + ' ' + (y + 12) + ' ' + (x - 14) + ' ' + y + ' ' + x + ' ' + y +
        ' C' + (x + 14) + ' ' + y + ' ' + (x + r * 0.26) + ' ' + (y + 12) + ' ' + (x + r * 0.36) + ' ' + (y + 40) + ' C' + (x + r * 0.62) + ' ' + (y + 74) + ' ' + (x + r * 0.72) + ' 236 ' + (x + r) + ' 262';
      m += '<path d="' + a + 'Z" fill="url(#sc' + p[3] + ')"/><path d="' + a + '" fill="none" stroke="#D9B06A" stroke-width="1.6" stroke-opacity=".85"/>';
      for (j = 1; j < 4; j++) m += '<path d="M' + (x - r * 0.12 * j - 6) + ' ' + (y + 22 + j * 24) + ' Q' + x + ' ' + (y + 4 + j * 24) + ' ' + (x + r * 0.12 * j + 6) + ' ' + (y + 22 + j * 24) + '" fill="none" stroke="#D9B06A" stroke-opacity="' + (0.36 - j * 0.07) + '" stroke-width="1.1"/>';
    });
    for (j = 0; j < 4; j++) for (i = -1; i < 14; i++) { var cx = i * 42 + (j % 2) * 21, cy = 262 + j * 13; w += '<circle cx="' + cx + '" cy="' + cy + '" r="21" fill="#0B1A2C" stroke="#8FB3C4" stroke-opacity=".45"/><circle cx="' + cx + '" cy="' + cy + '" r="13" fill="none" stroke="#8FB3C4" stroke-opacity=".26"/>'; }
    return '<svg class="scene" viewBox="0 0 520 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' + d + '<radialGradient id="scs"><stop offset="0" stop-color="#F0573F"/><stop offset="1" stop-color="#B3202F"/></radialGradient><radialGradient id="scg"><stop offset="0" stop-color="#E8503A" stop-opacity=".5"/><stop offset="1" stop-color="#E8503A" stop-opacity="0"/></radialGradient><radialGradient id="scm"><stop offset="0" stop-color="#DCE9FF" stop-opacity=".34"/><stop offset="1" stop-color="#DCE9FF" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="408" cy="48" r="66" fill="url(#scg)"/><circle cx="408" cy="48" r="25" fill="url(#scs)" stroke="#F0C77A" stroke-width="1.6"/><circle cx="112" cy="48" r="60" fill="url(#scm)"/><circle cx="112" cy="48" r="22" fill="#EEF3FB" stroke="#F0C77A" stroke-width="1.6"/>' + m + w + '</svg>';
  }

  /* 대학 이름 명패. 앱에서 그린 그림이며 대학 공식 상징이 아니다. k = 무늬 번호 */
  function flag(name, color, k) {
    var p = '', i, w = 'stroke="#fff" stroke-opacity=".1" fill="none"', fs = name.length > 4 ? 33 : name.length > 3 ? 40 : 50;
    if (k === 0) for (i = 0; i < 24; i++) p += '<path d="M100 62 L' + (100 + 140 * Math.cos(i * Math.PI / 12)).toFixed(1) + ' ' + (62 + 140 * Math.sin(i * Math.PI / 12)).toFixed(1) + '" ' + w + ' stroke-width="4"/>';
    if (k === 1) for (i = -2; i < 14; i++) p += '<path d="M' + i * 18 + ' 124 l62 -124" ' + w + ' stroke-width="4"/>';
    if (k === 2) for (i = 0; i < 9; i++) p += '<path d="M0 ' + (i * 18 - 8) + ' L100 ' + (i * 18 + 22) + ' L200 ' + (i * 18 - 8) + '" ' + w + ' stroke-width="4"/>';
    return '<svg class="flag" viewBox="0 0 200 124" role="img" aria-label="' + name + '"><g clip-path="url(#cg-plate)"><rect width="200" height="124" fill="' + color + '"/>' + p + '<rect width="200" height="124" fill="url(#cg-shade)"/></g>' +
      '<polygon points="16,4 184,4 196,16 196,108 184,120 16,120 4,108 4,16" fill="none" stroke="url(#cg-gold)" stroke-width="4"/><polygon points="19,11 181,11 189,19 189,105 181,113 19,113 11,105 11,19" fill="none" stroke="#F0D08A" stroke-opacity=".5" stroke-width="1.2"/>' +
      '<path d="M36 24H88 M112 24H164 M36 101H164" stroke="#F0D08A" stroke-opacity=".7" stroke-width="1.4"/><polygon points="100,16 108,24 100,32 92,24" fill="url(#cg-gold)"/>' +
      '<text x="100" y="' + (64 + fs * 0.36).toFixed(1) + '" text-anchor="middle" font-family="\'Noto Serif KR\',serif" font-weight="900" font-size="' + fs + '" fill="url(#cg-text)" stroke="#05070D" stroke-opacity=".55" stroke-width="3" stroke-linejoin="round" paint-order="stroke">' + name + '</text></svg>';
  }

  defs();
  root.Chars = { list: LIST.map(function (c) { return { id: c.id, name: c.name }; }), svg: svg, icon: icon, lamp: lamp, scene: scene, flag: flag };
})(window);
