# Experiment — is the "Checkpoint Protocol" true to real Nextflow?

> Date: 2026-11-08 · Status: **complete** · Raw captures (sanitised):
> `app/tools/nfcore-capture/captured/rnaseq-3.27.0_nextflow-26.04.6/` ·
> Reference distilled from it: `docs/science/nfcore-rnaseq-reference.md`

## Question

The game asks students to configure nf-core/rnaseq one stage at a time,
appending to `params.yaml` and relaunching with `-resume` (lore:
`docs/lore/world-bible.md` §3). Does real Nextflow behave the way the game
will show — earlier work cached, only new work executed?

## Method

nf-core/rnaseq 3.27.0 (latest release), Nextflow 26.04.6, `-profile
test,docker` (yeast test data, 5 samples), all runs in one launch directory:

| Pass | Configuration | Purpose |
|---|---|---|
| A | `params.yaml`: `skip_alignment: true`, `skip_pseudo_alignment: true` | "QC + trimming chamber" only |
| B | full default path, `-resume` | "next chamber" — does A's work get reused? |
| C | as B + `--extra_trimgalore_args '--quality 30'`, `-resume` | change an earlier stage's parameter |
| D | identical to C, `-resume`, ANSI log rendered | what a human sees; what never caches |

Logs were captured in classic (`-ansi-log false`) and ANSI form, with
Nextflow's agent-detection variables unset (see Finding 5).

## Findings

1. **Boolean flags on the command line fail on Nextflow 26.04.** Both
   `--skip_alignment` and `--skip_alignment true` stop at validation:
   `* --skip_alignment (true): Value is [string] but should be [boolean]`.
   A YAML `-params-file` works (as does `NXF_SYNTAX_PARSER=v1`).
   → The game's params-file mechanic is *the* correct way to drive this
   release, not just a teaching device.
2. **Resume works, but not perfectly stage-by-stage.** A → B: 25 of A's 47
   tasks were reused (`Cached process >`): linting, FastQC (raw), Trim Galore,
   post-trim linting, the Salmon index. Reference preparation re-ran because
   enabling alignment turns on GTF filtering (`CUSTOM_GTFFILTER`), which
   changes the annotation file every downstream task receives.
3. **Changing an earlier parameter invalidates everything downstream.** C:
   Trim Galore re-ran with `--quality 30` and so did all 213 tasks that depend
   on its output; 21 cached (references, raw QC). Effect on data: WT_REP1 pairs
   removed as too short rose from **0.43% to 5.73%**.
4. **MultiQC never caches** (its inputs include per-run summaries): D re-ran
   only MultiQC — `Succeeded: 1, Cached: 233, CPU hours 0.5 (98.2% cached)`
   (footer from the first capture; see the [UNVERIFIED] note in the reference).

**Reproduction:** an independent end-to-end run of
`app/tools/nfcore-capture/capture.sh` the same evening reproduced the classic
logs exactly (A 47 submitted; B 25 cached / 209 submitted; C 21 cached / 213
submitted) and the trimming numbers (434 vs 5,730 short pairs).
5. **Nextflow changes its log format for AI agents.** When `CLAUDECODE` (or
   `AI_AGENT`) is set, Nextflow 26.04 switches to an "agent logging mode"
   (`[PIPELINE] …`, `[SUCCESS] completed=209 failed=0 cached=25`) that never
   prints cached tasks. Fixtures must be captured with those variables unset.

Timings: A 2 min 11 s (47 tasks), B 3 min 51 s (234 tasks), C 3 min 48 s,
D 1 min 4 s. Disk: ~1.3 GB work dir + ~1.2 GB new container images.

## Consequences for the game

- **Keep the Checkpoint Protocol**, with the honest nuance now written into the
  lore: unchanged tasks show as cached; when a new stage changes what an
  earlier step must produce, that step and its descendants re-run, and the
  console explains why. This is a better lesson about caching than a perfectly
  clean replay would be.
- Use Finding 1 as a real error message in the Launch Bay (students who type
  `--skip_alignment` get the genuine validation error and a hint).
- Use Finding 3 as a consequence demo in the Trimming Mill (stricter trimming
  → more reads discarded, real numbers).
- Terminal replay draws on the captured classic and ANSI logs; sample names
  are substituted with the airway samples, process names and formats stay real.
- Capture tooling must unset `CLAUDECODE`/`AI_AGENT`; recorded in the
  `nfcore-rnaseq-reference` skill and the capture script.

## Caveats

- Test-profile data are yeast and tiny; task counts for the human airway
  scenario will differ (more reference work, same structure).
- Runs that start without `--transcript_fasta` may cache more of the reference
  steps across A → B (inferred from code, not run).
