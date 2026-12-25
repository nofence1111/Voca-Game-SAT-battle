#!/usr/bin/env python3
"""어휘 엑셀(수능전체_빈도순_어휘_기초·기본·심화_*.xlsx) → 앱용 data/voca.json

사용법:  python3 tools/build_data.py <엑셀 경로> [자료 판 이름]
엑셀이 바뀌면 이 도구만 다시 돌리면 된다. 자료 판 이름(v)이 다르면
예전 도전장 링크는 "자료가 바뀌었습니다"로 안내된다.
"""
import json, re, sys, collections, os
import openpyxl

LEVELS = ['기초', '기본', '심화']
HANGUL = re.compile(r'[가-힣]')
LATIN = re.compile(r'[A-Za-z]')
POS_MARK = re.compile(r'(?<![A-Za-z])(?:n|v|a|ad|prep|conj|pron|aux)\.(?![A-Za-z])')


def strip_groups(s, open_ch, close_ch, drop):
    """괄호 묶음을 짝 맞춰 읽어, drop(안쪽 글)이 참이면 통째로 지운다."""
    out, i, n = [], 0, len(s)
    while i < n:
        if s[i] == open_ch:
            depth, j = 1, i + 1
            while j < n and depth:
                if s[j] == open_ch: depth += 1
                elif s[j] == close_ch: depth -= 1
                j += 1
            inner = s[i + 1:j - 1] if depth == 0 else s[i + 1:]
            if drop(inner):
                i = j
                continue
            out.append(s[i:j]); i = j
        else:
            out.append(s[i]); i += 1
    return ''.join(out)


def clean_meaning(m):
    """보기·문제에 쓸 뜻: 영어 구조 표시, 동의어·반의어, 발음, 품사 표시를 뺀다."""
    s = m
    s = strip_groups(s, '(', ')', lambda x: bool(LATIN.search(x)) or '=' in x or '↔' in x)
    s = strip_groups(s, '[', ']', lambda x: not HANGUL.search(x))
    s = POS_MARK.sub('', s)
    s = re.sub(r'\s+', ' ', s)
    s = re.sub(r'\s+([,;])', r'\1', s)
    s = re.sub(r'([,;/])(\s*[,;/])+', r'\1', s)
    s = s.strip(' ,;/')
    return s


def eng_list(cell):
    """동의어·반의어 칸 → 영어 낱말 목록 ('same  a. 같은' → same)."""
    if not cell: return []
    out = []
    for part in re.split(r'[,/;]', str(cell)):
        part = part.strip()
        mm = re.match(r"[A-Za-z][A-Za-z\-' ]*?(?=\s{2,}|\s+(?:n|v|a|ad|prep|conj)\.|$)", part)
        if mm:
            w = mm.group(0).strip().lower()
            if w: out.append(w)
    return out


def main():
    src = sys.argv[1]
    found = re.search(r'(\d{4}-\d{2}-\d{2})', os.path.basename(src))
    if len(sys.argv) > 2: ver = sys.argv[2]
    elif found: ver = found.group(1)
    else: sys.exit('자료 판 이름을 두 번째 인자로 주세요 (예: 2026-12-25)')
    wb = openpyxl.load_workbook(src, read_only=True)
    S = {ws.title: list(ws.iter_rows(values_only=True)) for ws in wb.worksheets}

    def rows(name):
        head = S[name][0]
        return [dict(zip(head, r)) for r in S[name][1:] if any(c is not None for c in r)]

    words = {r['어휘ID']: r for r in rows('어휘')}
    day = {(r['어휘ID'], r['단계']): int(r['DAY']) for r in rows('DAY')}
    links = collections.defaultdict(set)
    for r in rows('연결'):
        if r['연결 낱말']:
            links[r['어휘ID']].add(str(r['연결 낱말']).strip().lower())

    # 의미 갈래(data/sem.tsv: 뜻ID<탭>코드…). 코드가 겹치는 낱말은 서로 오답으로 나오지 않는다
    sem, sp = {}, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'sem.tsv')
    if os.path.exists(sp):
        for line in open(sp, encoding='utf-8'):
            a, _, b = line.rstrip('\n').partition('\t')
            sem[a] = b
    W, widx, M, X, problems = [], {}, [], [], []   # M = 문제·학습용 뜻, X = 학습 카드에만 보이는 뜻
    meanings = rows('뜻')
    meanings.sort(key=lambda r: (r['어휘ID'], LEVELS.index(r['단계']), int(r['뜻 순서'])))
    seen = set()
    for r in meanings:
        wid, lv = r['어휘ID'], r['단계']
        word = str(r['어휘']).strip()
        full = re.sub(r'\s+', ' ', str(r['뜻'])).strip()
        clean = clean_meaning(str(r['뜻']))
        if (wid, lv) not in day:
            problems.append((r['뜻ID'], word, 'DAY 없음', '')); continue
        key = (wid, lv, clean)
        study_only = not clean or bool(LATIN.search(clean)) or not HANGUL.search(clean) or key in seen
        if study_only:             # 뜻에 영어가 남거나 다듬은 뜻이 겹치면 문제로는 내지 않는다
            problems.append((r['뜻ID'], word, full, clean))
        seen.add(key)
        for w in eng_list(r['동의어']) + eng_list(r['반의어']):
            links[wid].add(w)
        if wid not in widx:
            widx[wid] = len(W)
            W.append([word, words[wid]['발음'] or '', None, wid, int(words[wid]['난이도'] or 0)])
        (X if study_only else M).append([widx[wid], LEVELS.index(lv), day[(wid, lv)], str(r['품사']).strip(), clean, full,
                  str(r['예문']).strip(), str(r['해석']).strip(), r['뜻ID'], sem.get(r['뜻ID'], '')])
    for wid, i in widx.items():
        W[i][2] = sorted(links[wid] - {W[i][0].lower()})

    review = [[int(r['복습 단계']), int(r['다음 복습까지(일)'])] for r in rows('복습 설정')]
    out = {'v': ver, 'levels': LEVELS,
           'days': [max(m[2] for m in M if m[1] == i) for i in range(3)],
           'review': review, 'W': W, 'M': M, 'X': X}
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'voca.json')
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('자료 판', ver, '| 낱말', len(W), '| 뜻', len(M), '| 단계별',
          [sum(1 for m in M if m[1] == i) for i in range(3)], '| DAY', out['days'])
    print('의미 갈래가 없는 뜻(sem.tsv에 추가 필요)', [m[8] for m in M + X if not m[9]][:20], sum(1 for m in M + X if not m[9]))
    print('문제로 내지 않는 뜻(학습 카드에만 표시)', len(problems))
    for p in problems: print('  ', p)


if __name__ == '__main__':
    main()
