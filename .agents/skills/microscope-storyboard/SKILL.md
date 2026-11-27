---
name: microscope-storyboard
description: Design, author, implement, or review "Magic Microscope" molecular animations — storyboard YAML, inline SVG molecules, GSAP timelines with labelled, scrubbable steps, DOM captions, reduced-motion stills — with a scene-specific scientific accuracy checklist (poly-A capture, random priming, second strand/dUTP, A-tailing and adapter ligation, PCR cycles, bridge amplification and sequencing by synthesis). Use for any Microscope scene or molecular diagram.
metadata:
  project: rnaseq-game
  version: "0.2"
---

# Magic Microscope storyboards

Decision record: ADR-0001 (inline SVG + GSAP 3 timelines in the DOM overlay;
Motion as MIT fallback). Scenes are schematic. Record simplifications in
the content metadata and put any context learners need in the step captions.
There is one route for everyone (ADR-0018): no Advanced view, no `detail`.

## Storyboard (content: `packages/content/microscope/<scene-id>.yaml`)

> As built (2026-11-09): all scenes live in one file,
> `app/packages/content/data/microscope.yaml` (fields `id`, `title`, `facts`,
> `lo`, `steps[].caption`, `simplifies`, `labels`), with the drawings in
> `app/packages/client/src/ui/steps/microscope/`. A content test enforces
> ≤ 25 words per caption and known `lo` tags. The example below is the
> original design sketch.

```yaml
id: adapter-ligation
title_key: microscope.ligation.title
lo: [LO2]
facts: [F-LIB-006, F-LIB-007]
entities:               # each becomes an SVG group with id, <title>, <desc>
  - { id: insert, kind: dsDNA, label_key: microscope.insert, overhang: "3'-A" }
  - { id: adapter, kind: forked-adapter, label_key: microscope.adapter,
      parts: [p5_site, read1_primer_site, index, read2_primer_site, p7_site], overhang: "3'-T" }
  - { id: ligase, kind: enzyme }
steps:                  # each step = GSAP label + caption (aria-live)
  - { label: approach, caption_key: microscope.ligation.s1 }
  - { label: pair-overhangs, caption_key: microscope.ligation.s2 }
  - { label: seal, caption_key: microscope.ligation.s3 }
  - { label: both-ends, caption_key: microscope.ligation.s4 }
simplifies_key: microscope.ligation.simplifies   # authoring metadata
reduced_motion: stills                            # one still per step
review: draft
```

## The viewer and the conventions of every scene (ADR-0012, 2026-11-22)

The viewer is `app/packages/client/src/ui/steps/Microscope.tsx`; the drawing
kit is `microscope/kit.tsx`. Content: `microscope*.yaml` (`steps[].title`,
`caption`, `detail`, `params`; `simplifies`; `labels`).

- **Picture and caption share one dark frame.** The caption strip sits right
  under the picture; nothing a student needs is below the fold at 1280 × 720,
  in a station step, at the bench (full-window view) or in a guide page.
- **A step has a title** of two to four words ("Pull the beads") and a caption
  of at most 25 words that says what changed and why it matters. One new term
  per caption; names of mechanisms and enzymes that the class does not need
  are left out. A `note` (≤ 45 words, shown to everyone under the caption) is
  for the scenes of the "Going deeper" guides.
- **A scene is followed to its end**: a station's Next waits for the last step
  (`onComplete`), unless the station's checkpoint is already reached.
- **Names on the objects.** No colour key unless a name cannot be drawn on the
  thing; colour is never the only way to tell two things apart.
- **Sizes.** Text is never below 13 units (`textSize()` in the kit does this for
  `Label` and `Tag`); raw `<text>` needs 13 or more too. The main object should
  fill at least 60% of the 960 × 360 stage: check the contact sheet, not the code.
- **Fixed colours.** Sensitive teal and resistant orange (canon) are not used for
  anything else in the same picture. Gene roles: red up, grey unchanged, blue
  down (`GENE_ROLE`, the volcano plot's colours). RNA warm (amber backbone), DNA
  cool (blue), each strand with its name. Library regions: `REGION`.
- **The end frame of a step is the still.** It is what reduced-motion users and
  the projector see: the actor (an enzyme, a primer) stays on it, with its name.
- **One change per step.** Consecutive stills must differ at thumbnail size.
- **Honest numbers.** A number on the stage is either from the data
  (`DATASET_INTRO`, the recordings) or declared an example in `simplifies`.

Checking a scene: `/scenes.html?scene=<id>&rm=0` on the dev server for the
motion; for the stills of every step side by side, capture the `.scope` element
at each step and tile them (the contact sheets used in the 2026-11-22 review).

## Implementation pattern

- One GSAP timeline per scene; `tl.addLabel(step.label)` per step; controls:
  play/pause, step back/forward (`tl.tweenTo(label)`), scrubber
  (`tl.progress(v)`); `gsap.matchMedia()` swaps to stills under
  `prefers-reduced-motion`.
- SVG molecules are reusable components (`dsDNA`, `ssRNA`, `forked-adapter`,
  `primer`, `polymerase`, `bead`, `cluster`); colours from the Okabe–Ito
  palette, always paired with text labels.
- Captions live in the DOM (`aria-live="polite"`), never baked into SVG.
- **No jokes, puns or NPC banter inside the Microscope view** — seductive
  details next to explanatory diagrams measurably hurt learning (Sundararajan
  & Adesope 2020). Personality stays outside the scene.

## Accuracy checklist by scene (all must hold; cite the fact IDs)

- **Poly-A capture:** oligo(dT) on beads binds poly(A) tails; rRNA (no tail)
  is washed away; elution releases mRNA (F-LIB-001).
- **First strand:** random hexamers prime along the fragment; reverse
  transcriptase builds cDNA complementary to RNA (F-LIB-003).
- **Second strand:** the game's libraries are stranded: dUTP replaces dTTP in
  the second strand, which is then not amplified, so each read keeps its RNA's
  strand (F-LIB-004). The `cdna` scene draws T and says so in `simplifies`.
  (F-LIB-005 describes the retired airway study, which was unstranded.)
- **A-tailing & ligation:** single 3′-A on inserts meets single 3′-T on forked
  adapters; adapters carry P5/P7 flow-cell sites, primer sites and an index;
  both ends get adapters; adapter–adapter dimers can form (F-LIB-006/007/009).
- **PCR:** denature → primers anneal to *adapter* sequences → extend; copies
  roughly double per cycle until plateau; too many cycles → artefacts and bias.
  Never imply that cycles are the main cause of duplicates (F-LIB-008, F-LIB-010).
- **Sequencing:** bridge amplification forms clusters (HiSeq 2000-era); each
  cycle adds one reversibly terminated, labelled base; image → base call →
  cleave; Read 1, index read(s), Read 2 from the other end (F-SEQ-001/002/004).
  Two-colour chemistry is left out of the scene (one route, ADR-0018).

Review: `science-reviewer` (checklist above) and `pedagogy-reviewer`
(one concept per step, ≤ 25 words per caption) before `review: science-reviewed`.
