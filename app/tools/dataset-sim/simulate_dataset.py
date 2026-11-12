#!/usr/bin/env python3
"""Simulated RNA-seq dataset of the game: transcript abundances for eight libraries.

Story (fictitious): a new drug blocks BRAF V600E. In four melanoma cell lines
it stops the growth; after some weeks the cells grow again. Each line gives
two samples: the sensitive cells and the resistant cells derived from them.

What is real and what is not
- Baseline expression of three lines: the published FPKM of three BRAF V600E
  melanoma lines grown without drug (M229, M238, SK-MEL-28; GEO GSE65185,
  Hugo et al. 2015). The fourth line is a blend of the three with noise.
  The simulated lines carry invented names: they are not those lines.
- The difference between resistant and sensitive cells is imposed from
  signature.tsv: real genes, the published direction, tidy sizes, the same in
  every line. Every other gene differs only by noise.
- Counts and reads are simulated. Nothing here is a measurement.

Model, per gene g, line l, condition c, sample s
  expr = baseline(g, l) * 2^(signature(g) if c is resistant) * 2^noise(g, s)
  noise ~ Normal(0, NOISE_SD) on the log2 scale (cells of one line, grown twice)
  signature genes get a floor so that the change is visible in every line:
  UP genes at least UP_FLOOR in sensitive cells, DOWN genes at least DOWN_FLOOR.
A gene's abundance goes to its transcripts: CANONICAL_SHARE to the transcript
tagged Ensembl_canonical in GENCODE, the rest in equal parts to the others.
Library sizes are drawn around DEPTH_MEAN read pairs (technical variation).

Usage:  python3 -I simulate_dataset.py --env local.env
local.env (not in git) names: FPKM_MATRIX, GTF, OUT.
Outputs in OUT: <sample>.abundance.tsv, genes_truth.tsv, design.json.
"""
from __future__ import annotations

import argparse
import gzip
import json
import math
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEED = 20261112
# invented line names (HM = Helix melanoma); the published baseline each one starts from
LINES = [("HM27", "M229-DMSO2D"), ("HM41", "M238-DMSO2D"), ("HM58", "SKMel28-DMSO"), ("HM73", None)]
CONDITIONS = ["sensitive", "resistant"]
NOISE_SD = 0.15  # log2; biological noise between two cultures of one line
LINE_FC_SD = 0.12  # log2; a line's own deviation from the tidy signature value
BLEND_SD = 0.6  # log2; how far the blended fourth line may sit from the mean of the three
UP_FLOOR = 1.5  # FPKM in sensitive cells for genes that go up
DOWN_FLOOR = 8.0  # FPKM in sensitive cells for genes that go down
MIN_EXPR = 0.05  # FPKM below this is treated as not expressed (no reads)
CANONICAL_SHARE = 0.8
DEPTH_MEAN, DEPTH_SD, DEPTH_MIN, DEPTH_MAX = 25_000_000, 2_200_000, 21_000_000, 29_500_000


def read_env(path: Path) -> dict[str, str]:
    env = {}
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"')
    return env


def read_signature() -> dict[str, float]:
    sig = {}
    for line in (HERE / "signature.tsv").read_text().splitlines():
        if line.startswith("#") or line.startswith("gene\t") or not line.strip():
            continue
        gene, direction, lfc, *_ = line.split("\t")
        value = float(lfc)
        assert (value > 0) == (direction == "up"), gene
        sig[gene] = value
    return sig


def read_fpkm(path: Path, columns: list[str]) -> dict[str, list[float]]:
    opener = gzip.open if str(path).endswith(".gz") else open
    with opener(path, "rt") as f:
        header = f.readline().rstrip("\n").split("\t")
        idx = [header.index(c) for c in columns]
        out = {}
        for line in f:
            p = line.rstrip("\n").split("\t")
            out[p[0]] = [float(p[i]) for i in idx]
    return out


def read_gtf(path: Path):
    """gene_name -> (gene_id, [(transcript_id, is_canonical)]) from the transcript lines of a GENCODE GTF."""
    genes: dict[str, tuple[str, list[tuple[str, bool]]]] = {}
    ids: dict[str, str] = {}
    attr = re.compile(r'(gene_id|transcript_id|gene_name) "([^"]+)"')
    with open(path) as f:
        for line in f:
            if line.startswith("#"):
                continue
            p = line.split("\t", 9)
            if p[2] != "transcript":
                continue
            a = dict(attr.findall(p[8]))
            name, gid = a["gene_name"], a["gene_id"]
            # a few names are used by two gene ids (e.g. on chrX and chrY): keep the first
            if ids.setdefault(name, gid) != gid:
                continue
            genes.setdefault(name, (gid, []))[1].append((a["transcript_id"], 'tag "Ensembl_canonical"' in p[8]))
    return genes


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--env", type=Path, default=HERE / "local.env")
    args = ap.parse_args()
    env = read_env(args.env)
    out = Path(env["OUT"])
    out.mkdir(parents=True, exist_ok=True)
    rng = random.Random(SEED)

    sig = read_signature()
    real = read_fpkm(Path(env["FPKM_MATRIX"]), [c for _, c in LINES if c])
    print(f"[sim] reading {Path(env['GTF']).name} …", file=sys.stderr, flush=True)
    gtf = read_gtf(Path(env["GTF"]))
    genes = sorted(g for g in real if g in gtf)
    missing = [g for g in sig if g not in genes]
    if missing:
        sys.exit(f"signature genes without baseline or annotation: {missing}")

    # ---- baseline of each line (FPKM)
    baseline: dict[str, list[float]] = {}
    for g in genes:
        three = real[g]
        logs = [math.log2(x + 0.01) for x in three]
        blend = 2 ** (sum(logs) / 3 + rng.gauss(0, BLEND_SD)) if max(three) >= MIN_EXPR else 0.0
        baseline[g] = [*three, blend]

    # ---- per-sample gene expression
    samples = [f"{name}_{c}" for name, _ in LINES for c in CONDITIONS]
    expr: dict[str, list[float]] = {}
    line_fc = {g: [v + rng.gauss(0, LINE_FC_SD) for _ in LINES] for g, v in sig.items()}
    for g in genes:
        row = []
        for li in range(len(LINES)):
            base = baseline[g][li]
            if g in sig:
                base = max(base, UP_FLOOR if sig[g] > 0 else DOWN_FLOOR)
            for c in CONDITIONS:
                x = base * (2 ** line_fc[g][li] if g in sig and c == "resistant" else 1.0)
                row.append(x * 2 ** rng.gauss(0, NOISE_SD) if x >= MIN_EXPR else 0.0)
        expr[g] = row

    # ---- transcripts
    for si, s in enumerate(samples):
        with open(out / f"{s}.abundance.tsv", "w") as f:
            f.write("transcript_id\ttpm\n")
            total = 0.0
            rows = []
            for g in genes:
                x = expr[g][si]
                if x <= 0:
                    continue
                txs = gtf[g][1]
                canon = [t for t, c in txs if c] or [txs[0][0]]
                others = [t for t, _ in txs if t not in canon]
                share = CANONICAL_SHARE if others else 1.0
                for t in canon:
                    rows.append((t, x * share / len(canon)))
                for t in others:
                    rows.append((t, x * (1 - share) / len(others)))
                total += x
            for t, v in rows:
                f.write(f"{t}\t{v * 1e6 / total:.6g}\n")

    with open(out / "genes_truth.tsv", "w") as f:
        f.write("gene_id\tgene_name\timposed_log2fc\t" + "\t".join(samples) + "\n")
        for g in genes:
            if max(expr[g]) > 0:
                f.write(f"{gtf[g][0]}\t{g}\t{sig.get(g, 0)}\t" + "\t".join(f"{x:.4g}" for x in expr[g]) + "\n")

    design = {
        "seed": SEED,
        "note": "Simulated. Baselines from GEO GSE65185 (three published melanoma lines); the fourth line is a blend. "
        "The resistant/sensitive difference is imposed from signature.tsv.",
        "parameters": {k: v for k, v in globals().items() if k.isupper() and isinstance(v, (int, float))},
        "samples": [],
    }
    for si, s in enumerate(samples):
        depth = int(min(DEPTH_MAX, max(DEPTH_MIN, rng.gauss(DEPTH_MEAN, DEPTH_SD))))
        design["samples"].append({"sample": s, "line": s.split("_")[0], "condition": s.split("_")[1], "read_pairs": depth, "read_seed": SEED + 1 + si})
    (out / "design.json").write_text(json.dumps(design, indent=1) + "\n")
    expressed = sum(1 for g in genes if max(expr[g]) > 0)
    print(f"[sim] {len(genes)} genes with a baseline and an annotation, {expressed} expressed; {len(samples)} samples")
    for s in design["samples"]:
        print(f"  {s['sample']}\t{s['read_pairs']:,} read pairs")


if __name__ == "__main__":
    main()
