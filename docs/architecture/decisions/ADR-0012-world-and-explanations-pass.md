# ADR-0012 — Moving by click, rooms that follow the canon, a Microscope that waits for you

- Status: **PROPOSED** (2026-11-22). The instructor asked on 2026-11-22: "improve this game in
  many aspects: the aesthetics (characters, movements, rooms, etc.); the rooms and the path
  have been initially created in a prototype of the game, review if they still make sense or
  if we should modify the path in some way; improve the explanations (in both the aesthetics
  of the animations and the pedagogical quality); find other points of improvement." The
  choices below are the author's, taken after two independent reviews of the state of
  2026-11-22 (an instructional-design review of every Magic Microscope scene and of the
  station order, and a hands-on playthrough).
- Builds on ADR-0001 (stack), ADR-0006 decisions 3–6 (one open-plan lab, blast doors, the
  typed layout spec, the dialogue crawl), ADR-0007 (every tool by hand, then the pipeline) and
  ADR-0011 (pixel art). It replaces none of them.
- Superseded in part by [ADR-0018](ADR-0018-one-route.md) (2026-11-27): the viewer has no
  "Advanced detail". The detail lines listed below were removed or, in the "Going deeper" guides'
  scenes, became notes shown to everyone.

## Context

The world and its stations were laid out for the first prototype (2026-11-09) and then grew by
six rounds of requests. Three things had drifted:

1. **The rooms no longer matched the story.** The Control Room was listed on the Observatory
   Deck, while the world bible puts it on the Flow Deck (lore review S3). The Launch Bay still
   held the bookshelf and vault door of the Reference Vault, a station removed on 2026-11-12.
   In solo play five empty team tables filled the Briefing Corner.
2. **Walking needed a keyboard.** Students who do not play games, and anyone on a tablet, had
   no way to move.
3. **The explanations could be skipped, and partly could not be seen.** At 1280 × 720 the
   caption and the Step button of a Microscope scene fell below the fold at the bench and in
   the guides; nothing waited for the last step; the picture used about three quarters of the
   stage width; most labels were 10–12 px. One scene drew four tubes for eight (a leftover of
   the four-line design), four colour keys clashed with the tube colours, and the cDNA scene
   let RNA "turn into" DNA.

## Decision

### 1. Movement

- **Click or tap to move.** A click on the floor plans a way (breadth-first search on the
  collision layer, so furniture, closed doors and absent team tables are respected), drops the
  way points the feet can skip in a straight line, and walks it. A click on a station (its
  machine, its keeper or its name tag) walks to the tile where it is used and uses it. Any
  movement key cancels the walk at once. A small ring marks the destination.
- **Eased walking.** The avatar's velocity eases towards its target (a time constant of about
  55 ms starting, 40 ms stopping) instead of switching between zero and full speed.
- The keyboard stays the first-class control (ADR-0001: keyboard-operable).

### 2. Rooms and path

The order of the stations does not change: it follows the data, and each session ends on a
hook (the instructional-design review confirmed it). What changes is the dressing and the deck
of one room.

- **The Control Room is on the Flow Deck**, as the world bible says (§4): the Conduit ends at
  its Flow Engine console, and the cart "stops at the Observatory Deck door" behind it. It gets
  the Flow Deck's walls, a dim raised floor of its own and the light of the MultiQC wall on the
  floor, so that it reads as the control room of the deck and not as a seventh grey chamber.
- **The Launch Bay** shows where the reads land: a dock of sixteen FASTQ cartridges, two per
  sample, in the canon tube colours. The Reference Vault's leftovers are gone.
- **The Bench Deck lab** has one sample table per existing team (one in solo play), in one
  block on a rug sized for the number of teams; a sofa and a low table by the water cooler;
  and, by the airlock, the insulated box in which the Earth team's cells arrived.
- **Area title cards.** Entering an area shows its name and blurb for a few seconds. The
  permanent caption at the bottom of the screen is gone (the HUD keeps the name).
- **Light on the floors of the dark decks.** The screens of every console throw a cool glow in
  front of them, and each brass lamp of the Observatory Deck a warm pool: stepped alpha, as the
  art bible asks.
- **A station map in the Lab Notebook.** Every place in the order of the path, with what the
  trainee leaves it with (`makes` in `rooms.yaml`: a library, FASTQ files, a BAM, quant.sf, the
  DESeq2 table…), what is done, where they are and what comes next. It is the plan of a whole
  RNA-seq analysis, available at any time and at no cost of class time.

### 2b. Characters

- A small speech bubble appears beside whoever stands at the station in reach (the keeper, the
  robot, the hologram): it shows that they can be talked to before the prompt is read.
- Reaching a checkpoint makes the trainee hop twice, with a few sparkles (not with reduced
  motion).
- Far from the trainee, keepers glance left and right now and then instead of standing frozen.

### 3. The Magic Microscope viewer

- **One frame for the picture and its caption.** The caption is the last strip of the dark
  frame, directly under the picture. The picture is as tall as the window allows and never
  smaller than the controls need; on a large screen (the class projector) the scene panel grows
  with the window.
- **Step titles.** A step may carry a title of two to four words (`title` in
  `microscope*.yaml`), shown before the caption and on the step dots.
- **A scene is followed to its end.** In a station's sequence, Next waits until the last step
  has been shown. At the bench, the step is complete when the bench actions are done *and* the
  view inside the tube has been stepped to its end. In a guide, the scene's own Step button is
  the main button until its last step. A station whose checkpoint is already reached is never
  gated (revision stays free).
- **The bench's view inside the tube takes the whole window**, with one sentence of guidance,
  instead of a panel inside the bench panel.
- **A guide page that is a scene** gives its height to the picture: the guide's Previous page
  and Next page buttons sit in the scene's own control row.
- **The viewer presents the picture, step captions and Advanced detail.**
  The instructor removed the schematic button and the end-of-animation note
  on 2026-11-23. Science reviewers can read the simplifications in the
  scene metadata.
- **Scrubbing.** The caption follows the labels of the timeline (steps are not equally long),
  and a scene scrubbed to its end counts as seen. At the bench, where the animation follows
  the trainee's actions, there is no scrubber.
- **Keyboard.** On a scene page, Enter or Space steps the scene until its last step, then goes
  on; the scene's Step button takes the focus when the page opens.
- **A Microscope shelf in the Lab Notebook.** The scenes of the stations already finished can
  be watched again; for the Station Director every scene is open, so a freeze-frame can be put
  on the class screen without walking to a station.

### 4. Conventions for every scene (from the review; the `microscope-storyboard` skill has them)

1. Names are written on the objects. A colour key is the exception, and never the only way to
   tell two things apart.
2. Text is never drawn below 13 units; the kit enforces it. A unit is about 0.85 px in a
   1280 × 720 window (so 11 px there, a known limit: see "Known debts") and 1.9 px at
   1920 × 1080.
3. Sensitive is teal and resistant is orange everywhere, so nothing else uses those two hues in
   the same picture. Gene roles are red (up), grey (unchanged) and blue (down), the colours of
   the volcano plot the students draw later.
4. RNA is warm (amber backbone), DNA is cool (blue), and each strand carries its name.
5. An enzyme stays on the picture, with its name, where its work ended: the end frame of a step
   is the still that reduced-motion users and the projector see.
6. One change per step; consecutive stills must differ at thumbnail size.

### 5. Scenes changed (content and drawing)

| Scene | Change |
|---|---|
| `samples` | Bug fixed: eight tubes (2 lines × 2 conditions × 2 dishes), not four. Gene names beside the genes; the drug named on the picture; no colour key. |
| `cdna` | Redrawn: letters on both strands, RNA and DNA in different colours with their names, labelled enzymes that stay, RNA pieces that leave. Captions 3 and 4 rewritten; the enzyme names moved to the Advanced detail. |
| `pcr` | Five steps: the doubling (1, 2, 4, 8, 16, and the fragment with one adapter) is separate from the plateau. P5 and P7 written on the molecule; the polymerase stays. The cycle number is still not given away before Polly's question. |
| `fdr` | A prediction question before the scene. Five steps: the false discoveries stay as empty rings after the adjustment; then a new situation with its own notes (two different "5%" are never on screen together), in two steps: the real changes found and missed, then the false one among the reported and the share that padj controls. |
| `readthrough` | The usual case first (the read ends inside a long insert), then the short insert. |
| `align` | Exons named in the mRNA and in the genome; the last step counts the reads placed on the gene. |
| `bypass` | What the students' data measured (more EGFR, EREG and HBEGF mRNA) carries a badge; the pathway proteins have dashed outlines, with the reason written on the picture. |
| `volcano` | The vertical axis is compressed towards the top so that the cloud of genes is visible; said in the scene. |
| `demux` | Index label corrected (the resistant sample of the drawing carries UDI0003); the Advanced text says why the read names show index 2 as its reverse complement. |
| `sbs` | Captions 2 and 6 in plainer words; the mechanism names moved to the Advanced detail; the index read has 8 boxes. |

The science review of these changes (2026-11-22, approve with fixes) found three errors, all
corrected before the commit: the RNA piece that primes the second strand is not replaced by
DNA (new fact F-LIB-021: it now stays through step 4 and goes when the ends are made blunt); a
fragment with one adapter is outnumbered about a hundred to one after ten cycles, not a
thousand (F-LIB-022); and the students' table tests 13,780 genes, not 20,000.

## Consequences

- `microscope*.yaml` steps gain an optional `title`; the PCR and FDR scenes have five steps.
- The FDR Gate gains one question (the prediction) before its scene.
- Tests: the flows step through a scene before going on; new tests for click-to-move, for the
  per-team tables and for the gating.
- The test API gains `screenOf()`, `zoom()`, and `walk=` and `bubble=` in `text()`.
- The Lab Notebook lists decisions as the station and the option chosen, not as internal keys.
- The title screen fits 1280 × 720: the two settings sit beside the title, and in a short
  window the card uses the width.
- **Digits are never drawn in the pixel font.** Its "5" reads as "S" and its "7" as "1"
  ("0.05" as "0.0S", "13,780" as "13,180"). The ten digits of pixel-font text come from a plain
  font installed on the computer (a `unicode-range` face, no download).
- The closing question of the FDR Gate asks for an application (a list of 200 genes), no
  longer for the sentence the scene has just shown.

## Reviews of the final state (2026-11-22)

- **Instructional design, second pass (the changed texts): approve with fixes.** Applied: the
  prediction question (one number in the stem, a distractor for "0.05 is the chance of a
  mistake in the whole table"), one name for one thing in `fdr` and its last step split in
  two, the application question, plainer `makes` lines on the station map, "replicates" in
  `samples`, a gloss for "insert", step titles for `volcano`.
- **Playtest (independent, 1280 × 720, 1920 × 1080, 1024 × 700, reduced motion, keyboard):
  no blocker, no console error.** Fixed: Next stayed disabled after scrubbing a scene to its
  end; the note opened below the fold; caption and picture drifted apart while scrubbing; a
  dead scrubber at the bench; no pointer when the next machine was above the view; Enter and
  Space ignored on scene pages; the title screen scrolled; misread digits; N did not close
  the Notebook; two label collisions (`pcr`, `volcano`).

## Known debts

- At 1280 × 720 the smallest scene labels are about 11 px high (13 units). Raising the
  minimum to 15 units means re-composing several scenes.
- Label collisions left: `cdna` step 5 (a pointer runs through the 5′), `bypass` step 5 ("where
  the roads meet" touches the heading), `demux` steps 4–5 (sample names spill out of the
  software box).
- At the PCR bench the four tubes turn orange after the primer mix, which is also the colour
  of "resistant".
- New interface words written in the components ("you are here", the deck names of the
  station map) instead of the content files.

## Open questions for the instructor (not decided here: AGENTS.md §9)

1. **Draw both indexes?** The libraries carry unique dual indexes; the ligation, PCR,
   sequencing and read-through drawings show one (said in their notes). Drawing index 2 next
   to P5 everywhere would remove the last inconsistency between text and pictures.
2. **`overview` ("From cells to counts") is still shown nowhere.** The review proposes to play
   it after `samples` in Session 1 (about one more minute) and to tag it LO1.
3. **LO14 has no class-route explanation**: `depth` (size factors) is on the detailed route.
4. **"What happened to tube 6"** packs four effects into one page; three Microscope steps
   reusing the poly(A) drawing would carry it better (about two more minutes in Session 2).
5. **Names**: two places are called "Observatory" (the QC Observatory and the Observatory
   Deck), and the Launch Bay no longer launches anything ("Your reads have landed").
6. **Session gates in a class**: the MultiQC wall is the only Session-3 station not behind a
   shut door.

## Alternatives considered

- **Reordering the chambers** (for example the FDR Gate as a real passage between two rooms
  stacked north–south): the order is pedagogically sound and a relayout would touch every
  coordinate of three decks for a metaphor's sake. Not done.
- **A larger stage (a taller viewBox)** for the scenes: every one of the 26 scenes is composed
  for 960 × 360. The picture was made larger by giving it the height the layout wasted.
- **A hard gate on guide scene pages**: guides are also a reference opened from the Notebook;
  a hard gate there would annoy. The primary button moves instead.
