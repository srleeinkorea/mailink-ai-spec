"""Evidence Brief 공통 생성기 (기준: brief/493.html · 493-internal.html).

brief/data/<id>.json  →  brief/<id>.html (외부 발표용) · brief/<id>-internal.html (내부 발표용)

- 디자인·내비게이션: brief/evidence-brief.css · evidence-brief.js (493에서 그대로 옮김)
- 장면: 요약 → 근거 상세 → 작동 원리 → 논문 n → 보고서 n
        → (내부 발표용) 한계 · 검토표 → 임상 활용 → 참고문헌
- 데이터의 notes(발표 스크립트) 키는 영문 장면 이름(Brief, Evidence Summary, Paper 1 …)을 그대로 씀. 화면 이름은 LABEL에서 바꿈
- 문자열 안의 [[n]] 은 참고문헌 n 링크(위첨자)로 바뀜. <b>, <br> 등 간단한 태그 허용.
- "internal": true 인 항목은 내부 발표용에만 나옴.

사용: python scripts/build_brief.py 820
"""
import html
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
E = html.escape
# 장면 키 → 화면에 보이는 이름 (논문·보고서는 label()에서 처리)
LABEL = {'Brief': '요약', 'Evidence Summary': '근거 상세', 'How it works': '작동 원리', 'Limitations': '한계(내부)',
         'Limitations 2': '검토표(내부)', 'Clinical use': '임상 활용', 'References': '참고문헌'}


def label(key):
    return LABEL.get(key) or key.replace('Paper', '논문').replace('Report', '보고서')


class Brief:
    def __init__(self, data, internal):
        self.d = data
        self.internal = internal
        self.name = '내부 발표용' if internal else '외부 발표용'
        self.refs = data['refs']

    # ---------- 공통 ----------
    def show(self, item):
        return self.internal or not (isinstance(item, dict) and item.get('internal'))

    def ref(self, n):
        r = self.refs[int(n) - 1]
        return f'<sup><a href="{E(r["url"])}" target="_blank" rel="noopener" aria-label="참고문헌 {n}">[{n}]</a></sup>'

    def t(self, s):
        """[[n]] → 참고문헌 링크. 나머지는 그대로(간단한 태그 허용)."""
        if s is None:
            return ''
        s = re.sub(r'\bp ([=<>]|&lt;|&gt;) (?=\d)', 'p\u00a0\\1\u00a0', str(s))  # p값이 줄 사이에서 끊기지 않게 함
        return re.sub(r'\[\[(\d+)\]\]', lambda m: self.ref(m.group(1)), str(s))

    def itag(self, item):
        return '<span class="itag">내부</span>' if self.internal and isinstance(item, dict) and item.get('internal') else ''

    def fig(self, f, cls=''):
        if not f:
            return ''
        return (f'<figure class="{cls}"><button type="button" class="zm" data-z>'
                f'<img src="{E(f["src"])}" alt="{E(f.get("alt", ""))}" loading="lazy"></button>'
                f'<figcaption>{self.t(f.get("cap", ""))}</figcaption></figure>')

    # ---------- 그래프 ----------
    # 막대(bars)·점(forest) 공통 배치: 이름 | 그림 | 수치 세 열. 이름이 빈 행은 바로 위 행과 한 묶음으로 보고
    # 이름을 묶음 가운데에 둠. 수치는 숫자·표시(*)·보조 수치를 따로 세워 줄을 맞춤. 축은 항상 표시.
    @staticmethod
    def width(s, size):
        """글자 폭 어림값(px). 이름·수치 열 너비를 내용에 맞추는 데 씀"""
        s = html.unescape(re.sub(r'<[^>]+>', '', str(s)))
        return sum(size * (1 if ord(ch) > 0x1100 else .32 if ch in ' .,()|:~' else .72 if 'A' <= ch <= 'Z' else .6) for ch in s)

    @staticmethod
    def ticks(mx):
        step = next(k * 10 ** e for e in range(-3, 5) for k in (1, 2, 2.5, 5) if mx / (k * 10 ** e) <= 5.01)
        return [round(step * i, 6) for i in range(int(mx / step + 1.001))]

    @staticmethod
    def value(r):
        """'0.92 *' → 수치 / 표시 / 보조 수치"""
        m = re.match(r'^(.*?)(?: (\(.*\)))?(?: (\*|ns))?$', str(r.get('text', r['v'])))
        sub = f'({r["ci"]})' if r.get('ci') else r.get('n') or m[2] or ''
        return m[1], m[3] or '', sub

    def plot(self, c, narrow=False):
        rows = [r for r in c['rows'] if self.show(r)]
        dot = c['type'] == 'forest'
        if c.get('axis'):
            lo, hi, ticks = c['axis']
        else:
            lo, hi = 0, c.get('max', 100)
            ticks = self.ticks(hi)
        f = math.log if c.get('log') else float
        pos = lambda v: max(0, min(100, (f(v) - f(lo)) / (f(hi) - f(lo)) * 100))
        dec = max(len(str(t).split('.')[1]) if isinstance(t, float) and t % 1 else 0 for t in ticks)
        vals = [self.value(r) for r in rows]
        lw = min(max(self.width(r['label'], 14) for r in rows) + 6, 100 if narrow else 150)
        mw = max(self.width(v[0], 17) for v in vals) + 3
        sw = 9 if all(v[1] in ('', '*') for v in vals) and any(v[1] for v in vals) else 18 if any(v[1] for v in vals) else 0
        nw = max(self.width(v[2], 12.5) for v in vals)
        under = narrow and nw > 60  # 좁은 칸에서는 보조 수치를 수치 아래에 둠
        vw = max(mw + sw, nw) + 2 if under else mw + sw + (nw + 8 if nw else 0)
        groups = []
        for r, v in zip(rows, vals):
            if r['label'] or not groups:
                groups.append((r['label'], []))
            groups[-1][1].append((r, v))
        n = len(rows)
        h = c.get('h') or (40 if n <= 3 and not narrow else 32 if n <= 4 else 29 if n <= 6 else 26)
        out = []
        for name, items in groups:
            cells = ''
            for r, v in items:
                if dot:
                    mark = f'<s class="{r["cls"]}" style="left:{pos(r["lo"]):.1f}%;width:{pos(r["hi"]) - pos(r["lo"]):.1f}%"></s>' if r.get('lo') is not None else ''
                    mark += f'<em class="{r["cls"]}" style="left:{pos(r["v"]):.1f}%"></em>'
                else:
                    mark = f'<em class="{r["cls"]}" style="width:{pos(r["v"]):.1f}%"></em>'
                cells += f'<i>{mark}</i><b><q>{v[0]}</q><sup>{v[1]}</sup><small>{v[2]}</small></b>'
            out.append(f'<div class="gp"><span style="grid-row:1/span {len(items)}">{self.t(name)}</span>{cells}</div>')
        grid = ''.join(f'<u class="{"rf" if c.get("ref") == t else ""}" style="left:{pos(t):.2f}%"></u>' for t in ticks)
        ax = ''.join(f'<small style="left:{pos(t):.2f}%">{t:.{dec}f}{c.get("unit", "")}</small>' for t in ticks)
        style = f'--lw:{lw:.0f}px;--vw:{vw:.0f}px;--mw:{mw:.0f}px;--sw:{sw}px;--h:{h}px'
        return (f'<div class="ch {"dt" if dot else "bs"}{" un" if under else ""}" style="{style}" role="group" aria-label="{E(c["title"])}">'
                f'<div class="gl">{grid}</div>{"".join(out)}<div class="ax">{ax}</div></div>')

    def panels(self, c, narrow=False):
        """평가항목마다 축을 따로 두는 그래프. 수치 범위나 분모가 다른 지표를 함께 보일 때 사용"""
        out = []
        for p in c['panels']:
            if not self.show(p):
                continue
            note = f'<span class="{"sg" if p.get("sig") else ""}">{self.t(p["p"])}</span>' if p.get('p') else ''
            desc = f'<p>{self.t(p["def"])}</p>' if p.get('def') else ''
            out.append(f'<section class="mpn"><h6>{self.t(p["title"])}{note}</h6>{desc}{self.plot({"h": 25, **p}, narrow)}</section>')
        return self.chart_wrap(c, f'<div class="mp">{"".join(out)}</div>')

    def chart_wrap(self, c, body):
        h5 = f'<h5 class="{"t2" if c.get("second") else ""}">{E(c["title"])}</h5>'
        leg = ''
        if c.get('legend'):
            leg = '<p class="leg">' + ''.join(f'<span><i class="{k}"></i>{E(v)}</span>' for k, v in c['legend']) + '</p>'
        cap = f'<p class="cap">{self.t(c["cap"])}</p>' if c.get('cap') else ''
        return h5 + leg + body + cap

    def chart(self, c, narrow=False):
        if not c or not self.show(c):
            return ''
        if c['type'] in ('forest', 'bars'):
            return self.chart_wrap(c, self.plot(c, narrow))
        if c['type'] == 'panels':
            return self.panels(c, narrow)
        if c['type'] == 'figure':
            return self.fig(c, 'fig1' + (' tall' if c.get('tall') else '') + (' wide' if c.get('wide') else ''))
        raise ValueError(c['type'])

    def table(self, tb, cls='mt'):
        if not tb:
            return ''
        head = ''.join(f'<th>{self.t(h)}</th>' for h in tb['head'])
        body = []
        for i, r in enumerate(tb['rows']):
            if isinstance(r, dict):
                if not self.show(r):
                    continue
                cells, hi = r['cells'], r.get('hi')
            else:
                cells, hi = r, i == tb.get('hi')
            tds = ''.join(f'<td class="na">미보고</td>' if c in (None, '') else f'<td>{self.t(c)}</td>' for c in cells)
            body.append(f'<tr class="{"hi" if hi else ""}">{tds}</tr>')
        return f'<table class="{cls}"><thead><tr>{head}</tr></thead><tbody>{"".join(body)}</tbody></table>'

    # ---------- 장면 ----------
    def s_brief(self):
        b = self.d['brief']
        tags = ''.join(f'<li>{E(x)}</li>' for x in b['tags'])
        tiles = []
        for m in b['tiles']:
            if not self.show(m):
                continue
            note = m.get('note_internal') if self.internal and m.get('note_internal') else m['note']
            tiles.append(f'<div><b>{E(m["value"])}<small>{E(m.get("unit", ""))}</small></b><span>{E(m["metric"])}</span><em>{self.t(note)}</em></div>')
        img = b['image']
        return ('Brief', LABEL['Brief'], 'sl open',
                f'<div class="ol"><p class="k">{E(self.d["product"])}<span>{self.name}</span></p><h1>{b["headline"]}</h1>'
                f'<ul class="brief-tags" aria-label="주요 기능">{tags}</ul><div class="mts">{"".join(tiles)}</div>'
                f'<p class="ft">{self.t(b["ft"])}</p></div>'
                f'<figure class="oh"><img src="{E(img["src"])}" alt="{E(img["alt"])}"><figcaption>{self.t(img["cap"])}</figcaption></figure>')

    def s_summary(self):
        s = self.d['summary']
        rows = []
        for g in s['groups']:
            grs = [r for r in g['rows'] if self.show(r)]
            if not grs:
                continue
            for i, r in enumerate(grs):
                url = self.refs[r['ref'] - 1]['url']
                name, _, sub = g['name'].partition(' — ')
                group = (f'<th scope="rowgroup" rowspan="{len(grs)}">{E(name)}{f"<small>{E(sub)}</small>" if sub else ""}</th>') if i == 0 else ''
                cls = ' '.join(x for x in ('g' if i == 0 else '', g.get('cls', '')) if x)
                meaning = r['meaning_internal'] if self.internal and r.get('meaning_internal') else r['meaning']
                rows.append(f'<tr class="{cls}">{group}<td><a href="{E(url)}" target="_blank" rel="noopener">{E(r["label"])}</a>{self.ref(r["ref"])}{self.itag(r)}</td>'
                            f'<td>{self.t(r["target"])}</td><td>{E(r["version"])}</td><td class="mx">{self.t(r["result"])}</td><td>{self.t(meaning)}</td></tr>')
        title = s['title_internal'] if self.internal and s.get('title_internal') else s['title']
        xd = ' xd' if len(rows) > 8 else ''
        return ('Evidence Summary', LABEL['Evidence Summary'], 'sl',
                f'<header><p class="q">근거 상세</p><h2>{E(title)}</h2></header>'
                f'<table class="es dense{xd}"><thead><tr><th>구분</th><th>출처</th><th>대상·설계</th><th>버전/근거</th><th>핵심 결과</th><th>해석 메모</th></tr></thead><tbody>{"".join(rows)}</tbody></table>'
                f'<footer>{self.t(s.get("footer", ""))}</footer>')

    def s_how(self):
        h = self.d['how']
        steps = ''.join(f'<li><b>{E(a)}</b><strong>{E(b)}</strong><span>{self.t(E(c))}</span></li>' for a, b, c in h['steps'])
        outs = ''.join(f'<dt>{E(a)}</dt><dd>{self.t(b)}</dd>' for a, b in h['outputs'])
        why = f'<div class="flow-impact"><b>평가 필요성</b> · {self.t(h["why"])}</div>' if h.get('why') else ''
        return ('How it works', LABEL['How it works'], 'sl flow-page',
                f'<header><p class="q eyebrow">작동 원리</p><h2>{E(h["title"])}</h2></header>'
                f'<ol class="flow-sequence" aria-label="제품 작동 흐름">{steps}</ol>'
                f'<div class="flow-detail"><div>{self.fig(h["image"])}</div><div><h3>{E(h.get("h3", "AI 결과 활용 방법"))}</h3>'
                f'<dl class="flow-outputs">{outs}</dl>{why}<div class="flow-impact"><b>임상적 활용</b> · {self.t(h["impact"])}</div></div></div>'
                f'<footer>{self.t(h["footer"])}</footer>')

    def s_paper(self, p, n):
        kind = p.get('kind', 'Paper')
        bib = p['bib']
        spans = ''.join(f'<span>{E(x)}</span>' for x in bib.get('lines', []))
        left = f'<div class="bib"><i>{E(bib["journal"])}</i><b>{E(bib["title"])}</b>{spans}</div>'
        charts = ''.join(self.chart(c) for c in p.get('charts', []))
        tables = ''.join(self.table(tb) for tb in p.get('tables', []) if self.show(tb))
        limit = p['limit_internal'] if self.internal and p.get('limit_internal') else p['limit']
        # 해석 시 유의점은 내부 발표용에만. 외부 발표용은 빼면 오해할 수 있는 한 줄(public_note)만 그래프 아래에 표시
        caveat = f'<section class="l"><h4>해석 시 유의점</h4><p>{self.t(limit)}</p></section>' if self.internal else ''
        pnote = f'<p class="cap">참고: {self.t(p["public_note"])}</p>' if p.get('public_note') and not self.internal else ''
        # 논문의 핵심 (선택): [[제목, 설명], …]. 제목 바로 아래에 번호를 붙여 표시
        keys = ('<ol class="kp" aria-label="논문의 핵심">' + ''.join(f'<li><b>{self.t(a)}</b><span>{self.t(b)}</span></li>' for a, b in p['key']) + '</ol>') if p.get('key') else ''
        title = f'{kind} {n}' if kind == 'Paper' else f'Report {n}'
        key = str(n) if kind == 'Paper' else label(title)
        return (title, key, 'sl paper',
                f'<aside class="dk"><p class="k">{label(title)}<span>{E(p["tag"])}</span></p><p class="num{" ln" if len(p["num"]) + len(p.get("unit", "")) > 7 else ""}">{E(p["num"])}<small>{E(p.get("unit", ""))}</small></p>'
                f'<p class="lab">{p["lab"]}</p><div class="pl">{left}</div></aside>'
                f'<div class="bd"><h2>{self.t(p["h2"])}</h2>{keys}<div class="pp{" kpd" if keys else ""}"><div class="pm">{charts}{pnote}</div>'
                f'<div class="pr">{tables}<section class="m"><h4>임상적 의의</h4><p>{self.t(p["meaning"])}</p></section>{caveat}</div></div>'
                f'<footer>{self.t(p["footer"])}</footer></div>')

    def s_limits(self):
        L = self.d['limitations']
        cols = []
        for c in L['cols']:
            parts = [self.fig(c.get('figure')), self.chart(c.get('chart'), True), self.table(c.get('table'))]
            if c.get('src'):
                parts.append(f'<p class="src">{self.t(c["src"])}</p>')
            if c.get('lk'):
                parts.append(f'<p class="lk"><b>{self.t(c["lk"][0])}</b> {self.t(c["lk"][1])}</p>')
            if c.get('gaps'):
                lis = ''.join(f'<li>{self.t(x)}</li>' for x in c['gaps'])
                parts.append(f'<section class="l"><h4>근거 부족 영역</h4><ul>{lis}</ul></section>')
            cols.append('<div>' + ''.join(parts) + '</div>')
        return ('Limitations', LABEL['Limitations'], 'sl',
                f'<header><p class="q">한계<span class="itag">내부</span></p><h2>{E(L["title"])}</h2></header>'
                f'<div class="lm">{"".join(cols)}</div>')

    def s_review(self):
        R = self.d['review']
        rows = ''.join(f'<tr><td>{E(a)}</td><td>{self.t(b)}</td><td><span class="rvw">검토</span>{self.t(c)}</td></tr>' for a, b, c in R['rows'])
        return ('Limitations 2', LABEL['Limitations 2'], 'sl',
                f'<header><p class="q">검토표<span class="itag">내부</span></p><h2>{E(R["title"])}</h2></header>'
                f'<table class="rv"><thead><tr><th>검토 항목</th><th>논문·자료에서 확인된 사실 및 한계</th><th>내부 검토 의견</th></tr></thead><tbody>{rows}</tbody></table>'
                f'<footer>{self.t(R.get("footer", ""))}</footer>')

    def s_clinical(self):
        C = self.d['clinical']
        sec = lambda cls, h, items: (f'<section class="{cls}"><h3>{h}</h3><dl>' +
                                      ''.join(f'<dt>{E(a)}</dt><dd>{self.t(b)}</dd>' for a, b in items) + '</dl></section>')
        return ('Clinical use', LABEL['Clinical use'], 'sl',
                f'<header><p class="q">임상 활용</p><h2>{E(C["title"])}</h2></header>'
                f'<div class="ci3">{sec("ok", "활용", C["use"])}{sec("wn", "주의", C["caution"])}{sec("", "함께 확인", C["check"])}</div>'
                f'<p class="note">{E(C["note"])}</p><footer>{self.t(C["footer"])}</footer>')

    def s_refs(self):
        lis = ''.join(f'<li>{r["text"]} <a href="{E(r["url"])}" target="_blank" rel="noopener">{E(r.get("link", r["url"]))}</a></li>' for r in self.refs)
        return ('References', LABEL['References'], 'sl refs',
                f'<p class="q">참고문헌</p><ol class="rf">{lis}</ol><p class="cap">{self.t(self.d.get("refs_note", ""))}</p>')

    # ---------- 조립 ----------
    def slides(self):
        out = [self.s_brief(), self.s_summary(), self.s_how()]
        np = nr = 0
        for p in self.d['papers']:
            if not self.show(p):
                continue
            if p.get('kind') == 'Report':
                nr += 1
                out.append(self.s_paper(p, nr))
            else:
                np += 1
                out.append(self.s_paper(p, np))
        if self.internal:
            out.append(self.s_limits())
            if self.d.get('review'):
                out.append(self.s_review())
        out += [self.s_clinical(), self.s_refs()]
        return out

    def render(self):
        d = self.d
        sl = self.slides()
        total = len(sl)
        arts = []
        notes = []
        for i, (t, n, cls, body) in enumerate(sl):
            hid = '' if i == 0 else ' hidden'
            arts.append(f'<article class="{cls}" data-t="{E(label(t))}" data-n="{E(n)}" aria-label="{i + 1} / {total} {E(label(t))}"{hid}>{body}<span class="pg">{i + 1} / {total}</span></article>')
            nk = d.get('notes', {}).get(t, {})
            notes.append((nk.get('internal') if self.internal else None) or nk.get('public', '') if isinstance(nk, dict) else nk)
        title = f'{d["product"]} {self.name}'
        notes_btn = '<button type="button" data-a="notes" aria-pressed="false">발표 스크립트</button>'
        return f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)}</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable.min.css"><link rel="stylesheet" href="evidence-brief.css?v={d["version"]}"></head><body>
<main class="page"><p class="crumb">마이링크 연동 AI / {E(d["product"])}</p><div class="hero"><div><span class="ct">{E(d["category"])}</span><h1>{E(d["product"])}</h1><p class="co">{E(d["vendor"])}</p><p class="lead">{E(d["lead"])}</p></div><img src="{E(d["brief"]["image"]["src"])}" alt="{E(d["brief"]["image"]["alt"])}"></div>
<h2>임상 근거</h2><section class="band"><div><h3>{self.name}</h3><p>논문별 성능 지표와 임상적 의의</p></div><button type="button" id="open">발표 자료 열기</button></section></main>
<dialog id="dk" tabindex="-1" aria-label="{E(title)}"><div class="bar"><b>{E(d["product"])}</b><span class="int">{self.name}</span><span class="sp"></span>{notes_btn}<button type="button" data-a="print">인쇄·PDF</button><button type="button" data-a="close" aria-label="닫기">✕</button></div><div class="vp"><div class="stage">
{chr(10).join(arts)}
</div></div><aside class="nt" hidden><b>발표 스크립트</b><p></p></aside><nav class="ctl"><button type="button" data-a="prev" aria-label="이전 장">←</button><div class="dots"></div><button type="button" data-a="next" aria-label="다음 장">→</button></nav><div class="zoom" hidden><img alt=""><p></p></div></dialog>
<script>const NOTES={json.dumps(notes, ensure_ascii=False)};</script><script src="evidence-brief.js?v={d["version"]}"></script><script src="fit.js?v=20261228"></script><script src="../zoom.js?v=20261221-zoom"></script></body></html>
'''


def main(pid):
    data = json.loads((ROOT / 'brief' / 'data' / f'{pid}.json').read_text(encoding='utf-8'))
    for internal, name in ((False, f'{pid}.html'), (True, f'{pid}-internal.html')):
        (ROOT / 'brief' / name).write_text(Brief(data, internal).render(), encoding='utf-8')
        print('wrote', name)


if __name__ == '__main__':
    for a in sys.argv[1:]:
        main(a)
