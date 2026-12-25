#!/usr/bin/env python3
"""앱용 어휘 엑셀(수능전체_빈도순_어휘_기초·기본·심화_*.xlsx)을 게임 자료 data/voca.json 으로 바꾼다.

사용법:  python3 tools/build_data.py <엑셀 경로>

엑셀의 낱말·뜻·예문·해석은 한 글자도 고치지 않고 그대로 옮긴다.
이 도구가 하는 일은 (1) 옮기기 (2) 예문 빈칸 문제를 낼 수 있는 뜻 표시 (3) 오답 후보에서 뺄 연결 낱말 정리뿐이다.
"""
import hashlib, json, os, re, sys
import openpyxl

LEVELS = ['기초', '기본', '심화']


def T(v):
    return '' if v is None else str(v).strip()


def main(path):
    wb = openpyxl.load_workbook(path, read_only=True)
    sheet = lambda name: [r for r in wb[name].iter_rows(min_row=2, values_only=True)]

    pron = {T(r[0]): T(r[7]) for r in sheet('어휘')}
    day = {(T(r[0]), T(r[2])): int(r[4]) for r in sheet('DAY')}

    words, widx, senses = [], {}, []
    for r in sheet('뜻'):
        sid, wid, word, level, pos, mean, ex, tr = T(r[0]), T(r[1]), T(r[2]), T(r[3]), T(r[5]), T(r[6]), T(r[9]), T(r[10])
        if not (sid and word and mean and level in LEVELS):
            raise SystemExit(f'뜻 시트에 빈 값이 있는 행: {r[:7]}')
        if wid not in widx:
            widx[wid] = len(words)
            words.append({'id': wid, 'w': word, 'p': pron.get(wid, ''), 'x': set()})
        # 예문 빈칸: 예문에 표제어 꼴이 정확히 한 번 나올 때만 낸다.
        hits = re.findall(r'(?<![A-Za-z\-])' + re.escape(word) + r'(?![A-Za-z\-])', ex, flags=re.I)
        senses.append([sid, widx[wid], LEVELS.index(level), pos, mean, ex, tr,
                       1 if len(hits) == 1 else 0, day.get((wid, level), 0)])

    # 동의어·반의어·혼동어휘로 이어진 낱말은 서로 오답 보기로 나오지 않게 한다(양방향).
    text2idx = {}
    for i, w in enumerate(words):
        text2idx.setdefault(w['w'].lower(), i)
    for r in sheet('연결'):
        a, other = widx.get(T(r[1])), T(r[5]).lower()
        b = widx.get(T(r[6]))
        if b is None:
            b = text2idx.get(other)
        if a is None or b is None or a == b:
            continue
        words[a]['x'].add(b)
        words[b]['x'].add(a)

    out_words = [[w['id'], w['w'], w['p'], sorted(w['x'])] for w in words]
    body = json.dumps({'levels': LEVELS, 'words': out_words, 'senses': senses},
                      ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    version = hashlib.sha256(body.encode('utf-8')).hexdigest()[:8]
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'voca.json')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('{"version":"%s","source":%s,%s' % (version, json.dumps(os.path.basename(path), ensure_ascii=False), body[1:]))
    per = {lv: sum(1 for s in senses if s[2] == i) for i, lv in enumerate(LEVELS)}
    print(f'낱말 {len(words)} · 뜻 {len(senses)} {per} · 예문 빈칸 가능 {sum(s[7] for s in senses)} · 판 {version}')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
