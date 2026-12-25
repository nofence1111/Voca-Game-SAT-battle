#!/usr/bin/env python3
"""어휘 엑셀(수능전체_빈도순_어휘_기초·기본·심화_*.xlsx) → 앱용 data/voca.json

사용법:  python3 tools/build_data.py <엑셀 경로> [자료 판 이름]
엑셀이나 data/sem.tsv, data/adjust.tsv가 바뀌면 다시 돌린다. 자료 판(v)은 내용에서
계산하므로 내용이 조금이라도 다르면 예전 도전장 링크는 열리지 않고 안내가 나온다.
"""
import json, re, sys, collections, os, hashlib
import openpyxl

LEVELS = ['기초', '기본', '심화']
HANGUL = re.compile(r'[가-힣]')
LATIN = re.compile(r'[A-Za-z]')
POS_MARK = re.compile(r'(?<![A-Za-z])(?:n|v|a|ad|prep|conj|pron|aux)\.(?![A-Za-z])')

OTHER_POS = re.compile(r'(?:(?<=[;/])\s*|(?<=\))\s+)(?:\((?:n|v|a|ad|prep|conj|pron|aux)\.\)|(?:n|v|a|ad|prep|conj|pron|aux)\.(?=\s))')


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
    # 다른 품사의 뜻이 이어서 적혀 있으면 앞의 뜻(그 행의 품사)만 쓴다: '놀다 / n. 놀이' → '놀다'
    head = re.split(r'[;/\s]*' + OTHER_POS.pattern, s, maxsplit=1)[0].strip(' ;/,')
    if HANGUL.search(head): s = head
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
    adj, ap = collections.defaultdict(dict), os.path.join(os.path.dirname(sp), 'adjust.tsv')
    used = set()
    if os.path.exists(ap):
        for line in open(ap, encoding='utf-8'):
            if line.strip() and not line.startswith('#'):
                i, kind, val = line.rstrip('\n').split('\t')[:3]
                adj[i][kind] = val
    def patch(mid, kind, text):
        if kind not in adj[mid]: return text
        a, b = adj[mid][kind].split('=>')
        if a not in text: sys.exit('adjust.tsv: %s에서 고칠 글자 "%s"를 찾지 못함 (엑셀이 고쳐졌으면 그 줄을 지우세요)' % (mid, a))
        return text.replace(a, b)
    W, widx, M, X, problems = [], {}, [], [], []   # M = 문제·학습용 뜻, X = 학습 카드에만 보이는 뜻
    meanings = rows('뜻')
    meanings.sort(key=lambda r: (r['어휘ID'], LEVELS.index(r['단계']), int(r['뜻 순서'])))
    seen = set()
    for r in meanings:
        wid, lv = r['어휘ID'], r['단계']
        word = str(r['어휘']).strip()
        mid, A = r['뜻ID'], adj.get(r['뜻ID'], {})
        used.add(mid); used.add(wid)
        full = patch(mid, 'ko', re.sub(r'\s+', ' ', str(r['뜻'])).strip())
        clean = clean_meaning(full)
        if (wid, lv) not in day:
            problems.append((r['뜻ID'], word, 'DAY 없음', '')); continue
        key = (wid, lv, clean)
        study_only = not clean or bool(LATIN.search(clean)) or not HANGUL.search(clean) or key in seen or 'study' in A or 'hide' in A
        if study_only:             # 뜻에 영어가 남거나 다듬은 뜻이 겹치면 문제로는 내지 않는다
            problems.append((r['뜻ID'], word, full, clean))
        if 'hide' not in A: seen.add(key)
        for w in eng_list(r['동의어']) + eng_list(r['반의어']):
            links[wid].add(w)
        if wid not in widx:
            widx[wid] = len(W)
            W.append([word, adj.get(wid, {}).get('wpron') or words[wid]['발음'] or '', None, wid, int(words[wid]['난이도'] or 0)])
        (X if study_only else M).append([widx[wid], LEVELS.index(lv), day[(wid, lv)], str(r['품사']).strip(), clean, full,
                  patch(mid, 'ex', str(r['예문']).strip()), patch(mid, 'tr', str(r['해석']).strip()), mid, sem.get(mid, ''),
                  A.get('pron', ''), (1 if 'hide' in A else 0) if study_only else 1 if 'nocloze' in A else 2 if 'form' in A else 0])   # 마지막 칸: M은 1 빈칸 금지·2 빈칸으로만, X는 1 숨김
    for wid, i in widx.items():
        W[i][2] = sorted(links[wid] - {W[i][0].lower()})

    review = [[int(r['복습 단계']), int(r['다음 복습까지(일)'])] for r in rows('복습 설정')]
    miss = [i for i in adj if adj[i] and i not in used]
    if miss: sys.exit('adjust.tsv: 엑셀에 없는 ID ' + ', '.join(miss))
    body = json.dumps([W, M, X], ensure_ascii=False, sort_keys=True).encode('utf-8')
    out = {'v': hashlib.sha256(body).hexdigest()[:7], 'date': ver, 'levels': LEVELS,
           'days': [max(m[2] for m in M if m[1] == i) for i in range(3)],
           'review': review, 'W': W, 'M': M, 'X': X}
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'voca.json')
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('자료 판', out['v'], ver, '| 낱말', len(W), '| 뜻', len(M), '| 단계별',
          [sum(1 for m in M if m[1] == i) for i in range(3)], '| DAY', out['days'])
    print('의미 갈래가 없는 뜻(sem.tsv에 추가 필요)', [m[8] for m in M + X if not m[9]][:20], sum(1 for m in M + X if not m[9]))
    print('문제로 내지 않는 뜻(학습 카드에만 표시)', len(problems))
    for p in problems: print('  ', p)


if __name__ == '__main__':
    main()
