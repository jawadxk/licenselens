# LicenseLens – SEN4029 Term Project

Prompt engineering for extracting the permissions, conditions and limitations of
open-source software licenses with an LLM, evaluated against the choosealicense.com
gold labels.

**Course:** SEN4029 Mastering Prompt Engineering for Generative AI, Bahçeşehir University (Fall 2026)
**Report:** [report/SEN4029_Project_Report_LicenseLens.pdf](report/SEN4029_Project_Report_LicenseLens.pdf)

## Team

| Member | Student ID | Main responsibilities |
|---|---|---|
| Jawad Alatassi | 2267731 | Project design, evaluation pipeline, GitHub repository, final report editing |
| Lamine Wassim Bennouar | 2280084 | Data collection and gold labels, counterfactual documents, scoring, results tables and chart |
| Amani Atmani | 2285297 | Prompt design (P1–P4), manual P1 mapping and P4 evidence review, literature review and references |

## Folder structure

```
data/
  licenses/            8 test licenses + isc.txt (few-shot example only)
  counterfactual/      mit-modified.txt, zlib-modified.txt (robustness test)
  gold_labels.json     ground truth from choosealicense.com metadata (never shown to the model)
  label_definitions.yml  original tag definitions from choosealicense.com
prompts/
  taxonomy.txt         the 17 tags with one-line definitions
  P1_naive.txt  P2_zero_shot_structured.txt  P3_few_shot.txt  P4_grounded_cot.txt
  rendered/            all 40 filled-in prompts (strategy__document.txt)
outputs/
  P1..P4 *.txt         raw model answers, one section per document
  P1_manual_mapping.json        rubric + hand mapping of P1 free text to tags
  P4_evidence_manual_review.json  which P4 quotes support their tag only indirectly
results/
  metrics.csv  per_document.csv  errors.csv  evidence_check.csv  summary.json
  figure1_errors_and_length.png
scripts/
  common.py  build_prompts.py  run_experiments.py  evaluate.py  make_chart.py
report/
  build_report.js      generates the report .docx (then converted to PDF)
```

## Reproduce the numbers

```bash
pip install matplotlib
python scripts/build_prompts.py   # renders prompts/rendered/
python scripts/evaluate.py        # writes results/*.csv and summary.json
python scripts/make_chart.py      # writes results/figure1_errors_and_length.png
```

## Re-run the experiment with a model of your choice

```bash
pip install anthropic openai
ANTHROPIC_API_KEY=... python scripts/run_experiments.py --provider anthropic --model claude-opus-5-5
# or any OpenAI-compatible endpoint, e.g. a local model through Ollama:
python scripts/run_experiments.py --provider openai --base-url http://localhost:11434/v1 --model qwen2.5:7b
OUTPUTS_DIR=outputs_rerun python scripts/evaluate.py
```

P1 answers are free text, so copy `outputs/P1_manual_mapping.json` (and
`P4_evidence_manual_review.json`) into the new outputs folder and update them by hand
for the new answers before scoring. You can also paste the files in `prompts/rendered/`
into any chat interface and save the answers in the same `### <document>` format.

## Data source

License texts and metadata: https://github.com/github/choosealicense.com
(commit 123b52f, 4 December 2026).
