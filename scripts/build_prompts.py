"""Render every prompt (strategy x document) into prompts/rendered/ so it can be
pasted into any chat interface or sent through run_experiments.py.

Usage:  python scripts/build_prompts.py
"""
from common import ALL_DOCS, PROMPTS, STRATEGIES, render_prompt

out = PROMPTS / "rendered"
out.mkdir(exist_ok=True)
for key in STRATEGIES:
    for doc in ALL_DOCS:
        (out / f"{key}__{doc}.txt").write_text(render_prompt(key, doc))
print(f"Wrote {len(STRATEGIES) * len(ALL_DOCS)} prompts to {out}")
