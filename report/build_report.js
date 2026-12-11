// Builds SEN4029_Project_Report_LicenseLens.docx (A4, Times New Roman 12 pt, 1.5 line spacing).
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  AlignmentType, WidthType, ShadingType, BorderStyle, LevelFormat, HeadingLevel,
  Footer, PageNumber, TabStopType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..");
const FONT = "Times New Roman";
const MONO = "Courier New";
const LINE = 360;            // 1.5 line spacing
const CONTENT_W = 9026;      // A4 width 11906 - 2 x 1440 margins

// --- inline markup: **bold**, *italic*, `code` ---------------------------------
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else if (t.startsWith("`")) out.push(new TextRun({ text: t.slice(1, -1), font: MONO, size: 21, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

const P = (text, opts = {}) => new Paragraph({
  children: runs(text), alignment: AlignmentType.JUSTIFIED,
  spacing: { line: LINE, after: 100 }, ...opts,
});
const H = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] });
const NUM = (text, ref = "steps") => new Paragraph({
  children: runs(text), numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED,
  spacing: { line: LINE, after: 40 },
});
const CAPTION = (text) => new Paragraph({
  children: runs(text, { size: 20, italics: true }), alignment: AlignmentType.CENTER,
  spacing: { before: 60, after: 160, line: 276 },
});

// --- tables ---------------------------------------------------------------------
const border = { style: BorderStyle.SINGLE, size: 4, color: "999999" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(widths, rows, { header = true, boldLast = false } = {}) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({
      tableHeader: header && i === 0,
      children: r.map((cell, j) => new TableCell({
        width: { size: widths[j], type: WidthType.DXA },
        borders,
        shading: header && i === 0 ? { type: ShadingType.CLEAR, fill: "E8E8E8", color: "auto" } : undefined,
        margins: { top: 40, bottom: 40, left: 90, right: 90 },
        children: [new Paragraph({
          alignment: j === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
          spacing: { line: 240 },
          children: [new TextRun({ text: String(cell), size: 21,
            bold: (header && i === 0) || (boldLast && i === rows.length - 1) })],
        })],
      })),
    })),
  });
}

function codeBox(lines) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders,
      shading: { type: ShadingType.CLEAR, fill: "F4F4F4", color: "auto" },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: lines.map((l) => new Paragraph({
        spacing: { line: 240, after: 20 },
        children: [new TextRun({ text: l, font: MONO, size: 18 })],
      })),
    })] })],
  });
}

// --- data -----------------------------------------------------------------------
const metrics = fs.readFileSync(path.join(ROOT, "results/metrics.csv"), "utf8").trim().split("\n")
  .map((l) => l.split(","));
const hdr = metrics[0];
const M = Object.fromEntries(metrics.slice(1).map((r) => [r[0], Object.fromEntries(hdr.map((h, i) => [h, r[i]]))]));
const f3 = (x) => Number(x).toFixed(3);
const NAMES = { P1: "P1 Naive", P2: "P2 Zero-shot JSON", P3: "P3 Few-shot", P4: "P4 Grounded CoT" };

// --- content --------------------------------------------------------------------
const body = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80, line: 276 },
    children: [new TextRun({ text: "LicenseLens: Prompt Engineering for Extracting Rights and Obligations from Open-Source Software Licenses", bold: true, size: 30 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40, line: 276 },
    children: [new TextRun({ text: "SEN4029 Mastering Prompt Engineering for Generative AI – Term Project Report", size: 24 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40, line: 276 },
    children: [new TextRun({ text: "Jawad Alatassi (2267731) · Lamine Wassim Bennouar (2280084) · Amani Atmani (2285297)", size: 24 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240, line: 276 },
    children: [new TextRun({ text: "Bahçeşehir University · December 2026 · github.com/jawadxk/licenselens", size: 24 })] }),

  H("1. Introduction"),
  P("Almost every modern application is assembled from open-source components, and each component comes with a license that grants rights and imposes obligations: keep the copyright notice, mark your changes, publish your source code, or release modifications under the same license. Developers rarely read these texts in full. They range from 117 words (ISC) to more than 5,600 words (GPL-3.0), and misreading one can create a real compliance problem, such as shipping a modified GPL library without its source code."),
  P("Large Language Models (LLMs) can read such documents and summarise them, but a summary is only useful if it is complete, consistent, and traceable to the text. **The objective of this project** is to design and compare four prompt-engineering strategies for using an LLM to extract the permissions, conditions, and limitations of a software license into a structured form, and to critically evaluate the outputs against an independent ground truth. A second objective is to test whether the model actually reads the document or answers from what it remembers about well-known licenses."),

  H("2. Project Description"),
  P("LicenseLens is a small document-analysis pipeline. A license text is inserted into a prompt, the LLM returns the license’s properties as labels (and, in the last strategy, a supporting quote for each label), and a script scores the answer against gold labels. The labels come from a fixed taxonomy of 17 tags in three categories: 5 permissions (e.g. `commercial-use`, `patent-use`), 8 conditions (e.g. `disclose-source`, `same-license`) and 4 limitations (e.g. `warranty`, `liability`)."),
  P("The project has two tasks: (a) **extraction** on eight real licenses, and (b) a **robustness test** on two licenses that were deliberately modified while keeping their familiar titles (“MIT License” and “zlib License”). All prompts, raw outputs, gold labels and scripts are kept in the project folder, so every number in this report can be regenerated with one command. The complete project is public at https://github.com/jawadxk/licenselens."),

  H("3. Data / Document Description"),
  P("The documents come from the open-source **choosealicense.com** repository maintained by GitHub [1] (commit 123b52f, 4 December 2026). Each file contains the full license text and YAML metadata listing its permissions, conditions and limitations. The text was given to the model; the metadata was kept separately as the ground truth and was never shown to the model. Eight licenses were chosen to cover permissive, weak-copyleft and strong-copyleft licenses as well as very short and very long texts (Table 1)."),
  table([2300, 3500, 1400, 1826], [
    ["License", "Type", "Words", "Gold labels"],
    ["MIT", "Permissive", "168", "7"],
    ["BSD-3-Clause", "Permissive", "223", "7"],
    ["zlib", "Permissive", "137", "8"],
    ["BSL-1.0 (Boost)", "Permissive", "212", "7"],
    ["Unlicense", "Public-domain dedication", "197", "6"],
    ["Apache-2.0", "Permissive with patent grant", "1,581", "10"],
    ["MPL-2.0", "Weak copyleft (file level)", "2,435", "11"],
    ["GPL-3.0", "Strong copyleft", "5,644", "11"],
    ["Total", "8 documents", "10,597", "67"],
  ], { boldLast: true }),
  CAPTION("Table 1. Test documents and number of gold labels."),
  P("Three more documents were used. The ISC License served only as the worked example inside the few-shot prompts and was excluded from scoring to avoid leakage. Two **counterfactual documents** were created for the robustness test: the MIT text with its grant limited to “non-commercial purposes only” and a clause prohibiting commercial use (expected: `commercial-use` removed), and the zlib text with an added clause 4 requiring distributors of altered versions to publish the complete source under the same terms (expected: `disclose-source` and `same-license` added)."),

  H("4. Methodology"),
  P("The workflow has seven steps:"),
  NUM("**Data preparation:** extract each license text and its gold labels from the repository into separate files."),
  NUM("**Prompt design:** write four templates, each adding one technique to the previous one, so the effect of each technique can be isolated."),
  NUM("**Prompt rendering:** a script inserts the taxonomy, the few-shot example and the document, producing 40 prompts (4 strategies × 10 test documents)."),
  NUM("**Generation:** send each prompt to the LLM and save the raw answer verbatim."),
  NUM("**Parsing:** JSON answers are parsed strictly with `json.loads` and no repair, so a malformed answer counts as a failure. Free-text answers (P1) are mapped to tags by hand using a written rubric that is saved with the outputs."),
  NUM("**Scoring:** micro-averaged precision, recall and F1 over (category, tag) pairs; exact-match rate per document; JSON validity; detection of the counterfactual changes; and, for P4, an automatic check that each evidence quote appears verbatim in the document, plus a manual check of whether the quote states the property directly."),
  NUM("**Error analysis:** inspect every false positive and false negative and identify its cause."),

  H("5. Prompt Engineering"),
  P("The four strategies form a ladder from a naive question to a grounded, self-checking prompt:"),
  P("**P1 – Naive (baseline).** One sentence with no role and no format: “Here is a software license. What does it allow me to do, what do I have to do, and what are its limits?” This is how a typical user asks."),
  P("**P2 – Zero-shot structured.** Adds *role prompting* (a system message: “You are an expert software-licensing analyst”), the full taxonomy with a one-line *definition* for every tag, *delimiters* (`<license>` tags) that separate instructions from data, and an *output constraint* (return only JSON with a fixed schema) [7, 8]."),
  P("**P3 – Few-shot.** Adds one worked example [2] (ISC license → correct JSON). The example is meant to teach conventions that the definitions leave open, e.g. that a broad “use” grant implies `private-use` and that “with or without fee” implies `commercial-use`."),
  P("**P4 – Grounded chain-of-thought.** Adds three explicit steps (see the excerpt below): read clause by clause and follow the text rather than memory; quote verbatim evidence for every tag; and check every tag against its definition, listing any removed tag with a reason. The output gains `reasoning`, `evidence` and `removed_after_check` fields. This combines chain-of-thought reasoning [3], grounding with citations [5] and self-verification [4]."),
  codeBox([
    "[SYSTEM] You are an expert software-licensing analyst. [...] every claim",
    "you make must be traceable to the text.",
    "[USER] Classify license texts using ONLY the taxonomy below.",
    "PERMISSIONS  - commercial-use: the software and derivatives may be used",
    "               for commercial purposes   [... 16 more tags ...]",
    "Follow these steps:",
    "1. Read the license clause by clause. Base your answer only on this text,",
    "   not on what you remember about a license with the same name. [...]",
    "2. For every tag you assign, copy the shortest exact quote (verbatim, at",
    "   most about 25 words) from the license that supports it.",
    "3. Before answering, check each tag against its definition. Remove any tag",
    "   whose quote does not satisfy the definition, and list it under",
    "   \"removed_after_check\" with a short reason.",
    "Return ONLY a JSON object: {\"reasoning\": ..., \"labels\": [{\"category\": ...,",
    "  \"tag\": ..., \"evidence\": ...}], \"removed_after_check\": [...]}",
    "### Example <license>ISC text</license> Output: {...}",
    "### Now classify this license <license>{DOCUMENT}</license> Output:",
  ]),
  CAPTION("Prompt excerpt. Condensed P4 template; the full templates are in the prompts folder."),
  P("Two design choices matter for the evaluation. First, the instruction to follow the text rather than memory appears only in P4, so the robustness test can show whether it is needed. Second, from P2 onwards the answer format is fixed: a JSON schema makes answers comparable across documents and checkable by a program."),

  H("6. Tools and Models"),
  P("**LLM:** Claude Opus 5.5 by Anthropic (model ID `claude-opus-5-5`), used through the Claude app in December 2026 with default settings and one run per prompt. **Programming:** Python 3 with four scripts: `build_prompts.py` (renders the 40 prompts), `run_experiments.py` (re-runs them through the Anthropic API or any OpenAI-compatible API, including local open-source models served by Ollama), `evaluate.py` (scoring and evidence check) and `make_chart.py` (Figure 1, matplotlib). **Data access and version control:** Git and GitHub; the code, data, prompts and outputs are published at https://github.com/jawadxk/licenselens."),

  H("7. Results and Discussion"),
  P("Table 2 summarises the scores on the eight real licenses (67 gold labels) and the two counterfactual documents. Figure 1 shows where the errors came from and how long the answers were."),
  table([1800, 1150, 850, 800, 950, 1050, 1226, 1200], [
    ["Strategy", "Precision", "Recall", "F1", "Exact docs", "Valid JSON", "Changes detected", "Avg words"],
    ...["P1", "P2", "P3", "P4"].map((k) => [NAMES[k], f3(M[k].precision), f3(M[k].recall), f3(M[k].f1),
      M[k].exact_match_docs, k === "P1" ? "free text" : M[k].valid_json, M[k].counterfactual_caught, M[k].avg_output_words]),
  ]),
  CAPTION("Table 2. Micro-averaged scores on the 8 real licenses; JSON validity and change detection over all 10 test documents."),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 },
    children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(ROOT, "results/figure1_errors_and_length.png")),
      transformation: { width: 600, height: 189 } })] }),
  CAPTION("Figure 1. Label errors per strategy (left) and average answer length (right)."),
  P(`**Structure mattered more than examples.** P1 answers never stated anything false (precision 1.000), but they were incomplete once mapped to the taxonomy: 9 labels were missed, 7 of them \`private-use\` (the answers never mention private use because it is only implied) and 2 \`commercial-use\` for MPL-2.0 and BSL-1.0, whose grants never mention commercial use. P1 answers also could not be read by a program and had to be mapped by hand. Adding a role, definitions and a JSON schema (P2) raised recall to 1.000 and made all 10 answers valid JSON. The few-shot example (P3) changed nothing: it produced exactly the same labels as P2 on all 10 documents, so for this model the definitions alone already carried the conventions the example was meant to teach.`),
  P("**The remaining error was a definitional edge case.** P2 and P3 both tagged BSD-3-Clause with `trademark-use` because of clause 3 (the contributors’ names may not be used “to endorse or promote products”). The gold standard reserves this tag for licenses that explicitly deny trademark rights. P4’s self-check caught it: it quoted the clause, compared it with the definition and removed the tag with a written reason. P4 recorded five other deliberate decisions in the same way, for example rejecting `network-use-disclose` for GPL-3.0 because the text states that network interaction “is not conveying”. This transparency is the main benefit of P4: a reviewer can see not only what the model decided but why."),
  P(`**Evidence made the output auditable, but verbatim does not mean relevant.** All ${M.P4.evidence_verbatim.split("/")[1]} evidence quotes in P4 appeared word for word in the source documents, so no quote was invented, a common form of hallucination [6]. A manual review, however, found that 13 quotes (16%) supported their tag only indirectly: \`private-use\` was always inferred from a general “use” grant, and Apache-2.0’s \`commercial-use\` was supported by the patent clause (“offer to sell, sell”). The gold standard makes the same inferences, which shows that part of the taxonomy can be inferred but not quoted.`),
  P("**Robustness and cost.** All four strategies detected both modified licenses, and the naive P1 answer even warned that the “MIT License” was not the standard text. This model therefore read the document instead of relying on memory. The price of P4 is length: its answers averaged 217 words against 12 for P2 (about 18 times longer), with prompts about 22% longer. For bulk classification P2 is the efficient choice; P4 is better when a person has to trust and check the result."),
  P("**Limitations.** The dataset is small (67 gold labels), so one error moves F1 by about 0.7 points. Only one model was tested, with one run per prompt, default settings, and all prompts answered within one working session rather than isolated API calls. P1 scores depend on a manual mapping. The licenses are famous and almost certainly in the model’s training data; the counterfactual documents reduce but do not remove this concern. Finally, the gold labels are one organisation’s interpretation, not legal advice."),

  H("8. Conclusion"),
  P("This project showed that, for extracting obligations from software licenses, the biggest gain comes from basic structure: a role, precise tag definitions, delimiters and a fixed output schema raised F1 from 0.928 to 0.993 and made every answer machine-readable. A few-shot example added nothing measurable for a strong model. Grounded chain-of-thought with evidence and a self-check reached a perfect score, fixed the one definitional error, and made every decision traceable to a verbatim quote, at the cost of answers about 18 times longer. Critical evaluation exposed issues that headline scores hide: quotes that are verbatim yet only indirectly relevant, and gold labels that are inferences rather than statements."),
  P("Future improvements: (1) repeat the experiment with smaller open-source models (e.g. Llama or Qwen through Ollama) and several runs per prompt to measure variance; (2) extend the dataset to AGPL, LGPL, EPL and Creative Commons licenses and to real LICENSE files scanned from project dependencies; (3) add a compliance question-answering task (“Can I ship this library in a closed-source app?”); (4) split long licenses into chunks with retrieval (RAG); and (5) use a second LLM as a judge of evidence relevance, calibrated against human ratings."),

  new Paragraph({ spacing: { before: 200, after: 80, line: 276 }, keepNext: true, children: [new TextRun({ text: "Team Contributions", bold: true, size: 26 })] }),
  P("**Jawad Alatassi:** project idea and design, evaluation pipeline (`common.py`, `evaluate.py`, `run_experiments.py`), GitHub repository, final report editing. **Lamine Wassim Bennouar:** data collection and gold labels, counterfactual documents, scoring runs, results tables and chart (Sections 3 and 7). **Amani Atmani:** prompt design for P1–P4, manual mapping of P1 answers and review of P4 evidence, literature review and references (Sections 1, 5 and 9). All members ran experiments, reviewed the outputs and approved the final report."),

  H("9. References"),
  ...[
    "[1] GitHub, “choosealicense.com” repository: license texts and metadata. https://github.com/github/choosealicense.com (commit 123b52f, accessed 11 December 2026).",
    "[2] T. Brown et al., “Language Models are Few-Shot Learners,” Advances in Neural Information Processing Systems 33 (NeurIPS), 2020.",
    "[3] J. Wei et al., “Chain-of-Thought Prompting Elicits Reasoning in Large Language Models,” Advances in Neural Information Processing Systems 35 (NeurIPS), 2022.",
    "[4] A. Madaan et al., “Self-Refine: Iterative Refinement with Self-Feedback,” Advances in Neural Information Processing Systems 36 (NeurIPS), 2023.",
    "[5] T. Gao, H. Yen, J. Yu and D. Chen, “Enabling Large Language Models to Generate Text with Citations,” Proceedings of EMNLP, 2023.",
    "[6] Z. Ji et al., “Survey of Hallucination in Natural Language Generation,” ACM Computing Surveys, vol. 55, no. 12, 2023.",
    "[7] J. White et al., “A Prompt Pattern Catalog to Enhance Prompt Engineering with ChatGPT,” arXiv:2302.11382, 2023.",
    "[8] Anthropic, “Prompt engineering overview,” Claude documentation. https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/overview (accessed 11 December 2026).",
  ].map((r) => new Paragraph({ children: [new TextRun(r)], spacing: { line: LINE, after: 40 },
    indent: { left: 440, hanging: 440 } })),
];

const doc = new Document({
  creator: "Jawad Alatassi, Lamine Wassim Bennouar, Amani Atmani",
  title: "LicenseLens: Prompt Engineering for Software License Analysis",
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [{
      id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
      run: { font: FONT, size: 26, bold: true },
      paragraph: { spacing: { before: 200, after: 80, line: 276 }, keepNext: true, keepLines: true, outlineLevel: 0 },
    }],
  },
  numbering: { config: [{ reference: "steps", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.",
    alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 440, hanging: 340 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 },
      margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] }) },
    children: body,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  const out = path.join(__dirname, "SEN4029_Project_Report_LicenseLens.docx");
  fs.writeFileSync(out, buf);
  console.log("wrote", out);
});
