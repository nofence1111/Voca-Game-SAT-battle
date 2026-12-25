#!/usr/bin/env python3
"""파일 하나로 열리는 HTML 만들기:  python3 tools/build_single.py [저장 경로]
서버 없이 더블클릭으로 열어 볼 때 쓴다. (도전장 링크를 다른 사람에게 보내려면 웹 주소로 게시해야 한다)"""
import base64, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
h = rd('index.html')
h = h.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + rd('css/style.css') + '</style>')
h = re.sub(r'<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n', '', h)   # 파일 하나로 열 때는 옆에 없는 파일들
h = re.sub(r'<meta property="og:[^>]*>\n', '', h)      # 링크 미리보기는 게시한 주소에서만 쓴다
h = re.sub(r'(<title>[^<]*</title>)', lambda m: m.group(1) + '\n<meta name="claude:search" content="수능 영단어 배틀 게임. 기초·기본·심화 단어를 카드로 익히고 네 보기 중 정답을 고르는 퀴즈로 겨룬다. 틀리면 정답 단어의 뜻과 예문이 나온다. 밤하늘 남색 바탕에 금색 선과 청룡·백호 문장이 있는 단어 퀴즈 앱.">', h, count=1)
data = rd('data/voca.json').replace('</', '<\\/')
def js(m):
    src = m.group(1)
    if src == 'img/univ.js':      # 사진은 파일 안에 넣는다
        t = re.sub(r'"(img/[^"]+\.jpg)"', lambda i: '"data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(R, i.group(1)), 'rb').read()).decode() + '"', rd(src))
        return '<script>\n' + t + '</script>'
    return '' if src.startswith('vendor/') else '<script>\n' + rd(src).replace('</script', '<\\/script') + '\n</script>'
h = re.sub(r'<script src="([^"]+)"(?: defer)?></script>', js, h)
h = h.replace('<div id="toast"', '<script>window.VB_DATA=' + data + ';</script>\n<div id="toast"', 1)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'dist', '수능보카배틀.html')
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
open(out, 'w', encoding='utf-8').write(h)
print(out, round(os.path.getsize(out) / 1e6, 1), 'MB')
