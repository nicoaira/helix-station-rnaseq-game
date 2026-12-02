# Prototype v0 — what to try, what is real, what is missing

> Status: **v0** (built overnight 2026-11-08/09). Browser-only: no installs for
> students; the instructor needs Node 24 + pnpm 10 once to build/serve it.

## Start it

```bash
cd app
pnpm install          # once
pnpm dev              # → open the printed URL (http://127.0.0.1:5173)
```

**Optional helper bot (K-mer).** Settings are in `app/.env` (copy
`app/.env.example`; the file is git-ignored). Set `HELPER_BOT=on` and
`ANTHROPIC_API_KEY=…`, then restart `pnpm dev` (or `pnpm preview`). The
default model is Claude Haiku (`claude-haiku-5-5`) at effort `max`; both are
lines in the same file. Without the switch the bot's button never appears
(ADR-0008).

To try the classroom version: `pnpm build && pnpm preview` serves the production
build (`app/packages/client/dist/`, ≈ 26 MB including the data). It is a
static folder that any web host can serve (GitHub Pages, Cloudflare, a
university server). Everything runs client-side; students only need a browser.

## A 15-minute test path for the instructor

1. **Solo, Act I (5 min).** Pick a trainee look on the title screen →
   *New expedition*. Act I happens in **one open-plan lab**; a gold marker
   (and an edge arrow when it is off screen) shows the next station.
   - Talk to Dr. Vega (E). The dialogue types out letter by letter: Space or
     Next shows it all.
   - Briefing Corner: one page at the sample table; the tubes are already shared
     out between Kit A and Kit B (ADR-0014: no batch question, no board).
   - Library Bench (Liga): the poly-A and adapter-ligation Microscope scenes.
   - Polly (PCR), then the Lumen (sequencing-by-synthesis scene, Phred quiz).
   - Using a station too early says what to finish first. The blast door at
     the Sequencing Core opens to the Flow Deck once the FASTQ files are
     downloaded. **N** opens the Lab Notebook.
2. **Jump to "Samplesheet ready" / "Raw QC run" (4 min).**
   - In the terminal try `ls -l fastq`, `zcat fastq/HM27_sensitive_1.fastq.gz | head -n 8`
     (simulated reads, ADR-0009) and `cat params.yaml`.
   - **⬇ Download** `samplesheet.csv`, open it in a text editor on your
     computer, add the missing row and set strandedness to `auto`. Save it and
     **⬆ Load** it back. Try a file saved with semicolons too.
   - Then run `nextflow run nf-core/rnaseq -r 3.27.0 -profile docker -params-file params.yaml`.
     The log appears line by line; any key skips ahead.
   - Also try the mistake `... --skip_alignment` (real Nextflow 26 error).
   - After the run, `open results/fastqc/raw/HM27_sensitive_raw_1_fastqc.html`
     shows the real FastQC report the pipeline made of that file.
   - The task list and a *Need a hint?* ladder sit beside the terminal.
3. **Jump to "Design formula chosen" (3 min).** Pick the preview design on the
   title screen (blocked, crossed or confounded). At the Oracle, try
   `~ cell + batch + dex`: with the blocked design it gives the real DESeq2 "not
   full rank" error. Then try `~ cell + dex`, the Volcano and the Council comparison.
4. **Rehearse a class (3 min).** Choose 9 trainees, *Naive* instinct → open the
   Director console (**G**): speed ×8, broadcast a quiz, watch the tally (the
   console shows the fixed tube split; there is no design to lock, ADR-0014), watch
   trainees wait at the Act II door until you press *Release Act 2*, grant a
   checkpoint to a stuck trainee ("? help"). **P** (or the console's button)
   shows the projector view for the class screen; **Esc** closes any panel.

## What is real, what is simulated

| Element | Status |
|---|---|
| Experiment, drug, cell lines, conditions (HXS-6014; HM27 and HM41, sensitive / resistant, two cultures each) | invented (ADR-0009, ADR-0010) |
| FASTQ reads shown in the terminal; FastQC quality boxplots | reads **simulated** (rnaseq-readsim); boxplots computed from them |
| FastQC HTML reports (QC Observatory, `open`, download) | **real** FastQC 0.12.1 reports that nf-core/rnaseq 3.27.0 made of the whole simulated files; the by-hand ones from real runs on the practice reads |
| By-hand tool output (FastQC, Trim Galore, STAR, Salmon) | **real** runs on the first 200,000 read pairs of HM27_sensitive, GENCODE release 50 |
| Reads in the trimming scene; adapter read-through rate | simulated reads from HM27_sensitive_1; cuts follow Trim Galore 2.3.0's rules (exact matches only) |
| Theory-scene numbers (EGFR, PMEL, SDHB; depth example HMBS) | **real** DESeq2 on the pipeline's counts of the simulated reads (`build_intro.R`) |
| File sizes, read counts (`ls -l`, `wc -l`) | real sizes of the simulated files (`libraries.json`) |
| nf-core/rnaseq parameter validation and error messages | real formats (vendored 3.27.0 schema; captured messages) |
| Process names, log format, `-resume` caching behaviour | real (captured 3.27.0 runs); which tasks run follows the real run of the game's reads |
| Count matrix, PCA, DE results, volcano, genes to find | **real DESeq2** on the pipeline's counts of the simulated reads **plus a documented simulated Kit B artefact** |
| MultiQC mapping % and duplication % | simulated (labelled): they react to the kit and the bench choices |
| Class rehearsal trainees | simulated (in-browser bots) |
| Art | pixel art drawn by code in 3/4 view (16-px tiles, talking portraits); no image files; one bundled OFL pixel font (ADR-0011) |

## Eighth round (2026-11-23): the instructor's second notes

Asked for by the instructor ("Notes for the rnaseq game 2", two pages). Decisions: ADR-0013
(the instructor's own decisions ACCEPTED, the way they are built PROPOSED). On branch `dev`.

**Try it (10 minutes).**
1. *New expedition*, talk to Dr. Vega. Her second page is a new Magic Microscope scene: the
   growth pathway, BRAF V600E stuck on, HXS-6014 binding, the pathway going down, the cells
   growing again. The Haste Lab hint and the Reality Card are gone.
2. *Jump to a station → FASTQ downloaded.* At the Lumen there is no bench any more: two pages,
   the sequencing scene (the strand's P7 end beside a P7 oligo, a polymerase that copies it, a
   zoom-out to "about 190 million clusters"), demultiplexing, one question. Then the gold
   marker moves to the **Sequencer workstation**, the desk wired to the Lumen: tick the eight
   index pairs that are on your tube labels and copy the reads. The data drive appears in your
   hands and in the top bar.
3. Walk to the Launch Bay. Press E at the workstation: it is locked, "first talk to Dr. Vega",
   who stands beside it. After her pages the workstation opens its terminal at once. Type
   `zcat fastq/HM27_sensitive_rep1_1.fastq.gz`: the output stops after 50 lines and says why.
4. *Jump → FastQC run by hand.* Phred explains, the console opens the terminal, and back at
   Phred a new scene shows how to read a FastQC report (the real verdicts and quality boxes of
   tube 1) before the sixteen real reports.
5. *Jump → Pipeline automated*, finish the Flow Engine: the courier cart starts and the drive
   leaves your hands but stays in the top bar ("counts per gene") to the end.
6. *Class rehearsal*, broadcast a quiz, open the projector (P): while the vote is open only
   "x of 9 have voted" is shown; the counts per option appear when you close it.
7. Look at the Conduit on the Flow Deck: it runs through the middle of every door, the
   Alignment Starfield console sits on it (the line no longer turns back), and in a class the
   team lanes stay side by side round the bends. The station's windows each show another view.

**What changed, note by note** (the TODO list of the round):

| Note | Done as |
|---|---|
| Dr. Vega's explanation with figures; an animation of the drug's mechanism at the start | Scene `braf` (six steps), her second page |
| "Remove the … A list nobody could repeat" | Vega's page is removed. The Council hologram tells the Haste Lab's story. |
| No wet-lab "challenges"; only slides and animations | The five bench steps are plain Microscope scenes; `bench.yaml` and the bench view are gone |
| Remove Reality Cards | Step type, `cards.yaml` and the Notebook section removed. Vega's closing pages connect the fictional study to real research. |
| Phred: a more visual way to read the QC report | Scene `qc_report` |
| Computers open the terminal directly; a character explains; the computer is locked until then | Stations in parts (`parts.ts`): character → computer → character |
| Sequencer: animation only; the pen drive from a computer connected to it | Sequencer workstation (`download` step); checkpoint `fastq` |
| Many windows look identical | Read as the station's space windows: six different views. **To confirm** (or the computer screens?) |
| The pen drive must not disappear | In the hands until the pipeline is automated, then in the top bar to the end. Alternatives in ADR-0013 |
| No per-station disclaimers; one at the start | "About this game" on the title screen |
| `cat` of a long file | At most 50 lines, then a note (also `zcat`, `less`, `grep`; `head -n`/`tail -n` print what is asked) |
| Votes: anonymous, x/y live, results on closing | `broadcastView`; Director console and projector |
| Sequencing animation: DNA ends, the P7 oligo, a polymerase, a zoom-out | Scene `sbs`: nine steps |
| Optional: each team downloads only the reads with its indexes | The workstation's sixteen index pairs (F-SIM-011) |
| Pipeline path: no turning back, through the middle of the doors | Conduit route and drawing |
| Five doc contradictions | Fixed in the README, three skills and the helper's prompt |

The helper documentation index and the instructor's Markdown cheatsheet
were regenerated from the updated content. The instructor's local print
copy was refreshed from the same Markdown.

## Seventh round (2026-11-22): moving by click, rooms that follow the story, a Microscope that waits

Asked for by the instructor ("improve the aesthetics: characters, movements, rooms; review
whether the rooms and the path still make sense; improve the explanations, both the animations
and their pedagogical quality; find other points of improvement"). Decisions: ADR-0012
(PROPOSED). On branch `dev`.

**Try it (5 minutes).**
1. *New expedition.* Click the floor: the trainee walks there, round the furniture. Click
   Dr. Vega: the trainee walks to her and the dialogue opens. A speech bubble marks whoever can
   be talked to. The keys still work, and take over at once.
2. In Vega's welcome, the Microscope scene must be stepped to its end before Next works; the
   caption sits in the dark frame, under the picture. Step 6 shows eight tubes.
3. *Jump to "Library built"*, Library Bench: after each bench action the view inside the tube
   takes the whole window. The cDNA view is new (letters on both strands).
4. *Jump to "Pipeline automated"*: the Control Room is a Flow Deck chamber. Press **N**: the
   station map shows where you are and what each place makes; under "Magic Microscope", the
   scenes of finished stations open again (all of them in class rehearsal, for the projector).
5. Reach any checkpoint: the trainee hops.

**What changed.**
- *Movement:* click or tap to move (path finding on the collision layer; a click on a station
  uses it on arrival); the walk eases in and out.
- *Rooms:* Control Room on the Flow Deck with its own floor; the Launch Bay's leftover
  Reference Vault furniture replaced by a dock of sixteen FASTQ cartridges; one sample table
  per existing team on a rug; a sofa corner; the box the cells arrived in; light from screens
  and lamps on the floors of the dark decks; area title cards instead of the permanent caption.
- *Characters:* speech bubble, checkpoint hop with sparkles, keepers who glance around.
- *Microscope viewer:* picture and caption in one frame; step titles; "Step 3/5"; scenes are
  followed to their end; full-window view at the bench; guides give their height to the
  picture; the scene panel grows on a large screen; text never below 13 units.
- *Scenes:* `samples` (eight tubes, not four), `cdna` (redrawn), `pcr` (five steps), `fdr`
  (prediction first), `readthrough`, `align`, `bypass`, `volcano`, `demux`, `sbs`: see the
  table in ADR-0012 §5.
- *Lab Notebook:* station map, Microscope shelf, decisions in plain words; class
  slides of the finished stations, saved as a PDF from the print window (ADR-0030).
- *Fixes:* the Launch Bay console called the reads real ("from ENA"); a title-screen option
  still said "donor"; the title screen did not fit 1280 × 720.

**Reviews of this round.**
- *Instructional design* (all 26 scenes and the station order, before the changes): needs
  fixes. Its twelve ranked items: done 1 (eight tubes), 2 (picture, caption and Step together;
  scenes followed to the end), 4 (`cdna`), 5 (colour keys), 6 (`fdr`), 7 (`readthrough`),
  8 (`align` step 4), 10 (`pcr`), 11 (`bypass`); partly 9 (index label and letters; drawing
  the second index everywhere waits for the instructor); not done 3 (`overview` in class) and
  12 (tube 6 as a scene): both add class time. The station order was found sound.
- *Science* (the changed scenes): approve with fixes; the three errors and the wording fixes
  are applied (ADR-0012 §5), three facts added to the ledger.
- *Lore* (the new texts, names and set dressing): no spoiler and no conflict with the canon;
  its wording fixes are applied. The new set dressing (sofa, cartridge dock, shipping box) is
  written in the world bible §4 as "to confirm" by the instructor.
- *Instructional design, second pass* (the changed texts): approve with fixes, all applied
  (the FDR Gate's two questions, `fdr` in five steps, the station map's wording).
- *Playtest* (independent; three window sizes, reduced motion, keyboard): no blocker and no
  console error; eight should-fix items, all fixed (ADR-0012, "Reviews of the final state");
  what is left is under "Known debts" there.

**Decisions for the instructor** (ADR-0012, "Open questions"): draw both indexes everywhere;
play `overview` after `samples`; a class-route explanation for LO14; tube 6 as three Microscope
steps; the two "Observatory" names and "Launch Bay"; a session gate on the MultiQC wall.

## Pixel-art update (2026-11-15, at the instructor's request)

The instructor asked for the look of Fields of Mistria / Stardew Valley,
smaller and simpler characters, items carried overhead with both hands,
large talking portraits, and no emojis or "vibecoded" UI. Decided in
ADR-0011; the 2026-11-09 graphics update below is superseded where they differ.

- **World:** pixel art painted by code (`game/gfx/pixel.ts`): 16-px tiles,
  hue-shifted shading, dark tinted outlines; Phaser renders it with
  nearest-neighbour sampling at a whole number of screen pixels per art pixel.
  The camera shows about 15 tiles of height (11 before).
- **Characters:** 16 × 26-px sprites, about 1.3 tiles tall, with 4 walk frames.
  The trainee holds the data drive (and, in the wet lab, the tube rack)
  overhead with both arms; the lab partner does the same with their rack.
- **Dialogue:** a 64 × 64-px bust of the speaker, shown large at the left of
  the text box; the mouth moves while the text crawls and the eyes blink.
- **Interface:** parchment panels with pixel borders, the Pixelify Sans pixel
  font (bundled, SIL OFL; a title-screen setting switches to a plain font),
  no emoji icons.
- **Review:** `/gallery.html` on the dev server shows every sprite, portrait
  frame, prop and decor at art resolution.
- **Detail pass (same day, second request):** livelier sprites (breathing idle,
  NPCs using what they hold, ears, mouth, shading), portraits that smile after
  a right answer, wall tops and floors with real texture, many new wall and
  floor details, contact shadows under every prop, animated machines, river,
  volcano and plants, blast doors that open, data packets along the lit
  Conduit, a parallax star layer, dust motes and footstep dust (none with
  reduced motion). The art rules are the `pixel-art` skill, enforced by
  `test/pixel-rules.test.ts`.

## Graphics update (2026-11-09, at the instructor's request)

- **Not boxy any more.** Everything is drawn as procedural vector
  illustration in 3/4 top-down view, with outlines, shading and shadows.
  - Lab furniture and equipment: benches with pipettes, tube racks, an ice
    bucket, a vortex, a magnetic rack and a microscope; a fume hood, glass
    fridge, −80 °C freezer, sink with eyewash, shelving, gas cylinders,
    server racks, the Lumen sequencer and Polly.
  - Walls show their front face, with windows to space, posters and the
    airlock.
  - Each pipeline chamber has its own floor and centrepiece: telescope, giant
    shears, star map, salmon river, MultiQC wall, Oracle's dais, the FDR gate
    pillars, a lava-glowing volcano model and the council table.
- **Characters** are chibi people.
  - Walk cycles have legs and arms swinging and the body bobbing.
  - Characters blink and turn to face you.
  - Polly, the Oracle, the Twin Wardens and the Haste hologram are animated.
  - Pick one of 7 trainee looks on the title screen. In class rehearsal you
    are the Director, in a navy jacket with a headset.
- **One open-plan Act I lab** instead of five rooms: Docking Bay airlock,
  Briefing Corner, Library Bench, PCR Station and Sequencing Core.
  - Stations unlock by checkpoint instead of by door.
  - A gold marker, a floor ring and an off-screen arrow show where to go.
  - The pipeline chambers keep their blast doors (Checkpoint Protocol).
- **Dialogue crawl.**
  - Text appears letter by letter in a bottom dialogue box with the
    speaker's portrait; the world stays visible behind it.
  - Next, Space, Enter or a click shows the rest; MCQ options appear when
    the question is complete.
  - *Dialogue text speed* (slow / normal / fast / instant) is on the title
    screen. Reduced-motion users get instant text.
- How it is built: ADR-0006, and the pixel-art pass of ADR-0011. Dev-only art gallery: `/gallery.html` on
  `pnpm dev`.

## Theory, real files and real QC (2026-11-09, second round)

Requested by the instructor after trying the graphics update.

- **RNA-seq theory from the start.** Dr. Vega's welcome now includes two
  Magic Microscope scenes:
  - *Same genes, different amounts*: two cells, dexamethasone and the
    glucocorticoid receptor, then the real airway means for FKBP5
    (315 → 4,818), VCAM1 (943 → 77) and SDHA (2,126 → 2,168).
  - *From cells to counts*: the whole workflow, each panel tagged with the
    place in the station where it happens.
- **Every station has its explainers.** There are 15 scenes in all, each
  with captions of at most 25 words, cited facts and a "what this
  simplifies" note:

  | Station | Scenes |
  |---|---|
  | Liga (library bench) | poly(A) capture; RNA → double-stranded cDNA; Y-adapters |
  | Polly | PCR |
  | the Lumen | sequencing, including the index read and Read 2 |
  | Launch Bay | inside a FASTQ file (real record, Phred decoding) |
  | Trimming Mill | adapter read-through; trimming real reads into `…_trimmed_1_val_1.fq.gz` |
  | Alignment Starfield | spliced alignment |
  | Salmon Run | gene length vs reads |
  | Oracle | sequencing depth with real airway size factors |
  | FDR Gate | 20,000 tests |
  | Volcano | building a volcano plot |

- **Adapter colours carry through the stations.** The library regions are
  coloured the same way in ligation, PCR, sequencing, read-through and
  trimming:
  - P5 orange;
  - Read 1 site yellow;
  - insert green;
  - Read 2 / index site purple;
  - index pink;
  - P7 blue.

  Students can follow which primer binds which part. The adapters Reality
  Card shows the real TruSeq index adapter sequence.
- **Better molecules.** A shared SVG kit draws:
  - RNA as a backbone with A/C/G/U bases, a 5′ cap and a poly(A) tail;
  - folded rRNA;
  - DNA as a base-paired double helix;
  - magnetic beads with oligo-dT, enzymes, cells with nuclei, the flow-cell
    lawn and fluorescent blocked bases.

  Under reduced motion the scenes show still images.
- **Real files.** At the Launch Bay and the pipeline consoles, students:
  1. download `samplesheet.csv` or `params.yaml`;
  2. edit it in their own text editor;
  3. load it back, or drop it on the terminal.

  It is validated at once, with the same samplesheet rules and the same
  3.27.0 parameter schema as before. The game also accepts Windows line
  endings and byte-order marks, catches semicolon CSVs (Excel in Spanish or
  Catalan) and rejects non-text files. The built-in editor remains as a
  fallback.
- **Real FastQC reports.** FastQC 0.12.1 was run on the first 200,000
  reads of each of the 16 airway FASTQ files. The reads are staged the way
  nf-core's FASTQC module stages them, so names match a real run (report
  `N61311_untrt_raw_1_fastqc.html`, Filename `N61311_untrt_raw_1.gz`):
  - the QC Observatory shows them, after a page on what to look at, with
    each module's verdict as text and a question on the one warning;
  - `open results/fastqc/raw/<sample>_raw_1_fastqc.html` opens them from
    the terminal;
  - they can be downloaded and opened in the student's own browser.
- **Terminal.**
  - Runs replay line by line: the header almost at once, about 1 s per
    process, about 3 s for STAR and Salmon, cached `-resume` steps
    instantly. Any key skips ahead.
  - `cat` works even after bash shortcuts (Ctrl-A, Ctrl-E, Ctrl-U, Ctrl-W,
    Ctrl-K, Home, End, Delete); before this fix those left invisible
    characters that broke the command.
  - The trimmed-FastQC file names now match nf-core's
    (`_trimmed_1_val_1_fastqc.html`).
- **Data tools.**
  - `pnpm -C app intro-data` (R) writes `packages/content/data/intro/airway-intro.json`.
  - `pnpm -C app qc-assets` (Python + FastQC) writes:
    - `packages/client/public/data/fastqc/raw/*.html`;
    - `packages/content/data/fastq/adapter_reads.json`;
    - `packages/content/data/fastq/fastqc_summary.json`.
- **Dev pages** (dev server only, not in the build):
  - `/scenes.html?scene=<id>`: step through any Microscope scene;
  - `/gallery.html`: sprites and props.

## Third and fourth rounds (2026-11-11, at the instructor's request)

Decisions: ADR-0007 (every tool by hand first, then the pipeline) and ADR-0008
(optional helper bot). Lore: world bible §3 (the Conduit, teams, K-mer).

### Flow Deck: every tool by hand, then Nextflow
- **Four tool consoles, seven commands.** FastQC; Trim Galore; STAR (index,
  then align); Salmon (index, strand check, counting from STAR's transcriptome
  BAM). Each command has plain-language requirements; a command that misses
  one is not run and the missing requirements are named. Real mistakes show
  the tool's own error (for example FastQC's missing output folder, STAR's
  unknown parameter).
- **Real output.** Accepted commands replay a recording of the same command
  run for real on the first 200,000 read pairs of N61311_untrt
  (`pnpm -C app manual-capture`). STAR mapped 94.22% of 198,182 pairs
  uniquely; the strand check gives 49.9% (unstranded). The human STAR index
  was not rebuilt: its listing and timings come from the same index built by
  nf-core/rnaseq 3.27.0 (stated in the console).
- **Help at every console:** a brief manual per tool with a link to the
  official documentation (new browser tab), an illustrated guide (slides plus
  animations, each idea tied to its option; one route for everyone since
  ADR-0018), `man <tool>`,
  and hints that end in the full command.
- **New animations (11):** why an index; STAR's sorted index, lookup by
  halving, spliced search, known junctions, translation to transcripts;
  Salmon's word dictionary, strand check and read sharing; the opening
  (`samples`) and demultiplexing (`demux`).
- **The Conduit.** A floor line joins the stations; each completed station
  lights its segment. The player carries an oversized data drive
  (FASTQ → trimmed FASTQ → BAM → SF) until the pipeline is automated; then a
  courier cart runs along the line.
- **Flow Engine console (Control Room).** Complete `samplesheet.csv`, fill the
  blanks of `params.yaml` with what was used by hand, launch
  `nextflow run nf-core/rnaseq …`. MultiQC, the PCA and Act IV open only after
  that.
- The Council no longer ends in a second launch: the samplesheet and params
  file written at the Flow Engine are the Master Launch Key.

### Act I: the question, teams, tubes and bench work
- **Opening.** Vega shows the two dishes, zooms into a cell, shows the RNA
  amounts, zooms out to the eight tubes and ends on the question. The
  "whole pipeline" overview scene is no longer shown there.
- **Teams.** Team name and colour on the title screen; lab coats in the team
  colour; the team is shown in the header. Playing alone, Trainee Vela follows
  the player and prepares the other four tubes.
- **Tubes.** After the split, each partner carries a rack of four oversized
  tubes (untreated teal, dexamethasone orange). In solo play each partner must
  take both colours; the batch-effect reason is hinted at and recalled later.
- **Bench steps.** mRNA capture, cDNA, ligation, PCR set-up and loading the
  sequencer are done by picking the right reagent or tool; the Microscope
  beside the bench shows each action. A wrong pick says what that item is for.
- **Class mode.** Simulated trainees are paired into teams; each team has its
  own lane of the Conduit in its colour, lit as far as both members have got.

### Helper bot (off by default)
- Switch, key, model and effort are in `app/.env`. The bot sees the open
  console's requirements and the player's last command, and looks tool
  documentation up through two search tools over a local index
  (`pnpm -C app helper-docs`; 656 passages).
- Tried against the live API on 2026-11-12 (see below). The automated tests
  use a stand-in model and a mocked route, so they cost nothing.

### Added 2026-11-12 (instructor request)
- **K-mer is a robot.** One per team, in the team colour, shown while the
  helper bot is on. It follows one team member (random at the start; the
  helper panel switches it; a click on the robot opens the panel).
- **Team tables.** Six sample tables stand in the Briefing Corner; each team's
  table holds four untreated and four treated tubes until the team splits
  them. The tube split now starts at the table (station `board`); the wall
  board is decoration. Simulated teams walk to their own tables.
- **First-person bench.** The bench steps show the player's four tubes up
  close and a shelf of reagents and tools. Items are dragged onto the tubes
  (or picked up with a click or Enter, then used with a click on the tubes).
  A correct item is added to the tubes, then a panel opens with the
  Microscope showing what happened inside. Actions that only hold the tube
  (the magnet) change the tubes but open no panel.
- **Helper bot tried on the live API** (three questions): it works; at effort
  `max` an answer took 24–108 s, at `low` 5 s (ADR-0008 addendum).

### Fifth round (2026-11-12): three sessions, reference download, differential abundance by hand

Asked for by the instructor; decisions in the ADR-0007 addendum; session plan
in `docs/pedagogy/course-map.md` §4.

- *(Superseded 2026-11-25 by ADR-0017: no session plan; the Director sets live
  how far teams may go. The two routes: superseded 2026-11-27 by ADR-0018, one route for
  everyone, no Simple/Advanced switch.)* **Three sessions of 90 minutes.** The Director opens sessions (1 → 3), not
  acts. A **class route** ("Simple") and a **detailed route** ("Advanced"):
  sequence steps, guide pages and manual options marked `advanced` are
  skipped in class and shown with the Simple/Advanced switch, which is now
  also in the header of every station that has extra steps.
- **Indexes.** The class route only says that an index exists and where it
  is. The workstation holds ready indexes (`index/star`, `index/salmon`).
  Building one is an optional step ("Going deeper") at the STAR and Salmon
  consoles; the index animations moved to two guides offered beside the
  console (🔭). STAR is one command in class, Salmon two. *(Changed 2026-12-01 by
  ADR-0026: the trainees build STAR's index with a given command, explained in STAR's
  main guide; Salmon's index stays ready-made. Changed 2026-12-02 by ADR-0026 G: no
  ready-made `index/salmon`; building `salmon_index` is an optional step, for the optional
  library-type check only.)*
- **Reference Vault (Archivist, Launch Bay).** A new station before the QC
  Observatory: the trainee opens the real GENCODE page in a new tab, finds
  release 48 (the site shows release 50 first), copies three links, runs
  `wget -P genome LINK` three times and `gunzip genome/*.gz`. Wrong release
  or wrong file is named by its requirement. The console replays recordings
  of the real downloads; nothing is downloaded by the game. The shell learned
  `wget`, `gunzip` and the `*` wildcard.
- **Differential abundance by hand (Observatory Deck).** Three stations, each
  an R script with blanks, run with `Rscript`:
  - Oracle: `01_deseq2.R` (design and contrast). One design runs,
    `~ line + batch + condition` (ADR-0024); the others are refused. After
    the run the console lists the gene counts of all four designs, from the
    scenario pack. On a preview split that cannot fit it, DESeq2's real
    error is shown.
  - Volcano: `02_volcano.R` (two thresholds, two axes); `open
    de/volcano.png` shows the plot (drawn by the game from the same numbers).
  - Pathway Gardens (a corner of the Council Chamber): `03_enrichment.R`
    (gene list, background, adjustment), then a table of the most enriched
    GO terms for up and down genes.
  Every line R prints is real: the scenario builder ran the same scripts for
  all 70 tube splits × 4 designs.
- **Second pipeline (Council console).** `contrasts.csv` and `de_params.yaml`
  with blanks, then `nextflow run nf-core/differentialabundance -r 2.0.0
  -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml`. The
  contrasts file must describe the design chosen by hand.
- **English only.** Translation plans were removed from the instructions,
  skills and design docs.
- **Lore review** done: `docs/lore/lore-review-2026-11-12.md`.

What is real and what is not, in this round:

| Thing | Status |
|---|---|
| GENCODE links, file names, sizes | real (release page and HTTP headers, 2026-11-12) |
| `wget` output and times | real recordings (one home connection, 2026-11-12) |
| R console output (DESeq2, table, enrichment) | real, per tube split and design |
| Counts behind it | published airway counts + simulated Kit B effect (as before) |
| Volcano picture | drawn by the game from the real numbers |
| nf-core/differentialabundance parameters, contrasts format, process list | real (docs, schema, stub run of 2.0.0) |
| nf-core/differentialabundance log, outputs and result file names | real (one run with Docker on the class split, 2026-11-26, recorded again 2026-11-27 with the Sieve's filter, ADR-0018; ADR-0024, "Recording"); run name, hashes and timing simulated; the pipeline's own numbers not shown: its DESeq2 table, filtered table, size factors, normalised counts and volcano plot show the trainee's by-hand results, the other files (enrichment included) their name and size only (instructor: presented as the by-hand results) |

Added after the checkpoint, on branch `dev` (instructor request, 2026-11-12):
at the Library Bench the mRNA-capture view now starts with **cells that burst**
when the lysis buffer is added (three cells; their RNA spreads into the
liquid); the **magnetic bead appears only when the beads are added**; and the
**magnet is an on/off switch** under the tubes. Switching it on moves the
beads to the wall of each tube, and the Microscope shows the bead beside the
magnet at the wall (a new step: the capture scene has five steps). The
pipette is refused while the magnet is off, with the reason (the beads, and
the mRNA on them, would go with the liquid).

Reviews of this round (science, pedagogy, lore: 2026-11-12) and what was
done with them:

- **Science: 2 blockers, both closed.** (1) The reference recording was a
  provisional file: replaced by the real capture. (2) The transcript file
  students download has GENCODE's long names, while the Salmon recording used
  a copy with cut names: Salmon 2.7.0 was run on the untouched file and gives
  an identical table (F-TOOL-009); the file preview now shows the real names.
  Also fixed: an R error when no GO term is enriched; "two columns say the
  same thing" (wrong for most failing splits); the count table called "from
  the pipeline"; enrichment gene lists without a fold-change cut; invented
  result paths and an invented duration at the second pipeline.
- **Pedagogy: Session 2 was about 20 minutes too long.** Moved to the
  detailed route: the FastQC quality chart and third question, the trimming
  scene and decision, the STAR seed-search scene, the Salmon sharing scene,
  the duplicates question, the size-factor page and question. The Archivist
  now has two pages, not three. The DESeq2 station requires two runs (LO15).
  Scripts got comments on every blank; alpha is prefilled. *(2026-11-27,
  ADR-0018: there is no detailed route any more. Each of these was brought
  back into the route or removed, as the instructor ticked in
  `docs/pedagogy/single-route-review.md`.)*
- **Not done yet from the reviews:** the reviewer's time estimates are not
  rehearsed with students; LO14 (dispersion) has one sentence on the class
  route; the Master Launch Key is an information page, not a task; the STAR
  and Salmon stations could show a worked command first; several naming and
  canon questions for the instructor (lore review).

Still open: the timing is a budget, not a measurement; a real run of the
second pipeline (needs approval: several GB of containers); the stale parts
of the world bible; a multiplayer server.

### Sixth round (2026-11-12): the instructor's notes

See ADR-0007 addendum G for the list. In short: the reference files are
downloaded at the STAR and Salmon consoles (no Reference Vault, no Archivist,
no `refs` checkpoint); terminals open only at computers; the terminal's line
editor follows bash; FastQC is run without `--threads`; `wget` and `gunzip`
have their own manuals; the player counts the reads of a FASTQ file.
Earlier paragraphs of this document that describe the Reference Vault are
history. Not reviewed yet by the science, pedagogy and lore reviewers.

**Character editor (instructor request, 2026-11-12).** Besides the seven
ready-made looks, "Make your own trainee" on the title screen opens an editor:
skin tone, gender (face details: neutral, feminine, masculine), hair style
and colour (incl. a headscarf), beard, eyewear, outfit, trousers or skirt,
their colour, shoes. Front, side and back are previewed. The coat (or the
outfit's main colour) stays the team colour. The look is one short code
(`custom-` + one base-36 digit per choice, `CUSTOM_FIELDS` in
`app/packages/client/src/game/gfx/characters.ts`) kept in this browser's
local storage (`ttt.avatar`, `ttt.avatarCustom`); nothing is sent anywhere.
*For the multiplayer server later:* the code would have to travel with the
player to be seen by others. It describes an avatar, not a person, but that
is a data decision for the instructor (AGENTS.md §9) and is not made here.

### Reviews of these rounds (2026-11-11)
Two independent reviews ran on the new content; their fixes are applied.

- **Science: approve with fixes (all applied).**
  - One error: the game demanded `mkdir aligned`, but STAR 2.7.11b creates its
    output folder (now fact F-TOOL-007; FastQC really does need the folder).
  - A command with an option outside the recording is now refused with an
    explanation, not replayed; two invented STAR error lines were replaced by
    recorded ones.
  - Corrected: FastQC memory per thread (512 MB), the kit's RNA input
    (0.1–1 µg), "85,971 splices" (events, at 33,607 junctions), "a tool can
    take hours" (minutes per tool), lysis placed before the RIN reading.
  - Stated simplifications added: the kit's single elute-fragment-prime step,
    the study's libraries were not one pool, 526,983 junctions come from the
    GTF. New facts F-TOOL-007/008 and F-LIB-019.
  - Everything else checked against the recordings and the pipeline code was
    correct (trimming, strandedness, index sizes, the 42 commands, the process
    table, the STAR toy coordinates).
- **Learning design: needs fixes (applied except the instructor's decisions
  below).**
  - Hint ladders now belong to each command (where to look → shape → full
    command) instead of one ladder per console.
  - The strand result is no longer given away by a hint or a slide; "Reading
    the real report" and "Reading Log.final.out" moved into the Simple view.
  - The batch-effect hint of Act I is now recalled at the PCA and in the
    Council; "kit (who prepared the tube)" on the PCA.
  - Plainer wording for translation; fewer items on each bench; team colours
    no longer reuse the tube colours; the opening lost its second scene.

**Decisions for the instructor (not applied):**
1. **Session length.** The reviewer estimates Session 3 (STAR, Salmon, Flow
   Engine, Control Room) at about 65 min of screens against about 45 min of
   play. Proposal: move the Flow Engine and Control Room to the start of
   Session 4, and project the STAR scenes as that session's freeze-frame.
2. **A learning outcome for the tool stations.** Proposed LO19: "Run a
   command-line tool from its manual to meet stated requirements [Apply]".
   The consoles are tagged with existing outcomes until you decide.
3. **The strand animation shows the real result** (49.9%, unstranded) before
   students run the check. Keep it as a worked example, or hide the verdict
   until after the command?
4. **The `airway-study` card** still carries kit detail in the opening; trim it
   to the design facts?

### Not done in these rounds
- **Differential abundance by hand, then nf-core/differentialabundance**
  (ADR-0007 §7): planned, not built. Act IV is unchanged.
- **Real multiplayer** is still the rehearsal with simulated trainees
  (ADR-0002). Real teams of two students need the server.
- Simulated trainees do not carry tubes or drives, and their bench work is not
  shown.
- A real class timing of the manual stations. (Translations were dropped on
  2026-11-12: the game is English only. The lore review was done the same day:
  `docs/lore/lore-review-2026-11-12.md`.)

## Reviews of the second round (2026-11-09)

**Science review** (verdict: needs fixes; all fixed). It checked every scene
against Illumina documents, the real Trim Galore 2.3.0 container and a rerun of
DESeq2. Every number checked out. The fixes:

- **Read 2** now shows "Read 2 resynthesis": the strands bridge again, the
  partner strand (anchored at P5) is rebuilt, the original is cut away and the
  purple Read 2 primer reads. Before, the drawing simply flipped the strands.
- **Base pairing:** in poly(A) capture and random priming the bases now face
  their partner strand.
- **FDR scene:** BH finds many real changes, *not all*, and at most 5% of
  reported genes are false on average. Some gold dots now stay unreported.
- **Smaller fixes:**
  - DNA polymerase I starts from a leftover RNA piece (nick translation).
  - The receptor is in both cells; only the treated one binds the drug.
  - "Mature mRNA contains only exons, so most reads do too."
  - Salmon estimates per transcript, then the pipeline sums to genes.
  - Read-through needs an insert shorter than the 75 bases sequenced.
  - Real file names (`SRR1039508_1.fastq.gz`).
  - Dual-index kits are mentioned on the adapters card.
  - The `salmon_index` hint is corrected.
  - The read-through scene uses a real read (SRR1039508.121106).
- **Ledger v0.4:** F-LIB-016 (PCR program, insert sizes), F-LIB-017 (nick
  translation), F-LIB-018 (histone mRNAs) and F-TRIM-007 (read-through is rare
  in airway) are new, plus F-QC-004 (adapter dimers in the real reports).
  F-SEQ-007, F-QUANT-005 and F-DE-010 are amended.

**Pedagogy review** (verdict: needs fixes; fixed except the decisions below).

- **QC Observatory:**
  - a page on how to read a real report comes before it;
  - a question follows on the real warning (adapter dimers in
    `N61311_dex_raw_1`);
  - a note says the Kit A/B differences are simulated and are not in the
    real reports.
- **Trimming:**
  - the recall question is replaced by a real read (SRR1039509.72883,
    adapter at base 42: keep 41 bases);
  - quality bars now encode quality by height as well as colour.
- **Alignment:** a new question on split reads.
- **File box:**
  - how to open the file in Notepad or TextEdit (and not Excel);
  - the semicolon trap is named up front;
  - a semicolon file now gets one clear message;
  - "Entry 1" is explained;
  - a samplesheet loaded into a params console (or the reverse) is refused;
  - a "put back the file" link undoes a bad load.
- **Launch Bay hints:** they now go tip → worked example row → the missing row.
- **Captions:**
  - the PCR scene no longer gives away the cycle number (15 is now in the
    decision's feedback);
  - jargon is explained: ASCII, N, TPM, flow cell, dUTP;
  - VCAM1 keeps one icon after dexamethasone;
  - "turns genes up or down" replaces "switches on and off".
- **Learning outcomes:** every scene now carries `lo:` tags, and a content
  test checks that each LO tag exists in the course map and that captions
  stay at 25 words or fewer.

**Decisions for the instructor** (not changed; they affect the sessions):

1. **Session length.** The reviewer estimates the new scenes add time:

   | Session | Added time | With the moves below |
   |---|---|---|
   | S1 | about +9 min | about +3 min |
   | S2 | +17 to 25 min (scenes, reports, file round trips) | +10 to 14 min |
   | S3 | +6 to 8 min | +6 to 8 min |
   | S4 | +9 to 11 min | +7 to 9 min |

   Proposed moves:
   - run *expression* with the whole class, with a poll;
   - project *overview* at the start of Sessions 2–4;
   - use *ligation*, *sbs* and the FastQC report as freeze-frames;
   - make *fdr* a Session 4 freeze-frame with a poll;
   - drop Liga's two info pages that the scenes now repeat.

   All of these need a GM-console control to show a scene on the projector
   (not built yet).
2. **Learning outcomes for *expression* and *overview*.** These are
   orientation scenes that fit no current LO. Also, the welcome station is
   tagged LO5 (allocation).
3. **Director demo.** One file round trip on the projector, about 3 minutes,
   before Session 2's Launch Bay.

**Instructor notes for the FastQC reports (debrief).**

- Every module passes in all 16 reports except "Overrepresented sequences",
  which warns in SRR1039508_1 (0.28% of reads) and SRR1039509_1 (0.81%).
- FastQC names the source "TruSeq Adapter, Index 2 / Index 4", the samples'
  own index adapters. These reads are adapter dimers, with no cDNA.
- FastQC warns when one sequence is above 0.1% of reads; Adapter Content only
  warns above 5%.
- Trim Galore does not remove these dimers: the adapter start it searches for
  was inside the 12 bases the authors cut (F-LIB-013, F-QC-004). Pure adapter
  reads are not expected to align.

## Reviews of the v0 content (2026-11-08)

| Reviewer (read-only agent) | Verdict | Outcome |
|---|---|---|
| `pedagogy-reviewer` | needs-fixes | Top fixes F1–F7 and the quick wins applied (see the plan's progress log). F8 (debrief) and several LO gaps remain — below. |
| `science-reviewer` | approve-with-fixes | All 6 errors fixed after we re-checked each against a primary source; wording tweaks applied; facts ledger → v0.2. |
| `lore-keeper` | not run yet | Run on the rewritten Act I–IV text before the first class. |
| `playtester` | run 2026-11-09 on the graphics update (keyboard, two screen sizes, headless and real GPU) | No passing through walls, correct depth, 60 fps on a real GPU with 9 trainees. Fixed: keys stuck after dialogues, lost dialogue focus, the gold marker hidden under the HUD, and the minor issues listed in the plan's progress log. Each of the first three has a regression test. |

Corrections worth knowing as the instructor (now in the facts ledger):

- The airway FASTQ files hold **63-base reads**: the study sequenced 2×75 bp and
  trimmed the first 12 bases before deposit (Himes 2014, Methods). So these files
  do *not* show FastQC's usual "per base sequence content" flag (F-LIB-013).
- **Trim Galore 2.x** (2.3.0 in nf-core/rnaseq 3.27.0) is a self-contained Rust
  rewrite; it no longer calls Cutadapt, but writes a Cutadapt-format report (F-TRIM-004).
- Salmon gene counts have decimals; the pipeline rounds them for DESeq2 (F-QUANT-004).
- The pipeline's MultiQC PCA uses all genes; the 500-most-variable-genes PCA (which
  the game shows) is the other of its two views (F-NF-005).

## Known gaps (next steps, roughly in order)

1. **Your read-through** of the rewritten Act I–IV text (`app/packages/content/data/`),
   then a `lore-keeper` pass.
2. **Pedagogy gaps still open** (from the review):
   - **LO3:** no Bioanalyzer/TapeStation trace reading (no QC Bay).
   - **LO10:** the Reference Vault (`archivist`) sits in Session 2; it should move to Session 3.
   - **LO11:** no alignment vs pseudo-alignment contrast.
   - **LO12:** "TPM/VST for plots" is not exercised.
   - **LO17:** absent (Pathway Gardens / enrichment not built).
   - **LO18:** no "what if you omit `-r`?" item.
   - Strandedness is explained but not assessed.
   - Session 3 is thin and Session 4 overloaded.
   - There are no per-sequence `debrief:` notes.
   - The projector does not yet show in-sequence decisions.
   - The broadcast quizzes cover only LO2/6/8/12/15/16 (too few for exit tickets).
3. **Real multiplayer** (ADR-0002: Durable Objects). The rehearsal already runs
   through the same reducer, so the server is a transport change.
4. **Harvest run** of nf-core/rnaseq on the airway samples. It would replace the
   simulated MultiQC columns and give every file real content (ADR-0004). Needs
   your go-ahead and a machine.
5. **i18n debt.** Some step components still hard-code English captions:
   - Charts, Council, Controls, Oracle, Allocation;
   - the dialogue hint and toasts in `SequenceView`;
   - the title-screen settings;
   - new on 2026-11-09: the file box and its messages (`TerminalStep`), the FastQC report
     panel (`Reports.tsx`) and the PCR cycle counter. The Microscope labels
     and captions themselves already come from `microscope.yaml`.
   Move them to content keys (no translations: the game is English only). Station name tags
   in the world already come from content.
6. Remaining rooms' depth: the Salmon Run interaction, the FDR coin-flip mini-game,
   exit tickets. Then an accessibility pass with a screen reader and an art pass
   (CC0 asset packs).

## Tests

Last full run: 2026-11-11, after the third and fourth rounds and their reviews:
`pnpm -C app verify` 86 unit tests green; `pnpm -C app e2e` 25 Playwright tests
green; the 2 build tests green (rerun 2026-11-12 after the robot, the team
tables and the first-person bench). New since 2026-11-09:

- Unit: tool-command parsing and requirement checks (FastQC, Trim Galore, STAR,
  Salmon), refusal of options outside the recording, `mkdir`/`man`, teams and
  the tube split, the carried drive, the automated run building its own Salmon
  index, the helper bot (settings, document lookup, limits, a stand-in model).
- Content: requirement ids in step with the code; a recorded run for every
  command, free of local paths; the recorded commands meet the game's own
  requirements; every command's last hint is the full command and no earlier
  hint is; guide slides and Microscope notes within their word limits; no
  `advanced:` or `detail:` key left in the YAML (one route, ADR-0018).
- Browser: each tool station by hand (including real error texts), manuals
  and guides (`man`, the documentation link, every option for everyone), the Flow Engine
  with files loaded from the computer and the courier cart, the bench steps,
  the team picker and partner, one Conduit lane per team in class rehearsal,
  and the helper panel with a mocked answer.

The paragraphs below describe the 2026-11-09 run; where they mention the staged
`nextflow` consoles (`-resume`, `skip_*`), those flows were replaced on
2026-11-11.

- `pnpm -C app verify`: typecheck plus 41 unit tests, all green.
  - The reducer, allocation, terminal, verbatim nf-schema messages and the
    `-resume` planner.
  - Content ↔ facts ledger: every cited fact ID must exist, and pages are at
    most 120 words.
  - The world layout (7 tests): every station reachable, nothing overlapping,
    decor on walls, and each blast door sealing its chamber.
  - Terminal: `cat` after bash shortcuts and pasted invisible characters,
    line-by-line replay timing, and Trim Galore's cutting rules.
  - Microscope content: captions of at most 25 words, and every `lo:` tag
    present in the course map.
- `pnpm -C app e2e`: 23 Playwright tests, all green (plus the 2 build tests
  below, skipped in dev mode); screenshots go to `app/e2e/artifacts/`.
  - Acts I–IV, every special step and class rehearsal.
  - Walking (`anim=walk`, NPC facing), open-lab checkpoint gating, and a tour
    of every area.
  - The dialogue crawl (`e2e/dialogue.spec.ts`).
  - Regression tests from the playtest: no stuck keys after a dialogue, the
    marker stays below the HUD, and Enter plays a dialogue page by keyboard
    only.
  - The other flows use instant text through `e2e/fixtures.ts`.
  - Real files: download `samplesheet.csv`, reject a semicolon CSV, accept
    the corrected file (BOM + Windows line endings); a loaded `params.yaml`
    checked against the 3.27.0 schema.
  - Real FastQC reports: `open` from the terminal, the QC Observatory
    viewer, the download link and the adapter-dimer question.
  - The new questions (a real read at the Trimming Mill, split reads at the
    Alignment Starfield) and the file box refusing a wrong file and putting
    the original back.
  - The rehearsal test needs about 50 s of its 90 s budget. It timed out
    once while two builds ran on the same machine, and passed alone and in
    the next full run.
- `e2e/build.spec.ts`: 2 tests on the static production build, both green
  (rerun 2026-11-09 after the reviews)
  (commands in the file header):
  - The **classroom build** loads from static files, starts a solo game and
    exposes no `window.__TTT__`. The dev/test hooks are compiled out; the gate
    is `src/testflag.ts`.
  - The **e2e-mode build** (`pnpm -C app build:e2e`) loads the scenario packs
    and shows the Oracle's real DESeq2 result.
