/* 실시간 연결 계층
 * 두 가지 저장소가 같은 사용법을 갖는다.
 *   FirebaseDB — 실제 서버(Firebase Realtime Database + 익명 로그인)
 *   LocalDB    — 시험 모드. 같은 브라우저의 창끼리만 연결(서버 설정 전 미리 보기용)
 * 공통 사용법: ready() → uid,  now(),  set/update/remove(path),  on(path, cb) → 끊기 함수,
 *             onDisconnect(path, 값|null)
 *
 * 저장 구조
 *   presence/{uid}        = { n 닉네임, a 캐릭터, st 'idle'|'busy', t 시각 }
 *   inbox/{받는이}/{보낸이} = { k 'prop'|'think'|'accept'|'decline'|'cancel', n, a, cfg, room, t }
 *   rooms/{방}            = { cfg, host, guest, startAt, t,
 *                            pl:  { uid: { n, a } },
 *                            p:   { uid: { s 점수, i 푼 수, k 맞힌 수, tm 풀이 시간, log 'ox…', done, on, left, seen } },
 *                            out: 기권한 사람의 uid(한 번만 쓸 수 있음),
 *                            alt: { by, n, a, cfg, no } }   (방 링크로 들어온 상대의 역제안)
 */
(function (root) {
  'use strict';

  /* ---------- 시험 모드 ---------- */
  function LocalDB() {
    var KEY = 'vb_rt_tree', self = this, subs = [], disc = [];
    var ch = ('BroadcastChannel' in root) ? new BroadcastChannel('vb_rt') : null;
    this.mode = 'local';
    this.uid = sessionStorage.getItem('vb_rt_uid');
    if (!this.uid) { this.uid = 'L' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('vb_rt_uid', this.uid); }

    function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
    function get(tree, path) {
      var node = tree, parts = path.split('/');
      for (var i = 0; i < parts.length; i++) { if (node == null || typeof node !== 'object') return null; node = node[parts[i]]; }
      return node === undefined ? null : node;
    }
    function put(tree, path, val) {
      var parts = path.split('/'), node = tree, chain = [tree];
      for (var i = 0; i < parts.length - 1; i++) {
        if (node[parts[i]] == null || typeof node[parts[i]] !== 'object') node[parts[i]] = {};
        node = node[parts[i]]; chain.push(node);
      }
      var last = parts[parts.length - 1];
      if (val === null || val === undefined) delete node[last]; else node[last] = val;
      for (var j = parts.length - 2; j >= 0; j--)      // 빈 가지는 지운다(Firebase와 같은 동작)
        if (Object.keys(chain[j + 1]).length === 0) delete chain[j][parts[j]];
    }
    function fire() { var t = read(); subs.slice().forEach(function (s) { s.cb(get(t, s.path)); }); }
    function write(fn) { var t = read(); fn(t); localStorage.setItem(KEY, JSON.stringify(t)); if (ch) ch.postMessage(1); fire(); }

    this.ready = function () { return Promise.resolve(self.uid); };
    this.now = function () { return Date.now(); };
    this.set = function (path, val) { write(function (t) { put(t, path, val); }); return Promise.resolve(); };
    this.update = function (path, obj) { write(function (t) { Object.keys(obj).forEach(function (k) { put(t, path + '/' + k, obj[k]); }); }); return Promise.resolve(); };
    this.remove = function (path) { return self.set(path, null); };
    this.on = function (path, cb) {
      var s = { path: path, cb: cb }; subs.push(s);
      setTimeout(function () { if (subs.indexOf(s) >= 0) cb(get(read(), path)); }, 0);
      return function () { var i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
    };
    this.onDisconnect = function (path, val) {
      disc = disc.filter(function (d) { return d.path !== path; });
      disc.push({ path: path, val: val });
    };
    this.onConnect = function (cb) { setTimeout(cb, 0); return function () {}; };
    this.onLink = function (cb) { cb(true); return function () {}; };
    this.cancelDisconnect = function (path) { disc = disc.filter(function (d) { return d.path !== path; }); };
    if (ch) ch.onmessage = fire;
    root.addEventListener('storage', function (e) { if (e.key === KEY) fire(); });
    root.addEventListener('pagehide', function () {
      if (!disc.length) return;
      var t = read(); disc.forEach(function (d) { put(t, d.path, d.val); });
      localStorage.setItem(KEY, JSON.stringify(t)); if (ch) ch.postMessage(1);
    });
  }

  /* ---------- Firebase ---------- */
  function FirebaseDB(cfg, emulator) {
    var self = this, offset = 0, db, app;
    this.mode = 'firebase';
    this.uid = null;
    this.ready = function () {
      if (self._ready) return self._ready;
      self._ready = new Promise(function (resolve, reject) {
        try {
          app = root.firebase.apps.length ? root.firebase.app() : root.firebase.initializeApp(cfg);
          db = root.firebase.database();
          if (emulator) {
            root.firebase.auth().useEmulator('http://' + emulator.host + ':' + emulator.authPort);
            db.useEmulator(emulator.host, emulator.dbPort);
          }
          db.ref('.info/serverTimeOffset').on('value', function (s) { offset = s.val() || 0; });
          root.firebase.auth().signInAnonymously().then(function (cred) {
            self.uid = cred.user.uid; resolve(self.uid);
          }).catch(reject);
        } catch (e) { reject(e); }
      });
      return self._ready;
    };
    this.now = function () { return Date.now() + offset; };
    this.set = function (path, val) { return db.ref(path).set(val); };
    this.update = function (path, obj) { return db.ref(path).update(obj); };
    this.remove = function (path) { return db.ref(path).remove(); };
    this.on = function (path, cb) {
      var ref = db.ref(path), h = function (s) { cb(s.val()); };
      ref.on('value', h, function () { cb(null); });
      return function () { ref.off('value', h); };
    };
    this.onDisconnect = function (path, val) {
      var od = db.ref(path).onDisconnect();
      return val === null ? od.remove() : od.set(val);
    };
    this.onConnect = function (cb) {            // 처음 연결 + 끊겼다 다시 이어질 때마다
      var ref = db.ref('.info/connected'), h = function (s) { if (s.val()) cb(); };
      ref.on('value', h);
      return function () { ref.off('value', h); };
    };
    this.onLink = function (cb) {               // 연결됨(true)·끊김(false)이 바뀔 때마다
      var ref = db.ref('.info/connected'), h = function (s) { cb(!!s.val()); };
      ref.on('value', h);
      return function () { ref.off('value', h); };
    };
    this.cancelDisconnect = function (path) { return db.ref(path).onDisconnect().cancel(); };
  }

  function create() {
    var cfg = root.VB_FIREBASE || {}, emu = root.VB_EMULATOR || null;
    if (cfg.apiKey && cfg.databaseURL && root.firebase) return new FirebaseDB(cfg, emu);
    return new LocalDB();
  }

  function roomId() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 6; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return s;
  }

  root.RT = { create: create, roomId: roomId, LocalDB: LocalDB, FirebaseDB: FirebaseDB };
})(window);
