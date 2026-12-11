"""Score every prompting strategy against the choosealicense.com gold labels.

Usage:  python scripts/evaluate.py
Writes: results/metrics.csv, results/per_document.csv, results/errors.csv,
        results/evidence_check.csv, results/summary.json
"""
import csv
import json

from common import (ALL_DOCS, COUNTERFACTUAL_DOCS, OUTPUTS, RESULTS, STANDARD_DOCS,
                    STRATEGIES, label_set, load_doc, load_gold, normalise,
                    render_prompt, split_sections)


def parse_strategy(key: str, raw: dict):
    """Return {doc: label_set}, {doc: parsed_json_or_None}, {doc: valid_json_bool}."""
    labels, parsed, valid = {}, {}, {}
    if key == "P1":  # free text: scored through the manual mapping
        mapping = json.loads((OUTPUTS / "P1_manual_mapping.json").read_text())
        for d in ALL_DOCS:
            labels[d] = label_set(mapping[d])
            valid[d] = False
        return labels, parsed, valid
    for d in ALL_DOCS:
        try:
            obj = json.loads(raw[d])  # strict: no code fences, no extra text
            valid[d] = True
        except (json.JSONDecodeError, KeyError):
            obj, valid[d] = None, False
        parsed[d] = obj
        if obj is None:
            labels[d] = set()
        elif key == "P4":
            labels[d] = {(x["category"], x["tag"]) for x in obj["labels"]}
        else:
            labels[d] = label_set(obj)
    return labels, parsed, valid


def prf(tp, fp, fn):
    p = tp / (tp + fp) if tp + fp else 0.0
    r = tp / (tp + fn) if tp + fn else 0.0
    f = 2 * p * r / (p + r) if p + r else 0.0
    return p, r, f


def main():
    RESULTS.mkdir(exist_ok=True)
    gold = {d: label_set(g) for d, g in load_gold().items()}
    metrics, per_doc, errors, evidence = [], [], [], []
    summary = {}

    for key, name in STRATEGIES.items():
        raw = split_sections((OUTPUTS / f"{name}.txt").read_text())
        labels, parsed, valid = parse_strategy(key, raw)

        tp = fp = fn = exact = 0
        for d in ALL_DOCS:
            g, p = gold[d], labels[d]
            d_tp, d_fp, d_fn = len(g & p), len(p - g), len(g - p)
            per_doc.append({"strategy": key, "document": d, "tp": d_tp, "fp": d_fp,
                            "fn": d_fn, "f1": round(prf(d_tp, d_fp, d_fn)[2], 3),
                            "exact_match": int(g == p)})
            for c, t in sorted(p - g):
                errors.append({"strategy": key, "document": d, "type": "false positive", "label": f"{c}/{t}"})
            for c, t in sorted(g - p):
                errors.append({"strategy": key, "document": d, "type": "false negative", "label": f"{c}/{t}"})
            if d in STANDARD_DOCS:
                tp, fp, fn, exact = tp + d_tp, fp + d_fp, fn + d_fn, exact + int(g == p)

        P, R, F = prf(tp, fp, fn)
        cf_caught = {
            "mit-modified": ("permissions", "commercial-use") not in labels["mit-modified"],
            "zlib-modified": {("conditions", "disclose-source"), ("conditions", "same-license")} <= labels["zlib-modified"],
        }
        prompt_words = sum(len(render_prompt(key, d).split()) for d in STANDARD_DOCS) / len(STANDARD_DOCS)
        output_words = sum(len(raw[d].split()) for d in STANDARD_DOCS) / len(STANDARD_DOCS)

        row = {"strategy": key, "precision": round(P, 3), "recall": round(R, 3), "f1": round(F, 3),
               "tp": tp, "fp": fp, "fn": fn,
               "exact_match_docs": f"{exact}/{len(STANDARD_DOCS)}",
               "valid_json": f"{sum(valid[d] for d in ALL_DOCS)}/{len(ALL_DOCS)}",
               "counterfactual_caught": f"{sum(cf_caught.values())}/{len(COUNTERFACTUAL_DOCS)}",
               "avg_prompt_words": round(prompt_words), "avg_output_words": round(output_words)}

        if key == "P4":
            ok = total = 0
            for d in ALL_DOCS:
                doc_norm = normalise(load_doc(d))
                for item in parsed[d]["labels"]:
                    found = normalise(item["evidence"]) in doc_norm
                    ok, total = ok + found, total + 1
                    evidence.append({"document": d, "tag": f'{item["category"]}/{item["tag"]}',
                                     "verbatim_in_document": int(found), "evidence": item["evidence"]})
            row["evidence_verbatim"] = f"{ok}/{total}"
            review = json.loads((OUTPUTS / "P4_evidence_manual_review.json").read_text())
            indirect = {tuple(x) for x in review["indirect"]}
            for e in evidence:
                e["support"] = "indirect" if (e["document"], e["tag"]) in indirect else "direct"
            row["evidence_direct"] = f"{sum(e['support'] == 'direct' for e in evidence)}/{total}"
            summary["P4_removed_after_check"] = {d: parsed[d]["removed_after_check"] for d in ALL_DOCS
                                                 if parsed[d]["removed_after_check"]}
        metrics.append(row)
        summary[key] = row

    def write(name, rows):
        with open(RESULTS / name, "w", newline="") as f:
            fields = list(dict.fromkeys(k for r in rows for k in r))
            w = csv.DictWriter(f, fieldnames=fields)
            w.writeheader()
            w.writerows(rows)

    write("metrics.csv", metrics)
    write("per_document.csv", per_doc)
    write("errors.csv", errors)
    write("evidence_check.csv", evidence)
    (RESULTS / "summary.json").write_text(json.dumps(summary, indent=2))

    for r in metrics:
        print(r)
    print("\nErrors:")
    for e in errors:
        print(e)


if __name__ == "__main__":
    main()
