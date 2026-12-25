#!/usr/bin/env python3
"""Makes assets/fonts/bedrock.woff2, the blocky stone letters. Needs: pip install fonttools brotli
Each letter is a 5 by 7 picture. Corners get knocked off and edges wobble, so no letter is perfect."""
import os, random
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ART = {
'A': '.###. ##.## ##.## ##### ##.## ##.## ##.##', 'B': '####. ##.## ##.## ####. ##.## ##.## ####.', 'C': '##### ##.## ##... ##... ##... ##.## #####',
'D': '####. ##.## ##.## ##.## ##.## ##.## ####.', 'E': '##### ##... ##... ####. ##... ##... #####', 'F': '##### ##... ##... ####. ##... ##... ##...',
'G': '##### ##... ##... ##.## ##.## ##.## #####', 'H': '##.## ##.## ##.## ##### ##.## ##.## ##.##', 'I': '## ## ## ## ## ## ##',
'J': '...## ...## ...## ...## ##.## ##.## #####', 'K': '##.## ##.## ##.## ####. ##.## ##.## ##.##', 'L': '##... ##... ##... ##... ##... ##... #####',
'M': '####### ##.#.## ##.#.## ##.#.## ##.#.## ##...## ##...##', 'N': '##..## ###.## ###### ###### ##.### ##..## ##..##', 'O': '.###. ##### ##.## ##.## ##.## ##### .###.',
'P': '##### ##.## ##.## ##### ##... ##... ##...', 'Q': '#####. ##.##. ##.##. ##.##. ##.##. ##.##. ######', 'R': '####. ##.## ##.## ####. ##.## ##.## ##.##',
'S': '##### ##... ##... ##### ...## ...## #####', 'T': '###### ..##.. ..##.. ..##.. ..##.. ..##.. ..##..', 'U': '##.## ##.## ##.## ##.## ##.## ##.## #####',
'V': '##.## ##.## ##.## ##.## ##.## .###. .###.', 'W': '##...## ##...## ##.#.## ##.#.## ##.#.## ##.#.## #######', 'X': '##.## ##.## .###. .###. .###. ##.## ##.##',
'Y': '##..## ##..## ##..## ###### ..##.. ..##.. ..##..', 'Z': '##### ...## ..### .###. ###.. ##... #####',
'0': '##### ##.## ##.## ##.## ##.## ##.## #####', '1': '###. ###. .##. .##. .##. .##. ####', '2': '##### ...## ...## ##### ##... ##... #####', '3': '##### ...## ...## .#### ...## ...## #####',
'4': '##.## ##.## ##.## ##### ...## ...## ...##', '5': '##### ##... ##... ##### ...## ...## #####', '6': '##### ##... ##... ##### ##.## ##.## #####', '7': '##### ...## ...## ...## ...## ...## ...##',
'8': '##### ##.## ##.## ##### ##.## ##.## #####', '9': '##### ##.## ##.## ##### ...## ...## #####',
'.': '.. .. .. .. .. .. ##', ',': '.. .. .. .. .. ## .#', '!': '## ## ## ## ## .. ##', '?': '##### ##.## ...## .#### .##.. ..... .##..', "'": '## .# .. .. .. .. ..', '"': '##.## .#..# ..... ..... ..... ..... .....',
':': '.. .. ## .. .. ## ..', '-': '... ... ... ### ... ... ...', '/': '...## ...## ..### .###. ###.. ##... ##...', '&': '####. ##.#. ##.#. ##### ##.## ##.## #####',
'(': '.## ##. ##. ##. ##. ##. .##', ')': '##. .## .## .## .## .## ##.', '+': '..... .##.. .##.. ##### .##.. .##.. .....',
}
CELL, TALL, GAP = 100, 100, 62
rnd = random.Random(7)

def outline(rows):
    on = {(x, 6 - y) for y, row in enumerate(rows) for x, c in enumerate(row) if c == '#'}
    edges = {}      # walk round the edge with the stone on the right
    for x, y in on:
        for a, b, near in (((x, y), (x, y + 1), (x - 1, y)), ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x + 1, y + 1), (x + 1, y), (x + 1, y)), ((x + 1, y), (x, y), (x, y - 1))):
            if near not in on: edges.setdefault(a, []).append(b)
    loops = []
    while edges:
        start = next(iter(edges)); path = [start]; at = edges[start].pop(); last = start
        if not edges[start]: del edges[start]
        while at != start:
            path.append(at); d = (at[0] - last[0], at[1] - last[1]); opts = edges[at]
            opts.sort(key=lambda b: -((b[0] - at[0]) * d[1] - (b[1] - at[1]) * d[0])); b = opts.pop(0)
            if not opts: del edges[at]
            last, at = at, b
        loops.append([p for i, p in enumerate(path) if (path[i - 1][0] - p[0]) * (p[1] - path[(i + 1) % len(path)][1]) != (path[i - 1][1] - p[1]) * (p[0] - path[(i + 1) % len(path)][0])])
    return loops

def wide_at(x, cols):      # holes are wider than one square, so small letters stay easy to read
    return x * CELL + (55 if cols == 5 and x > 2 else 0) + (30 * ((x > 2) + (x > 4)) if cols == 7 else 0)

def chip(loop, cols):
    pts = [(wide_at(x, cols) + rnd.randint(-7, 7), y * TALL + rnd.randint(-6, 6)) for x, y in loop]; out = []
    for i, p in enumerate(pts):
        a, b = pts[i - 1], pts[(i + 1) % len(pts)]
        la, lb = max(1, abs(a[0] - p[0]) + abs(a[1] - p[1])), max(1, abs(b[0] - p[0]) + abs(b[1] - p[1]))
        outer = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) < 0
        k = rnd.choice([10, 16, 24, 40]) if outer else rnd.choice([0, 8, 14]); j = k * rnd.uniform(0.5, 1.5)
        if k: out += [(p[0] + (a[0] - p[0]) * min(.45, k / la), p[1] + (a[1] - p[1]) * min(.45, k / la)), (p[0] + (b[0] - p[0]) * min(.45, j / lb), p[1] + (b[1] - p[1]) * min(.45, j / lb))]
        else: out.append(p)
        if lb > 330 and rnd.random() < .5:      # a bite out of a long edge
            t = rnd.uniform(.35, .6); dx, dy = (b[0] - p[0]) / lb, (b[1] - p[1]) / lb; deep = rnd.randint(12, 24)
            for s, d in ((-22, 0), (rnd.randint(-6, 8), deep), (26, 0)): out.append((p[0] + dx * (lb * t + s) + dy * d, p[1] + dy * (lb * t + s) - dx * d))
    return [(round(x), round(y)) for x, y in out]

glyphs, widths, cmap = {}, {}, {}
def add(name, loops, wide):
    pen = TTGlyphPen(None)
    for loop in loops:
        pen.moveTo(loop[0]); [pen.lineTo(p) for p in loop[1:]]; pen.closePath()
    glyphs[name] = pen.glyph(); widths[name] = (wide, 0)
add('.notdef', [], 400); add('space', [], 260); cmap[32] = cmap[160] = 'space'
for ch, art in ART.items():
    rows = art.split(); cols = len(rows[0]); wide = wide_at(cols, cols) + GAP
    for case in ({ch, ch.lower()}):
        name = f'u{ord(case):04X}'; add(name, [[(x + GAP // 2, y) for x, y in chip(l, cols)] for l in outline(rows)], wide); cmap[ord(case)] = name
cmap[0x2019] = cmap[39]; cmap[0x2018] = cmap[39]
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (w, getattr(glyphs[n], 'xMin', 0) or 0) for n, (w, _) in widths.items()})
fb.setupHorizontalHeader(ascent=800, descent=-140); fb.setupNameTable({'familyName': 'Bedrock', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=800, sTypoDescender=-140, usWinAscent=800, usWinDescent=140, sCapHeight=700); fb.setupPost(); fb.font.flavor = 'woff2'
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'fonts', 'bedrock.woff2'); fb.save(out); print(os.path.getsize(out), 'bytes')
