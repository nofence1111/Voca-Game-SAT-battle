/* 그림 — 캐릭터 6종, 아이콘, 경기장 배경, 대학 이름판. 모두 이 앱을 위해 직접 그린 SVG.
 * Chars.svg(id, mood)   네모 틀에 든 캐릭터. mood: 'idle' | 'happy'(눈웃음) | 'sad'(풀이 죽음)
 * Chars.bare(id, mood)  틀 없이 얼굴만(과잠 위에 얹을 때)
 * 얼굴은 오른쪽 절반만 좌표로 적고 왼쪽은 뒤집어 그린다. 빛은 왼쪽 위에서 온다. */
(function (root) {
  'use strict';
  var GOLD = ['#FFF6B8', '#FFDE4A', '#FFB81F', '#D67A0C', '#6B3606'];
  var INK = '#0B0A22';

  function flip(s) { return '<g transform="translate(100 0) scale(-1 1)">' + s + '</g>'; }
  function both(s) { return flip(s) + s; }
  function line(d, w, c) { return '<path d="' + d + '" fill="none" stroke="' + (c || GOLD[1]) + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function fill(d, c) { return '<path d="' + d + '" fill="' + c + '"/>'; }

  /* half = 오른쪽 절반 조각 [색, 모양](뒤에서 앞으로), top = 바이저 위에 얹는 것(코, 부리, 이마 무늬) */
  var LIST = [
    { id: 'dragon', name: '드래곤', bg: ['#6A5BFF', '#2A1A8C'], glow: '#7DFFE0', half: [
      ['#FFB81F', 'M58 28 C60 16 66 6 82 -3 C80 8 80 16 73 31Z'], ['#FFE57A', 'M61 25 C64 15 69 8 77 2 C74 11 72 17 67 27Z'], ['#0E8F86', 'M72 34 L95 24 L88 38 L98 45 L87 50 L93 61 L74 60Z'],
      ['#19C7A6', 'M49.5 17 C66 17 78 28 80 45 C81 60 73 74 64 81 C59 85 54 86 49.5 86Z'], ['#6FF2CF', 'M49.5 17 C56 17 62 19 66 22 L57 37 L49.5 41Z'], ['#C9FFEE', 'M49.5 58 C58 58 65 62 67 69 C67 78 58 84 49.5 84Z']],
      top: function () { return fill('M50 5 L56 19 L50 33 L44 19Z', '#FFDE4A') + fill('M50 5 L50 33 L44 19Z', '#FFF6B8') + both(fill('M54 66 L58.5 64.5 L57 68.5Z', INK) + fill('M59 74.5 L63.6 73 L61.6 79Z', '#fff')) + line('M37 73.5 Q43.5 77.5 50 75.5 Q56.5 77.5 63 73.5', 2, INK); } },
    { id: 'tiger', name: '타이거', bg: ['#FF4E6A', '#8C0F3D'], glow: '#FFE65C', half: [
      ['#F08A12', 'M59 27 C61 9 82 5 87 19 C90 29 84 38 76 41Z'], ['#FFD9C2', 'M66 25 C68 16 79 14 81 22 C82 28 79 32 75 34Z'], ['#fff', 'M74 50 L93 55 L82 61 L90 70 L78 71 L80 80 L62 80Z'],
      ['#FFA62B', 'M49.5 19 C69 19 81 32 81 51 C81 66 74 76 64 81 L49.5 85Z'], ['#FFC766', 'M49.5 19 C57 19 63 21 67 24 L60 38 L49.5 40Z'], ['#fff', 'M49.5 60 C60 57 69 63 68 72 C66 81 58 86 49.5 86Z']],
      top: function () { return fill('M46.8 18 H53.2 L51.6 31 H48.4Z', INK) + both(fill('M58 19.5 L63.6 21.5 L57 32Z M69 25.5 L73.5 30 L63.5 36Z M80.6 60 L68.5 62.5 L78.6 66Z M76.5 70.5 L68.5 70 L72 75Z', INK) + fill('M56 75.5 L60.6 74.6 L58.8 80.4Z', '#fff')) + fill('M43.5 62.5 H56.5 L50 69.5Z', '#FF5C7A') + line('M50 69.5 V73 M50 73 Q45 78 39.5 74.5 M50 73 Q55 78 60.5 74.5', 2, INK); } },
    { id: 'phoenix', name: '피닉스', bg: ['#9A4DFF', '#3A0F86'], glow: '#FFD84A', half: [
      ['#FF7A1F', 'M56 28 L64 0 L69 17 L84 4 L81 23 L95 20 L85 40 L74 46Z'], ['#FFD03A', 'M58 28 L65 11 L69 24 L79 14 L77 28 L86 28 L78 40 L66 40Z'], ['#C4164F', 'M74 44 L93 52 L84 58 L90 69 L78 69 L79 79 L64 79Z'],
      ['#FF3F68', 'M49.5 20 C68 20 79 32 79 50 C79 66 68 79 49.5 85Z'], ['#FF8098', 'M49.5 20 C57 20 62 21.5 66 25 L59 38 L49.5 40Z']],
      top: function () { return fill('M50 -4 C57 6 58 14 56 27 L50 34 L44 27 C42 14 43 6 50 -4Z', '#FFD03A') + fill('M50 -4 L50 34 L44 27 C42 14 43 6 50 -4Z', '#FFF2A8') + '<path d="M50 55 L62 62.5 L50 84 L38 62.500Z" fill="#FFC21F" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' + fill('M50 57.5 L40.5 63 L50 67Z', '#FFF0A0') + line('M39.5 63 L50 68 L60.5 63', 1.8, INK); } },
    { id: 'turtle', name: '울프', bg: ['#22B8FF', '#0A4A9C'], glow: '#8CF4FF', half: [
      ['#4A5C8F', 'M56 30 L73 0 L86 36 L78 48Z'], ['#C9D6F5', 'M64 28 L72.5 12 L79 34Z'], ['#fff', 'M76 46 L96 57 L83 61 L91 72 L76 72 L77 82 L60 82Z'],
      ['#6E84BF', 'M49.5 20 L66 22 C76 28 82 40 82 51 C82 64 74 74 64 80 L49.5 86Z'], ['#9DB2E6', 'M49.5 20 L62 21.5 L57 38 L49.5 42Z'], ['#fff', 'M49.5 57 L62 58.5 L69 66 L62 79 L49.5 87Z']],
      top: function () { return fill('M50 20 L54 30 L50 40 L46 30Z', '#fff') + fill('M43 61.5 H57 L54 67.5 L50 70 L46 67.5Z', INK) + fill('M45.5 62.6 H51 L48 65Z', '#7A88B8') + line('M50 70 V74 M39 73 Q45 78.5 50 74 Q55 78.5 61 73', 2, INK) + both(fill('M56.5 76 L60.8 74.4 L59 80.2Z', '#fff')); } },
    { id: 'haetae', name: '폭스', bg: ['#FF6FB5', '#A3126E'], glow: '#FFB3EA', half: [
      ['#EDE6FF', 'M53 32 L78 -3 L91 40 L82 50Z'], ['#FF4FA3', 'M63 30 L76 11 L83 38Z'], ['#C21F78', 'M78 -3 L81.5 8 L71 7Z'], ['#FF4FA3', 'M77 47 L98 57 L84 62 L91 74 L72 74Z'],
      ['#FFFFFF', 'M49.5 23 C66 23 80 33 85 50 C78 60 68 68 60 78 C56 83 53 87 49.5 90Z'], ['#D9CEF7', 'M85 50 C78 60 68 68 60 78 C56 83 53 87 49.5 90 L49.5 81 C58 74 68 64 73 58Z']],
      top: function () { return fill('M50 21 C54.5 27 54.5 33 50 40 C45.5 33 45.5 27 50 21Z', '#FF4FA3') + both(fill('M57 25 C60 29 60 33 57.5 37 C55 33 55 29 57 25Z', '#FF4FA3') + line('M68 64.5 L77 64 M66 68.5 L73.5 70', 1.4, '#B9A8E8')) + fill('M44.5 69 H55.5 L50 75.5Z', INK) + line('M50 75.5 V78 M43 77 Q47 82 50 78 Q53 82 57 77', 1.9, INK); } },
    { id: 'crow', name: '레이븐', bg: ['#FFD53D', '#E07A00'], glow: '#FFF07A', half: [
      ['#1E1A44', 'M58 24 L75 4 L74 20 L93 12 L85 30 L99 32 L86 44 L78 56Z'], ['#5A4BC9', 'M64 25 L73 14 L72 27 L84 21 L78 35 L88 36 L78 45Z'], ['#1E1A44', 'M76 50 L91 60 L80 64 L84 75 L66 78Z'],
      ['#352C78', 'M49.5 17 C68 17 80 31 80 49 C80 64 68 78 49.5 83Z'], ['#6F5FE0', 'M49.5 17 C57 17 62 18.5 67 22 L59 37 L49.5 40Z']],
      top: function () { return fill('M50 3 L57 18 L50 32 L43 18Z', '#6F5FE0') + fill('M50 3 L50 32 L43 18Z', '#A79BFF') + '<path d="M50 54 C58 55 64 60 65 65 L50 88 L35 65 C36 60 42 55 50 54Z" fill="#FFC21F" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' + fill('M50 56 C43 57 39 60 37.5 64 L50 68Z', '#FFF0A0') + line('M36 65 L50 70 L64 65', 1.8, INK); } }
  ];
  var BY = {}; LIST.forEach(function (c) { BY[c.id] = c; });

  /* 바이저에 켜지는 눈: 기분마다 모양이 다르다 */
  function eyes(c, mood) {
    var e = mood === 'happy' ? line('M56.5 52.5 Q63 43.5 70 50', 3.8, c.glow) : mood === 'sad' ? line('M57 49 L69 53', 3.6, '#8A92B8') :
      '<path d="M56 50.5 L70.5 45 L71.5 49.5 Q67 54.5 57.5 54.5Z" fill="' + c.glow + '"/><path d="M59 51 L66 48.4 L66.5 50.5 L60 52.5Z" fill="#fff"/>';
    return '<g class="ch-eye" style="--glow:' + c.glow + '">' + both(e) + '</g>';
  }
  function face(c, mood) {
    var out = '', body = '', dim = '';
    c.half.forEach(function (x) { out += '<path d="' + x[1] + '"/>'; body += fill(x[1], x[0]); dim += '<path d="' + x[1] + '"/>'; });
    return '<g fill="' + INK + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round">' + both(out) + '</g>' + both(body) + '<g fill="#120A4A" opacity=".17">' + dim + '</g>' +
      both('<rect x="77.5" y="38" width="12" height="24" rx="5.5" fill="#20244F" stroke="' + INK + '" stroke-width="2.4"/><rect x="81" y="43" width="5" height="14" rx="2.5" fill="' + c.glow + '"/>') +
      line('M15 60 C15 72 22 78 33 78', 3.6, INK) + line('M15 60 C15 72 22 78 33 78', 1.6, '#8A92C8') + '<rect x="30" y="75" width="8" height="5.6" rx="2.8" fill="' + c.glow + '" stroke="' + INK + '" stroke-width="1.6"/>' +
      '<path d="M50 40 C62 40 73 39 80 36.5 C82 47 78 58 66 59.5 C59 60 56 56 50 56 C44 56 41 60 34 59.5 C22 58 18 47 20 36.5 C27 39 38 40 50 40Z" fill="url(#cg-visor)" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M22.5 39.4 C30 41.6 39 42.4 50 42.4 C61 42.4 70 41.6 77.5 39.4" fill="none" stroke="' + c.glow + '" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>' + eyes(c, mood) + '<path d="M30 42.5 L37 43 L29 58 L25 54.5Z" fill="#fff" fill-opacity=".2"/>' + c.top();
  }

  /* 여러 그림이 함께 쓰는 색 번짐은 한 번만 넣는다 */
  function defs() {
    var d = '<linearGradient id="cg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6B8"/><stop offset=".4" stop-color="#FFD12E"/><stop offset=".72" stop-color="#F79A12"/><stop offset="1" stop-color="#FFC93A"/></linearGradient>' +
      '<linearGradient id="cg-text" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#FFFBE0"/><stop offset="1" stop-color="#FFE27A"/></linearGradient>' +
      '<linearGradient id="cg-visor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2F6E"/><stop offset="1" stop-color="#0D0F2E"/></linearGradient>' +
      '<clipPath id="cg-tile"><rect x="3" y="12" width="94" height="86" rx="17"/></clipPath><clipPath id="cg-plate"><path d="M22 4H196L178 120H4Z"/></clipPath>' +
      '<linearGradient id="cg-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>';
    LIST.forEach(function (c) { d += '<linearGradient id="cg-' + c.id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.bg[0] + '"/><stop offset="1" stop-color="' + c.bg[1] + '"/></linearGradient>'; });
    var b = document.createElement('div'); b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<svg width="0" height="0" style="position:absolute"><defs>' + d + '</defs></svg>'; document.body.insertBefore(b, document.body.firstChild);
  }

  function wrap(c, mood, cls, inner) { return '<svg class="ch ch-' + mood + (cls ? ' ' + cls : '') + '" style="--glow:' + c.glow + '" viewBox="0 0 100 100" role="img" aria-label="' + c.name + '">' + inner + '</svg>'; }
  function svg(id, mood, cls) {
    var c = BY[id] || LIST[0]; mood = mood || 'idle';
    return wrap(c, mood, cls, '<g clip-path="url(#cg-tile)"><rect x="3" y="12" width="94" height="86" fill="url(#cg-' + c.id + ')"/><path d="M-6 98 L38 12 H58 L14 98Z M66 98 L110 12 H118 L74 98Z" fill="#fff" fill-opacity=".13"/>' +
      '<path d="M14 100 C18 87 32 83 50 83 C68 83 82 87 86 100Z" fill="#1A1C46" stroke="' + INK + '" stroke-width="3"/><path d="M36 84 L50 97 L64 84" fill="none" stroke="' + c.glow + '" stroke-width="3" stroke-linejoin="round"/></g>' +
      '<rect x="4" y="13" width="92" height="84" rx="16" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><g transform="translate(50 50) scale(.84) translate(-50 -47)">' + face(c, mood) + '</g>');
  }
  function bare(id, mood, cls) { var c = BY[id] || LIST[0]; mood = mood || 'idle'; return wrap(c, mood, 'bare' + (cls ? ' ' + cls : ''), face(c, mood)); }

  /* 안내 화면과 단추에 쓰는 아이콘: 캐릭터와 같은 굵은 테두리 */
  var G = 'url(#cg-gold)', E = ' stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"', ICON = {
    swords: ['배틀', function () {
      function s(c, d, h) { return '<g transform="rotate(42 50 50)"><path d="M50 0 L57.5 13 L56 60 H44 L42.5 13Z" fill="#fff"' + E + '/><path d="M50 2.5 L56 13.5 L54.6 58.5 H50Z" fill="' + c + '"/><path d="M30 60 H70 L65 70 H35Z" fill="' + h + '"' + E + '/><rect x="45" y="70" width="10" height="18" fill="' + d + '"' + E + '/><circle cx="50" cy="92" r="6" fill="' + h + '"' + E + '/></g>'; }
      return s('#7CC0FF', '#1B4FB8', '#3E9BFF') + flip(s('#FF9DB6', '#A3123F', '#FF4D74')); }],
    phone: ['도전장', function () {
      return '<g transform="rotate(-9 44 52)"><rect x="18" y="8" width="50" height="86" rx="10" fill="#20244F"' + E + '/><rect x="23.5" y="16" width="39" height="68" rx="4" fill="#4FA8FF"/><path d="M23.5 66 L62.5 34 V80 Q62.5 84 58.5 84 H27.5 Q23.5 84 23.5 80Z" fill="#2B78E8"/><path d="M37 89.4 H49" stroke="#8A92C8" stroke-width="2.4" stroke-linecap="round"/></g>' +
        '<path d="M44 24 H88 Q96 24 96 32 V56 Q96 64 88 64 H64 L51 76 V64 H44 Q36 64 36 56 V32 Q36 24 44 24Z" fill="' + G + '"' + E + '/><path d="M70 28 L56 46 H65 L61 60 L77 41 H68Z" fill="' + INK + '"/>'; }],
    trophy: ['완료', function () {
      return both('<path d="M70 22 H90 C90 42 82 50 68 52" fill="none" stroke="' + INK + '" stroke-width="11"/><path d="M70 22 H90 C90 42 82 50 68 52" fill="none" stroke="#FFB81F" stroke-width="4.6"/>') + '<path d="M24 10 H76 C76 42 70 58 56 64 V76 H70 V90 H30 V76 H44 V64 C30 58 24 42 24 10Z" fill="' + G + '"' + E + '/><path d="M31 15 H38 C38 36 41 48 47 57 C36 50 31 36 31 15Z" fill="#fff" fill-opacity=".6"/>' +
        '<path d="M50 20 L54 30 L65 31 L56.5 38 L59.5 49 L50 43 L40.5 49 L43.5 38 L35 31 L46 30Z" fill="' + INK + '"/>'; }],
    /* 서바이벌: 번개가 가르는 보석 하트 */
    heart: ['서바이벌', function () {
      function f(pts, c) { return '<polygon points="' + pts + '" fill="' + c + '" stroke="' + c + '" stroke-width=".5" stroke-linejoin="round"/>'; }
      return '<path d="M50 28 L34 12 L18 16 L6 36 L50 92 L94 36 L82 16 L66 12Z" fill="' + INK + '" stroke="' + INK + '" stroke-width="7" stroke-linejoin="round"/>' + f('50,28 34,12 18,16 28,34', '#FF9DC4') + f('50,28 28,34 32,56 50,52', '#FF4F8E') + f('18,16 6,36 28,34', '#FFC4DC') + f('6,36 32,56 28,34', '#F23B7E') + f('6,36 32,56 50,92', '#C81E66') + f('32,56 50,52 50,92', '#E02D76') +
        f('50,28 66,12 82,16 72,34', '#F2609A') + f('50,28 72,34 68,56 50,52', '#D42A72') + f('82,16 94,36 72,34', '#FF8DB8') + f('94,36 68,56 72,34', '#B81C62') + f('94,36 68,56 50,92', '#86124C') + f('68,56 50,52 50,92', '#A3185A') +
        '<polygon points="60,2 34,52 49,52 40,98 72,40 55,40" fill="#FFE94A" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round" paint-order="stroke"/><polygon points="60,2 34,52 49,52 53,40" fill="#fff" fill-opacity=".55"/>'; }],
    watch: ['60초', function () {
      return '<rect x="42" y="3" width="16" height="14" rx="3" fill="#FFB81F"' + E + '/><rect x="76" y="15" width="13" height="13" rx="3" transform="rotate(42 82 21)" fill="#FFB81F"' + E + '/><circle cx="50" cy="55" r="39" fill="' + G + '"' + E + '/><circle cx="50" cy="55" r="29.5" fill="#fff"' + E + '/><path d="M50 55 V25.5 A29.5 29.5 0 0 1 75.5 69.8Z" fill="#FF4D74"/>' +
        '<path d="M50 55 V32 M50 55 L66 64" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="55" r="4.6" fill="' + INK + '"/><path d="M50 78 V80 M27 55 H25" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/><path d="M18 46 A33.5 33.5 0 0 1 34 25.5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/>'; }],
    broken: ['끊김', function () {
      var k = '<path d="M44 34L34 24a13 13 0 0 0-18 18l14 14"/><path d="M56 66l10 10a13 13 0 0 0 18-18L70 44"/>';
      return '<g fill="none" stroke="' + INK + '" stroke-width="16">' + k + '</g><g fill="none" stroke="' + G + '" stroke-width="9">' + k + '</g>' + line('M52 18V30 M66 22L60 32 M34 78L40 68 M48 82V70', 4, '#FF4D74'); }]
  };
  function icon(name) { var i = ICON[name]; return '<svg class="ch ic" viewBox="0 0 100 100" role="img" aria-label="' + i[0] + '">' + i[1]() + '</svg>'; }

  /* 서바이벌에서 남은 목숨: 있음·잃음 */
  function heart(on) {
    var d = 'M20 35L4 18C-1 10 5 2 12 3C16 3.5 19 6 20 9C21 6 24 3.5 28 3C35 2 41 10 36 18Z';
    return '<svg class="life' + (on ? ' on' : '') + '" viewBox="0 0 40 38" aria-hidden="true">' + (on ? '<path d="' + d + '" fill="#FF4F8E"/><path d="M20 35L36 18C41 10 35 2 28 3C24 3.5 21 6 20 9Z" fill="#C81E66"/><path d="M8 12C8 8 10 7 13 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'
      : '<path d="' + d + '" fill="#1B2338" stroke="#4A5674" stroke-width="2"/><path d="M20 9L16 17L23 22L19 34" fill="none" stroke="#4A5674" stroke-width="2"/>') + '</svg>';
  }
  function tick() { return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5L10 17.5L19.5 7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }

  /* 첫 화면 배경: 응원봉이 가득한 경기장. 왼쪽은 나(분홍), 오른쪽은 상대(파랑) */
  function scene() {
    var seed = 7, i, k, x, y, r, me = ['#FF4D7E', '#FF86A8', '#FFC2D3'], op = ['#2FA4FF', '#7CC8FF', '#C4E8FF'], seats = '', crowd = '', beams = '', ring = '';
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function side(x) { var c = x + (rnd() - 0.5) * 70 < 260 ? me : op; return c[Math.floor(rnd() * 3)]; }
    for (k = 0; k < 8; k++) for (i = 0; i < 62; i++) {                 // 관중석: 휘어진 줄마다 빛 점
      x = i * 8.6 + (k % 2) * 4.3 + (rnd() - 0.5) * 3; y = 112 + k * 15 + Math.pow((x - 260) / 260, 2) * -34; if (rnd() < 0.22) continue;
      seats += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (1 + k * 0.17).toFixed(1) + '" fill="' + side(x) + '" opacity="' + (0.22 + rnd() * 0.6).toFixed(2) + '"/>';
    }
    [[70, -40, 150, 'a'], [150, 60, 232, 'a'], [450, 370, 560, 'b'], [370, 288, 460, 'b']].forEach(function (b) { beams += '<path d="M' + (b[0] - 5) + ' -4 H' + (b[0] + 5) + ' L' + b[2] + ' 262 H' + b[1] + 'Z" fill="url(#sc' + b[3] + ')"/>'; });
    for (i = 0; i < 24; i++) ring += '<path d="M260 22 V' + (i % 3 ? 30 : 36) + '" transform="rotate(' + i * 15 + ' 260 142)"/>';
    for (i = 0; i < 26; i++) {                                         // 앞줄 관중: 머리와 치켜든 응원봉
      x = i * 21 + (rnd() - 0.5) * 9; y = 318 + rnd() * 14; r = 11 + rnd() * 3; k = (rnd() - 0.5) * 34; var c = (x < 260 ? me : op)[Math.floor(rnd() * 2)], h = 24 + rnd() * 20 + Math.min(1, Math.max(0, Math.abs(x + 8 - 260) - 90) / 60) * 34;
      crowd += '<g transform="rotate(' + k.toFixed(1) + ' ' + (x + 8).toFixed(1) + ' ' + y.toFixed(1) + ')"><path d="M' + (x + 8).toFixed(1) + ' ' + y.toFixed(1) + ' v-' + h.toFixed(1) + '" stroke="#0A0B22" stroke-width="5"/><path d="M' + (x + 8).toFixed(1) + ' ' + (y - h).toFixed(1) + ' v-15" stroke="' + c + '" stroke-width="11" stroke-linecap="round" stroke-opacity=".28"/><path d="M' + (x + 8).toFixed(1) + ' ' + (y - h).toFixed(1) + ' v-15" stroke="' + c + '" stroke-width="5.4" stroke-linecap="round"/><path d="M' + (x + 8).toFixed(1) + ' ' + (y - h - 2).toFixed(1) + ' v-11" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></g>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#0A0B22"/><path d="M' + (x - 21).toFixed(1) + ' 360 Q' + x.toFixed(1) + ' ' + (y + 6).toFixed(1) + ' ' + (x + 21).toFixed(1) + ' 360Z" fill="#0A0B22"/>';
    }
    return '<svg class="scene" viewBox="0 0 520 350" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="scn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4527C9"/><stop offset=".5" stop-color="#23198A"/><stop offset="1" stop-color="#0D0E2C"/></linearGradient>' +
      '<linearGradient id="sca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF7FA6" stop-opacity=".75"/><stop offset="1" stop-color="#FF4D7E" stop-opacity="0"/></linearGradient><linearGradient id="scb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD2FF" stop-opacity=".75"/><stop offset="1" stop-color="#2FA4FF" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="scr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF4D7E"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#2FA4FF"/></linearGradient><radialGradient id="scg"><stop offset="0" stop-color="#B9A6FF" stop-opacity=".85"/><stop offset="1" stop-color="#7A5BFF" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="520" height="350" fill="url(#scn)"/>' + seats + '<circle cx="260" cy="142" r="150" fill="url(#scg)"/>' + beams + '<g fill="none" stroke="url(#scr)"><circle cx="260" cy="142" r="104" stroke-width="5"/><circle cx="260" cy="142" r="112" stroke-width="1.4" stroke-opacity=".6"/></g><g stroke="#fff" stroke-opacity=".5" stroke-width="2">' + ring + '</g>' +
      '<path d="M118 254 V270 A142 27 0 0 0 402 270 V254Z" fill="#100F36"/><path d="M118 268 A142 27 0 0 0 402 268" fill="none" stroke="url(#scr)" stroke-width="3"/><ellipse cx="260" cy="254" rx="142" ry="27" fill="#2C228F" stroke="url(#scr)" stroke-width="4"/><ellipse cx="260" cy="254" rx="104" ry="18" fill="#4433C4" stroke="#fff" stroke-opacity=".4" stroke-width="1.6"/>' + crowd + '</svg>';
  }

  /* 대학 이름판. 앱에서 그린 그림이며 대학 공식 상징이 아니다. k = 무늬 번호 */
  function flag(name, color, k) {
    var p = '', i, w = 'stroke="#fff" stroke-opacity=".13" fill="none" stroke-width="5"', fs = name.length > 4 ? 36 : name.length > 3 ? 44 : 56;
    if (k === 0) for (i = 0; i < 12; i++) p += '<path d="M' + (i * 26 - 40) + ' 130 L' + (i * 26 + 10) + ' -6" ' + w + '/>';
    if (k === 1) for (i = 1; i < 6; i++) p += '<circle cx="180" cy="118" r="' + i * 26 + '" ' + w + '/>';
    if (k === 2) for (i = 0; i < 9; i++) p += '<path d="M' + (i * 30 - 30) + ' -4 l34 66 l-34 66" ' + w + '/>';
    return '<svg class="flag" viewBox="0 0 200 124" role="img" aria-label="' + name + '"><g clip-path="url(#cg-plate)"><rect width="200" height="124" fill="' + color + '"/>' + p + '<rect width="200" height="124" fill="url(#cg-shade)"/></g><path d="M22 4H196L178 120H4Z" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="4" stroke-linejoin="round"/>' +
      '<text x="100" y="' + (63 + fs * 0.35).toFixed(1) + '" text-anchor="middle" font-family="\'Black Han Sans\',\'Gothic A1\',sans-serif" font-size="' + fs + '" fill="#fff" stroke="' + INK + '" stroke-opacity=".5" stroke-width="5" stroke-linejoin="round" paint-order="stroke">' + name + '</text></svg>';
  }

  defs();
  root.Chars = { list: LIST.map(function (c) { return { id: c.id, name: c.name, color: c.bg[1] }; }), svg: svg, bare: bare, icon: icon, heart: heart, tick: tick, scene: scene, flag: flag };
})(window);
