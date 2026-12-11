"""Shared paths and helpers for the LicenseLens project."""
from pathlib import Path
import json
import os
import re

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PROMPTS = ROOT / "prompts"
OUTPUTS = ROOT / os.environ.get("OUTPUTS_DIR", "outputs")
RESULTS = ROOT / "results"

STANDARD_DOCS = ["mit", "bsd-3-clause", "apache-2.0", "mpl-2.0",
                 "gpl-3.0", "unlicense", "bsl-1.0", "zlib"]
COUNTERFACTUAL_DOCS = ["mit-modified", "zlib-modified"]
ALL_DOCS = STANDARD_DOCS + COUNTERFACTUAL_DOCS
FEW_SHOT_EXAMPLE = "isc"  # used only inside P3/P4 prompts, never scored

STRATEGIES = {
    "P1": "P1_naive",
    "P2": "P2_zero_shot_structured",
    "P3": "P3_few_shot",
    "P4": "P4_grounded_cot",
}
CATEGORIES = ["permissions", "conditions", "limitations"]


def doc_path(doc_id: str) -> Path:
    sub = "counterfactual" if doc_id in COUNTERFACTUAL_DOCS else "licenses"
    return DATA / sub / f"{doc_id}.txt"


def load_doc(doc_id: str) -> str:
    return doc_path(doc_id).read_text()


def load_gold() -> dict:
    return json.loads((DATA / "gold_labels.json").read_text())


def label_set(d: dict) -> set:
    """{'permissions': [...], ...} -> {('permissions', tag), ...}"""
    return {(c, t) for c in CATEGORIES for t in (d.get(c) or [])}


def render_prompt(strategy: str, doc_id: str) -> str:
    template = (PROMPTS / f"{STRATEGIES[strategy]}.txt").read_text()
    return (template
            .replace("{TAXONOMY}", (PROMPTS / "taxonomy.txt").read_text().strip())
            .replace("{EXAMPLE_DOCUMENT}", load_doc(FEW_SHOT_EXAMPLE).strip())
            .replace("{DOCUMENT}", load_doc(doc_id).strip()))


def split_sections(text: str) -> dict:
    """Output files hold one raw model answer per document under '### <doc-id>' headers."""
    sections, current = {}, None
    for line in text.splitlines():
        m = re.match(r"^### ([a-z0-9.\-]+)\s*$", line)
        if m:
            current = m.group(1)
            sections[current] = []
        elif current:
            sections[current].append(line)
    return {k: "\n".join(v).strip() for k, v in sections.items()}


def normalise(text: str) -> str:
    """Whitespace-insensitive form used to check that evidence quotes are verbatim.
    Also strips the '*' box borders that MPL-2.0 draws around Sections 6 and 7."""
    lines = [re.sub(r"^\s*\*?\s?|\s?\*?\s*$", "", ln) for ln in text.splitlines()]
    return re.sub(r"\s+", " ", " ".join(lines)).strip()
