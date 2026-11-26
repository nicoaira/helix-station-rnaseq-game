---
name: lore-check
description: Keep the game world of Helix Station ("Tube to Truth") consistent — character voices, place names, the Conduit (manual-first pipeline), the Observatory line and the Command Deck panels, naming rules, tone, and spoiler order. Use when writing or reviewing NPC dialogue, room descriptions, quest text, item names, UI copy, trailers, or any story element, and before adding a new character, room, or lore fact.
metadata:
  project: rnaseq-game
  version: "0.2"
---

# Lore check

Canon lives in `docs/lore/world-bible.md`. Read it before writing story
content. If canon must change, edit the world bible first (with the
instructor's approval), then the content.

## Hard rules (any violation = FIX)

1. **Real names for real things.** Tools, commands, parameters, file formats,
   process names and numbers keep their real names and behaviour
   (`nextflow run nf-core/rnaseq`, `--trimmer`, STAR, Salmon, DESeq2, `padj`).
   Only places, people, kits and machines are fictional.
2. **Every metaphor has a row in world-bible §6** (the metaphor ↔ reality
   ledger; the game shows no Reality Cards since ADR-0013); a new metaphor
   needs a new row there.
3. **No fake mechanisms** (defer to `rnaseq-science-check`).
4. **Consequences, not punishment**; no named blame in class-wide views.
5. **Brands only as factual references**; in-world machines use fictional names
   (the *Lumen* sequencer, Kit A "ClassicPrep", Kit B "QuickPrep").

## Consistency checks

- **Voices** match world-bible §5 (Phred: dry Q-score humour; Polly: cheerful,
  counts cycles; the Oracle: cryptic but always shows the formula; Tally:
  brisk and exact, a bookkeeper).
- **Removed canon** (ADR-0019, 2026-11-25): the Haste Lab and its confounded
  study, the Twin Wardens, the FDR Gate and the Council Chamber are gone. No
  content may name them; the FDR is taught at the Volcano's cut-offs.
- **Spoiler order**: Dr. Vega names Genes A–C only on the Command Deck, with
  the full results; tube 6 is flagged at the QC Observatory, kept out of the
  pilot count table, and confirmed and left out only in the MultiQC Room, on
  the full run's report after the first launch (ADR-0020).
- **The Conduit** (world bible §3, ADR-0007): every tool is run by hand once,
  at its own station, before anything is automated; a tool run by hand lights
  its segment of the Conduit, and one `nextflow run` at the Flow Engine then
  does it all. The earlier "Checkpoint Protocol" (staged `nextflow run` with
  `-resume` at each chamber's console) is retired: no content may use it. The
  Master Launch Key is still earned only at the end.
- **The Observatory line** (world bible §9, ADR-0019): the statistics are run
  by hand on the pilot count table (a labelled subsample of the seven
  unflagged tubes) in nf-core/differentialabundance's order — the Sieve
  (Tally), the Oracle, the Volcano, the Pathway Gardens (two g:Profiler
  lists, up and down). Both `nextflow run` launches come only afterwards, at
  the Launch Bay on the Command Deck.
- **The Command Deck panels** are text-free metro maps shaped like the decks
  (left: the Flow Deck rooms; right: the Observatory rooms), lit in replay
  order; dark side branches are options the run does not take. The count
  cartridge stands for `salmon.merged.gene_counts.tsv` (with
  `salmon.merged.gene_lengths.tsv`) becoming the second pipeline's `matrix`
  and `feature_length_matrix`. Never put words, tool names or numbers on the
  panels.
- **Geography**: rooms and decks match the map in world-bible §4.
- **Sample identity**: tubes use the dataset's names `<line>_<condition>_rep<culture>` (HM27, HM41; ADR-0009, ADR-0010; world bible §8); never invent other sample names.
- **Tone**: warm, curious, lightly funny sci-fi for adults; explanations stay precise.

## Output format

```
Item: <path or id>
| Rule/Check | Verdict (PASS/FIX) | Note / suggested wording |
New canon introduced? <none | list — requires world-bible update>
```
