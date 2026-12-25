/* 실시간 대결 서버(Firebase Realtime Database) 설정.
   README의 「실시간 대결 켜기」 순서대로 Firebase 프로젝트를 만든 뒤,
   콘솔이 보여 주는 값을 아래 null 자리에 붙여 넣으면 실시간 대결이 켜집니다.
   예)
   window.FIREBASE_CONFIG = {
     apiKey: "...",
     authDomain: "....firebaseapp.com",
     databaseURL: "https://....firebasedatabase.app",
     projectId: "...",
     appId: "..."
   };
   비워 두면(null) 실시간 대결 버튼은 '준비 중'으로 표시되고, 나머지 기능은 그대로 동작합니다. */
window.FIREBASE_CONFIG = null;
window.FIREBASE_SDK_VERSION = '10.12.2';
