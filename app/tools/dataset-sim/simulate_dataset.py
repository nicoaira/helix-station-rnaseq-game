#!/usr/bin/env python3
"""Simulated RNA-seq dataset of the game: transcript abundances for 16 libraries.

Story (fictitious): a new drug, HXS-6014, blocks BRAF V600E. In two melanoma
cell lines it stops the growth; after some weeks the cells grow again. Each
line gives four samples: two cultures of the sensitive cells and two of the
resistant cells derived from them (biological replicates; all grown with the
drug). Eight tubes.

Every tube is turned into a library twice, once with Kit A and once with Kit
B (version 3, ADR-0010): the game later takes, for each tube, the library of
the kit the players chose. The kit differences are made in the reads
(rnaseq-readsim's library biases: fragment GC preference, fragment length,
library complexity) and, for Kit B, a gene-specific capture efficiency
(KIT_CAPTURE_SD). One tube (FAILED_SAMPLE) has degraded RNA in both versions:
strong 3' bias, short inserts, low complexity, fewer reads. It fails QC.

What is real and what is not
- Starting point: the published FPKM of three BRAF V600E melanoma lines grown
  without drug (M229, M238, SK-MEL-28; GEO GSE65185, Hugo et al. 2015).
  Their mean (log scale) is the common melanoma baseline; each simulated line
  keeps the pattern of one real line's differences from that mean (M229 and
  M238), scaled by LINE_SCALE and softly capped at LINE_CAP, so the lines are
  more alike than the real ones (moderate differences in many genes, no huge
  ones). Line names are invented (HM27, HM41).
- The resistant/sensitive difference has three parts:
  * the signature (signature.tsv): real genes, the direction published for
    resistant melanoma lines, tidy sizes; EGFR and its ligands up,
    pigmentation genes down;
  * a background response without a common theme: SMALL_FRAC of the other
    expressed genes change a little (normal, SMALL_SD), BIG_FRAC change a lot
    (normal, BIG_SD). Genes of the GO terms the story's enrichment rests on
    (protected_genes.tsv) are left out, so random changes cannot blur them;
  * each line responds a little differently (RESP_LINE_SD, SIG_LINE_SD).
- Every culture differs a little from the next (NOISE_SD, log2); counting
  noise comes later, from sampling the reads.
- Counts and reads are simulated. Nothing here is a measurement.

Model, per gene g, line l, condition c, sample s (log2 scale)
  base(g,l) = mean_g + LINE_CAP * tanh(LINE_SCALE * dev(g,l) / LINE_CAP)   (LINE_SCALE * dev if LINE_CAP = 0)
  expr      = base + [c = resistant] * (effect(g) + line_effect(g,l)) + noise(g,s)
  Kit B library: expr + capture(g), capture(g) ~ N(0, KIT_CAPTURE_SD), the same in every Kit B library
A gene's abundance goes to its transcripts: CANONICAL_SHARE to the transcript
tagged Ensembl_canonical in GENCODE, the rest in equal parts to the others.
Library sizes are drawn around DEPTH_MEAN read pairs (technical variation);
the read-level settings of each kit are in KITS (passed to rnaseq-readsim by
make_reads.sh).

Usage:
  python3 -I simulate_dataset.py [--env local.env] [--out DIR] [--set NAME=VALUE ...] [--genes-only]
local.env (not in git) names FPKM_MATRIX, GTF and OUT. --genes-only writes
genes_truth.tsv and design.json only (for tuning with check_dataset.R).
Outputs: <sample>.kit<A|B>.abundance.tsv, genes_truth.tsv, design.json.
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
SEED = 20261114
# the three published lines whose mean is the baseline
PUBLISHED = ["M229-DMSO2D", "M238-DMSO2D", "SKMel28-DMSO"]
# invented line names (HM = Helix melanoma); the published line whose pattern each one keeps
LINES = [("HM27", "M229-DMSO2D"), ("HM41", "M238-DMSO2D")]
CONDITIONS = ["sensitive", "resistant"]
REPLICATES = 2
# the tube whose RNA was degraded (tube 6 in tube order): it fails QC and is left out of the analysis
FAILED_SAMPLE = "HM41_sensitive_rep2"
# read-level settings of each library kit (rnaseq-readsim options); molecules as a multiple of the read pairs
KITS = {
    "A": {"fragment_mean": 190, "fragment_sd": 55, "gc_bias_center": 0.50, "gc_bias_width": 0.22,
          "hexamer_bias": 1.0, "degradation": 5000, "molecules_per_read": 6.0},
    "B": {"fragment_mean": 160, "fragment_sd": 50, "gc_bias_center": 0.40, "gc_bias_width": 0.12,
          "hexamer_bias": 1.0, "degradation": 5000, "molecules_per_read": 3.0},
}
# what degraded RNA does to a library, whatever the kit
FAILED = {"fragment_mean": 125, "fragment_sd": 40, "degradation": 350, "molecules_per_read": 0.35, "depth_factor": 0.55}
PARAMS = {
    "LINE_SCALE": 0.8,  # how far the lines sit from their common baseline (1 = as far as the published lines)
    "LINE_CAP": 1.0,  # log2; if > 0, large line differences are compressed towards this size (soft cap, tanh)
    "NOISE_SD": 0.15,  # log2; two cultures of one line
    "SMALL_FRAC": 0.45,  # share of the other expressed genes with a small response
    "SMALL_SD": 0.45,
    "BIG_FRAC": 0.03,  # share with a large response
    "BIG_SD": 1.2,
    "RESP_LINE_SD": 0.15,  # log2; each line's response around the common one (background genes)
    "SIG_LINE_SD": 0.12,  # the same for the signature genes
    "UP_FLOOR": 1.5,  # FPKM in sensitive cells for signature genes that go up
    "DOWN_FLOOR": 8.0,  # FPKM in sensitive cells for signature genes that go down
    "MIN_EXPR": 0.05,  # FPKM below this in all three published lines: not expressed (no reads)
    "PSEUDO": 0.1,  # FPKM added before taking logs
    "CANONICAL_SHARE": 0.8,
    "DEPTH_MEAN": 25_000_000,
    "DEPTH_SD": 1_800_000,
    "DEPTH_MIN": 21_500_000,
    "DEPTH_MAX": 28_500_000,
    "KIT_CAPTURE_SD": 0.35,  # log2; gene-specific capture efficiency of Kit B relative to Kit A
}


def read_env(path: Path) -> dict[str, str]:
    env = {}
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"')
    return env


def read_table(name: str) -> list[list[str]]:
    rows = []
    for line in (HERE / name).read_text().splitlines():
        if line.startswith("#") or not line.strip():
            continue
        rows.append(line.split("\t"))
    return rows[1:]  # drop the header


def read_signature() -> dict[str, float]:
    sig = {}
    for gene, direction, lfc, *_ in read_table("signature.tsv"):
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
    ap.add_argument("--out", type=Path, help="output folder (default: OUT of the env file)")
    ap.add_argument("--set", action="append", default=[], metavar="NAME=VALUE", help="override a parameter (repeatable)")
    ap.add_argument("--genes-only", action="store_true", help="write genes_truth.tsv and design.json only")
    args = ap.parse_args()
    env = read_env(args.env)
    P = dict(PARAMS)
    for item in args.set:
        k, v = item.split("=", 1)
        if k not in P:
            sys.exit(f"unknown parameter {k}; known: {', '.join(P)}")
        P[k] = type(P[k])(float(v)) if isinstance(P[k], int) else float(v)
    out = args.out or Path(env["OUT"])
    out.mkdir(parents=True, exist_ok=True)

    sig = read_signature()
    protected = {row[0] for row in read_table("protected_genes.tsv")}
    real = read_fpkm(Path(env["FPKM_MATRIX"]), PUBLISHED)
    print(f"[sim] reading {Path(env['GTF']).name} …", file=sys.stderr, flush=True)
    gtf = read_gtf(Path(env["GTF"]))
    genes = sorted(g for g in real if g in gtf and (max(real[g]) >= P["MIN_EXPR"] or g in sig))  # signature genes get a floor below
    missing = [g for g in sig if g not in genes]
    if missing:
        sys.exit(f"signature genes without baseline or annotation: {missing}")

    # separate random streams: changing one part of the model does not reshuffle the others
    rng_line, rng_resp, rng_noise, rng_depth, rng_kit = (random.Random(SEED + k) for k in range(1, 6))
    lg = lambda x: math.log2(x + P["PSEUDO"])  # noqa: E731

    # ---- baseline of each line (log2 FPKM)
    base: dict[str, list[float]] = {}
    for g in genes:
        logs = [lg(x) for x in real[g]]
        mean = sum(logs) / 3
        devs = [logs[PUBLISHED.index(col)] - mean for _, col in LINES]
        if P["LINE_CAP"] > 0:  # keep moderate differences, compress the very large ones (genes on in one line, off in another)
            devs = [P["LINE_CAP"] * math.tanh(P["LINE_SCALE"] * d / P["LINE_CAP"]) for d in devs]
        else:
            devs = [P["LINE_SCALE"] * d for d in devs]
        row = [mean + d for d in devs]
        if g in sig:
            floor = lg(P["UP_FLOOR"] if sig[g] > 0 else P["DOWN_FLOOR"])
            row = [max(v, floor) for v in row]
        base[g] = row

    # ---- the resistant/sensitive difference
    effect: dict[str, float] = {}
    kind: dict[str, str] = {}
    line_effect: dict[str, list[float]] = {}
    for g in genes:
        u, z_small, z_big = rng_resp.random(), rng_resp.gauss(0, 1), rng_resp.gauss(0, 1)
        z_line = [rng_resp.gauss(0, 1) for _ in LINES]
        if g in sig:
            effect[g], kind[g] = sig[g], "signature"
            line_effect[g] = [P["SIG_LINE_SD"] * z for z in z_line]
            continue
        if g in protected:
            effect[g], kind[g] = 0.0, "protected"
        elif u < P["BIG_FRAC"]:
            effect[g], kind[g] = P["BIG_SD"] * z_big, "big"
        elif u < P["BIG_FRAC"] + P["SMALL_FRAC"]:
            effect[g], kind[g] = P["SMALL_SD"] * z_small, "small"
        else:
            effect[g], kind[g] = 0.0, "none"
        line_effect[g] = [P["RESP_LINE_SD"] * z for z in z_line] if kind[g] in ("big", "small") else [0.0] * len(LINES)

    # ---- per-sample expression (FPKM-like); tube order: line, condition, replicate
    tubes = [(name, c, r) for name, _ in LINES for c in CONDITIONS for r in range(1, REPLICATES + 1)]
    samples = [f"{name}_{c}_rep{r}" for name, c, r in tubes]
    assert FAILED_SAMPLE in samples
    expr: dict[str, list[float]] = {}
    for g in genes:
        row = []
        for name, c, _ in tubes:
            li = [n for n, _ in LINES].index(name)
            v = base[g][li] + (effect[g] + line_effect[g][li] if c == "resistant" else 0.0) + rng_noise.gauss(0, P["NOISE_SD"])
            row.append(max(0.0, 2**v - P["PSEUDO"]))
        expr[g] = row
    # ---- Kit B's gene-specific capture efficiency (log2), the same in every Kit B library
    capture = {g: rng_kit.gauss(0, P["KIT_CAPTURE_SD"]) for g in genes}

    # ---- transcripts
    if not args.genes_only:
        for (si, s), kit in ((x, k) for x in enumerate(samples) for k in KITS):
            rows, total = [], 0.0
            for g in genes:
                x = expr[g][si] * (2 ** capture[g] if kit == "B" else 1.0)
                if x <= 0:
                    continue
                txs = gtf[g][1]
                canon = [t for t, c in txs if c] or [txs[0][0]]
                others = [t for t, _ in txs if t not in canon]
                share = P["CANONICAL_SHARE"] if others else 1.0
                rows += [(t, x * share / len(canon)) for t in canon]
                rows += [(t, x * (1 - share) / len(others)) for t in others]
                total += x
            with open(out / f"{s}.kit{kit}.abundance.tsv", "w") as f:
                f.write("transcript_id\ttpm\n")
                for t, v in rows:
                    f.write(f"{t}\t{v * 1e6 / total:.6g}\n")

    with open(out / "genes_truth.tsv", "w") as f:
        f.write("gene_id\tgene_name\tkind\timposed_log2fc\tkitB_capture_log2\t" + "\t".join(samples) + "\n")
        for g in genes:
            f.write(f"{gtf[g][0]}\t{g}\t{kind[g]}\t{effect[g]:.4g}\t{capture[g]:.4g}\t" + "\t".join(f"{x:.4g}" for x in expr[g]) + "\n")

    design = {
        "seed": SEED,
        "version": 3,
        "note": "Simulated. Line patterns from GEO GSE65185 (two of three published melanoma lines, scaled); two cultures per line and "
        "condition. The resistant/sensitive difference is the signature (signature.tsv) plus a background response without a common "
        "theme. Every tube is made into a library with Kit A and with Kit B; one tube has degraded RNA.",
        "parameters": P,
        "kits": KITS,
        "failed": {"sample": FAILED_SAMPLE, **FAILED},
        "samples": [{"tube": i + 1, "sample": s, "line": name, "condition": c, "replicate": r, "failed_qc": s == FAILED_SAMPLE}
                    for i, (s, (name, c, r)) in enumerate(zip(samples, tubes))],
        "libraries": [],
    }
    for si, s in enumerate(samples):
        for ki, kit in enumerate(KITS):
            depth = rng_depth.gauss(P["DEPTH_MEAN"], P["DEPTH_SD"])
            while not P["DEPTH_MIN"] <= depth <= P["DEPTH_MAX"]:  # redraw (clipping would give suspiciously round numbers)
                depth = rng_depth.gauss(P["DEPTH_MEAN"], P["DEPTH_SD"])
            settings = dict(KITS[kit])
            if s == FAILED_SAMPLE:
                depth *= FAILED["depth_factor"]
                settings.update({k: v for k, v in FAILED.items() if k != "depth_factor"})
            depth = int(depth)
            molecules = int(settings.pop("molecules_per_read") * depth)
            design["libraries"].append({"sample": s, "kit": kit, "tube": si + 1, "read_pairs": depth, "read_seed": SEED + 100 + 2 * si + ki,
                                        "library_molecules": molecules, **settings})
    (out / "design.json").write_text(json.dumps(design, indent=1) + "\n")
    counts = {k: sum(1 for g in genes if kind[g] == k) for k in ("signature", "big", "small", "protected", "none")}
    print(f"[sim] {len(genes)} expressed genes: " + ", ".join(f"{k} {v}" for k, v in counts.items()), file=sys.stderr)
    for lib in design["libraries"]:
        print(f"  {lib['sample']}\tKit {lib['kit']}\t{lib['read_pairs']:,} read pairs", file=sys.stderr)


if __name__ == "__main__":
    main()
