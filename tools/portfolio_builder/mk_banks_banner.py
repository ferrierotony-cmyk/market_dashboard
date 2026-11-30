"""Draws the Regional Bank Credit Monitor banner and card. CET1 ratios as each bank reported them, Q3 2025 and Q3 2026.
Run: python -I mk_banks_banner.py <assets dir>"""
import sys
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt, numpy as np

BG, ORANGE, GREY, INK, MUTE = "#0b0b0c", "#f26a1b", "#8a8892", "#ffffff", "#a8a8ae"
BANKS = ["USB", "KEY", "TFC", "FITB", "PNC"]
Q3_25 = [10.9, 11.83, 11.0, 10.57, 10.7]
Q3_26 = [10.8, 11.08, 10.7, 10.03, 9.8]
x = np.arange(len(BANKS))
for name, size, fs in (("banners", (24, 10.3), 1.0), ("thumbs", (16, 9), .8)):
    fig = plt.figure(figsize=size, dpi=100, facecolor=BG)
    ax = fig.add_axes([.05, .14, .9, .64]); ax.set_facecolor(BG); ax.axis("off")
    w = .36
    ax.bar(x - w / 2, [v - 8 for v in Q3_25], w, bottom=8, color=GREY)
    drop = [a - b for a, b in zip(Q3_25, Q3_26)]
    ax.bar(x + w / 2, [v - 8 for v in Q3_26], w, bottom=8, color=[ORANGE if d == max(drop) else INK for d in drop])
    for i in range(len(BANKS)):
        ax.text(x[i] - w / 2, 8.12, "%.1f" % Q3_25[i], ha="center", va="bottom", color=BG, fontsize=22 * fs, fontweight="bold")
        ax.text(x[i] + w / 2, 8.12, "%.1f" % Q3_26[i], ha="center", va="bottom", color=BG, fontsize=22 * fs, fontweight="bold")
        ax.text(x[i], 7.88, BANKS[i], ha="center", va="top", color=MUTE, fontsize=26 * fs)
    ax.set_ylim(7.3, 12.2); ax.set_xlim(-.6, len(BANKS) - .4)
    fig.text(.05, .88, "CET1 ratio, Q3 2025 vs Q3 2026", color=INK, fontsize=32 * fs, fontweight="bold", va="center")
    fig.text(.95, .88, "Q3 2025 in grey, Q3 2026 in white, biggest drop in orange", color=MUTE, fontsize=24 * fs, va="center", ha="right")
    fig.savefig("%s/%s/banks.jpg" % (sys.argv[1], name), dpi=100, facecolor=BG, pil_kwargs={"quality": 88}); plt.close(fig)
