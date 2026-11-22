# Lore review — 2026-11-12

> Partly superseded by world bible v0.5 / ADR-0009 (2026-11-13).
>
> Status: **review done; clear fixes applied; canon proposals wait for the
> instructor.** Reviewer: lore-keeper agent (read-only pass over all content
> files, the world bible, ADR-0007 and ADR-0008), then fixes by the main
> session. Science was not re-checked in this pass.

Legend: ✅ fixed today · 🟡 proposal, needs the instructor · ⬜ open.

## 1. Contradictions

| # | Finding | Status |
|---|---|---|
| B1 | The Haste hologram said "That is why each of you took untreated and treated tubes", and the Control Room said "each partner took untreated and treated tubes". Both are false when a class locks a confounded split. | ✅ Hologram: "Look at how your own tubes were shared out, then look at ours." Control Room: points to the Lab Notebook. |
| B2 | The Conduit was described three ways (it carries data; "the Conduit used to run FastQC"; "charts lost with the Conduit"). | ✅ Phred: "The Flow Engine used to run FastQC for me." Nav's line now says the index is kept ready by the Archivist. ⬜ No Reality Card yet for the Conduit, drive, cart and Flow Engine (hard rule: every metaphor has one). |
| S1 | "The kit used for these samples (TruSeq RNA v2)" beside the game's Kit A / Kit B. | ✅ "the kit used for the airway samples", as Polly already says. 🟡 The bible's fictional kit names (ClassicPrep, QuickPrep) appear nowhere: keep or drop? |
| S2 | The Haste Lab mystery is never set up before Act IV; Vega explains confounding in Act I. | 🟡 Proposal P5 below. |
| S3 | The Control Room is on the Observatory Deck in content, on the Flow Deck in the bible. | ✅ 2026-11-22 (ADR-0012): the content and the map follow the bible. The Control Room is a Flow Deck chamber (Flow Deck walls, its own dim floor); the HUD reads "Flow Deck · Acts II–III" there. |
| S4 | In class mode there are two Station Directors (Dr. Vega and the instructor). | 🟡 The bible says Vega takes the role only in solo play. |
| S5 | "Every team's libraries go into one tube" against "all eight libraries are in one tube"; canon does not say why every team holds the same eight samples. | 🟡 |
| S6 | Phred's archive of 16 reports existed before the pipeline had run. | ✅ "You ran FastQC by hand, so the rule lets me repeat it: here are the reports for all 16 files." |
| S7 | A quiz still spoke of Squad Alpha and Squad Beta. | ✅ "One partner … with Kit A, the other … with Kit B." ⬜ The Director console still has a "Squad" column. |
| S8 | The trimming scene named the pipeline's file and "22.9 million read pairs" right after the by-hand run. | ✅ By-hand file name; 200,000 pairs (22.9 million in the full sample). |
| S9 | Lysis happens twice, and the RIN is read before the extraction. | ⬜ Needs a small reorder of Act I. |
| S10 | Phred asked a question in the Launch Bay, before the player meets him. | ✅ Vega asks it. |
| S11 | "Sample table" (station) against "Allocation Board" (Director console, bible). | ⬜ |
| S12 | Conditions are `untrt`/`trt` in the bible; sample names use `_dex`. | ⬜ Both are real: the names follow the samplesheet. Say so in the bible. |
| N4 | Typos ("fragments one with read 1"; "in the library bench"). | ✅ |

## 2. Tone and plain English

- ✅ The Lumen no longer says "the authors": "The real study behind this
  mission shared its reads without the first 12 bases."
- ✅ Vega now explains the Great Overwrite in one sentence (bible §3).
- ✅ Vega says the Flow Engine runs Nextflow.
- ✅ Idioms replaced: "Twenty thousand tests walk in" → "at once"; "One
  sample down, seven to go" → "One sample is done. Seven are left."; "The
  Mill needs a hand" → "needs your help"; "labelled DNA fragments" → "DNA
  fragments with adapters".
- ⬜ The voices of bible §5 are not realised: every character speaks as a
  neutral instructor. One short signature line each would be enough (Phred:
  "A clean run. I give it Q38." The Lumen: "Cycle 1. Cycle 2. I count to 75,
  then I turn the strand.").
- ⬜ "Kit B samples show more duplicate reads" points at one partner of every
  team: say that the box, not the person, carries the difference.

## 3. Naming

- 🟡 **Dr. Vega / Trainee Vela**: one letter apart, both present in solo
  play. Rename the partner (the reviewer suggests Trainee Mira).
- 🟡 "Observatory" means the QC Observatory and the Observatory Deck. (2026-11-22: no
  player-facing text says "the Observatory" alone any more; the two names themselves wait
  for the instructor, ADR-0012 open question 5.)
- 🟡 "Station" means Helix Station, a room, and every console. The Flow Deck
  rooms are "chambers" in the bible; the dialogue now uses "chamber" where it
  was ambiguous.
- 🟡 "Sample table" (furniture) against "samplesheet" (file).
- 🟡 The Oracle of Dispersion never says "dispersion" (the word is now in the
  Advanced page of the DESeq2 guide only).
- 🟡 The Launch Bay launches nothing; K-mer the robot against `--kmerLen`;
  Salma speaks as the tool.

## 4. Canon added today, at the instructor's request (bible §9)

- The Reference Vault keeps no copies: every crew fetches genome, annotation
  and transcripts from GENCODE and checks the release (it follows from the
  Great Overwrite: a launch with the wrong genome).
- The Archivist keeps the STAR and Salmon indexes, built once from release 48
  and shared. Building one is optional.
- The courier cart stops at the Observatory Deck door: past it nothing has
  been run by hand, so the Hand-Run Rule applies again (DESeq2, volcano,
  enrichment), and then a second pipeline is launched in the Council Chamber.
- The Pathway Gardens are a planted corner of the Council Chamber. No keeper
  yet: Dr. Vega hosts.
- The Master Launch Key is four small files (samplesheet, params; contrasts,
  params) and the two pinned releases.
- Three class sessions; acts are story units. English only.

## 5. Proposals for the instructor (not canon)

- **P4.** A keeper for the Pathway Gardens, whose voice carries the caveats
  of enrichment (background, direction, effect size).
- **P5.** Let the hologram add: "We launched a pipeline we had never run by
  hand, and never looked at the PCA", and give Vega one line of rumour in
  Act I. That ties the Haste Lab to the Hand-Run Rule and sets up the reveal.
- A Reality Card for the Conduit, the drive, the courier cart and the Flow
  Engine (one card: "what a pipeline is").
- Decide the items marked 🟡 above; then the bible's stale parts can be
  rewritten in one pass (map diagram, §5 character table, §6 metaphor table,
  the retired Checkpoint Protocol rows, `lore-check` and `lore-keeper` text).

## 6. Stale text still to rewrite

World bible: header date; §2 ("By Act III…"); §4 map diagram (Briefing Room,
Cold Room, QC Bay, a Reference Vault chamber, "one act ≈ one session"); §5
("each trainee owns one sample tube"; no rows for Trainee Vela and K-mer); §6
(Cache Vault, Checkpoint Protocol, "blast doors = exit status 0"); §8 kit
names. `docs/design/game-design.md`: four sessions, squads, the Checkpoint
Protocol section, a Launch Key checked at the Council. The skill
`lore-check` and the agent `lore-keeper` still enforce the Checkpoint
Protocol.
