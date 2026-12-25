/* 실시간 대결 방 저장소. 방 하나 = 작은 객체 하나이고, 두 기기가 같은 객체를 보고 고친다.
   - Firebase 설정이 있으면 Firebase Realtime Database 를 쓴다.
   - 주소에 ?rt=local 이 붙으면 같은 브라우저의 두 탭끼리 이어 주는 연습용 저장소를 쓴다(서버 없음, 점검용). */
(function () {
  'use strict';
  const LOCAL = new URLSearchParams(location.search).get('rt') === 'local';

  function setPath(obj, path, value) {
    const keys = path.split('/');
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]] = (o[keys[i]] && typeof o[keys[i]] === 'object') ? o[keys[i]] : {};
    o[keys[keys.length - 1]] = value;
  }

  function localRoom(code) {
    const key = 'vb.room.' + code;
    let cb = null;
    const read = () => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
    const onStorage = e => { if (e.key === key && cb) cb(read()); };
    return {
      get: async () => read(),
      set: async v => { localStorage.setItem(key, JSON.stringify(v)); if (cb) cb(v); },
      update: async patch => {
        const v = read() || {};
        for (const p in patch) setPath(v, p, patch[p]);
        localStorage.setItem(key, JSON.stringify(v)); if (cb) cb(v);
      },
      on: f => { cb = f; window.addEventListener('storage', onStorage); f(read()); },
      off: () => { cb = null; window.removeEventListener('storage', onStorage); },
      onLeave: () => {},
      now: () => Date.now(),
    };
  }

  let fbReady = null;
  function loadScript(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => fail(new Error('실시간 서버 프로그램을 불러오지 못했습니다.'));
      document.head.appendChild(s);
    });
  }
  function firebaseDb() {
    if (!fbReady) {
      const base = 'https://www.gstatic.com/firebasejs/' + window.FIREBASE_SDK_VERSION + '/';
      fbReady = loadScript(base + 'firebase-app-compat.js')
        .then(() => loadScript(base + 'firebase-database-compat.js'))
        .then(() => {
          firebase.initializeApp(window.FIREBASE_CONFIG);
          const db = firebase.database();
          let offset = 0;
          db.ref('.info/serverTimeOffset').on('value', s => { offset = s.val() || 0; });
          return { db, now: () => Date.now() + offset };
        });
      fbReady.catch(() => { fbReady = null; });
    }
    return fbReady;
  }
  async function firebaseRoom(code) {
    const { db, now } = await firebaseDb();
    const ref = db.ref('rooms/' + code);
    let handler = null;
    return {
      get: async () => (await ref.get()).val(),
      set: v => ref.set(v),
      update: patch => ref.update(patch),
      on: f => { handler = ref.on('value', s => f(s.val())); },
      off: () => { if (handler) ref.off('value', handler); handler = null; },
      onLeave: me => { ref.child(me + '/left').onDisconnect().set(true); },
      now,
    };
  }

  window.RT = {
    available: () => LOCAL || !!window.FIREBASE_CONFIG,
    local: LOCAL,
    open: code => (LOCAL ? Promise.resolve(localRoom(code)) : firebaseRoom(code)),
  };
})();
