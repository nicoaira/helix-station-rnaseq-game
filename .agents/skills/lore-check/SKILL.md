---
name: lore-check
description: Keep the game world of Helix Station ("Tube to Truth") consistent — character voices, place names, the Conduit (manual-first pipeline), the Haste Lab mystery, naming rules, tone, and spoiler order. Use when writing or reviewing NPC dialogue, room descriptions, quest text, item names, UI copy, trailers, or any story element, and before adding a new character, room, or lore fact.
metadata:
  project: rnaseq-game
  version: "0.1"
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
  counts cycles; the Oracle: cryptic but always shows the formula; the Haste
  Lab hologram: candid, never mocked).
- **Spoiler order**: the Haste Lab first tells its story in Act IV
  (Council Chamber). Earlier stations can show clues about batch effects.
- **The Conduit** (world bible §3, ADR-0007): every tool is run by hand once,
  at its own station, before anything is automated; a tool run by hand lights
  its segment of the Conduit, and one `nextflow run` at the Flow Engine then
  does it all. The earlier "Checkpoint Protocol" (staged `nextflow run` with
  `-resume` at each chamber's console) is retired: no content may use it. The
  Master Launch Key is still earned only at the end.
- **Geography**: rooms and decks match the map in world-bible §4.
- **Sample identity**: tubes use the dataset's names `<line>_<condition>_rep<culture>` (HM27, HM41; ADR-0009, ADR-0010; world bible §8); never invent other sample names.
- **Tone**: warm, curious, lightly funny sci-fi for adults; explanations stay precise.

## Output format

```
Item: <path or id>
| Rule/Check | Verdict (PASS/FIX) | Note / suggested wording |
New canon introduced? <none | list — requires world-bible update>
```
