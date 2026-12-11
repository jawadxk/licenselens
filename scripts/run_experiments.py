"""Re-run all prompts through an LLM API and save raw answers in the same format
as outputs/*.txt, so evaluate.py can score them.

Examples:
  pip install anthropic openai
  ANTHROPIC_API_KEY=... python scripts/run_experiments.py --provider anthropic --model claude-opus-5-5
  OPENAI_API_KEY=...    python scripts/run_experiments.py --provider openai --model gpt-4o-mini
  # any OpenAI-compatible server (e.g. Ollama, Groq):
  python scripts/run_experiments.py --provider openai --base-url http://localhost:11434/v1 --model qwen2.5:7b

Then score the new run:
  OUTPUTS_DIR=outputs_rerun python scripts/evaluate.py
(P1 answers are free text: copy outputs/P1_manual_mapping.json into the new folder
and update it by hand for the new answers before scoring.)
"""
import argparse
import os
from pathlib import Path

from common import ALL_DOCS, ROOT, STRATEGIES, render_prompt


def split_roles(prompt: str):
    """Templates mark an optional [SYSTEM] block followed by a [USER] block."""
    if "[SYSTEM]" in prompt and "[USER]" in prompt:
        system, user = prompt.split("[USER]", 1)
        return system.replace("[SYSTEM]", "").strip(), user.strip()
    return None, prompt.strip()


def ask(provider, client, model, system, user, temperature):
    if provider == "anthropic":
        kw = {"system": system} if system else {}
        r = client.messages.create(model=model, max_tokens=2000, temperature=temperature,
                                   messages=[{"role": "user", "content": user}], **kw)
        return "".join(b.text for b in r.content if b.type == "text")
    msgs = ([{"role": "system", "content": system}] if system else []) + [{"role": "user", "content": user}]
    r = client.chat.completions.create(model=model, messages=msgs, temperature=temperature, max_tokens=2000)
    return r.choices[0].message.content


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--provider", choices=["anthropic", "openai"], required=True)
    ap.add_argument("--model", required=True)
    ap.add_argument("--base-url", default=None)
    ap.add_argument("--temperature", type=float, default=0.0)
    ap.add_argument("--out", default="outputs_rerun")
    args = ap.parse_args()

    if args.provider == "anthropic":
        import anthropic
        client = anthropic.Anthropic()
    else:
        import openai
        client = openai.OpenAI(base_url=args.base_url, api_key=os.environ.get("OPENAI_API_KEY", "none"))

    out = ROOT / args.out
    out.mkdir(exist_ok=True)
    for key, name in STRATEGIES.items():
        chunks = []
        for doc in ALL_DOCS:
            system, user = split_roles(render_prompt(key, doc))
            answer = ask(args.provider, client, args.model, system, user, args.temperature)
            chunks.append(f"### {doc}\n{answer.strip()}\n")
            print(f"{key} {doc}: {len(answer.split())} words")
        Path(out / f"{name}.txt").write_text("\n".join(chunks))


if __name__ == "__main__":
    main()
