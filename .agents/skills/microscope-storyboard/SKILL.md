---
name: microscope-storyboard
description: Design, author, implement, or review "Magic Microscope" molecular animations — storyboard YAML, inline SVG molecules, GSAP timelines with labelled, scrubbable steps, DOM captions, reduced-motion stills — with a scene-specific scientific accuracy checklist (poly-A capture, random priming, second strand/dUTP, A-tailing and adapter ligation, PCR cycles, bridge amplification and sequencing by synthesis). Use for any Microscope scene or molecular diagram.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# Magic Microscope storyboards

Decision record: ADR-0001 (inline SVG + GSAP 3 timelines in the DOM overlay;
Motion as MIT fallback). Scenes are *schematic* — every scene ends by saying
what it simplifies (provenance `schematic`).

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
simplifies_key: microscope.ligation.simplifies   # shown at the end
reduced_motion: stills                            # one still per step
review: draft
```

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
- **Second strand:** the study's kit is unstranded (dTTP). Side panel only:
  dUTP marks the second strand, which is then not amplified → stranded
  (F-LIB-004, F-LIB-005).
- **A-tailing & ligation:** single 3′-A on inserts meets single 3′-T on forked
  adapters; adapters carry P5/P7 flow-cell sites, primer sites and an index;
  both ends get adapters; adapter–adapter dimers can form (F-LIB-006/007/009).
- **PCR:** denature → primers anneal to *adapter* sequences → extend; copies
  roughly double per cycle until plateau; too many cycles → artefacts and bias.
  Never imply that cycles are the main cause of duplicates (F-LIB-008, F-LIB-010).
- **Sequencing:** bridge amplification forms clusters (HiSeq 2000-era); each
  cycle adds one reversibly terminated, labelled base; image → base call →
  cleave; Read 1, index read(s), Read 2 from the other end (F-SEQ-001/002/004).
  Two-colour chemistry belongs on a Reality Card, not in this scene.

Review: `science-reviewer` (checklist above) and `pedagogy-reviewer`
(one concept per step, ≤ 25 words per caption) before `review: science-reviewed`.
