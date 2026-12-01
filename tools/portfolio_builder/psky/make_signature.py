"""Builds signature.svg, the handwritten sign off at the bottom of the home page.

The lettering is EMS Allure, a single stroke font by Sheldon B. Michaels derived from Allura by Rob Leuschke,
under the SIL Open Font License. It ships in the hersheytext npm package as svg_fonts/EMSAllure.svg.

Each letter is a line, not an outline, so the page can draw it like a pen. Letters that meet are joined into one
stroke, corners are kept and the rest is smoothed, and crossbars and dots come after their word.

Run: python make_signature.py <EMSAllure.svg> [text]"""
import math, re, sys, xml.etree.ElementTree as ET
from pathlib import Path

NS = "{http://www.w3.org/2000/svg}"
SCALE = 0.06        # font units to view box units
JOIN = 4.0          # font units: an end this close to the next start is one stroke
CORNER = 75         # degrees: a sharper turn than this stays a corner
PAD = 4


def glyphs(path):
    font = ET.parse(path).getroot().find(".//" + NS + "font")
    adv = float(font.get("horiz-adv-x"))
    out = {}
    for g in font.findall(NS + "glyph"):
        u = g.get("unicode")
        if not u: continue
        subs = []
        for part in re.split(r"(?=M)", g.get("d", "")):
            nums = [float(v) for v in re.findall(r"-?[\d.]+", part)]
            if re.search(r"[^ML\d.\s-]", part): subs = None; break  # a few symbols use curves; no name needs them
            if len(nums) >= 4: subs.append(list(zip(nums[::2], nums[1::2])))
        if subs is not None: out[u] = (float(g.get("horiz-adv-x", adv)), subs)
    return out


def strokes(text, g):
    """Joined strokes, word by word: the continuous line first, then what a writer adds after."""
    words, x = [], 0.0
    for w in text.split(" "):
        main, after = [], []
        for ch in w:
            a, subs = g[ch]
            for i, s in enumerate(subs):
                pts = [(px + x, py) for px, py in s]
                if main and math.dist(main[-1][-1], pts[0]) <= JOIN: main[-1] += pts[1:]
                elif i == 0 or not main: main.append(pts)
                else: after.append(pts)
            x += a
        words.append(main + after)
        x += g[" "][0]
    return [s for w in words for s in w]


def turn(a, b, c):
    v1, v2 = (b[0] - a[0], b[1] - a[1]), (c[0] - b[0], c[1] - b[1])
    n = math.hypot(*v1) * math.hypot(*v2)
    return 0 if n == 0 else math.degrees(math.acos(max(-1, min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / n))))


def smooth(pts):
    """Catmull-Rom through the points, broken at sharp corners so a pen turn stays a turn."""
    runs, cur = [], [pts[0]]
    for i in range(1, len(pts)):
        cur.append(pts[i])
        if i < len(pts) - 1 and turn(pts[i - 1], pts[i], pts[i + 1]) > CORNER: runs.append(cur); cur = [pts[i]]
    runs.append(cur)
    f = lambda p: "%.1f %.1f" % p
    d = "M" + f(pts[0])
    for r in runs:
        for i in range(len(r) - 1):
            p0, p1, p2 = r[max(i - 1, 0)], r[i], r[i + 1]
            p3 = r[min(i + 2, len(r) - 1)]
            c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
            c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
            d += "C" + f(c1) + " " + f(c2) + " " + f(p2)
    return d


def main(font, text="Anthony Ferriero"):
    ss = [[(x * SCALE, -y * SCALE) for x, y in s] for s in strokes(text, glyphs(font))]
    xs = [p[0] for s in ss for p in s]; ys = [p[1] for s in ss for p in s]
    x0, y0 = min(xs) - PAD, min(ys) - PAD
    ss = [[(x - x0, y - y0) for x, y in s] for s in ss]
    w, h = max(xs) - min(xs) + 2 * PAD, max(ys) - min(ys) + 2 * PAD
    paths = "".join('<path pathLength="1" d="%s"/>' % smooth(s) for s in ss)
    return ('<svg class="sig" viewBox="0 0 %.0f %.0f" role="img" aria-label="Signed, Anthony Ferriero" fill="none" stroke="currentColor"'
            ' stroke-linecap="round" stroke-linejoin="round">%s</svg>' % (math.ceil(w), math.ceil(h), paths))


if __name__ == "__main__":
    svg = main(sys.argv[1], *(sys.argv[2:3]))
    Path(__file__).with_name("signature.svg").write_text(svg + "\n", encoding="utf-8")
    print(svg[:160], len(svg), "bytes", svg.count("<path"), "strokes")
