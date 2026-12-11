"""Figure 1 for the report: label errors and answer length per prompting strategy."""
import csv
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from common import RESULTS

TEXT, TEXT2, GRID = "#191919", "#666666", "#e6e6e6"
FN_COLOR, FP_COLOR, NEUTRAL = "#257de0", "#f47230", "#8c8c8c"
NAMES = {"P1": "P1 Naive", "P2": "P2 Zero-shot JSON", "P3": "P3 Few-shot", "P4": "P4 Grounded CoT"}

rows = list(csv.DictReader(open(RESULTS / "metrics.csv")))
labels = [NAMES[r["strategy"]] for r in rows][::-1]
fn = [int(r["fn"]) for r in rows][::-1]
fp = [int(r["fp"]) for r in rows][::-1]
words = [int(r["avg_output_words"]) for r in rows][::-1]

plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 8.5, "text.color": TEXT,
                     "axes.labelcolor": TEXT2, "xtick.color": TEXT2, "ytick.color": TEXT})
fig, (a, b) = plt.subplots(1, 2, figsize=(6.6, 1.95), dpi=220, sharey=True, gridspec_kw={"wspace": 0.12})

y = range(len(labels))
a.barh(y, fn, color=FN_COLOR, height=0.55, label="Missed labels (FN)", edgecolor="white", linewidth=1)
a.barh(y, fp, left=fn, color=FP_COLOR, height=0.55, label="Wrong labels (FP)", edgecolor="white", linewidth=1)
for i, (n, p) in enumerate(zip(fn, fp)):
    a.text(n + p + 0.25, i, f"{n + p}", va="center", color=TEXT, fontsize=8.5)
a.set_yticks(list(y), labels)
a.set_xlim(0, 11)
a.set_xticks([0, 3, 6, 9])
a.set_xlabel("Label errors (8 licenses, 67 gold labels)")
a.legend(loc="lower right", frameon=False, fontsize=7.5, handlelength=1, borderaxespad=0.2)

b.barh(y, words, color=NEUTRAL, height=0.55)
for i, w in enumerate(words):
    b.text(w + 5, i, f"{w}", va="center", color=TEXT, fontsize=8.5)
b.tick_params(axis="y", labelleft=False)
b.set_xlim(0, 260)
b.set_xlabel("Average answer length (words)")

for ax in (a, b):
    ax.spines[["top", "right"]].set_visible(False)
    ax.spines[["left", "bottom"]].set_color("#bdbdbd")
    ax.tick_params(length=0)
    ax.grid(axis="x", color=GRID, linewidth=0.6)
    ax.set_axisbelow(True)

fig.savefig(RESULTS / "figure1_errors_and_length.png", bbox_inches="tight", facecolor="white")
print("saved")
