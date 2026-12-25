#!/usr/bin/env python3
"""대학 사진 넣기:  python3 tools/add_univ_images.py <사진 폴더>
파일 이름에 대학 이름을 넣어 둔다(예: 서울대.jpg, 연세대.png). 640x480으로 가운데를 잘라 img/에 저장하고
img/univ.js를 새로 쓴다. 이미 넣은 사진은 그대로 두고, 같은 대학의 새 사진만 바꾼다. (Pillow 필요)"""
import json, os, sys, unicodedata
from PIL import Image, ImageOps
NAMES = {'서울대': 'u_snu', '연세대': 'u_yonsei', '고려대': 'u_korea', '서강대': 'u_sogang', '성균관대': 'u_skku', '한양대': 'u_hanyang',
         '이화여대': 'u_ewha', '중앙대': 'u_cau', '경희대': 'u_khu', '한국외대': 'u_hufs', '서울시립대': 'u_uos', '건국대': 'u_konkuk',
         '동국대': 'u_dongguk', '홍익대': 'u_hongik', '숙명여대': 'u_sook'}
ALIAS = {'서울대학교': '서울대', '연세대학교': '연세대', '고려대학교': '고려대', '이화여자대학교': '이화여대', '한국외국어대': '한국외대', '외대': '한국외대', '시립대': '서울시립대', '숙명여자대학교': '숙명여대', '이대': '이화여대', '숙대': '숙명여대', '성대': '성균관대'}
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
keys = sorted(list(NAMES) + list(ALIAS), key=len, reverse=True)
for f in sorted(os.listdir(sys.argv[1])):
    n = unicodedata.normalize('NFC', f)
    if not n.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')): continue
    k = next((k for k in keys if k in n), None)
    if not k: print('대학 이름을 찾지 못함:', n); continue
    k = ALIAS.get(k, k)
    im = ImageOps.exif_transpose(Image.open(os.path.join(sys.argv[1], f))).convert('RGB')
    ImageOps.fit(im, (640, 480), Image.LANCZOS).save(os.path.join(R, NAMES[k] + '.jpg'), quality=82, optimize=True)
    print(n, '→', k)
have = {i: 'img/%s.jpg' % i for i in NAMES.values() if os.path.exists(os.path.join(R, i + '.jpg'))}
open(os.path.join(R, 'univ.js'), 'w', encoding='utf-8').write('/* 대학 사진 목록. tools/add_univ_images.py가 만든다. 사진이 없는 대학은 앱에서 그린 명패가 나온다 */\nwindow.VB_UNIV_IMG = ' + json.dumps(have, indent=1) + ';\n')
print('사진 있는 대학', len(have), '/ 15')
