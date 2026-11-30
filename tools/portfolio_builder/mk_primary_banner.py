"""Draws the Primary Market Monitor banner and card. The numbers are my own daily tallies from the log, typed in here.
Run: python -I mk_primary_banner.py <assets dir>"""
import sys
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt, numpy as np

BG, ORANGE, GREY, INK, MUTE = "#0b0b0c", "#f26a1b", "#8a8892", "#ffffff", "#a8a8ae"
DAYS = ["Mon 16", "Tue 17", "Wed 18", "Thu 19"]
VOL = [12.351, 15.18, 6.051, 12.20]      # US investment grade priced, $ billions
TIGHT = [27.0, 30.8, 26.4, 29.8]       # average tightening from first talk to pricing, basis points
x = np.arange(4)
for name, size, fs in (("banners", (24, 10.3), 1.0), ("thumbs", (16, 9), .8)):
    fig = plt.figure(figsize=size, dpi=100, facecolor=BG)
    for k, (vals, title, unit, fmt) in enumerate(((VOL, "US investment grade priced", "$ billions", "%.1f"), (TIGHT, "Talk to pricing", "bps tighter", "%.1f"))):
        ax = fig.add_axes([.05 + k * .49, .14, .42, .66]); ax.set_facecolor(BG); ax.axis("off")
        top = max(vals)
        ax.bar(x, vals, .62, color=[ORANGE if v == top else GREY for v in vals])
        for i, v in enumerate(vals):
            ax.text(i, top * .035, fmt % v, ha="center", va="bottom", color=BG, fontsize=26 * fs, fontweight="bold")
            ax.text(i, -top * .04, DAYS[i], ha="center", va="top", color=MUTE, fontsize=24 * fs)
        ax.set_ylim(-top * .12, top * 1.05); ax.set_xlim(-.6, 3.6)
        fig.text(.05 + k * .49, .88, title, color=INK, fontsize=30 * fs, fontweight="bold", va="center")
        fig.text(.47 + k * .49, .88, unit, color=MUTE, fontsize=26 * fs, va="center", ha="right")
    fig.savefig("%s/%s/primary.jpg" % (sys.argv[1], name), dpi=100, facecolor=BG, pil_kwargs={"quality": 88}); plt.close(fig)
