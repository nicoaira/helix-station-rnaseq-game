# ADR-0028 — Launch nf-core/rnaseq right after Salmon Run; the statistics by hand follow its report

- Status: **ACCEPTED** (instructor, 2026-12-01: "I want to change the lore so that we do Salmon ->
  nextflow rnaseq -> multiQC inspection and then we continue with the differential expression by
  hand"). The instructor answered three questions the same day: the full run's report only (no
  MultiQC report of the by-hand runs, no new checkpoint); saves made under the old order go back
  to the launch; deploy once, to staging, with the new order. On the data drive: "Everything so
  far" (decision 5). The choices under "How" are the author's and are **PROPOSED** until the
  instructor has played them.
- Amends [ADR-0019](ADR-0019-differential-abundance-line-and-command-deck-finale.md): decision 1
  ("Both launches at the end") and "How" items 1, 4 and 5. nf-core/rnaseq is now launched before
  the Observatory Deck; nf-core/differentialabundance is still launched after it. The order in
  "Amendment (2026-11-26)", item 1, becomes `quant` → `auto` → `pca` → the Observatory Deck →
  `autode`.
- Amends [ADR-0020](ADR-0020-keepers-repeat-the-command-no-practice-report.md), decisions 4 and 5:
  Salmon Run opens the Launch Bay hatch and the passage, not the way down. Salma hands over no
  count table.
- Amends [ADR-0021](ADR-0021-keepers-show-the-full-run-samtools-view.md), decision 2: the
  statistics by hand still use the full run's count table, but the trainee now meets it as the
  output of their own first launch, in the MultiQC Room.
- Amends [ADR-0016](ADR-0016-command-deck-and-multiqc.md) (as amended by ADR-0019): the Launch
  Bay hatch opens after Salmon Run (`quant`), not after the Pathway Gardens (`enrich`).
- Returns [ADR-0015](ADR-0015-tube-6-flag-early-confirm-later.md) to its first sense: tube 6 is
  confirmed and left out in the MultiQC Room *before* any statistics are run, so the seven-tube
  table the statistics use is the trainee's own decision.

## Context

Since ADR-0019 the trainee ran the four statistics steps by hand on a count table that the keepers
made (ADR-0020, ADR-0021) and launched nf-core/rnaseq only at the end, together with
nf-core/differentialabundance. In play this made the first launch feel like a repeat. It also
meant tube 6 was set aside by Salma before the trainee had seen the evidence the full run gives
(ADR-0015 meant the trainee to decide it).

The instructor's new order follows the two lines one after the other. First, every tool by hand,
then nf-core/rnaseq automates them and its MultiQC report is read. Then every statistics step by
hand, then nf-core/differentialabundance automates them.

## Decision

### Asked by the instructor (2026-12-01)

1. **The order:** Salmon Run (`quant`) → nf-core/rnaseq on the Command Deck (`auto`) → the full
   run's MultiQC report and PCA in the MultiQC Room, where tube 6 is left out (`pca`) → the Sieve,
   the Oracle, the Volcano and the Pathway Gardens by hand (`filter`, `design`, `volcano`,
   `enrich`) → nf-core/differentialabundance (`autode`) → the full results (`results`) → the
   ending (`launchkey`).
2. **The full run's report only.** No MultiQC report is made from the by-hand runs, and there is
   no new checkpoint between Salmon Run and the launch. (A proposal from earlier the same day,
   a MultiQC report of the keepers' runs read right after Salmon Run, was set aside. Its patch
   and generator are kept outside the repository and are not used.)
3. **Saves made under the old order go back to the launch.** A save keeps the checkpoints it
   reached up to the first one it lacks on the new route. Sieve work and everything after it is
   done again after the launch.
4. **One deploy**, to staging (`dev`), once everything is built and tested.
5. **The data drive keeps everything so far.** After Salmon Run it reads "raw reads, reference,
   your counts". The trainee carries it in their hands to the Flow Engine. Dr. Vega says that the
   launch reads only the raw reads and the reference from it: the pipeline makes its own counts
   for all eight tubes, so the trainee's counts stay on the drive. After the launch the drive goes
   into the pocket and the courier cart moves the data along the Conduit. The Sieve uses the run's
   count table of seven tubes.

### How (author's choices, to approve)

1. **Checkpoints** (`packages/shared/src/checkpoints.ts`): `auto` and `pca` move between `quant`
   and `filter`. Both stay in Act IV. A new `routePrefix()` returns the longest start of the route
   that a save has reached. Both the client (`store.loadSaved`) and the server (`progressOf`,
   `packages/accounts/src/core.ts`) use it, so the instructor's roster shows a student where the
   game will resume them. When a save loads, the station parts of the stations it lost (the Sieve
   and later) are cleared so that those stations replay from their start. No stored row is
   changed or deleted: the trimming happens when a save is read.
2. **Doors** (`packages/client/src/game/map.ts`):
   - The Launch Bay hatch (`LAUNCH_HATCH`) and the passage between FASTQ Intake and the MultiQC
     Room (`MULTIQC_PASSAGE`) open with `quant`.
   - The way down to the Observatory Deck (`OBSERVATORY_WAY_DOWN`) opens with `pca`, so it is the
     only way to the Sieve and it waits for the report.
   - The hatch counts as an Act IV door for the act gates. The gold marker leads from Salmon Run
     through the passage to the hatch.
3. **Dialogue** (`packages/content/data/sequences/act34.yaml`):
   - Salma's last two pages are rewritten as "From transcripts to genes" (tximport is the
     pipeline's job; F-QUANT-007) and "Up to the Launch Bay" (tube 6 goes into the run too).
   - The Flow Engine's first page says the launch uses only the raw reads and the reference from
     the drive.
   - The MultiQC Room's `pca_guess` feedback now points to the Oracle "where you write the design
     by hand".
   - A last page, "Down to the Observatory Deck", names `salmon.merged.gene_counts.tsv` and
     `de/gene_counts.tsv` and sends the trainee down to Tally.
   - Tally's first page now says the table is the first run's, without tube 6.
4. **Short texts** (`rooms.yaml`, `ui.yaml`): the Launch Bay's locked label reads "Opens after
   Salmon Run". The drive labels list the files on the drive so far. The MultiQC Room's blurb and
   its "makes" line are updated.
5. **Data:** no data changes. The scenario packs, the recordings and the count table are the same
   files. Only the moment the trainee receives the table changes.

## Consequences

- The tube 6 decision comes before the statistics, as ADR-0015 first meant. The Sieve's table is
  seven tubes because the trainee left tube 6 out.
- The trainee no longer reads `salmon.merged.gene_counts.tsv` as a file the keepers made. It is
  their own run's output, and the statistics by hand reproduce what the second pipeline will do
  with it.
- The Command Deck is visited twice: once for nf-core/rnaseq (Act IV, right after Salmon Run), and
  once for nf-core/differentialabundance, the full results and the ending. Students whose access
  stops at Act III cannot pass the Launch Bay hatch. An instructor who unlocks rooms one by one
  must open `launch_bay` and `control` before the Sieve (tested in
  `packages/accounts/test/accounts.test.ts`).
- Saves made by students past Salmon Run under the old order lose their Observatory progress.
  The instructor accepted this (decision 3). It affects only saves made between ADR-0019 and this
  ADR.
- The course map's station plan and time budget change order, not minutes. The world bible's §3,
  §4 and §6 rows for the hatch, the drive and the Observatory line are rewritten (2026-12-01).

Player-facing text changed by this ADR (to review by the science, pedagogy and lore reviewers):
Salma's last two pages; the first `flow_engine` page; the `control_room` `pca_guess` feedback and
its last page; Tally's first page; `rooms.yaml` (the Launch Bay blurb, the Salmon Run and MultiQC
Room "makes" lines, the MultiQC Room blurb); `ui.yaml` (`launch_door_locked`, `drive_trimmed`,
`drive_bam`, `drive_counts`).

Reviews (2026-12-01): science (approve with fixes), pedagogy (needs fixes) and lore (fixes, two
items of new canon). Applied: the Salmon Run blurb counts "transcript by transcript"; Salma's and
Dr. Vega's pages in plainer words, the recap of the hand runs left to Salma and the Nextflow guide;
the hand-off page says who leaves tube 6 out and that the counts are rounded (new fact F-SIM-014);
the `pca_guess` feedback suggests colouring by kit, and the Oracle's design page recalls the PCA;
two pages outside the first change that described the old order (`results`, the Master Launch Key);
the pocket hint no longer says the cart runs on the Observatory Deck; world bible §2, §3, §4, §6,
and §9 (tximport runs only in the pipeline: it follows from the decision that the launch makes
its own counts); course map (minutes, a freeze-frame, a debrief line, a roster note). Open, for the
instructor: how the Observatory Deck's files travel while the drive is in the pocket (the game does
not say; the lore review suggests "on the drive, on foot").

### Verification

- `pnpm -C app verify`: 299 tests pass on an export of these changes alone (2026-12-01).
- Unit tests: the route order and `routePrefix` (`keepers.test.ts`); the doors and the only way
  to the Sieve (`layout.test.ts`); the `requires` chain and the new pages (`content.test.ts`); the
  server's progress for a save made under the old order (`accounts.test.ts`).
- e2e (dev server, 1280 × 720): a save from before this ADR resumes at the Launch Bay
  (`smoke.spec.ts`). Also in `flows2.spec.ts`: Salmon Run opens the passage and the hatch but not
  the way down, the Flow Engine with the drive in hand, the MultiQC Room handing over the table,
  and the Director's grant. Tally's new first page (`flows.spec.ts`).
