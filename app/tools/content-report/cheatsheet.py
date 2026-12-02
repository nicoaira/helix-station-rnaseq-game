#!/usr/bin/env python3
"""
The instructor's cheatsheet: every answer and every command that finishes the game, station by station,
with a short explanation of each part.

Reads the game's content files and the scenario packs and writes docs/pedagogy/cheatsheet.md. Answers,
commands, index pairs and numbers are read from the content; only the explanations of this file (PART,
ACTS, DECISIONS, R_ANSWERS and the fixed paragraphs) are written by hand. Rerun after any content change:
    python3 -I tools/content-report/cheatsheet.py                 (from app/)
    python3 -I tools/content-report/cheatsheet.py --json out.json (also the commands and files, for a scripted check)
Then the printable copy, docs/pedagogy/cheatsheet.pdf (pandoc + WeasyPrint; `-f gfm` keeps `--option` dashes and
the command blocks inside numbered steps, which pandoc's default markdown would turn into en dashes and inline text):
    pandoc -f gfm ../docs/pedagogy/cheatsheet.md -s --pdf-engine=weasyprint --css tools/content-report/cheatsheet.css \
      --metadata pagetitle="Tube to Truth: cheatsheet" -o ../docs/pedagogy/cheatsheet.pdf

Where the answers come from:
  - questions: the option marked `correct: true` and its feedback (sequences/*.yaml, quizzes.yaml);
  - the sequencer's workstation: the index pair of each tube (app/tools/dataset-sim/indexes.tsv, which made the reads);
  - console commands: the last hint of each step in terminal.yaml (packages/content/test/content.test.ts
    checks that it meets every requirement), and the commands inside the tasks that have a `match`;
  - R scripts: packages/content/data/de/*.R with their blanks filled (R_ANSWERS below; each value must be
    named by the step's last hint, as the content test demands);
  - tube splits: the real DESeq2 results of packages/client/public/data/scenarios/alloc_<mask>.json.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
from pathlib import Path

import yaml

APP = Path(__file__).resolve().parents[2]
DATA = APP / "packages/content/data"
PACKS = APP / "packages/client/public/data/scenarios"
OUT = APP.parent / "docs/pedagogy/cheatsheet.md"

# ---------------------------------------------------------------------------------------------------------
# Written by hand: the explanations. Everything else is read from the content.
# ---------------------------------------------------------------------------------------------------------
ACTS = [
    ("Act I — Bench Deck", "sequences/act1.yaml",
     "The wet lab: from the question to a pair of FASTQ files per sample. No terminal yet: dialogue, Magic Microscope scenes, "
     "questions and decisions (no bench exercises since 2026-11-23, ADR-0013). It ends at the sequencer's workstation, with the data drive."),
    ("Act II — Flow Deck: reads, quality, trimming", "sequences/act2.yaml",
     "The first terminal stations. Each tool is run by hand, once, on a small practice file (the first 2,000,000 read pairs of tube 1); "
     "the station's keeper then repeats the same command on the other seven tubes, changing only the sample name (ADR-0020)."),
    ("Acts III–IV — Flow Deck and Observatory Deck", "sequences/act34.yaml",
     "Alignment and counting by hand, then one pipeline run for all samples; after that the statistics, by hand in R, then a second pipeline."),
]

# One short explanation per station (the key is the sequence id).
PART = {
    "docking_vega": "Sets the question, starting with a Microscope scene on BRAF, BRAF V600E and what the drug does. "
                    "A drug that blocks BRAF V600E stopped the growth of two melanoma cell lines; after some weeks "
                    "some cells grew again (resistant). Their DNA shows no new mutation, so the expedition compares the amount of RNA of "
                    "every gene between sensitive and resistant cells of the same two lines: 2 lines × 2 conditions × 2 replicates = 8 tubes.",
    "briefing_allocation": "The eight tubes are already shared out between the two partners (nothing to choose since 2026-11-24, "
                           "ADR-0014): tubes 1, 3, 5 and 7 with Kit A, tubes 2, 4, 6 and 8 with Kit B. The game does not mention the "
                           "batch effect here. For the instructor: the kit is a batch, and this split decides the numbers of the "
                           "later stations (PCA, DESeq2, the full results); see the table below.",
    "library_liga": "RNA becomes a sequencing library in three steps, each shown in a Microscope scene: catch the mRNA by its "
                    "poly(A) tail, cut it and copy it into double-stranded cDNA, then join the adapters to both ends.",
    "pcr_polly": "PCR copies the fragments that carry an adapter on both ends, so that there is enough library to load on the sequencer. "
                 "In ideal PCR each cycle doubles the copies in every sample, so the ratio of a gene's copies between two samples "
                 "stays the same. Kits usually run 10 to 15 cycles: too few give too little library; too many add bias.",
    "sequencing_lumen": "The libraries are pooled, bound to the flow cell and read one base per cycle (sequencing by synthesis). "
                        "The two indexes sort the reads back to their samples (demultiplexing), and every base gets a Phred quality score. "
                        "Then, at the workstation beside the Lumen, the team ticks the index pairs of its own tubes and copies their reads "
                        "to the data drive, which it keeps to the end of the game.",
    "launch_bay": "A first look inside a FASTQ file, in the terminal: one read takes four lines, and the quality line stores Q + 33 as "
                  "one character per base. From here on, every tool is run by hand once before anything is automated.",
    "qc_console": "Run FastQC by hand on the practice file; Phred then repeats the command on the other seven tubes and explains "
                  "why: try a command on one sample, check it, then run it unchanged on every sample, as the pipeline does for "
                  "each row of the samplesheet. Then Phred's illustrated guide and the real reports for all 16 files. "
                  "Sequence-content and duplication flags can be expected in RNA-seq. Compare the same checks across files and "
                  "look for unusual quality flags or low read counts. Tube 6 is flagged as a suspect here; it still goes through the "
                  "pipeline, and it is left out at the MultiQC Room (ADR-0015).",
    "trim_console": "Trim Galore cuts adapter sequence and poor-quality ends, and removes pairs that become shorter than 20 bases. "
                    "A Microscope scene shows its three steps in order on six made-up reads: quality, then adapter, then length. "
                    "The guide shows how to read its report (most \"reads with adapters\" lost a single base); the question is "
                    "on one read with adapter, then the quality cutoff is chosen. After the run Cutter repeats it on the other "
                    "tubes, and the last page explains why trimming changes read length (read 1 now 20–100 bases: Sequence Length "
                    "Distribution warns, Adapter Content passes).",
    "align_console": "Fetch the reference (the genome sequence and its annotation, from the same GENCODE release), then align the trimmed "
                     "reads with STAR, which splits a read across an intron when it spans two exons. Students build STAR's index "
                     "themselves with a given command, look at the annotation's first lines, align, then read Log.final.out and one "
                     "BAM line (two short guides on the route). Nav then repeats the command on the other tubes.",
    "salmon_salma": "A gene can have several transcripts (isoforms). One command counts: Salmon finds the "
                    "library's strandedness and counts the reads of each transcript from STAR's transcript alignments alone, with no "
                    "Salmon index and no transcript file; the pipeline then adds them up per gene (tximport). Downloading and "
                    "unpacking the transcript sequences, building Salmon's index (a given command) "
                    "and the library-type check that uses it are optional steps in the box \"Going deeper (not needed in class)\" "
                    "(ADR-0026 G and H, 2026-12-02). The main guide shows the job without the how (one gene's fragments become one "
                    "estimate per transcript, then one number for the gene), then two routes to Salmon's counts (STAR's alignments, "
                    "this course; or Salmon placing the reads itself, with its own index: the counting is the same), just before "
                    "the command; how Salmon shares the reads (EM, effective length) "
                    "and its index with the library-type check are optional going-deeper guides. Salma's question: a fragment that fits three transcripts "
                    "is shared out, not thrown away or counted three times. TPM is explained later, at the Oracle. "
                    "Salma then repeats the command on the other tubes. Her last two pages: each quant.sf counts one sample's "
                    "transcripts, and the pipeline joins them into one gene table (tximport); every tool has now been run by hand, "
                    "so the Launch Bay hatch at FASTQ Intake and the passage from the MultiQC Room open, and tube 6 goes into the "
                    "run too (ADR-0028). There is no practice MultiQC report; the MultiQC Room's screens stay dark until the first "
                    "launch, and its way down to the Observatory Deck opens only after the full run's report.",
    "sieve": "Tally's low-count filter, by hand in R: keep a gene when at least 3 tubes (the smallest group) have at least 10 reads. "
             "The same rule as nf-core/differentialabundance's filtering_min_abundance and filtering_min_samples. The kept "
             "genes go to the Oracle, and later become the background at the Pathway Gardens.",
    "flow_engine": "Right after Salmon Run (ADR-0028). Everything done by hand is written down once: a samplesheet (which FASTQ files "
                   "belong to which sample) and a params file (which reference files and tools). One `nextflow run` then processes "
                   "all eight samples, the flagged tube 6 too. It reads only the raw reads and the reference from the data drive and "
                   "makes its own counts; after it the drive goes into the pocket and the courier cart carries the data.",
    "control_room": "Tube 6 is confirmed and left out: the MultiQC table of the eight samples (its 5'-3' bias is near 0.5, more than "
                    "half of its read pairs are duplicates), two pages on what a PCA map is and how to read it, the PCA of the eight samples, then the "
                    "question that leaves it out. Next, why Kit B has more duplicates (13–14% against 8%): fewer different molecules "
                    "at the same depth, not PCR. After that, the PCA of the seven samples. Look for the factor that separates them "
                    "along PC1: with the game's tube split it is the kit (see the sample table, station 2). The last page hands "
                    "over the run's count table without tube 6 (de/gene_counts.tsv) and opens the way down to the Observatory Deck.",
    "oracle": "First sequencing depth: each library is read to its own depth, so raw counts mislead (PGK1, unchanged, looks "
              "higher in the deeper culture). Then the median of ratios (size factors) and a question on a sample sequenced twice "
              "as deeply; then what TPM is for (longer genes give more reads; TPM compares genes within a sample) and which table "
              "goes into DESeq2 (the gene counts, not TPM). Then the design formula. "
              "DESeq2 by hand: an R script with three blanks (the design and the contrast's two levels). One design is accepted, "
              "the one that describes how the experiment was done: `~ line + batch + condition` (decision B8, ADR-0024). After the "
              "run the console shows the number of genes each design allowed by the sample table gives with the same counts; the "
              "Oracle explains how to read `summary(res)` (up, down, outliers, low counts), and the question asks which design a "
              "scientist chooses.",
    "volcano": "First the false discovery rate: one test per gene means many false discoveries at p < 0.05, so DESeq2 reports padj "
               "(Benjamini–Hochberg). Then the pipeline's two cut-offs (padj at most 0.05, at least a doubling or halving), and the "
               "results drawn as a volcano plot: log2 fold change from left to right, −log10 of padj upwards. It is the pilot's plot, "
               "not the final answer.",
    "pathway_gardens": "Over-representation analysis with Gene Ontology: which biological processes hold more of the changed genes than "
                       "chance would give. Two lists, up and down, one at a time, with adjusted p-values. Then back up to the "
                       "Launch Bay for the second pipeline.",
    "flow_engine_de": "The three R scripts are replaced by a second pipeline, nf-core/differentialabundance, driven by a contrasts file "
                      "and a params file. Careful: in contrasts.csv the reference group comes first, the opposite of R's `contrast`.",
    "results": "The full results on the Command Deck: DESeq2 on all the reads of the seven tubes, with the design and cut-offs "
               "the team chose. Genes A, B and C are named (EGFR, SDHB, PMEL), then the team finds seven marked genes on its plot.",
    "finale": "The ending, on the Command Deck. The results point to a bypass through EGFR, around the blocked BRAF: a hypothesis "
              "for a second drug, not a proof. What is invented and what is real, then the four files that make the Master Launch Key.",
}

# Decisions have no wrong answer (they are recorded in the Lab Notebook). value = the option to suggest, or None.
DECISIONS = {
    "pca_guess": (None, None),  # computed from the scenario pack of the game's split
}

# The values of the ____ blanks of each R script, in order (the same values as app/e2e/flows.spec.ts).
R_ANSWERS = {
    "filter.keep": ("00_filter.R", ["10", "3"]),
    "deseq.fit": ("01_deseq2.R", ["~ line + batch + condition", "resistant", "sensitive"]),
    "volcano.plot": ("02_volcano.R", ["0.05", "1", "log2FoldChange", "padj"]),
    "enrich.go": ("03_enrichment.R", ["up", "tested", "BH"]),
}

# The tube split of every game (CLASS_SPLIT_MASK in packages/shared/src/allocation.ts; ADR-0014), and the other one the
# instructor's "Jump to a station" preview can load (mask: bit tube-1 set = Kit B).
SUGGESTED_MASK = 170
SPLITS = [(170, "crossed (the game's split)"), (240, "blocked (preview only)")]
# The same four designs, in the same order, as DESIGNS in packages/client/src/scenario.ts (the Oracle's table).
DESIGNS = [("condition", "~ condition"), ("line_condition", "~ line + condition"), ("batch_condition", "~ batch + condition"),
           ("line_batch_condition", "~ line + batch + condition")]
REQUIRED_DESIGN = "line_batch_condition"  # DE_REQUIRED_DESIGN in packages/shared/src/terminal/tools.ts (ADR-0024)
HANDS = [("download", "your index pairs"), ("terminal", "console commands"), ("controls", "genes to click"),
         ("decision", "a decision")]
CHART_NAMES = {"fastqc": "the per-base quality of the practice file", "multiqc": "the MultiQC table of the eight samples (find the row of tube 6)",
               "pca": "the PCA of the seven samples", "pca8": "the PCA of all eight samples (tube 6 stands apart)", "enrichment": "the enriched processes, up and down",
               "counts": "a few real rows of the count table, sensitive and resistant tubes grouped (find NPY: 1, 2, 0 against 0, 0, 0, 0)"}


# ---------------------------------------------------------------------------------------------------------
def load(name: str):
    return yaml.safe_load((DATA / name).read_text())


def text(v) -> str:
    """Plain text of a content string; the game's **bold** and ***bold italic*** marks are dropped (backticks stay:
    they mark commands, and the cheatsheet's Markdown shows them as code)."""
    if v is None:
        return ""
    if isinstance(v, dict):
        v = v.get("en", "")
    return re.sub(r"\s+", " ", str(v)).strip().replace("***", "").replace("**", "")


def short(v, n: int = 230) -> str:
    s = text(v)
    return s if len(s) <= n else s[: n - 1].rsplit(" ", 1)[0] + " …"


def stop(s: str) -> str:
    """The text with a full stop, unless it already ends a sentence."""
    return s if s[-1:] in ".?!…" else s + "."


def why(v) -> str:
    """A correct option's feedback without its opening "Yes." (the cheatsheet already says it is the answer)."""
    s = re.sub(r"^(Yes|Right|Exactly|Correct)\s*[.:—–-]\s*", "", text(v))
    return s[:1].upper() + s[1:]


def ordinal(k: int) -> str:
    return ["first", "second", "third", "fourth", "fifth", "sixth"][k]


# Characters per line of a shell command. cheatsheet.css never wraps a code line (a wrapped line copies from the PDF
# with a line break inside, e.g. in the middle of a URL), so longer commands continue on the next line after bash's
# " \": copied, they run in bash and in the game's terminal, which joins backslash + line break as bash does.
CMD_WIDTH = 88


def wrap_command(line: str, width: int = CMD_WIDTH) -> list[str]:
    """Break a long command between options: an option starts at a word beginning with '-' and keeps its values.
    Quoted text is never split; a word longer than the line (a URL) gets a line of its own."""
    if len(line) <= width:
        return [line]
    words = re.findall(r"""(?:'[^']*'|"[^"]*"|\S)+""", line)
    units: list[str] = []
    for w in words:
        if units and not w.startswith("-") and units[-1].startswith("-") and len(units[-1]) + 1 + len(w) <= width - 4:
            units[-1] += " " + w
        else:
            units.append(w)
    out: list[str] = []
    cur = ""
    for u in units:
        if cur and len(cur) + 1 + len(u) + 2 > width:
            out.append(cur + " \\")
            cur = "  " + u
        else:
            cur = f"{cur} {u}" if cur else u
    return [*out, cur]


def code(lines: list[str], lang: str = "bash", indent: str = "    ") -> list[str]:
    if lang == "bash":
        lines = [part for ln in lines for part in wrap_command(ln)]
    return [f"{indent}```{lang}", *[f"{indent}{ln}" for ln in lines], f"{indent}```"]


speakers = {s["id"]: text(s.get("name")) for s in load("speakers.yaml")}
guides = {g["id"]: g for g in load("guides.yaml")}
consoles = {c["id"]: c for c in load("terminal.yaml")}
rooms = {r["id"]: r for r in load("rooms.yaml")}
# A sequence with work at a computer has two stations (ADR-0013): the character who explains (part: talk) and the
# computer (part: work). `stations` keeps the one to go to first; `computers` the computer, where there is one.
stations: dict[str, dict] = {}
computers: dict[str, dict] = {}
for s in load("stations.yaml"):
    if s.get("part") == "work":
        computers[s["sequence"]] = s
        stations.setdefault(s["sequence"], s)
    else:
        stations[s["sequence"]] = s
WORK_STEPS = ("terminal", "download")
# The index pair of each tube, from the file that made the reads (index 1 + index 2 as written in the read headers).
INDEXES = {}
for line in (APP / "tools/dataset-sim/indexes.tsv").read_text().splitlines():
    if line and not line.startswith("#") and not line.startswith("sample\t"):
        name, udi, i7, i5 = line.split("\t")
        INDEXES[name] = (udi, f"{i7}+{i5}")
scenes: dict[str, dict] = {}
for f in sorted(DATA.glob("microscope*.yaml")):
    for sc in yaml.safe_load(f.read_text()):
        scenes[sc["id"]] = sc
DECKS = {"bench": "Bench Deck", "flow": "Flow Deck", "command": "Command Deck", "observatory": "Observatory Deck"}


def pack(mask: int) -> dict:
    return json.loads((PACKS / f"alloc_{mask}.json").read_text())


# ---- the samples and the tube splits ----------------------------------------------------------------------
analysed = pack(SUGGESTED_MASK)["samples"]  # the seven samples that passed QC, in tube order
LINES = sorted({s.split("_")[0] for s in analysed})
ALL = [f"{line}_{cond}_rep{r}" for line in LINES for cond in ("sensitive", "resistant") for r in (1, 2)]  # tube 1 … tube 8
assert len(ALL) == 8 and [s for s in ALL if s in analysed] == analysed, "sample names: tube order changed"
FAILED = [s for s in ALL if s not in analysed]
assert len(FAILED) == 1
FAILED_TUBE = ALL.index(FAILED[0]) + 1


def kits(mask: int) -> tuple[list[int], list[int]]:
    a = [t for t in range(1, 9) if not mask >> (t - 1) & 1]
    b = [t for t in range(1, 9) if mask >> (t - 1) & 1]
    p = pack(mask)
    assert [("B" if mask >> ALL.index(s) & 1 else "A") for s in p["samples"]] == p["batch"], f"mask {mask}: kit letters"
    return a, b


def pc1_split(mask: int) -> list[str]:
    """The factors whose two groups sit on opposite sides of PC1 (no overlap)."""
    p = pack(mask)
    pc1 = p["pca"]["pc1"]
    factors = {"kit": p["batch"], "condition": [s.split("_")[1] for s in p["samples"]], "line": [s.split("_")[0] for s in p["samples"]]}
    out = []
    for name, labels in factors.items():
        g1 = [x for x, lab in zip(pc1, labels) if lab == labels[0]]
        g2 = [x for x, lab in zip(pc1, labels) if lab != labels[0]]
        if g2 and (max(g1) < min(g2) or max(g2) < min(g1)):
            out.append(name)
    return out


def n_sig(mask: int, design: str) -> str:
    d = pack(mask)["designs"][design]
    return f"{d['summary']['n_sig']:,}" if d["status"] == "ok" else "DESeq2 stops: the model matrix is not full rank"


PC1_WORDS = {"kit": "the kit", "condition": "the condition", "line": "the cell line"}
PCA_OPTION = {"kit": "kit", "condition": "treatment", "line": "donor"}


# ---- console answers -----------------------------------------------------------------------------------------
def last_hint(step: dict) -> str:
    return text(step["hints"][-1])


def hint_commands(step: dict) -> list[str]:
    """The commands that finish a step: the one it gives whole (`command`: STAR's index, instructor's notes part 4),
    else its last hint."""
    if step.get("command"):
        return [text(step["command"])]
    return [c.strip() for c in last_hint(step).split(" — then: ")]


def look_command(task: dict) -> str:
    """The command a task with a `match` asks for: its `answer` when the text gives none (the FASTQ inspection
    computer, instructor 2026-11-27), otherwise the piece of its text that the pattern accepts."""
    if task.get("answer"):
        assert re.search(task["match"], task["answer"]), f"answer does not match its pattern: {task['answer']}"
        return task["answer"]
    # a command in backticks (instructor's notes part 4: commands given to students are shown as code)
    quoted = list(dict.fromkeys(q for q in re.findall(r"`([^`]+)`", text(task["text"])) if re.search(task["match"], q)))
    if quoted:
        assert len(quoted) == 1, f"several commands in: {task['text']}"
        return quoted[0]
    pieces = [p.strip() for p in re.split(r": | — ", text(task["text"]))]
    # a command can end a sentence: "…: samtools view … | head. Each alignment is…" (ADR-0021)
    pieces += [p.split(". ")[0] for p in pieces if ". " in p]
    hits = list(dict.fromkeys(p for p in pieces if re.search(task["match"], p)))
    assert len(hits) == 1, f"task command not found: {task['text']}"
    return hits[0]


def look_reason(task: dict) -> str:
    if task.get("answer"):
        return text(task["text"]).strip()
    if task.get("goal"):  # a route task: its goal says why; the text starts with the command
        return re.sub(r"^\d+\.\s*", "", text(task["goal"]))
    return text(task["text"]).split(look_command(task))[0].rstrip(": ").strip()


def fill_script(name: str, values: list[str], whole: bool = False):
    """The lines of an R script that had blanks, with the blanks filled in order (comment lines keep theirs).
    whole=True: the whole script as one text."""
    k, changed, every = 0, [], []
    for line in (DATA / "de" / name).read_text().split("\n"):
        if not line.strip().startswith("#") and "____" in line:
            while "____" in line:
                line = line.replace("____", values[k], 1)
                k += 1
            changed.append(line)
        every.append(line)
    assert k == len(values), f"{name}: {k} blanks, {len(values)} values"
    return "\n".join(every) if whole else changed


def samplesheet() -> list[str]:
    return ["sample,fastq_1,fastq_2,strandedness", *[f"{s},fastq/{s}_1.fastq.gz,fastq/{s}_2.fastq.gz,auto" for s in ALL]]


def from_hint(console: str, prefix: str) -> list[str]:
    """The lines of a file that a console's hint spells out as `prefix a: 1 · b: 2 (note)`."""
    hits = [text(h) for h in consoles[console]["hints"] if text(h).startswith(prefix)]
    assert len(hits) == 1, f"{console}: no hint starts with {prefix!r}"
    body = re.sub(r"\s*\([^()]*\)\.?$", "", hits[0][len(prefix):]).strip()
    return [x.strip() for x in body.split(" · ")]


def launch_command(console: str) -> str:
    hits = [text(t) for t in consoles[console]["tasks"] if text(t).startswith("Launch: ")]
    assert len(hits) == 1
    return hits[0][len("Launch: "):].strip("`")


auto_hints = " ".join(text(h) for h in consoles["auto"]["hints"])
assert samplesheet()[1] in auto_hints, "the samplesheet row of the hint changed"
assert ALL[-1] in auto_hints, "the tube named by the Flow Engine hints changed"
PARAMS = from_hint("auto", "Complete params.yaml: ")
DE_PARAMS = from_hint("autode", "Complete de_params.yaml: ")
CONTRAST_ROW = [text(h) for h in consoles["autode"]["hints"] if "The complete row" in text(h)][0].split(": ", 1)[1]
for sid, (script, values) in R_ANSWERS.items():
    step = next(s for c in consoles.values() for s in c.get("steps", []) if s["id"] == sid)
    for v in values:
        assert v in last_hint(step), f"{sid}: the last hint no longer names {v}"

CHECKPOINT_OF = {seq["id"]: seq.get("completes") for _, fname, _ in ACTS for seq in load(fname)}
CHECK: dict[str, dict] = {}  # what a scripted check needs: per console, the commands and the files


# ---- one renderer per step type ------------------------------------------------------------------------------
def who(step) -> str:
    sp = step.get("speaker")
    return speakers.get(sp, sp) if sp else ""


def r_mcq(step) -> list[str]:
    opts = step["options"]
    k = next(i for i, o in enumerate(opts) if o.get("correct"))
    return [f"**Question** ({who(step)}): {short(step['prompt'])}",
            f"    - **Answer: {text(opts[k]['text'])}** ({ordinal(k)} of {len(opts)} options)",
            f"    - Why: {why(opts[k]['feedback'])}"]


def r_decision(step, pca_value: str) -> list[str]:
    value, why = DECISIONS[step["key"]]
    out = [f"**Decision** ({who(step)}): {short(step['prompt'])}"]
    if step["key"] == "pca_guess":
        value = pca_value
        why = ("With the game's tube split, the Kit A samples sit on one side of PC1 and the Kit B samples on the other "
               "(see the table at the sample table, station 2).")
    if value is not None:
        opt = next(o for o in step["options"] if str(o["value"]) == str(value))
        out.append(f"    - **Suggested: {text(opt['text'])}**")
    out.append(f"    - Any option lets you go on: a decision is recorded in the Lab Notebook, not marked. {why}")
    return out


def r_download(step) -> list[str]:
    out = [f"**{stop(text(step['labels']['title']))}** Tick the index pairs that are on your tube labels (the labels are on the same screen), "
           "then press the copy button. The order of the list changes from game to game; these are the eight to tick:"]
    for name, (udi, pair) in INDEXES.items():
        out.append(f"    - `{pair}` ({name}, {udi})")
    out += ["    - A wrong tick costs nothing: the screen says how many ticked pairs are not on your tubes and how many of your tubes are missing.",
            "    - Why: every read pair carries its sample's index pair, and that is how reads pooled on one flow cell are sorted back "
            "(demultiplexing). The other eight pairs belong to other libraries of the run. The data drive now holds the raw reads; "
            "it is carried by hand until the pipeline is automated and then stays in the top bar to the end of the game."]
    return out


def r_split() -> list[str]:
    """The fixed tube split and what it gives later: printed under the sample table's station (nothing is chosen there)."""
    a, b = kits(SUGGESTED_MASK)
    out = [
        f"**The tube split (fixed).** Kit A: tubes {', '.join(map(str, a))}. Kit B: tubes {', '.join(map(str, b))}. "
        "In solo play the trainee has Kit A and the partner Kit B.",
        "    - Each kit gets one culture of every cell line and condition, so the kit is not tied to the cell line or to the "
        "condition, and DESeq2 can separate the three.",
        "    - The eight tubes: " + "; ".join(f"{t} = {s.replace('_', ' ')}" for t, s in enumerate(ALL, 1)) + ".",
        "",
        "    What the split gives later (real DESeq2 runs; genes with padj < 0.05, seven samples, tube "
        f"{FAILED_TUBE} left out). The second row is the other split that \"Jump to a station\" can load:",
        "",
        "    | Split | Kit A | Kit B | PC1 of the PCA separates | " + " | ".join(f"`{f}`" for _, f in DESIGNS) + " |",
        "    |---|---|---|---|" + "---|" * len(DESIGNS),
    ]
    for mask, name in SPLITS:
        ka, kb = kits(mask)
        pcs = pc1_split(mask)
        sep = " and ".join(PC1_WORDS[x] for x in pcs) + (" (the same thing in this split)" if len(pcs) > 1 else "")
        out.append(f"    | {name} | {', '.join(map(str, ka))} | {', '.join(map(str, kb))} | {sep} | " + " | ".join(n_sig(mask, d) for d, _ in DESIGNS) + " |")
    out += ["", "    Students run only `~ line + batch + condition` (ADR-0024); the Oracle's console then shows the first row "
            "of this table."]
    return out


def r_terminal(step, seq_id: str) -> list[str]:
    cid = step["console"]
    c = consoles[cid]
    check = CHECK.setdefault(cid, {"sequence": seq_id, "station": computers[seq_id]["id"], "talker": stations[seq_id]["id"], "checkpoint": CHECKPOINT_OF[seq_id],
                                   "commands": [], "optional": [], "files": {}})
    out = [f"**Console: {text(c['title'])}.**"]
    tasks = c.get("tasks", [])
    looks = [t for t in tasks if isinstance(t, dict) and "match" in t and not t.get("after")]
    # route tasks (`after`): listed in the numbered route right after their step (instructor's notes part 4)
    route_tasks = [t for t in tasks if isinstance(t, dict) and "match" in t and t.get("after")]
    notes = [text(t) for t in tasks if not (isinstance(t, dict) and "match" in t)]
    steps = c.get("steps", [])

    if cid == "auto":
        out += ["    Two files to complete, then one command. For each file: download it from the file box beside the terminal, change it in "
                "a plain text editor and load it back; or type `edit samplesheet.csv` (`edit params.yaml`) to change it in the built-in editor.",
                "",
                f"    `samplesheet.csv`: write the two FASTQ files of {ALL[-2]} (its row has only the sample name), add the row of "
                f"the missing tube ({ALL[-1]}) and write `auto` at the end of every row. All "
                f"eight tubes go in, the flagged one ({FAILED[0]}) too. The complete file:",
                *code(samplesheet(), "csv"),
                "    - Why: one row per sample tells the pipeline which two FASTQ files belong together. The flagged tube goes through "
                "too: what the pipeline measures after alignment settles its case. `auto` lets the pipeline find the strandedness of the library itself.",
                "",
                "    `params.yaml`: replace each `____`. The complete file:",
                *code(PARAMS, "yaml"),
                "    - Why: `fasta` and `gtf` are the genome and the annotation downloaded at the Alignment Starfield (same release); "
                "`trimmer` and `aligner` name the tools run by hand. They are the pipeline's defaults, but the file is the record of what was run.",
                "",
                "    Then launch:",
                *code([launch_command("auto")]),
                "    - Why: `-r 3.27.0` pins the release of the pipeline, `-profile docker` runs every tool from its container, and "
                "`-params-file` gives the choices above."]
        check["files"] = {"samplesheet.csv": "\n".join(samplesheet()) + "\n", "params.yaml": "\n".join(PARAMS) + "\n"}
        check["commands"] = [launch_command("auto")]
        return out
    if cid == "autode":
        out += ["    Two files to complete, then one command (file box, or `edit contrasts.csv` and `edit de_params.yaml`).",
                "",
                "    `contrasts.csv`: replace the four `____` of the row. For the design `~ line + batch + condition`:",
                *code(["id,variable,reference,target,blocking", CONTRAST_ROW], "csv"),
                "    - Why: `variable` is the column of the sample table that holds the condition; the reference group (sensitive) comes "
                "first here, the target (resistant) second; `blocking` lists the other columns of the design, joined with a semicolon. "
                "The file must describe the design run at the Oracle's console: with any other `blocking` the console warns when the "
                "file is saved, and the launch is refused.",
                "",
                "    `de_params.yaml`: replace the three `____`. The lines to complete:",
                *code(DE_PARAMS, "yaml"),
                "    - Why: the contrasts file you just wrote, the gene count table that nf-core/rnaseq made, and the annotation those "
                "counts were made with. The other lines stay as they are.",
                "",
                "    Then launch:",
                *code([launch_command("autode")]),
                "    - Why: the release is pinned again (`-r 2.0.0`); the profile `rnaseq_deseq2_gprofiler2` chooses DESeq2 for the "
                "statistics and g:Profiler for the enrichment. Without `-r` the console asks you to pin the release."]
        check["files"] = {"contrasts.csv": f"id,variable,reference,target,blocking\n{CONTRAST_ROW}\n", "de_params.yaml": {"replace": DE_PARAMS}}
        check["commands"] = [launch_command("autode")]
        return out

    for st in [s for s in steps if not s.get("optional")]:
        out += ["", f"    **{text(st['goal'])}**"]
        if st["id"] in R_ANSWERS:
            script, values = R_ANSWERS[st["id"]]
            path = f"scripts/{script}"
            out += [f"    Open the script (`edit {path}`, or the button of the file box), replace each `____`, save, then run it. "
                    "The lines with blanks become:",
                    *code(fill_script(script, values), "r"),
                    *code([f"Rscript {path}"])]
            check["commands"].append({"edit": path, "content": fill_script(script, values, whole=True), "run": f"Rscript {path}"})
        else:
            cmds = hint_commands(st)
            if st.get("command"):
                out.append("    The console gives this command whole (box \"Type this command:\"):")
            out += code(cmds)
            check["commands"] += cmds
        out.append("    What the blanks have to say:" if st["id"] in R_ANSWERS else "    What the command has to do:")
        out += [f"    - {text(r['text'])}" for r in st["requirements"]]
        for t in [t for t in route_tasks if t["after"] == st["id"]]:
            cmd = look_command(t)
            out += ["", f"    **{text(t['goal'])}**", *code([cmd])]
            if t.get("guide"):
                out.append(f"    Then open the guide under it, **{text(guides[t['guide']]['title'])}**, and turn every page.")
            check["commands"].append(cmd)
    if looks:
        out += ["", "    **Also needed: a look at a file.**" if steps else "    Type each command, then Enter:"]
        for t in looks:
            cmd = look_command(t)
            out += ["", f"    {stop(look_reason(t))}", *code([cmd])]
            check["commands"].append(cmd)
    if notes:
        out += ["", "    Worth doing, not needed to finish:"] + [f"    - {x}" for x in notes]
    optional = [s for s in steps if s.get("optional")]
    if optional:
        out += ["", "    Optional commands (for after class; the station is complete without them):"]
        for st in optional:
            out += [f"    - {text(st['goal'])}", *code(hint_commands(st), indent="      ")]
            check["optional"] += hint_commands(st)
    if cid == "deseq":
        out += ["",
                "    - The station is finished after one run. Any other design (`~ condition`, `~ line + condition`, "
                "`~ batch + condition`) is refused before R runs; the three terms may come in any order. After the run "
                "the console lists the genes at padj < 0.05 of all four designs, the student's marked \"← yours\". The result goes on "
                "to the volcano, the enrichment and the Flow Engine console (second pipeline, blocking `line;batch`).",
                "    - Any change outside the blanks is refused (\"is no longer as it was\"): restore the file with the file box."]
    return out


def r_controls() -> list[str]:
    ctl = pack(SUGGESTED_MASK)["designs"][REQUIRED_DESIGN]["summary"]["controls"]
    up = ", ".join(c["symbol"] for c in ctl if c["lfc"] > 0)
    down = ", ".join(c["symbol"] for c in ctl if c["lfc"] < 0)
    return ["**Your own volcano plot.** Seven genes carry a yellow ring. **Click EGFR and at least two more** of them; Next waits for that.",
            f"    - Higher in the resistant cells (right side): {up}. Lower (left side): {down}.",
            "    - Why: these are the genes of the story's ending. The growth-signal receptor EGFR and its activators rise; "
            "the pigment-cell programme falls."]


def render(step, seq_id: str, pca_value: str) -> list[str]:
    t = step["type"]
    if t == "mcq":
        return r_mcq(step)
    if t == "decision":
        return r_decision(step, pca_value)
    if t == "download":
        return r_download(step)
    if t == "terminal":
        return r_terminal(step, seq_id)
    if t == "controls":
        return r_controls()
    if t == "microscope":
        sc = scenes[step["scene"]]
        return [f"**Magic Microscope: {text(sc['title'])}** ({len(sc['steps'])} steps). Press Step until the last one: Next waits for it."]
    if t == "guide":
        g = guides[step["guide"]]
        return [f"**Guide: {stop(text(g['title']))}** Turn every page (Next page): Next waits for the last page."]
    if t == "chart":
        return [f"Chart: {CHART_NAMES.get(step['chart'], step['chart'])}. Nothing to answer."]
    if t == "report":
        return ["**The grid of the 16 real FastQC reports.** Click a row to open its report. Nothing to answer here, "
                f"but look for the tube with a flag that no other tube has: the next question asks for it (tube {FAILED_TUBE})."]
    raise ValueError(t)


# ---------------------------------------------------------------------------------------------------------
pca_factors = pc1_split(SUGGESTED_MASK)
assert len(pca_factors) == 1, "the game's split no longer has one factor on PC1"
pca_value = PCA_OPTION[pca_factors[0]]

overview, body, n_station = [], [], 0
for act, fname, act_intro in ACTS:
    body += [f"## {act}", "", act_intro, ""]
    for seq in load(fname):
        n_station += 1
        st = stations[seq["id"]]
        room = rooms[st["room"]]
        title = text(seq["title"])
        assert seq["id"] in PART, f"no explanation for {seq['id']}"
        types = [s["type"] for s in seq["steps"]]
        does = [f"{types.count('mcq')} question{'s' if types.count('mcq') != 1 else ''}"] if "mcq" in types else []
        does += [label for kind, label in HANDS if kind in types]
        overview.append(f"| {n_station} | {title} | {text(st['name'])} | {text(room['name'])} ({DECKS[room['deck']]}) | "
                        f"{('`' + seq['completes'] + '`') if seq.get('completes') else '—'} | {', '.join(does) or 'reading only'} |")
        pc = computers.get(seq["id"])
        body += [f"### {n_station}. {title}", "",
                 f"Where: **{text(st['name'])}**"
                 + (f" (who explains) and **{text(pc['name'])}** (the computer)" if pc else "")
                 + f", {text(room['name'])}."
                 + (f" Opens after checkpoint `{seq['requires']}`." if seq.get("requires") else "")
                 + (f" Gives checkpoint `{seq['completes']}`." if seq.get("completes") else " Gives no checkpoint."), "",
                 f"> {PART[seq['id']]}", ""]
        w = next((i for i, x in enumerate(seq["steps"]) if x["type"] in WORK_STEPS), None)
        after_work = pc is not None and w is not None and w + 1 < len(seq["steps"])
        k, pending = 0, []

        def flush():
            global k
            if pending:
                k += 1
                body.append(f"{k}. Read: " + ", ".join(f"\"{p}\"" for p in pending) + ".")
                pending.clear()

        for i_step, step in enumerate(seq["steps"]):
            if pc and i_step == w:
                flush()
                body += ["", f"    *Finish, then go to **{text(pc['name'])}** (the gold marker shows it). It was locked until now; it opens its screen at once.*", ""]
            if pc and w is not None and i_step == w + 1:
                flush()
                body += ["", f"    *Finish, then go back to **{text(st['name'])}** for the questions about what you found.*", ""]
            if step["type"] == "info":
                pending.append(text(step.get("title")))
                continue
            flush()
            k += 1
            if step["type"] == "info":
                lines = [f"Read: \"{text(step.get('title'))}\"."]
            else:
                lines = render(step, seq["id"], pca_value)
            body.append(f"{k}. {lines[0]}")
            body += lines[1:]
        flush()
        if seq["id"] == "briefing_allocation":  # nothing is chosen at the sample table: the fixed split, for the instructor
            k += 1
            lines = r_split()
            body.append(f"{k}. {lines[0]}")
            body += lines[1:]
        body.append("")

quiz = []
for q in load("quizzes.yaml"):
    ok = next(o for o in q["options"] if o.get("correct"))
    quiz += [f"- **{text(q['prompt'])}** → {text(ok['text'])}. {text(q['explain'])}"]

lines = [
    "# Cheatsheet: every answer and command that finishes the game",
    "",
    f"> Generated {dt.date.today().isoformat()} by `app/tools/content-report/cheatsheet.py` from the content files"
    " (`app/packages/content/data/`) and the scenario packs. Do not edit by hand: rerun the script after content changes.",
    "",
    "The instructor's copy: it holds every answer, so keep it away from students. It is not part of the classroom build.",
    "Stations are listed in the order of the path. Each one starts with a short explanation of what it teaches.",
    "",
    "## How the game lets you go on",
    "",
    "- A gold marker shows where to go next; the Lab Notebook (key N) has the station map. Talk with E or Space, or click.",
    "- **A station with a computer is three short visits** (since 2026-11-23): the character explains, the computer opens its"
    " terminal at once, and the character then asks about the result. The computer is locked until the character has explained"
    " the task; the gold marker always shows which of the two is next. Dr. Vega stands beside whichever of her stations is next.",
    "- **Next** goes to the next step; on the last step of a visit the button reads **Finish**. The checkpoint is given at the end"
    " of the last visit.",
    "- **Info pages and charts**: nothing to do.",
    "- **Questions**: the answer below is the correct one. A wrong answer shows why it is wrong and still lets you go on.",
    "- **Decisions**: no wrong answer; the choice is recorded in the Lab Notebook.",
    "- **Guides**: turn every page. **Magic Microscope**: press Step until the last step. Next waits for both.",
    "- **Consoles**: Finish waits until every listed command has run.",
    "- At a console: ↑ brings back the last command, Tab completes a file name, `clear` empties the screen, and the hint button"
    " gives one more hint each time (the last one is the full answer). `edit FILE` opens a file in the built-in editor.",
    "- To start in the middle: the title screen has \"Jump to a station\" (instructor preview), which starts solo with all"
    " earlier checkpoints done. Its design \"crossed\" is the tube split of every game.",
    "",
    "## The path at a glance",
    "",
    "| # | Station | Talk to | Where | Checkpoint | What you do |",
    "|---|---|---|---|---|---|",
    *overview,
    "",
    *body,
    "## Quizzes the Station Director can broadcast",
    "",
    "They are not part of the path: the Director sends them to the whole class from the Director console.",
    "",
    *quiz,
]
OUT.write_text("\n".join(lines).rstrip() + "\n")
print(f"wrote {OUT.relative_to(APP.parent)} ({n_station} stations)")
if "--json" in sys.argv:
    target = Path(sys.argv[sys.argv.index("--json") + 1])
    target.write_text(json.dumps(CHECK, indent=1))
    print(f"wrote {target}")
