# ADR-0018 — One route for everyone: the Simple / Advanced switch is retired

- Status: **ACCEPTED** (instructor, 2026-11-27). The decisions under "Asked by the instructor" are
  the instructor's ticks and notes in the worksheet
  [`docs/pedagogy/single-route-review.md`](../../pedagogy/single-route-review.md) (v0.6, every item
  ticked), followed by "Done. Start the single route refactorization". Items 1–9 were applied
  earlier (commit 0a402ed); items 10–15 and the retirement of the switch were applied on
  2026-11-27. The choices under "How" are the author's and are **PROPOSED** until the instructor
  has played them.
- Supersedes in part [ADR-0007](ADR-0007-manual-first-pipeline.md): addendum D ("Two routes":
  steps, guide pages and manual options marked `advanced`, the Simple and Advanced settings), and
  the Advanced-only manual options of addendum G (FastQC's `--threads`).
- Supersedes in part [ADR-0009](ADR-0009-simulated-dataset.md): "Salmon on the class route" made
  the strand scene an Advanced page. The scene is now in the Salmon guide for everyone, shown and not
  assessed (instructor, 2026-11-25); the strand-check command stays optional. Salmon still counts
  with `--libType A`. *Changed 2026-12-02 by [ADR-0026](ADR-0026-trainees-build-stars-index-salmon-what-before-how.md)
  G: the scene moved to the going-deeper guide on Salmon's own index (still for everyone, not on
  the required path).*
- Supersedes in part [ADR-0012](ADR-0012-world-and-explanations-pass.md): the Microscope viewer's
  "Advanced detail". A scene step can still carry a `note`, shown to everyone; only the scenes of the
  "Going deeper" guides use it.
- Closes the number reserved in ADR-0019, ADR-0020 and ADR-0021.
- **Amendment A** (instructor's request, 2026-12-02) is **ACCEPTED**: tool manuals may have a Basic /
  Advanced view (section "Amendment A", after the Consequences).

## Context

Since 2026-11-12 (ADR-0007, addendum D) the game had two routes. Sequence steps, guide pages and
manual options could be marked `advanced`, and Microscope steps could carry a `detail` line. The
"Simple" setting skipped them (the class route); a button switched to "Advanced" (the detailed
route), for students who wanted more after class. The setting was kept per browser
(`ttt.guideLevel`).

Two routes meant two games to keep correct, two sets of station times, and a class in which students
saw different things at the same station. ADR-0017 removed the session plan, and ADR-0019 to
ADR-0024 rebuilt Act IV, so the Advanced material no longer matched the stations it hung from. The
single-route worksheet listed, station by station, what the Advanced view added and asked the
instructor to keep it out, bring it in, or take a middle way.

## Decision

### Asked by the instructor (worksheet v0.6, 2026-11-27)

1. **One route.** Every student sees every step, guide page, manual option and Microscope caption.
   There is no Simple / Advanced switch. *Changed 2026-12-02 by Amendment A (below): a tool manual
   may have a Basic / Advanced view; the route itself still has no switch.*
2. **Per station**, as ticked in the worksheet:

   | Item | Station | Choice | What changed |
   |---|---|---|---|
   | 1 | Welcome (`samples` scene) | Keep brief | The three detail lines go (a simulated study, illustrated counts, 14,171 genes compared). |
   | 2 | Liga | Keep brief; strandedness at Salmon | The page "Which strand?" (dUTP) and the two `cdna` detail lines go. |
   | 3 | Lumen | Keep brief | The two `sbs` and three `demux` detail lines go. |
   | 4 | Phred | Keep brief, plus the Q30 question | The practice file's quality chart, the duplication and sequence-content questions, the `qc_report` detail line and `--threads` go. The Q30 question stays. |
   | 5–9 | Cutter, STAR, Salmon, first launch, MultiQC Room | Include (with the instructor's changes) | Applied in 0a402ed. The STAR and Salmon manuals now show their index flags to everyone. |
   | 10 | The Sieve | Keep brief | The guide page "Why not ask for every sample?" goes. The guide's pipeline bullet names the Sieve's two numbers (10 and 3). |
   | 11 | The Oracle | Include | The page "First, fair comparisons", the depth scene and the 100-versus-200-reads question; the guide's depth page and "What DESeq() does, in order"; `lfcShrink()` in the DESeq2 manual. |
   | 12 | The Volcano | Middle ground | The scene "Building a volcano plot" is in the route. The guide page "Genes that are missing from the plot" goes: no gene is missing on the class split. |
   | 13 | Pathway Gardens | Include | Both questions (the background; Process A against Process B), the guide page "Reading the result with care", `minGSSize` / `maxGSSize` in the manual. |
   | 14 | Second launch | Middle ground | `de_params.yaml` gets the Sieve's two numbers as blanks; the manual keeps the filter and cut-off lines; `deseq2_shrink_lfc` goes. |
   | 15 | Final scene | Keep the pathway level | The `bypass` detail line goes. |

3. **Noticed while updating** (instructor: "fix this"): the second launch's guide and end-of-run
   line say "four scripts" (the Sieve's is the fourth); the course map's Act IV walk-through
   describes the Oracle of ADR-0024.

### What stays beside the route (unchanged, for after class)

- The three "Going deeper" guides (`deeper: true`): the reference files, how STAR's index is built
  and used, and Salmon's index. They are offered at the STAR and Salmon consoles and in the Lab
  Notebook's Library.
- The optional console steps (`optional: true`): `star.index`, `salmon.strand`, `salmon.index`. A
  station is complete without them. *(Since ADR-0026 A, 2026-12-01, `star.index` is required and
  the reference and STAR-index guides are pages of STAR's main guide. Since ADR-0026 G,
  2026-12-02, the optional steps are `salmon.index` then `salmon.strand`.)*
- The Lab Notebook replays the Microscope scenes and guides of finished stations.

### How (PROPOSED)

1. **Schema** (`content-schema.ts`): no `advanced` on steps, guide pages or manual options; no
   `detail` on Microscope steps (`note` stays). zod drops unknown keys silently, so a content test
   reads the raw YAML and refuses any `advanced:` or `detail:` key.
2. **Client**: the Simple / Advanced button is removed from the station dialogue, the guides, the
   manuals and the Microscope; `ui.guideLevel` leaves the store; the saved `ttt.guideLevel` is no
   longer read (an old value in a browser is ignored). `parts.ts` splits a sequence into brief, work
   and debrief without a step filter. The practice-file quality chart goes with its chart type
   (`fastqc`) and code.
3. **Tools**: `tools/content-report/advanced_route.py` and its output `docs/pedagogy/advanced-route.md`
   are retired. The cheatsheet has no "Advanced only" tag and calls the optional commands "for after
   class". `tools/dev/shoot-scene.mjs` has no `--advanced` flag.
4. **Item 14, the Sieve's rule in the pipeline.** One constant, `SIEVE` (10 reads in at least 3
   samples; `tools.ts`), is checked at the Sieve and at the second launch.
   - `de_params.yaml` has two more blanks, `filtering_min_abundance` and `filtering_min_samples`.
   - The launch refuses any other pair, with a text from `ui.yaml` (`de_filter_rule`).
   - The guide's table maps `00_filter.R` to `CUSTOM_MATRIXFILTER`, and the console's task and hints
     name the two numbers.
   - `capture_de.sh` writes them. The real nf-core/differentialabundance 2.0.0 run was recorded again
     on 2026-11-27 (13 tasks, 2 min 55 s), and `de_run.json` was rebuilt (ADR-0024, "Recording";
     F-DA-002, F-DA-003).
   - The game still shows the by-hand results in the pipeline's files (issue #5).
5. **Docs**: the course map (§4: one route, the table, the Act IV walk-through), `prototype-v0.md`,
   `classroom-model.md`, `game-design.md`, `evidence-and-misconceptions.md`, `docs/README.md`, the
   world bible (three lines), the facts ledger, the `microscope-storyboard` skill, the cheatsheet and
   the helper bot's index. ADR-0007, ADR-0009 and ADR-0012 carry a "superseded in part" line.

## Consequences

- **The route is longer.** The course map adds 4 minutes: +1 at the Volcano (its scene), +2 at the
  Pathway Gardens (two questions and a page), and +1 at the second launch (two blanks). The Oracle
  keeps its estimate of 14 minutes: it now has one run (ADR-0024) and the size-factor page, scene and
  question. That makes 228 minutes, plus the ending. The pedagogy review of 2026-11-27 added +1 at
  the QC Observatory (the Q30 question joins the route) and +1 at the Pathway Gardens, and widened
  the Oracle to 14–17: 230–233 minutes. Time it at the rehearsal.
- **No setting can shorten the route.** The instructor decides live how far the class goes
  (ADR-0017), and the course map names the questions that can become homework.
- **LO14 is explained in the route** before the DESeq2 script: size factors (page, scene, question)
  and what DESeq() does. This answers the gap noted in ADR-0012 ("LO14 has no class-route
  explanation").
- **Still open, for the instructor:**
  - The depth scene now plays twice at the Oracle (station, then guide page).
  - The by-hand enrichment uses clusterProfiler; ADR-0019 and the course map say g:Profiler
    (open-decisions Part C).
  - The world bible's "Two routes" lines and the v0.19 lines (see "Lore review") are lore canon:
    changed minimally, to be confirmed.
  - The theory scenes' numbers (`build_intro.R`, F-SIM-005/006) still keep the genes that pass with
    either kit (14,171). With the Sieve's rule, three captions of the depth scene would change in the
    last digits (size factor 1.036 → 1.035; normalised 38,589 → 38,594 and 40,567 → 40,570).
- **Reviews:** pedagogy and science (below, fixes applied), lore (below, fixes applied); the client
  needs the playtester.

## Amendment A — a Basic / Advanced view for tool manuals (instructor, 2026-12-02)

The instructor asked: "I want to simplify the salmon manual. I want an option basic/advanced that in
basic will show only the required options for the required task. Then the advance can show also the
options used for the optional tasks."

1. **What changes.** A manual in `manuals.yaml` may carry one `advanced:` block (summary, synopsis,
   options, examples, notes). The **Basic** view, the default, shows only the manual's main fields:
   what the required task needs. The **Advanced** view adds the block, its options in a second
   table ("More options"). Two buttons at the top of such a manual switch the view; the choice is
   kept in the browser (`ttt.manualLevel`). A manual without the block has no buttons.
2. **Salmon first.** Basic: `--alignments`, `--libType`, `--threads`, `--output` (the recorded
   count, ADR-0026 H). Advanced adds the options of the optional tasks (`--transcripts`, `--index`,
   `--kmerLen`, `--mates1 / --mates2`, `--skipQuant`) and the three that only the pipeline uses
   (`--targets`, `--decoys`, `--geneMap`). A content test keeps Basic equal to the recorded count's
   options and checks that every option of the optional steps' commands is in the manual.
3. **What stays.** The route is still one route: every student gets the same steps, guide pages,
   Microscope scenes and manuals, and no step or guide depends on the view. The content test still
   refuses `advanced:` on steps, guide pages, scene steps and single manual options. The helper
   bot's index holds the whole manual.

## Pedagogy review (2026-11-27)

Verdict: approve with fixes, all applied the same day:

- **Order.** The volcano scene comes before the guide and the plot by hand (demonstration before
  practice), and its three genes are Genes A–C, as on the first day: the Command Deck names them
  (the drawing showed EGFR, PMEL and SDHB). The Q30 question follows Phred's picture of a quality
  plot, not the tube-6 story. In `guide_deseq`, the depth scene and "What DESeq() does, in order"
  follow "Three calls"; that page names the negative binomial model and the Wald test, and its
  bullet on outliers and low counts moved to "Reading summary(res)" (the repeat is gone).
- **Questions.** The Oracle's page names normalisation before the question that uses the word; the
  question's third option is the TPM misconception. At the Pathway Gardens, Process B comes from a
  colleague's table made without the 10-gene rule, and the third option is "both pass 0.05".
- **Wording.** The Sieve guide's pipeline bullet, the enrichment guide's caution page (GSEA spelled
  out), the launch's `de_filter_rule` (why the numbers matter, with the script's variable names) and
  the second-launch guide's table row (`00_filter.R: min_abundance <- 10, min_samples <- 3`).
- **Time.** See Consequences.

## Science review (2026-11-27)

Verdict: approve with fixes. Item 14 holds: `CUSTOM_MATRIXFILTER` with 10 and 3 applies the Sieve's
rule (`rowSums(counts >= 10) >= 3`) to the same seven tubes. Fixed the same day:

- the `why_index` note gave the index builds as 31 minutes and 61 seconds; the recorded builds took
  33 minutes and 93 seconds (F-IDX-005, F-IDX-006);
- the `cdna` caveat says again what dUTP does (F-LIB-004);
- the enrichment guide's page "Reading the result with care" (terms that hold at least 10 of your
  genes; a term names a process, not where its genes were first studied) and the DESeq2 manual's
  `lfcShrink()` line;
- the facts ledger: the Wald default (F-DE-011), F-DE-015 (shrunken fold changes), F-ENRICH-004 (GSEA,
  verification pending), and in F-DA-003 the one remaining difference: the pipeline filters decimal
  counts and keeps 13,851 genes, the Sieve filters rounded counts and keeps 13,867.

**The Sieve and the fit, fixed (instructor, 2026-11-27: "Fix this").** The reviewer found that
`01_deseq2.R` fitted `de/gene_counts.tsv`, which the scenario builder had already filtered with its
own rule (10 reads in 3 samples *with either kit*: 14,171 genes), not the Sieve's
`de/filtered_counts.tsv` (13,867), and that the enrichment's background was "the genes with an
adjusted p-value", not the Sieve's list, while the texts say the Sieve's list goes into DESeq2 and is
the background. As the reviewer advised, the scripts and the builder changed, not the texts:

- `01_deseq2.R` reads `de/filtered_counts.tsv`; `03_enrichment.R` takes `tested` from
  `de/kept_genes.txt` (F-ENRICH-002, F-DA-003).
- `build_scenarios.R` gives the scripts the pipeline's whole table (78,733 genes, rounded), runs
  `00_filter.R` with 10 and 3 on every tube split, and fits DESeq2 on the genes it kept; gates check
  that the list is the Sieve's rule and that DESeq2 tested exactly those genes. The packs index the
  genes that pass with either library of each tube (14,263): every split's list is inside it. The
  reference fit (`truth.json`) uses the Sieve on the Kit A table: 14,006 genes, 2,694 at
  padj < 0.05 (F-SIM-004).
- The Sieve's station replays its real R output (`Genes in the table: 78733`, `Genes kept: 13867`
  on the class split) and writes both files; before, it had no recording. Its input,
  `de/gene_counts.tsv`, shows the real first rows and size of the table R read (2.7 MB; genes with
  no reads among them, which the Sieve drops), instead of the 12 most expressed genes (playtest,
  2026-11-27: the two files' first rows disagreed). The Oracle's console now
  needs `de/filtered_counts.tsv`, the Pathway Gardens' `de/kept_genes.txt`. New tests: the Sieve by
  hand (e2e) and the two prerequisites (content).
- Class split (mask 170), `~ line + batch + condition`: 2,459 genes at padj < 0.05 (1,223 up,
  1,236 down) of 13,867 tested (before: 2,436 of 14,171). DESeq2's summary lists 0 outliers and 0
  low-count genes, so no gene is missing from the volcano plot (item 12 holds). The enrichment's lists
  have 257 and 268 genes (before 253 and 271); the four designs give 369, 677, 925 and 2,459
  (ADR-0024). The expected top GO terms hold in 30 or more of the 35 splits.
- The pipeline's recording is unchanged (13,851 genes tested, 2,286 found; issue #5).

## Lore review (2026-11-27)

Verdict: minor fixes, no canon conflict (spoiler order, the Conduit and the Hand-Run Rule hold).
Applied the same day: the Oracle's page "First, fair comparisons" shows the formula (normalised
count = count ÷ s), as the Oracle always does; at the Pathway Gardens, Process B's table "also keeps
terms with fewer than 10 genes" (it no longer says "the script's 10-gene rule", which students could
take for the Sieve's). The world bible is v0.19: strandedness is shown at Salmon Run but not assessed;
real drug names may appear only on Dr. Vega's last pages, which at present name drug classes only.
**These bible lines are canon changes: to be confirmed by the instructor.** Not applied: an optional
line in Phred's voice for the Q30 question.
