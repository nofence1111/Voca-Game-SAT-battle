/* 대학 도전 합격 선물 그림 — 과잠, 머그컵, 에코백, 키링, 노트, 모자, 선물 상자. 모두 이 앱을 위해 직접 그린 SVG.
 * 대학 이름과 앱에서 정한 색만 쓰고, 대학의 로고·교표·마스코트·공식 상품은 따라 그리지 않는다.
 * 금색 무늬(cg-gold)는 chars.js가 만들어 둔 것을 함께 쓴다. */
(function (root) {
  'use strict';
  var G = 'url(#cg-gold)', IV = '#F4EBD6', IV2 = '#D8C9A6', IV3 = '#B8A57C', INK = '#05070D';
  /* 색을 밝게(+) 어둡게(-) */
  function tone(hex, k) {
    var n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0; k = Math.abs(k);
    return '#' + [n >> 16, n >> 8 & 255, n & 255].map(function (c) { return ('0' + Math.round(c + (to - c) * k).toString(16)).slice(-2); }).join('');
  }
  function text(s, x, y, w, max, fill, edge) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="\'Black Han Sans\',\'Gothic A1\',sans-serif" font-size="' + Math.min(max, w / s.length).toFixed(1) + '" fill="' + fill + '"' +
      (edge ? ' stroke="' + edge + '" stroke-width="2" stroke-linejoin="round" paint-order="stroke"' : '') + '>' + s + '</text>';
  }
  function p(d, f, extra) { return '<path d="' + d + '" fill="' + f + '"' + (extra || '') + '/>'; }
  function l(d, c, w, o) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (o ? ' stroke-opacity="' + o + '"' : '') + '/>'; }
  function flip(s) { return s + '<g transform="translate(120 0) scale(-1 1)">' + s + '</g>'; }
  function seal(x, y, r) {                        // 붉은 합격 낙관
    return '<g transform="translate(' + x + ' ' + y + ') rotate(-6)"><rect x="-' + r + '" y="-' + r * 0.62 + '" width="' + r * 2 + '" height="' + r * 1.24 + '" rx="1.4" fill="#B3203A" stroke="#FFE3C8" stroke-width=".9"/>' + text('합격', 0, r * 0.32, r * 1.7, 20, '#FFF6EC') + '</g>';
  }

  var DRAW = {
    /* 과잠 뒷모습: 울 몸판, 가죽 소매, 줄무늬 시보리 */
    jacket: function (n, c) {
      var d = tone(c, -0.3), dd = tone(c, -0.55), h = tone(c, 0.16), rib = '', i;
      for (i = 0; i < 13; i++) rib += 'M' + (35.5 + i * 4.1).toFixed(1) + ' 101V111';
      return flip(p('M39 24L25 31C16 37 13 48 11 62L7 92L20 96L36 62Z', IV) + p('M36 62L20 96L15.5 94.6L27 58L36 40Z', IV2) + l('M39 24C35 36 35 50 36 62', IV3, 1.2) + l('M18 52C22 55 26 56 30 56 M13.5 70C17 73 21 74 25.5 74', IV3, 0.9, 0.8) +
          p('M6.8 91L20.6 95.2L18.6 104.5L5 100.4Z', dd) + l('M6.4 94.4L19.8 98.5 M5.8 97.6L19.1 101.7', '#FFDE6A', 1.3)) +
        p('M39 24C46 21 74 21 81 24C85 36 85 50 84 62L86 101H34L36 62C35 50 35 36 39 24Z', c) + p('M81 24C85 36 85 50 84 62L86 101H72C76 80 77 48 72 22C76 22.4 79 23.2 81 24Z', d) + p('M39 24C41 23.2 44 22.6 48 22.2C44 44 44 72 46 101H34L36 62C35 50 35 36 39 24Z', h, ' opacity=".7"') +
        p('M34 100H86V111C86 112.4 85 113 84 113H36C35 113 34 112.4 34 111Z', dd) + l(rib, '#000', 0.8, 0.35) + l('M34.6 104H85.4 M34.6 108.6H85.4', '#FFDE6A', 1.6) +
        p('M45 23C48 16 72 16 75 23C70 28.6 50 28.6 45 23Z', dd) + l('M46.4 21.4C52 26 68 26 73.6 21.4', '#FFDE6A', 1.5) + l('M39 31C46 35 74 35 81 31', '#fff', 0.8, 0.22) +
        (n ? text(n, 60, 55, 47, 19, 'url(#cg-text)', dd) + l('M44 61H76', '#FFDE6A', 1.2) + p('M60 58.2L62.8 61L60 63.8L57.2 61Z', G) + seal(60, 80, 12) :
          '<path d="M66 40L46 68H57L52 90L75 60H63Z" fill="' + G + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>');   // 이름이 없으면 번개 무늬 기본 점퍼
    },
    mug: function (n, c) {
      var d = tone(c, -0.32), h = tone(c, 0.2);
      return '<path d="M84 46C108 42 110 82 82 84" fill="none" stroke="' + d + '" stroke-width="10"/>' + l('M85 44.5C107 41 109 75 88 81', h, 2, 0.6) +
        p('M22 34H88V90C88 101 80 106 70 106H40C30 106 22 101 22 90Z', c) + p('M72 34H88V90C88 101 80 106 70 106H62C70 102 72 96 72 88Z', d) + p('M28 38H33V88C33 94 35 98 38 101C32 99 28 95 28 88Z', '#fff', ' opacity=".22"') +
        '<ellipse cx="55" cy="34" rx="33" ry="8.5" fill="' + G + '"/><ellipse cx="55" cy="34.4" rx="29.5" ry="6.6" fill="#3A2114"/><ellipse cx="50" cy="33.6" rx="17" ry="2.8" fill="#6B4226"/>' +
        l('M44 22C40 17 48 14 44 8 M56 22C52 17 60 14 56 8 M68 22C64 17 72 14 68 8', '#DCE5F5', 2, 0.55) + text(n, 54, 72, 50, 18, 'url(#cg-text)', tone(c, -0.6)) + l('M34 80H74', '#FFDE6A', 1.3) + p('M54 77L57 80L54 83L51 80Z', G);
    },
    bag: function (n, c) {
      return l('M42 46C40 14 80 14 78 46', IV3, 6) + l('M42 46C40 14 80 14 78 46', IV, 3.4) + p('M24 42H96L101 108C101 110 100 111 98 111H22C20 111 19 110 19 108Z', IV) + p('M86 42H96L101 108C101 110 100 111 98 111H86Z', IV2) +
        l('M25 47.5H95', IV3, 1, 0.9) + p('M38 42H46V50H38Z M74 42H82V50H74Z', IV2) + p('M30 60H90V92H30Z', c) + p('M78 60H90V92H78Z', tone(c, -0.3)) + '<rect x="32.5" y="62.5" width="55" height="27" fill="none" stroke="#FFDE6A" stroke-width="1.1"/>' +
        text(n, 60, 81.5, 50, 17, 'url(#cg-text)', tone(c, -0.6)) + p('M60 97L63 100L60 103L57 100Z', c);
    },
    key: function (n, c) {
      return '<circle cx="60" cy="19" r="12.5" fill="none" stroke="' + G + '" stroke-width="4.4"/><circle cx="60" cy="19" r="12.5" fill="none" stroke="#FFF3CF" stroke-width=".9" stroke-opacity=".7"/>' +
        '<g fill="none" stroke="' + G + '" stroke-width="2.6"><ellipse cx="60" cy="35.5" rx="3" ry="5"/><ellipse cx="60" cy="43" rx="3" ry="5"/></g>' +
        p('M30 48H90L100 58V100L90 110H30L20 100V58Z', c) + p('M100 58V100L90 110H30L25 105C64 104 88 92 95 53Z', tone(c, -0.32)) + '<path d="M32 52H88L96 60V98L88 106H32L24 98V60Z" fill="none" stroke="' + G + '" stroke-width="2.6"/><circle cx="60" cy="53.6" r="3.4" fill="' + INK + '" stroke="' + G + '" stroke-width="1.6"/>' +
        text(n, 60, 87, 62, 24, 'url(#cg-text)', tone(c, -0.6)) + p('M30 58L46 55L30 78Z', '#fff', ' opacity=".18"');
    },
    note: function (n, c) {
      var d = tone(c, -0.32);
      return p('M32 15H96C98 15 99 16 99 18V107C99 109 98 110 96 110H32Z', IV) + l('M96 20V106 M93.6 20V106', IV3, 0.8, 0.8) + p('M28 11H88C91 11 92 12 92 15V102C92 105 91 106 88 106H28C24 106 22 104 22 100V17C22 13 24 11 28 11Z', c) + p('M28 11H33V106H28C24 106 22 104 22 100V17C22 13 24 11 28 11Z', d) +
        p('M80 11H88C91 11 92 12 92 15V23Z M80 106H88C91 106 92 105 92 102V94Z', G) + p('M72 11H76V106H72Z', d) + p('M72 11H73V106H72Z', '#fff', ' opacity=".25"') +
        p('M40 34H86V62H40Z', IV) + '<rect x="42" y="36" width="42" height="24" fill="none" stroke="' + d + '" stroke-width="1"/>' + text(n, 63, 53, 38, 14, tone(c, -0.4)) + l('M40 74H66 M40 81H60', '#FFDE6A', 1.4, 0.8) + p('M58 106H64V117L61 113.6L58 117Z', '#B3203A');
    },
    cap: function (n, c) {
      var d = tone(c, -0.3), h = tone(c, 0.18);
      return p('M18 74C16 40 34 24 60 24C86 24 104 40 102 74C76 66 44 66 18 74Z', c) + p('M60 24C86 24 104 40 102 74C96 72 90 70.6 84 69.6C86 48 78 32 60 24Z', d) + p('M60 24C42 32 34 48 36 69.6C30 70.6 24 72 18 74C16 40 34 24 60 24Z', h, ' opacity=".75"') +
        l('M60 24C42 32 34 48 36 69.6 M60 24C78 32 86 48 84 69.6', tone(c, -0.55), 1.1) + '<ellipse cx="60" cy="23.6" rx="5" ry="2.6" fill="' + G + '"/>' + l('M27 48C27.6 45 28.8 43 30 41 M93 48C92.4 45 91.2 43 90 41', INK, 2.4, 0.6) +
        p('M18 74C44 65 76 65 102 74C110 80 112 88 108 93C78 82 42 82 12 93C8 88 10 80 18 74Z', d) + p('M12 93C42 82 78 82 108 93C107 95 105 96 103 95.6C76 87 44 87 17 95.6C15 96 13 95 12 93Z', G) + l('M20 79C46 70 74 70 100 79 M17 84.6C45 75 75 75 103 84.6', '#fff', 0.8, 0.25) +
        text(n, 60, 60, 44, 16, 'url(#cg-text)', tone(c, -0.6));
    }
  };
  var LIST = [['jacket', '과잠'], ['mug', '머그컵'], ['bag', '에코백'], ['key', '키링'], ['note', '노트'], ['cap', '모자']];

  function svg(kind, univ, color, locked) {
    var nm = LIST.filter(function (x) { return x[0] === kind; })[0][1];
    return '<svg class="gd' + (locked ? ' lock' : '') + '" viewBox="0 0 120 120" role="img" aria-label="' + univ + ' ' + nm + (locked ? ', 아직 받지 못함' : '') + '">' + DRAW[kind](univ, color) + '</svg>';
  }
  function plain(color) { return '<svg class="gd" viewBox="0 0 120 120" aria-hidden="true">' + DRAW.jacket('', color) + '</svg>'; }
  /* 선물 상자: 뚜껑(.lid)은 열 때 따로 움직인다 */
  function box(color) {
    var d = tone(color, -0.32);
    return '<svg class="box" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="109" rx="46" ry="6" fill="#000" opacity=".4"/><g>' + p('M20 52H100V104C100 106 99 107 97 107H23C21 107 20 106 20 104Z', color) + p('M78 52H100V104C100 106 99 107 97 107H78Z', d) + p('M52 52H68V107H52Z', G) + p('M20 52H100V58H20Z', '#000', ' opacity=".28"') + '</g>' +
      '<g class="lid">' + p('M14 36H106V54H14Z', tone(color, 0.12)) + p('M80 36H106V54H80Z', d) + p('M52 36H68V54H52Z', G) + l('M14.6 36.6H105.4', '#fff', 1.2, 0.35) +
      flip(p('M60 35C46 8 20 12 26 26C29 34 46 36 60 35Z', G) + p('M57 32C48 18 34 17 34 24C35 30 46 32 57 32Z', '#6B4A1E')) + '<circle cx="60" cy="32" r="6.4" fill="' + G + '" stroke="#6B4A1E" stroke-width="1"/></g></svg>';
  }
  /* 칭호 배지: 칭호마다 색이 다른 육각 보석 */
  function medal(word, name, locked, color) {
    var h = tone(color, 0.45), d = tone(color, -0.35), dd = tone(color, -0.62), w = /^[0-9A-Z]+$/.test(word) ? 86 : 58, fs = Math.min(30, w / word.length);
    return '<svg class="gd md' + (locked ? ' lock' : '') + '" viewBox="0 0 120 120" role="img" aria-label="' + name + (locked ? ', 아직 받지 못함' : '') + '">' + p('M60 5L108 32V88L60 115L12 88V32Z', '#0B1020') +
      p('M60 9L104 34L60 60Z', color) + p('M60 9L16 34L60 60Z', h) + p('M16 34V86L60 60Z', color) + p('M104 34V86L60 60Z', d) + p('M16 86L60 111V60Z', d) + p('M104 86L60 111V60Z', dd) +
      p('M60 22L93 41V79L60 98L27 79V41Z', '#10162A') + '<path d="M60 22L93 41V79L60 98L27 79V41Z" fill="none" stroke="' + h + '" stroke-width="2"/>' + p('M27 41L60 22L93 41L27 72Z', '#fff', ' opacity=".07"') + text(word, 60, 60 + fs * 0.36, w, 30, '#fff') + '</svg>';
  }
  root.Goods = { list: LIST, svg: svg, plain: plain, box: box, medal: medal };
})(window);
