# 수능 보카 배틀

수능 영어 단어를 학습하고, 친구(링크)나 실시간 접속자와 배틀하는 웹앱입니다. 설치 없이 브라우저에서 열립니다.

## 구성

| 위치 | 내용 |
|---|---|
| `index.html`, `css/`, `js/app.js` | 화면과 게임 진행 |
| `js/engine.js` | 문제 만들기, 점수, 승패 (같은 설정이면 누구에게나 같은 문제) |
| `js/rt.js`, `js/config.js` | 실시간 배틀 연결과 서버 설정값 |
| `js/chars.js`, `js/sfx.js` | 수호신 문장·아이콘·배경(직접 그린 SVG), 효과음(브라우저 합성) |
| `data/voca.json` | 앱이 읽는 단어 자료 (변환 도구가 만듦, 직접 고치지 않음) |
| `data/sem.tsv` | 뜻마다 붙인 의미 갈래. 갈래가 겹치는 낱말은 서로 오답으로 나오지 않음 |
| `data/adjust.tsv` | 엑셀의 오류를 앱에서 숨기거나 바로잡는 목록(이유 포함). 엑셀이 고쳐지면 그 줄을 지움 |
| `js/goods.js` | 대학 도전 합격 선물 그림(과잠, 머그컵, 에코백, 키링, 노트, 모자, 선물 상자). 합격 기준은 `js/app.js`의 `PASS`(90%) |
| `img/univ.js` | 대학 사진 목록(없으면 앱에서 그린 이름 명패가 나옴) |
| `database.rules.json` | 실시간 서버 접근 규칙 |

## 단어 자료 바꾸기

엑셀(`수능전체_빈도순_어휘_기초·기본·심화_날짜.xlsx`)이 바뀌면 차례로 실행합니다.

```bash
python3 tools/build_data.py <엑셀 경로>
```

```bash
node tools/check_engine.js
```

두 번째 명령이 "모두 통과"여야 합니다. 자료 내용이 조금이라도 바뀌면 예전 도전장 링크는 열리지 않고 안내가 나옵니다. `js/engine.js`에서 문제를 만드는 방식을 고쳤을 때는 맨 위의 `REV`를 1 올립니다.

## 웹 주소로 게시하기 (GitHub Pages, 한 번만)

1. 저장소의 **Settings → Pages**를 엽니다.
2. **Source**는 **Deploy from a branch**로 둡니다.
3. **Branch**에서 `claude/festive-babbage-ywikzh`, 폴더는 `/ (root)`를 고르고 **Save**를 누릅니다.

주소는 `https://<계정>.github.io/Voca-Game-SAT-battle/`입니다. 그 뒤로는 이 브랜치에 올릴 때마다 자동으로 다시 게시됩니다.

## 대학 사진 넣기

사진 파일 이름에 대학 이름을 넣어(예: `서울대.jpg`) 한 폴더에 모은 뒤 실행합니다.

```bash
python3 tools/add_univ_images.py <사진 폴더>
```

## 대학별 난이도 (2026-12-25 확정)

| 대학 | 낱말 수준 |
|---|---|
| 서울대·연세대·고려대 | 심화 난이도 5 |
| 서강대·성균관대·한양대 | 심화 난이도 4 중 드물게 나온 절반 |
| 이화여대·중앙대·경희대 | 심화 난이도 4 중 자주 나온 절반 |
| 한국외대·서울시립대·건국대 | 심화 난이도 3 이하 |
| 동국대·홍익대·숙명여대 | 기본 난이도 2 이상 |

바꾸려면 `js/engine.js`의 `tiers`를 고칩니다.

## 실시간 배틀 서버 켜기 (Firebase, 한 번만)

1. https://console.firebase.google.com 에서 프로젝트를 만듭니다. Google 애널리틱스는 꺼도 됩니다.
2. **Security → Authentication → Sign-in method(로그인 방법)**에서 **Anonymous(익명)**를 켭니다.
3. **Databases & Storage → Realtime Database → Create database**에서 위치를 고르고 **locked mode(잠금 모드)**로 만든 뒤, **Rules(규칙)** 탭에 `database.rules.json` 내용을 붙여 넣어 게시합니다.
4. 데이터베이스를 만든 다음 **Project settings(프로젝트 설정) → Your apps(내 앱) → 웹(`</>`)**에서 앱을 추가하고, 나오는 설정값을 `js/config.js`에 붙여 넣습니다. `databaseURL`이 비어 있지 않은지 확인합니다.
5. **Authentication → 설정 → 승인된 도메인**에 앱을 게시한 주소를 추가합니다.

설정값을 넣기 전에는 실시간 배틀이 시험 모드(같은 브라우저의 두 창끼리만 연결)로 동작합니다. 학습, 혼자 게임, 도전장 링크는 서버 없이 동작합니다.

## 파일 하나로 열기

```bash
python3 tools/build_single.py
```

`dist/수능보카배틀.html`이 만들어집니다. 더블클릭해서 바로 볼 수 있지만, 도전장 링크를 다른 사람에게 보내려면 웹 주소로 게시해야 합니다.
