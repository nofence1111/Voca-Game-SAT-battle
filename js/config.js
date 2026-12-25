/* 실시간 배틀 서버(Firebase) 설정.
 * Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)에서 주는 값을 아래에 그대로 붙여 넣는다.
 * 비워 두면 실시간 배틀은 '시험 모드'(같은 기기의 두 창끼리만 연결)로 동작한다.
 * 이 값들은 비밀번호가 아니라 앱 주소 같은 것이라 공개 저장소에 두어도 된다.
 * 접근 제한은 database.rules.json 규칙으로 한다. 설정 순서는 README.md 참고. */
window.VB_FIREBASE = {
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  appId: ''
};
