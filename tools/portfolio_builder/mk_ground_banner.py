"""Draws the ground lease banner, card and figure. Numbers are from the underwriting model, typed in here.
Run: python -I mk_ground_banner.py <assets dir>"""
import sys
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt, numpy as np
plt.rcParams["font.family"] = ["Inter", "DejaVu Sans"]
BG, ORANGE, GREY, INK, MUTE = "#0b0b0c", "#f26a1b", "#8a8892", "#ffffff", "#a8a8ae"
OUT = sys.argv[1]
IRR = [("Bear", -5.5), ("Base", 14.9), ("Bull", 23.3)]


def bars(ax, data, fs, hi, lo, top):
    ax.axis("off"); ax.set_facecolor(BG)
    for i, (n, v) in enumerate(data):
        ax.bar(i, v, .62, color=ORANGE if i == hi else GREY)
        ax.text(i, v + (.6 if v > 0 else -.6), f"{v:.1f}%", ha="center", va="bottom" if v > 0 else "top", color=INK, fontsize=26 * fs, fontweight="bold")
        ax.text(i, lo + .3, n, ha="center", va="bottom", color=MUTE, fontsize=23 * fs)
    ax.axhline(0, color=MUTE, lw=1); ax.set_ylim(lo, top); ax.set_xlim(-.6, len(data) - .4)


for name, size, fs in (("banners", (24, 10.3), 1.0), ("thumbs", (16, 9), .8)):
    fig = plt.figure(figsize=size, dpi=100, facecolor=BG)
    bars(fig.add_axes([.05, .06, .42, .74]), IRR, fs, 1, -12, 28)
    bars(fig.add_axes([.54, .06, .41, .74]), [("Yield on cost", 8.7), ("Market cap rate", 5.5)], fs, 0, -1.4, 10.4)
    fig.text(.05, .88, "Levered return by case", color=INK, fontsize=30 * fs, fontweight="bold", va="center")
    fig.text(.54, .88, "What it costs against what it is worth", color=INK, fontsize=30 * fs, fontweight="bold", va="center")
    fig.savefig(f"{OUT}/{name}/ground.jpg", dpi=100, facecolor=BG, pil_kwargs={"quality": 88}); plt.close(fig)

fig = plt.figure(figsize=(16.95, 7.8), dpi=100, facecolor=BG); ax = fig.add_axes([.30, .06, .62, .88]); ax.axis("off")
D = [("Base case", 14.9), ("Interest rate up 1 point", 14.2), ("Exit cap rate up half a point", 13.9), ("Pay $200,000 more for the land", 13.2), ("Site work costs 50 percent more", 11.6), ("Rents 20 percent lower", 9.6), ("Bear case, all of it at once", -5.5)]
for i, (n, v) in enumerate(D):
    ax.barh(i, v, .62, color=ORANGE if i == 0 else GREY); ax.text(-6.3 if v < 0 else -.4, i, n, ha="right", va="center", color=MUTE, fontsize=21)
    ax.text(max(v, 0) + .3, i, f"{v:.1f}%", va="center", color=INK, fontsize=21, fontweight="bold")
ax.axvline(10, color=INK, lw=1.2, ls=(0, (4, 4))); ax.text(10.1, -.62, "10% hurdle", color=INK, fontsize=18, va="center")
ax.set_ylim(6.6, -.9); ax.set_xlim(-6, 17)
fig.savefig(f"{OUT}/figures/ground_shocks.png", dpi=100, facecolor=BG); plt.close(fig)
