import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  allocationFromMask,
  ANALYSED_SAMPLES,
  buildStation,
  CHECKPOINT_IDS,
  CHECKPOINTS,
  CLASS_SPLIT_MASK,
  CONDUIT,
  consoleDone,
  contrastsComplete,
  crossCheck,
  DE_BY_HAND_FILES,
  DE_PIPELINE,
  DE_REQUIRED_DESIGN,
  DE_SCRIPTS,
  DE_TEXTS,
  DE_USAGE,
  deParamsComplete,
  deParamsTemplate,
  executeNextflowDe,
  executeTool,
  runName,
  expandGlobs,
  KEEPER_OUT_DIR,
  KEEPER_STEPS,
  keeperCommand,
  partKey,
  partsBefore,
  pipelineResultsTsv,
  PRACTICE,
  PRACTICE_LIBRARY,
  runShell,
  sceneStills,
  shownOutput,
  SAMPLES,
  SHELL_TEXTS,
  tokenize,
  TOOL_STEPS,
  waitingFor,
  type ToolConsoleId,
} from "@ttt/shared";
import { DATASET_INTRO, DE_RUN, FASTQ_HEADS, FASTQ_QUALITY, loadContent, MANUAL_RUNS } from "../src";

const ledger = readFileSync(new URL("../../../../docs/science/facts-ledger.md", import.meta.url), "utf8");
const FACTS = new Set([...ledger.matchAll(/\*\*(F-[A-Z]+-\d{3})/g)].map((m) => m[1]!));
const courseMap = readFileSync(new URL("../../../../docs/pedagogy/course-map.md", import.meta.url), "utf8");
const LOS = new Set([...courseMap.matchAll(/\*\*(LO\d+)\*\*/g)].map((m) => m[1]!));
/** Orientation scenes without a learning outcome yet (instructor decision pending, AGENTS.md §9). */
const NO_LO_YET = new Set(["overview"]);
const words = (t: string) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

describe("game content", () => {
  const c = loadContent();

  it("parses against the schema", () => {
    expect(c.sequences.length).toBeGreaterThan(10);
  });

  it("has no dangling references; every cited fact exists in the ledger", () => {
    expect(crossCheck(c, { checkpoints: CHECKPOINT_IDS, facts: FACTS })).toEqual([]);
  });

  it("every checkpoint is completed by exactly one sequence", () => {
    for (const cp of CHECKPOINTS) {
      expect(c.sequences.filter((s) => s.completes === cp.id).map((s) => s.id), cp.id).toHaveLength(1);
    }
  });

  it("every sequence that completes a checkpoint is reachable from a station", () => {
    const fromStations = new Set(c.stations.map((s) => s.sequence));
    for (const s of c.sequences) if (s.completes) expect(fromStations.has(s.id), s.id).toBe(true);
  });

  it("ships the first reads of all 32 FASTQ files: 8 tubes x 2 kits x 2 reads (ADR-0010)", () => {
    expect(Object.keys(FASTQ_HEADS)).toHaveLength(32);
    expect(FASTQ_HEADS["HM27_sensitive_rep1.kitA_1"]!.startsWith("@A00001:1:H7SIMDSXX:")).toBe(true); // the simulated libraries (ADR-0009)
    expect(FASTQ_HEADS["HM41_resistant_rep2.kitB_2"]).toBeDefined();
    expect(Object.keys(FASTQ_QUALITY.files)).toHaveLength(32);
  });

  it("Phred teaches the quality line: the Lumen asks no Phred question, Phred's table is computed from the first read (2026-11-27)", () => {
    const en = (t: string | { en: string }) => (typeof t === "string" ? t : t.en);
    const steps = (id: string) => c.sequences.find((s) => s.id === id)!.steps;
    const shape = (id: string) => steps(id).map((st) => (st.type === "info" ? en(st.title ?? "") : st.type === "guide" ? st.guide : st.type));
    const right = (id: string) => steps(id).flatMap((st) => (st.type === "mcq" ? [en(st.options.find((o) => o.correct)!.text)] : []));
    // the Lumen: Read 1 and Read 2 after "Your FASTQ files", the indexes just before "Collect your reads"
    const lumen = shape("sequencing_lumen");
    expect(lumen.slice(lumen.indexOf("Your FASTQ files"), lumen.indexOf("Collect your reads") + 1)).toEqual(["Your FASTQ files", "mcq", "mcq", "Collect your reads"]);
    expect(right("sequencing_lumen")).toEqual(["Two FASTQ files, Read 1 and Read 2, with the pairs in the same order", "By the two indexes read from each fragment's adapters"]);
    // nobody asks about or decodes a quality score before Phred: the Lumen, Dr. Vega's Launch Bay, the FASTQ scene
    for (const id of ["sequencing_lumen", "launch_bay"]) expect(JSON.stringify(steps(id)), id).not.toMatch(/ASCII|Q\d+\b|10\^/);
    expect(JSON.stringify(c.microscope.find((m) => m.id === "fastq"))).not.toMatch(/ASCII|Q\d+\b|10\^/);
    // Phred opens the QC Observatory: the character → number page, the table, the two questions, then FastQC
    expect(shape("qc_console").slice(0, 6)).toEqual(["A number in every character", "guide_phred", "mcq", "mcq", "I only ever pressed the button", "guide_fastqc"]);
    expect(right("qc_console").slice(0, 2)).toEqual(["Q37, the ASCII code minus 33", "1 in 1,000"]);
    const qual = FASTQ_HEADS[`${PRACTICE_LIBRARY}_1`]!.split("\n")[3]!;
    const first = steps("qc_console")[2]!;
    expect(first.type === "mcq" && en(first.prompt)).toContain(`Base 4 of that first read has the quality character '${qual[3]}', ASCII code ${qual.charCodeAt(3)}`);
    expect(qual.charCodeAt(3) - 33).toBe(37);
    // the slide: every character is in the first read, and every number is computed from it (F-FASTQ-005)
    const slide = c.guides.find((g) => g.id === "guide_phred")!.pages[0]!;
    if (slide.type !== "slide" || !slide.table) throw new Error("guide_phred opens with the table slide");
    expect(en(slide.bullets[2]!)).toContain(`Base 1 is '${qual[0]}', code ${qual.charCodeAt(0)}: Q = ${qual.charCodeAt(0)} − 33 = ${qual.charCodeAt(0) - 33}.`);
    const oneIn = (n: number) => (n < 10 ? Math.round(n) : Number(n.toPrecision(2)));
    expect(slide.table.rows.length).toBeGreaterThanOrEqual(5);
    for (const [ch, code, q, p, chance] of slide.table.rows as [string, string, string, string, string][]) {
      const char = ch.replace(/'/g, "");
      expect(qual, ch).toContain(char);
      expect(Number(code), ch).toBe(char.charCodeAt(0));
      expect(Number(q), ch).toBe(Number(code) - 33);
      const P = 10 ** (-Number(q) / 10);
      const exact = Number(q) % 10 === 0;
      expect(p, ch).toBe(`10^(−${Number(q) / 10}) ${exact ? "=" : "≈"} ${Number(P.toPrecision(1)).toFixed(Math.max(0, -Math.floor(Math.log10(P))))}`);
      expect(chance, ch).toBe(`${exact ? "" : "about "}1 in ${oneIn(1 / P).toLocaleString("en-US")}`);
    }
  });

  it("the sample table is one page that names the tubes of the game's split: no question, board or decision (ADR-0014)", () => {
    const seq = c.sequences.find((s) => s.id === "briefing_allocation")!;
    expect(seq.steps.map((st) => st.type)).toEqual(["info"]);
    const page = seq.steps[0]!;
    const body = (page.type === "info" ? (typeof page.body === "string" ? page.body : page.body.en) : "").replace(/\s+/g, " ");
    const split = allocationFromMask(CLASS_SPLIT_MASK);
    for (const kit of ["A", "B"] as const) {
      const tubes = SAMPLES.filter((s) => split[s.tube] === kit).map((s) => s.tube);
      expect(body).toContain(`Kit ${kit} for tubes ${tubes.slice(0, -1).join(", ")} and ${tubes.at(-1)}`);
    }
    // the batch effect is not raised at the start of the game, and Liga asks no RIN question
    const act1 = c.sequences.filter((s) => ["docking_vega", "briefing_allocation", "library_liga"].includes(s.id));
    expect(JSON.stringify(act1)).not.toMatch(/\bbatch|\bRIN\b|RNA integrity/);
    expect(act1.flatMap((s) => s.steps).filter((st) => st.type === "decision")).toEqual([]);
    // nothing later in the game refers back to what was removed
    expect(JSON.stringify(c.sequences)).not.toMatch(/RIN question|kit box|you locked|split the tubes/);
  });

  it("the tubes wait until Dr. Vega's talk, with her question, is finished (instructor's request, 2026-11-27)", () => {
    const seqs = new Map(c.sequences.map((s) => [s.id, s]));
    const table = seqs.get("briefing_allocation")!;
    const vega = seqs.get(c.stations.find((st) => st.id === "vega")!.sequence)!;
    expect(table.after).toBe(vega.id);
    // her talk gives no checkpoint: it counts as done once its last page is, and the question comes before that page
    expect(vega.completes).toBeUndefined();
    expect(vega.steps.findIndex((st) => st.type === "mcq")).toBeLessThan(vega.steps.length - 1);
    expect(waitingFor(table, { checkpoints: [], parts: [] }, seqs)?.id).toBe(vega.id);
    expect(waitingFor(table, { checkpoints: [], parts: [partKey(vega.id, "brief")] }, seqs)).toBeNull();
    expect(waitingFor(table, { checkpoints: ["alloc"], parts: [] }, seqs)).toBeNull(); // a save from before the gate
    expect(partsBefore(table, seqs)).toEqual([partKey(vega.id, "brief")]);
    // only the tubes wait: no other station gains this gate by accident
    expect(c.sequences.filter((s) => s.after).map((s) => s.id)).toEqual(["briefing_allocation"]);
    // a dangling `after` is reported
    expect(crossCheck({ ...c, sequences: [{ ...table, after: "nobody" }] }, { checkpoints: CHECKPOINT_IDS })).toContain(
      "sequence briefing_allocation: after must name another sequence (nobody)",
    );
  });

  it("class slides (ADR-0030): each scene keeps a few chosen pictures, each with every caption since the one before", () => {
    const en = (x: unknown) => (x === undefined ? "" : typeof x === "string" ? x : (x as { en: string }).en);
    let stills = 0;
    let steps = 0;
    for (const m of c.microscope) {
      expect(m.handout, `${m.id}: choose its pictures on /stills.html`).toBeDefined();
      const kept = sceneStills(m);
      // every caption once, in order, under the picture that ends its run of steps
      expect(kept.flatMap((s) => s.steps), m.id).toEqual(m.steps.map((_, k) => k));
      for (const s of kept) {
        const text = s.steps.map((k) => [m.steps[k]!.title, m.steps[k]!.caption, m.steps[k]!.note].map(en).join(" ")).join(" ");
        expect(words(text), `${m.id}: the slide of the picture after step ${s.at}`).toBeLessThanOrEqual(120); // AGENTS.md §3.5
      }
      stills += kept.length;
      steps += m.steps.length;
    }
    expect(stills).toBeLessThan(steps / 2); // pictures, not every frame
    const polya = c.microscope.find((m) => m.id === "polya")!;
    expect(sceneStills({ steps: polya.steps }).map((s) => s.at)).toEqual([3, 5]); // left out: a picture every three steps
    const check = (handout: number[]) => crossCheck({ ...c, microscope: [{ ...polya, handout }] }, { checkpoints: CHECKPOINT_IDS });
    expect(check([3, 4])).toContain("microscope polya: handout must end with the last step (5), or its captions are left out");
    expect(check([4, 3, 5])).toContain("microscope polya: handout steps must increase and stay within 1..5");
    expect(check([3, 6])).toContain("microscope polya: handout steps must increase and stay within 1..5");
  });

  it("the Trim Galore recording is the real run of the command the station teaches, with the adapter named", () => {
    const run = MANUAL_RUNS!.runs["trimgalore.run"]!;
    const hints = c.terminal.find((x) => x.id === "trimgalore")!.steps[0]!.hints.map((h) => (typeof h === "string" ? h : h.en));
    expect(hints.at(-1)).toBe(run.command); // the full command of the last hint is the recorded one
    expect(run.command).toContain("--adapter AGATCGGAAGAGC");
    expect(run.output).toContain("Adapter: user-specified (AGATCGGAAGAGC)");
    expect(run.output.join("\n")).not.toMatch(/Auto-detecting adapter/);
  });

  it("keeps Microscope captions to one short idea (≤ 25 words per step)", () => {
    for (const m of c.microscope)
      m.steps.forEach((st, i) => {
        const text = typeof st.caption === "string" ? st.caption : st.caption.en;
        expect(words(text), `${m.id} step ${i + 1}: ${text}`).toBeLessThanOrEqual(25);
      });
  });

  it("has no invisible characters in its text: a command copied from the game must work when pasted (2026-11-25)", () => {
    // soft hyphen, zero-width space / non-joiner / joiner, word joiner, byte-order mark
    const found = [...JSON.stringify(c).matchAll(/[­​-‍⁠﻿]/gu)].map((m) =>
      JSON.stringify(c).slice(Math.max(0, m.index! - 30), m.index! + 30),
    );
    expect(found).toEqual([]);
  });

  it("tags content with learning outcomes that exist in the course map", () => {
    // 18 numbers, LO5 retired and left unused (ADR-0019)
    expect(LOS.size).toBeGreaterThanOrEqual(17);
    expect(LOS.has("LO5")).toBe(false);
    const tagged: [string, string[]][] = [
      ...c.sequences.map((s) => [`sequence ${s.id}`, s.lo] as [string, string[]]),
      ...c.microscope.map((m) => [`scene ${m.id}`, m.lo] as [string, string[]]),
    ];
    for (const [where, los] of tagged) for (const lo of los) expect(LOS.has(lo), `${where}: unknown ${lo}`).toBe(true);
    for (const m of c.microscope) if (!NO_LO_YET.has(m.id)) expect(m.lo.length, `scene ${m.id} has no lo tag`).toBeGreaterThan(0);
  });

  it("keeps NPC lines short (pedagogy rule: ≤ 120 words per page)", () => {
    for (const s of c.sequences)
      for (const st of s.steps)
        if (st.type === "info") {
          const words = (typeof st.body === "string" ? st.body : st.body.en).split(/\s+/).length;
          expect(words, `${s.id}: ${String(st.title ?? "")}`).toBeLessThanOrEqual(120);
        }
  });

  it("has one route (ADR-0018): no step, page, scene line or manual option is marked for an Advanced view", () => {
    // the schema would drop these keys without a word, so the YAML itself is read. The one exception: a whole
    // manual's advanced block, its Advanced view (ADR-0018 Amendment A, instructor 2026-12-02)
    const dir = new URL("../data/", import.meta.url);
    const found: string[] = [];
    for (const f of readdirSync(dir, { recursive: true }).map(String).filter((x) => x.endsWith(".yaml")))
      readFileSync(new URL(f, dir), "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (f === "manuals.yaml" && line === "  advanced:") return;
          if (/^\s*(- )?(advanced|detail):/.test(line)) found.push(`${f}:${i + 1}: ${line.trim()}`);
        });
    expect(found).toEqual([]);
  });

  it("keeps the extra text of Microscope steps (notes) short (≤ 45 words) and parameter notes shorter (≤ 14)", () => {
    for (const m of c.microscope)
      m.steps.forEach((st, i) => {
        if (st.note !== undefined) expect(words(typeof st.note === "string" ? st.note : st.note.en), `${m.id} step ${i + 1} note`).toBeLessThanOrEqual(45);
        for (const p of st.params) expect(words(typeof p.note === "string" ? p.note : p.note.en), `${m.id} step ${i + 1} ${p.flag}`).toBeLessThanOrEqual(14);
      });
  });

  it("the theory scenes' text quotes the numbers the scenes draw (dataset-intro.json, F-SIM-004/006)", () => {
    // the captions are written by hand; the drawings read the generated file: a data rebuild must not leave them apart
    const en = (t: string | { en: string }) => (typeof t === "string" ? t : t.en);
    const fmt = (n: number) => n.toLocaleString("en");
    const depth = c.microscope.find((m) => m.id === "depth")!;
    const text = [...depth.steps.map((st) => en(st.caption)), en(depth.simplifies!)].join(" ");
    const d = DATASET_INTRO.depth;
    expect(text).toContain(d.gene);
    for (const s of d.samples) {
      for (const n of [`${(s.counted_reads / 1e6).toFixed(1)} M`, fmt(s.raw), fmt(s.normalised), String(s.size_factor)]) {
        expect(text, `${s.sample}: ${n}`).toContain(n);
      }
    }
  });

  it("keeps guide slides short (≤ 70 words of bullets per slide; ≤ 120 with a route diagram's boxes)", () => {
    const w = (x: string | { en: string }) => words(typeof x === "string" ? x : x.en);
    for (const g of c.guides)
      for (const p of g.pages)
        if (p.type === "slide") {
          const name = `${g.id}: ${typeof p.title === "string" ? p.title : p.title.en}`;
          const n = p.bullets.reduce((sum, b) => sum + w(b), 0);
          expect(n, name).toBeLessThanOrEqual(70);
          if (p.flow) {
            const boxes = p.flow.lanes.reduce((sum, l) => sum + w(l.label) + l.steps.reduce((s, x) => s + w(x), 0) + (l.note ? w(l.note) : 0), 0) + w(p.flow.join);
            expect(n + boxes, `${name} (with the diagram)`).toBeLessThanOrEqual(120);
          }
        }
  });
});

describe("the keepers repeat the command; no practice MultiQC report (ADR-0020)", () => {
  const c = loadContent();
  const steps = c.terminal.flatMap((t) => t.steps);

  it("gives each repeated step a keeper who says one short line before the playback", () => {
    for (const id of KEEPER_STEPS) {
      const k = steps.find((s) => s.id === id)?.keeper;
      expect(k, `${id} has a keeper`).toBeDefined();
      expect(c.speakers.some((s) => s.id === k!.speaker), `${id}: speaker ${k!.speaker}`).toBe(true);
      expect(words(typeof k!.line === "string" ? k!.line : k!.line.en), `${id} keeper line`).toBeLessThanOrEqual(25);
    }
    // only the per-sample steps are repeated
    for (const s of steps) if (s.keeper) expect(KEEPER_STEPS as readonly string[], s.id).toContain(s.id);
  });

  it("launches the pipeline after Salmon Run, reads its report, then opens the Observatory Deck (ADR-0028)", () => {
    const requires = (id: string) => c.sequences.find((s) => s.id === id)?.requires;
    expect([requires("flow_engine"), requires("control_room"), requires("sieve"), requires("flow_engine_de")]).toEqual(["quant", "auto", "pca", "enrich"]);
    expect(c.sequences.some((s) => s.id === "practice_multiqc")).toBe(false);
    expect(c.stations.some((s) => s.id === "practice_wall")).toBe(false);
    // Salma's last two pages: tximport is the pipeline's job, then the way up to the Launch Bay, tube 6 included
    const salma = c.sequences.find((s) => s.id === "salmon_salma")!;
    const title = (s: (typeof salma.steps)[number]) => (s.type === "info" ? String(s.title ?? "") : s.type);
    expect(salma.steps.slice(-2).map(title)).toEqual(["From transcripts to genes", "Up to the Launch Bay"]);
    expect(salma.facts).toContain("F-QUANT-007");
    // the MultiQC Room ends with the run's count table, without tube 6, sent down to the Sieve
    const room = c.sequences.find((s) => s.id === "control_room")!;
    expect(title(room.steps.at(-1)!)).toBe("Down to the Observatory Deck");
    expect(room.facts).toEqual(expect.arrayContaining(["F-QUANT-007", "F-SIM-014"]));
  });
});

describe("manual tool stations (ADR-0007)", () => {
  const c = loadContent();
  const consoles = c.terminal.filter((t) => t.steps.length > 0);

  it("lists, for every step, exactly the requirements the code checks", () => {
    const inContent = consoles.flatMap((t) => t.steps.map((s) => [s.id, s.requirements.map((r) => r.id).sort()] as const));
    const inCode = TOOL_STEPS.map((s) => [s.id, Object.keys(s.checks).sort()] as const);
    expect(Object.fromEntries(inContent)).toEqual(Object.fromEntries(inCode));
    for (const t of consoles) expect(t.steps.map((s) => s.id)).toEqual(TOOL_STEPS.filter((s) => s.console === t.id).map((s) => s.id));
  });

  it("every Conduit checkpoint has a station on the Flow Deck", () => {
    for (const cp of CONDUIT) expect(c.sequences.some((s) => s.completes === cp), cp).toBe(true);
  });

  /** Steps whose recordings ship with the content (the R stations' recordings come from the scenario packs). */
  const RECORDED = TOOL_STEPS.filter((s) => s.tool !== "Rscript");
  const apply = (vfs: ReturnType<typeof buildStation>, res: ReturnType<typeof executeTool>) => {
    for (const gone of res.remove) vfs.remove(gone);
    for (const f of res.files) vfs.write(f.path, f.text ?? "", { size: f.size, gz: f.gz });
  };

  it("ships a real recorded run for every step, free of local paths", () => {
    expect(MANUAL_RUNS, "run tools/manual-capture/capture_manual.py").not.toBeNull();
    for (const s of RECORDED) {
      const run = MANUAL_RUNS!.runs[s.run ?? s.id];
      expect(run, `${s.id} (reference downloads: tools/manual-capture/capture_refs.py)`).toBeDefined();
      if (!s.perFile) expect(run!.output.length, s.id).toBeGreaterThan(3); // gunzip prints nothing
      expect(run!.files.some((f) => f.path === s.doneFile), `${s.id} writes ${s.doneFile}`).toBe(true);
      if (s.unpacks) for (const u of s.unpacks) expect(run!.files.some((f) => f.path === u), `${s.id} unpacks ${u}`).toBe(true);
    }
    expect(JSON.stringify(MANUAL_RUNS)).not.toMatch(/\/(mnt|media|Users|tmp|home\/(?!trainee))/);
  });

  it("the Trim Galore recording checked the trimmed reads, and their report fails for the reason the game gives (F-TRIM-009)", () => {
    const trim = MANUAL_RUNS!.runs["trimgalore.run"]!;
    expect(trim.command).toContain("--fastqc");
    const status = (stem: string, module: string) => MANUAL_RUNS!.fastqc[stem]?.modules.find((m) => m.module === module)?.status;
    for (const [raw, trimmed] of [["HM27_sensitive_rep1_1", "HM27_sensitive_rep1_1_val_1"], ["HM27_sensitive_rep1_2", "HM27_sensitive_rep1_2_val_2"]] as const) {
      expect(trim.files.some((f) => f.path === `trimmed/${trimmed}_fastqc.html`), trimmed).toBe(true);
      // random-hexamer bias at the read start: the base-content module flags raw and trimmed reads (F-SIM-009)
      expect(status(trimmed, "Per base sequence content")).toBe("FAIL");
      // trimming makes the reads differ in length
      expect(status(raw, "Sequence Length Distribution")).toBe("PASS");
      expect(status(trimmed, "Sequence Length Distribution")).toBe("WARN");
      expect(status(trimmed, "Adapter Content")).toBe("PASS");
    }
    // the raw recording is the command the class types: no --threads
    expect(MANUAL_RUNS!.runs["fastqc.run"]!.command).not.toContain("--threads");
  });

  it("the practice-run numbers written in guides, scenes and questions are the recording's (F-TRIM-008, F-TOOL-006)", () => {
    // written by hand; a new recording (another depth, ADR-0020) must not leave them apart
    const R = MANUAL_RUNS!;
    const fileText = (step: string, path: string) => R.runs[step]!.files.find((f) => f.path === path)!.text!;
    const num = (text: string, re: RegExp) => {
      const m = re.exec(text);
      expect(m, String(re)).not.toBeNull();
      return m![1]!;
    };
    const fmt = (n: number) => n.toLocaleString("en");
    const int = (s: string) => Number(s.replace(/,/g, ""));
    const json = (x: unknown) => JSON.stringify(x).replace(/\\"/g, '"'); // all of an item's text, quotes as written
    const guide = (id: string) => json(c.guides.find((g) => g.id === id));
    const scene = (id: string) => c.microscope.find((m) => m.id === id)!;
    const sequence = (id: string) => json(c.sequences.find((s) => s.id === id));

    // Trim Galore: pairs removed, and read 1's adapter hits (the report's length table: 1 base removed)
    const removed = int(num(R.runs["trimgalore.run"]!.output.join("\n"), /Pairs removed:\s+([\d,]+)/));
    const report1 = fileText("trimgalore.run", "trimmed/HM27_sensitive_rep1_1.fastq.gz_trimming_report.txt");
    const [withAdapters, adapterPct] = [int(num(report1, /Reads with adapters:\s+([\d,]+)/)), num(report1, /Reads with adapters:\s+[\d,]+ \(([\d.]+%)\)/)];
    const lostOne = int(num(report1, /^1\t(\d+)\t/m));
    expect(guide("guide_trim")).toContain(`Practice run: ${fmt(R.read_pairs)} read pairs in; ${fmt(removed)} pairs (${((100 * removed) / R.read_pairs).toFixed(2)}%) removed`);
    expect(guide("guide_trim")).toContain(`Reads with adapters: ${adapterPct} of read 1`);
    expect(guide("guide_trim")).toContain(`${fmt(lostOne)} of those ${fmt(withAdapters)} reads lost a single base`);

    // STAR's Log.final.out
    const log = fileText("star.align", "aligned/HM27_sensitive_rep1.Log.final.out");
    const input = int(num(log, /Number of input reads \|\s+(\d+)/));
    const unique = num(log, /Uniquely mapped reads % \|\s+(\S+)/);
    const multi = num(log, /% of reads mapped to multiple loci \|\s+(\S+)/);
    const tooMany = num(log, /% of reads mapped to too many loci \|\s+(\S+)/);
    const tooShort = num(log, /% of reads unmapped: too short \|\s+(\S+)/);
    const splices = int(num(log, /Number of splices: Total \|\s+(\d+)/));
    const annotated = int(num(log, /Number of splices: Annotated \(sjdb\) \|\s+(\d+)/));
    for (const v of [fmt(input), unique, multi, tooShort, fmt(splices), `all but ${fmt(splices - annotated)} at annotated`])
      expect(guide("guide_star_log"), v).toContain(v); // opened after the alignment (instructor's notes part 4)
    const align = sequence("align_console");
    const junctions = /the real file has ([\d,]+) lines/.exec(R.runs["star.align"]!.files.find((f) => f.path === "aligned/HM27_sensitive_rep1.SJ.out.tab")!.note ?? "")?.[1];
    for (const v of [`Uniquely mapped reads % | ${unique}`, `multiple loci | ${multi}`, `that ${multi}?`, `("too many loci": ${tooMany})`, `(${tooShort} "too short`, `STAR counted ${fmt(splices)} such splits`, `SJ.out.tab lists the ${junctions} different junctions`])
      expect(align, v).toContain(v);

    // Salmon: the strand check and the count
    const strand = JSON.parse(fileText("salmon.strand", "strandcheck/lib_format_counts.json")) as { ISF: number; ISR: number };
    const strandScene = scene("salmon_strand");
    expect(strandScene.labels).toMatchObject({ n_sense: fmt(strand.ISF), n_anti: fmt(strand.ISR) });
    expect(json(strandScene)).toContain(`${((100 * strand.ISF) / (strand.ISF + strand.ISR)).toFixed(1)}% of fragments have read 1 on the sense strand`);
    // the check is a going-deeper page since ADR-0026 G (2026-12-02)
    expect(guide("guide_salmon_index")).toContain(`${fmt(strand.ISR)} fragments had read 1 on the opposite strand and ${fmt(strand.ISF)} on the sense strand`);
    const quant = R.runs["salmon.quant"]!.output.join("\n");
    const [frags, classes] = [int(num(quant, /(\d+) fragments from intermediate RAD/)), int(num(quant, /(\d+) equivalence classes/))];
    expect(guide("guide_salmon_em")).toContain(`practice run: ${fmt(frags)} read pairs in ${fmt(classes)} groups`); // the going-deeper guide (notes part 4)
    expect(json(scene("salmon_em"))).toContain(`Salmon sorted ${fmt(frags)} fragments into ${fmt(classes)} buckets`);
  });

  it("the commands that were run for real meet the game's requirements", () => {
    // as they were recorded: each index was built in its own folder first; STAR aligned with star_index and Salmon's
    // strand check used salmon_index: the folders the class builds (instructor's notes part 4; instructor, 2026-12-01;
    // salmon_index in the optional steps since ADR-0026 G)
    const vfs = buildStation(FASTQ_HEADS, MANUAL_RUNS!.inputs);
    // within a station: the downloads, then the index build, then the rest
    const rank = (x: (typeof RECORDED)[number]) => (x.tool === "wget" || x.tool === "gunzip" ? 0 : x.id.endsWith(".index") ? 1 : 2);
    const order = [...RECORDED].sort((a, b) => (a.console === b.console ? rank(a) - rank(b) : 0));
    for (const s of order) {
      const run = MANUAL_RUNS!.runs[s.run ?? s.id]!;
      if (s.id === "fastqc.run") vfs.mkdirp("qc");
      const res = executeTool(vfs, expandGlobs(vfs, tokenize(run.command)[0]!), MANUAL_RUNS, s.console as ToolConsoleId);
      expect(res.unmet, `${s.id}: ${run.command}`).toEqual([]);
      expect(res.ok, `${s.id}: ${JSON.stringify(res.problem)} ${res.lines.join(" ")}`).toBe(true);
      // instructor's notes part 4: the console leaves out Salmon's warnings (they change nothing in the counts)
      if (s.id === "salmon.quant") expect(res.lines.filter((l) => /\bWARN salmon_align\b/.test(l))).toEqual([]);
      apply(vfs, res);
    }
  });

  it("gives the full command as the last hint of every step (or the step gives it whole), and that command works on the class route", () => {
    // the class route: both indexes built at their stations with the given command (STAR: instructor's notes part 4;
    // Salmon: instructor, 2026-12-01); no ready-made index on the workstation
    const vfs = buildStation(FASTQ_HEADS, MANUAL_RUNS!.inputs);
    const classRoute = consoles.filter((t) => RECORDED.some((s) => s.console === t.id));
    for (const optional of [false, true])
      for (const t of classRoute)
        for (const s of t.steps.filter((x) => x.optional === optional)) {
          const hints = s.hints.map((h) => (typeof h === "string" ? h : h.en));
          // a step that gives its command whole (STAR's index) needs no ladder: its hint says how to copy it
          if (s.command) expect(hints.join(" "), `${s.id}: the hints repeat the given command`).not.toContain(s.command);
          else expect(hints.length, `${s.id}: a ladder of at least three hints`).toBeGreaterThanOrEqual(3);
          const commands = s.command ? [s.command] : hints.at(-1)!.split(" — then: ");
          const last = commands.at(-1)!;
          for (const pre of commands.slice(0, -1)) expect(runShell(vfs, pre).err, `${s.id}: ${pre}`).toEqual([]);
          const res = executeTool(vfs, expandGlobs(vfs, tokenize(last)[0]!), MANUAL_RUNS, t.id as ToolConsoleId);
          expect(res.step, `${s.id}: ${last}`).toBe(s.id);
          expect(res.unmet, `${s.id}: ${last}`).toEqual([]);
          expect(res.ok, `${s.id}: ${JSON.stringify(res.problem)} ${res.lines.join(" ")}`).toBe(true);
          apply(vfs, res);
          // earlier hints point the way without giving the command
          if (!s.command) for (const h of hints.slice(0, -1)) expect(h, `${s.id}: an early hint gives the full command`).not.toContain(last);
        }
    for (const t of classRoute) expect(consoleDone(vfs, t.id as ToolConsoleId), t.id).toBe(true);
  });

  it("leaves Salmon's WARN salmon_align lines off the console, the trainee's run and the keepers', while the recording keeps them (instructor's notes part 4)", () => {
    const R = MANUAL_RUNS!;
    const warn = /^\S+\s+WARN salmon_align\b/;
    const rec = R.runs["salmon.quant"]!.output;
    const hidden = rec.filter((l) => warn.test(l)).length;
    expect(hidden, "the recording keeps the warnings").toBeGreaterThan(0);
    const shown = shownOutput("salmon.quant", rec);
    expect(shown.filter((l) => /\bWARN\b/.test(l))).toEqual([]);
    expect(shown).toHaveLength(rec.length - hidden);
    expect(shown.join("\n")).toMatch(/fragments from intermediate RAD/);
    for (const [library, run] of Object.entries(R.keepers?.["salmon.quant"] ?? {})) expect(shownOutput("salmon.quant", run.output).filter((l) => warn.test(l)), library).toEqual([]);
    // what the terminal prints for the trainee's own command: see "the commands that were run for real…"
    // the other steps show their recordings unchanged
    expect(shownOutput("star.align", R.runs["star.align"]!.output)).toEqual(R.runs["star.align"]!.output);
  });

  it("shows the text files of STAR's index as text (instructor's notes part 4: cat showed binary), with a note on whose command built it", () => {
    const vfs = buildStation(FASTQ_HEADS, MANUAL_RUNS!.inputs);
    // the STAR station up to the build: download and unpack the reference, then the command the console gives
    const star = TOOL_STEPS.filter((s) => s.console === "star");
    const given = consoles.find((t) => t.id === "star")!.steps.find((s) => s.id === "star.index")!.command!;
    for (const s of star.slice(0, star.findIndex((x) => x.id === "star.index") + 1)) {
      const command = s.id === "star.index" ? given : MANUAL_RUNS!.runs[s.run ?? s.id]!.command;
      const res = executeTool(vfs, expandGlobs(vfs, tokenize(command)[0]!), MANUAL_RUNS, "star");
      expect(res.ok, `${s.id}: ${JSON.stringify(res.problem)}`).toBe(true);
      apply(vfs, res);
    }
    for (const f of ["genomeParameters.txt", "chrStart.txt", "chrName.txt", "chrNameLength.txt", "sjdbList.out.tab", "geneInfo.tab"]) {
      const out = runShell(vfs, `head -n 3 star_index/${f}`);
      expect(out.err, f).toEqual([]);
      expect(out.out.length, f).toBeGreaterThan(0);
      expect(out.out.join("\n"), f).not.toMatch(/binary|\uFFFD/i);
    }
    expect(runShell(vfs, "cat star_index/genomeParameters.txt").out.join("\n")).toContain("versionGenome");
    expect(runShell(vfs, "head -n 1 star_index/chrStart.txt").out[0]).toMatch(/^\d+$/);
    expect(MANUAL_RUNS!.runs["star.index"]!.files.find((f) => f.path === "star_index/genomeParameters.txt")?.note).toContain("nf-core/rnaseq 3.27.0");
  });

  it("marks the same steps optional in content and in code, and never the only step of a station", () => {
    for (const t of consoles) {
      for (const s of t.steps) expect(s.optional, s.id).toBe(!!TOOL_STEPS.find((x) => x.id === s.id)?.optional);
      expect(t.steps.some((s) => !s.optional), t.id).toBe(true);
    }
  });

  it("R stations: the script templates have the blanks the code reads, and the answers in the last hint run", () => {
    const scripts = MANUAL_RUNS!.scripts!;
    const answers: Record<string, string[]> = {
      "filter.keep": ["10", "3"],
      "deseq.fit": ["~ line + batch + condition", "resistant", "sensitive"],
      "volcano.plot": ["0.05", "1", "log2FoldChange", "padj"],
      "enrich.go": ["up", "tested", "BH"],
    };
    const scriptOf: Record<string, string> = { "filter.keep": DE_SCRIPTS.filter, "deseq.fit": DE_SCRIPTS.deseq, "volcano.plot": DE_SCRIPTS.volcano, "enrich.go": DE_SCRIPTS.enrich };
    const fill = (template: string, values: string[]) => {
      let k = 0;
      return template
        .split("\n")
        .map((line) => (line.trim().startsWith("#") ? line : line.replace(/____/g, () => values[k++] ?? "____")))
        .join("\n");
    };
    // a space after the first "(" of the template's first fixed line of code (a line without blanks)
    const changeFixed = (template: string, text: string) => {
      const i = template.split("\n").findIndex((l) => l.includes("(") && !l.trim().startsWith("#") && !l.includes("____"));
      return text
        .split("\n")
        .map((l, k) => (k === i ? l.replace("(", "( ") : l))
        .join("\n");
    };
    const file = (path: string) => ({ path, size: 1, text: "x" });
    const fake = (out: string, files: string[]) => ({ command: "Rscript", output: [out, "a", "b", "c"], seconds: 1, files: files.map(file) });
    const fx = {
      ...MANUAL_RUNS!,
      runs: {
        ...MANUAL_RUNS!.runs,
        "filter.keep": fake("f", [DE_SCRIPTS.filtered, DE_SCRIPTS.kept]),
        "deseq.fit": fake("line_batch_condition", [DE_SCRIPTS.results]),
        "volcano.plot": fake("v", [DE_SCRIPTS.plot]),
        "enrich.go:up": fake("e", [DE_SCRIPTS.enrichment]),
      },
    };
    const vfs = buildStation(FASTQ_HEADS, MANUAL_RUNS!.inputs);
    vfs.write(DE_SCRIPTS.counts, "x");
    const rSteps = TOOL_STEPS.filter((x) => x.tool === "Rscript");
    expect(rSteps.map((x) => x.id)).toEqual(Object.keys(answers));
    for (const s of rSteps) {
      const name = scriptOf[s.id]!;
      const template = scripts[name]!;
      expect(template, name).toBeDefined();
      const path = `${DE_SCRIPTS.dir}/${name}`;
      const argv = ["Rscript", path];
      // untouched: blanks are left
      vfs.write(path, template);
      expect(executeTool(vfs, argv, fx, s.console).problem, s.id).toMatchObject({ kind: "script", reason: "blanks", left: answers[s.id]!.length });
      // a fixed line changed
      vfs.write(path, changeFixed(template, fill(template, answers[s.id]!)));
      expect(executeTool(vfs, argv, fx, s.console).problem?.kind, s.id).toBe("script");
      // the answers
      vfs.write(path, fill(template, answers[s.id]!));
      const res = executeTool(vfs, argv, fx, s.console);
      expect(res.step, s.id).toBe(s.id);
      expect(res.unmet, s.id).toEqual([]);
      expect(res.ok, `${s.id}: ${JSON.stringify(res.problem)}`).toBe(true);
      apply(vfs, res);
      // the last hint names every answer
      const hints = c.terminal.find((t) => t.id === s.console)!.steps.find((x) => x.id === s.id)!.hints.map((h) => (typeof h === "string" ? h : h.en));
      for (const a of answers[s.id]!) expect(hints.at(-1), `${s.id}: last hint gives ${a}`).toContain(a);
      // one run finishes the DESeq2 station (ADR-0024)
      if (s.id === "deseq.fit") expect(consoleDone(vfs, "deseq")).toBe(true);
    }
    // DESeq2 fits the Sieve's table and the enrichment compares with the Sieve's list (ADR-0018, "Science review")
    const fresh = buildStation(FASTQ_HEADS, MANUAL_RUNS!.inputs);
    fresh.write(DE_SCRIPTS.counts, "x");
    for (const id of ["deseq.fit", "enrich.go"] as const) fresh.write(`${DE_SCRIPTS.dir}/${scriptOf[id]}`, fill(scripts[scriptOf[id]!]!, answers[id]!));
    expect(executeTool(fresh, ["Rscript", `${DE_SCRIPTS.dir}/${DE_SCRIPTS.deseq}`], fx, "deseq").problem).toEqual({ kind: "needs", file: DE_SCRIPTS.filtered });
    fresh.write(DE_SCRIPTS.results, "x");
    expect(executeTool(fresh, ["Rscript", `${DE_SCRIPTS.dir}/${DE_SCRIPTS.enrich}`], fx, "enrich").problem).toEqual({ kind: "needs", file: DE_SCRIPTS.kept });
    // a wrong answer is named by its requirement: any design but the one of the experiment (ADR-0024)
    const deseq = `${DE_SCRIPTS.dir}/${DE_SCRIPTS.deseq}`;
    const unmet = (values: string[]) => {
      vfs.write(deseq, fill(scripts[DE_SCRIPTS.deseq]!, values));
      return executeTool(vfs, ["Rscript", deseq], fx, "deseq").unmet;
    };
    for (const weaker of ["~ condition", "~ line + condition", "~ batch + condition"]) expect(unmet([weaker, "resistant", "sensitive"]), weaker).toEqual(["fit.design"]);
    expect(unmet(["~ line + batch + condition", "sensitive", "resistant"])).toEqual(["fit.contrast"]);
    expect(unmet(["~ treatment", "resistant", "sensitive"])).toEqual(["fit.design"]);
    // the names of the airway data are not columns or groups any more
    expect(unmet(["~ cell + dex", "trt", "untrt"])).toEqual(["fit.design", "fit.contrast"]);
    // any order of the terms names the same design
    expect(unmet(["~ batch+line + condition", "resistant", "sensitive"])).toEqual([]);
    // a tube split where DESeq2 cannot fit it (instructor preview only) gives the real error
    const failing = { ...fx, runs: { ...fx.runs, "deseq.fit": { ...fake("Error", []), fails: true } } };
    expect(executeTool(vfs, ["Rscript", deseq], failing, "deseq").problem?.kind).toBe("tool-error");
  });

  it("offers a manual with a link to the official documentation at every tool console", () => {
    for (const t of consoles) {
      expect(t.manuals.length, t.id).toBeGreaterThan(0);
      expect(t.guide, t.id).toBeDefined();
    }
    // extra detail is offered apart from the class route
    for (const t of consoles.filter((x) => x.steps.some((s) => s.optional))) expect(t.deeper.length, t.id).toBeGreaterThan(0);
    for (const t of c.terminal) for (const g of t.deeper) expect(c.guides.find((x) => x.id === g)?.deeper, g).toBe(true);
    for (const m of c.manuals) expect(m.docs_url).toMatch(/^https:\/\//);
  });

  it("splits the Salmon manual: Basic holds the required count's options, Advanced adds the optional tasks' (instructor, 2026-12-02)", () => {
    const m = c.manuals.find((x) => x.id === "salmon")!;
    const flagsOf = (cmd: string) => cmd.split(/\s+/).filter((w) => w.startsWith("--"));
    const listed = (opts: { flag: string }[]) => opts.flatMap((o) => o.flag.split(" / "));
    const basic = listed(m.options);
    const all = [...basic, ...listed(m.advanced?.options ?? [])];
    // Basic: exactly the options of the recorded count, nothing else
    expect([...basic].sort()).toEqual(flagsOf(MANUAL_RUNS!.runs["salmon.quant"]!.command).sort());
    // Advanced: every option of the optional steps' commands (given whole, or the last hint)
    const salmon = consoles.find((t) => t.id === "salmon")!;
    for (const s of salmon.steps.filter((x) => x.optional)) {
      const last = s.hints.map((h) => (typeof h === "string" ? h : h.en)).at(-1) ?? "";
      for (const cmd of (s.command ? [s.command] : last.split(" — then: ")).filter((x) => x.startsWith("salmon ")))
        for (const f of flagsOf(cmd)) expect(all, `${s.id}: ${f}`).toContain(f);
    }
  });
});

describe("the keepers' runs are the full run's outputs, edited to the typed command (ADR-0021, F-SIM-013)", () => {
  const R = MANUAL_RUNS!;
  const sampleOf = (library: string) => SAMPLES.find((s) => s.name === library.replace(/\.kit[AB]$/, ""))!;
  const text = (run: { files: { path: string; text?: string }[] }, end: string) => run.files.find((f) => f.path.endsWith(end))?.text ?? "";
  const num = (t: string, re: RegExp, what: string) => {
    const m = re.exec(t);
    expect(m, what).not.toBeNull();
    return Number(m![1]!.replace(/,/g, ""));
  };

  it("hold every library of all eight tubes (tube 1 with Kit A only), for every repeated step", () => {
    const libraries = SAMPLES.flatMap((s) => (s.tube === 1 ? [`${s.name}.kitA`] : [`${s.name}.kitA`, `${s.name}.kitB`])).sort();
    for (const step of KEEPER_STEPS) expect(Object.keys(R.keepers?.[step] ?? {}).sort(), step).toEqual(libraries);
  });

  it("type the trainee's recorded command with fastq/ in and full/ out, and write only there", () => {
    for (const step of KEEPER_STEPS)
      for (const [library, run] of Object.entries(R.keepers![step]!)) {
        const s = sampleOf(library);
        const what = `${step} ${library}`;
        expect(run.command, what).toBe(keeperCommand(R.runs[step]!.command, s));
        for (const f of run.files) expect(f.path.startsWith(`${KEEPER_OUT_DIR[step]}/`), `${what}: ${f.path}`).toBe(true);
        const screen = run.output.join("\n");
        expect(screen, what).not.toContain("raw_reads/");
        if (s.tube !== 1) expect(screen + run.files.map((f) => f.text ?? "").join("\n"), what).not.toContain(PRACTICE.sample);
      }
  });

  it("show the typed command in STAR's Log.out and Salmon's cmd_info.json (edited, as the instructor asked)", () => {
    for (const [library, run] of Object.entries(R.keepers!["star.align"]!)) {
      // STAR writes its own binary's path, then the arguments as typed
      expect(text(run, ".Log.out"), library).toContain(`##### Command Line:\n/opt/conda/bin/STAR-avx2 ${run.command.replace(/^STAR /, "")}\n`);
    }
    for (const [library, run] of Object.entries(R.keepers!["salmon.quant"]!)) {
      const info = JSON.parse(text(run, "/cmd_info.json")) as Record<string, string>;
      const opt = (name: string) => run.command.split(/\s+/)[run.command.split(/\s+/).indexOf(name) + 1];
      expect(info, library).toMatchObject({ alignments: opt("--alignments"), libType: opt("--libType"), output: opt("--output") });
      // the course counts from the BAM alone (ADR-0026 H): Salmon records no transcript file
      expect(info.targets || "", library).toBe("");
    }
  });

  it("agree with themselves from step to step: the numbers on screen are those in the files", () => {
    for (const library of Object.keys(R.keepers!["star.align"]!)) {
      const trim = R.keepers!["trimgalore.run"]![library]!;
      const star = R.keepers!["star.align"]![library]!;
      const salmon = R.keepers!["salmon.quant"]![library]!;
      const tg = trim.output.join("\n");
      const pairs = num(tg, /Pairs analyzed:\s+(\d+)/, `${library} pairs`);
      const removed = num(tg, /Pairs removed:\s+(\d+)/, `${library} removed`);
      expect(num(text(trim, "_1.fastq.gz_trimming_report.txt"), /Total reads processed:\s+([\d,]+)/, library), library).toBe(pairs);
      // STAR aligns the pairs that Trim Galore kept
      expect(num(text(star, ".Log.final.out"), /Number of input reads \|\s+(\d+)/, library), library).toBe(pairs - removed);
      const sal = salmon.output.join("\n");
      const meta = JSON.parse(text(salmon, "aux_info/meta_info.json")) as { num_processed: number; num_mapped: number; num_eq_classes: number };
      expect(num(sal, /(\d+) fragments from intermediate RAD/, library), library).toBe(meta.num_processed);
      expect(num(sal, /(\d+) quantified/, library), library).toBe(meta.num_mapped);
      expect(num(sal, /(\d+) equivalence classes/, library), library).toBe(meta.num_eq_classes);
    }
  });
});

describe("samtools view at the Alignment Starfield: the first alignments of the trainee's BAM (ADR-0021)", () => {
  const c = loadContent();
  const R = MANUAL_RUNS!;
  const GENOME = "aligned/HM27_sensitive_rep1.Aligned.out.bam";
  const first = R.samtools!.records[GENOME]!.first;
  const cols = (line: string) => line.split("\t");
  const star = c.terminal.find((t) => t.id === "star")!;
  const task = star.tasks.find((x): x is { text: string; match: string } => typeof x === "object" && "match" in x && x.match.includes("samtools"))!;

  it("ships the real records and counts of both BAM files", () => {
    expect(R.samtools!.records[GENOME]!.count).toBe(4243530);
    expect(R.samtools!.records["aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam"]!.count).toBe(76634092);
    expect(first.length).toBeGreaterThanOrEqual(10);
    for (const l of first) expect(cols(l).length, l).toBeGreaterThanOrEqual(11);
  });

  it("is a required look task of the STAR console, with a manual page", () => {
    expect(task, "the samtools task").toBeDefined();
    expect(star.manuals).toContain("samtools");
    expect(c.manuals.some((m) => m.id === "samtools")).toBe(true);
    const re = new RegExp(task.match);
    for (const ok of [`samtools view ${GENOME} | head`, `samtools view ./${GENOME} | head -n 5`, `samtools view ${GENOME} | head -5`]) expect(re.test(ok), ok).toBe(true);
    for (const no of [`samtools view -H ${GENOME}`, `samtools view ${GENOME}`, `samtools view aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam | head`]) expect(re.test(no), no).toBe(false);
    // the task's own text shows the command
    expect(typeof task.text === "string" ? task.text : "").toContain(`samtools view ${GENOME} | head`);
  });

  it("prints the first ten records once STAR has run, and fails before (so it cannot be ticked early)", () => {
    const vfs = buildStation(FASTQ_HEADS, R.inputs);
    const ctx = { samtools: { rec: R.samtools!, libraryOf: (s: { name: string }) => `${s.name}.kitA` } };
    const cmd = `samtools view ${GENOME} | head`;
    expect(runShell(vfs, cmd, ctx).err.length).toBeGreaterThan(0);
    for (const f of R.runs["star.align"]!.files) vfs.write(f.path, f.text ?? "", { size: f.size, gz: f.gz });
    const res = runShell(vfs, cmd, ctx);
    expect(res.err).toEqual([]);
    expect(res.out).toEqual(first.slice(0, 10));
  });

  it("Nav's questions quote the records as they are (F-ALIGN-002, F-ALIGN-003)", () => {
    const align = JSON.stringify(c.sequences.find((s) => s.id === "align_console"));
    // line 1: a pair that fits two places on chromosome 8
    expect(cols(first[0]!)[2]).toBe("chr8");
    expect(first[0]).toContain("NH:i:2");
    expect(align).toContain("NH:i:2, a pair that fits two places on chromosome 8");
    // lines 7 and 8: a spliced pair
    expect(cols(first[6]!)[5]).toBe("76M137N23M");
    expect(cols(first[7]!)[5]).toBe("35M137N53M");
    expect(cols(first[6]!)[0]).toBe(cols(first[7]!)[0]);
    expect(first[6]).toContain("nM:i:1");
    expect(align).toContain("Line 7 of your BAM");
    expect(align).toContain("76M137N23M");
    expect(align).toContain("(35M137N53M)");
    expect(align).toContain("76 + 23 = 99 bases");
    expect(cols(first[6]!)[9]!.length).toBe(99);
    // the splice numbers in the feedback are those of the trainee's STAR run
    const log = R.runs["star.align"]!.files.find((f) => f.path === "aligned/HM27_sensitive_rep1.Log.final.out")!.text!;
    const splices = Number(/Number of splices: Total \|\s+(\d+)/.exec(log)![1]);
    expect(align).toContain(`STAR counted ${splices.toLocaleString("en")} such splits`);
  });
});

describe("the shell's own texts (ui.yaml, content as data)", () => {
  const ui = loadContent().ui as Record<string, unknown>;
  it("every text the shell and the DE launch ask for is in ui.yaml and uses only the placeholders they fill", () => {
    for (const [id, allowed] of Object.entries({ ...SHELL_TEXTS, ...DE_TEXTS })) {
      const text = ui[id];
      expect(typeof text, id).toBe("string");
      const used = [...(text as string).matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
      expect(used.filter((p) => !(allowed as readonly string[]).includes(p)), id).toEqual([]);
    }
  });
  it("the samtools cut note repeats the typed command with | head and | tail (playtest 2026-11-26)", () => {
    const text = Object.fromEntries(Object.keys(SHELL_TEXTS).map((id) => [id, ui[id] as string]));
    const vfs = buildStation({});
    vfs.write("big.txt", Array.from({ length: 80 }, (_, i) => `line ${i}`).join("\n") + "\n");
    const out = runShell(vfs, "cat big.txt", { text }).out.map((l) => l.replace(/\u001b\[[0-9;]*m/g, ""));
    expect(out[50]).toBe("◆ Output cut after 50 of 80 lines: a real terminal would print them all, and you could not read them.");
    expect(String(ui.shell_cut_samtools)).toContain("{typed} | head");
    expect(String(ui.shell_cut_samtools)).toContain("{typed} | tail");
    expect(runShell(vfs, "help", { text }).out.length).toBeGreaterThan(10);
  });
});

describe("the FASTQ inspection computer: manuals and the pipe, no full commands (instructor, 2026-11-27)", () => {
  const c = loadContent();
  const ui = c.ui as Record<string, string>;
  const shellText = Object.fromEntries(Object.keys(SHELL_TEXTS).map((id) => [id, ui[id]!]));
  const plain = (x: string | { en: string }) => (typeof x === "string" ? x : x.en);
  const launch = c.terminal.find((t) => t.id === "launch")!;
  const tasks = launch.tasks.flatMap((x) => (typeof x === "object" && "match" in x ? [{ text: plain(x.text), re: new RegExp(x.match) }] : []));
  // a command written inside a sentence: the task's pattern without its anchors
  const inProse = (re: RegExp) => new RegExp(re.source.replace(/^\^/, "").replace(/\$$/, ""));
  const FILE = "fastq/HM27_sensitive_rep1_1.fastq.gz";
  const READ = "@A00001:1:H7SIMDSXX:1:1101:1212:1000 1:N:0:CCGCGGTT+CTAGCGCT\nTGGGCTCAAGCAATCCTCC\n+\nFFFFFFFFFFFFFFFFFF,\n";
  const station = () =>
    buildStation(
      Object.fromEntries(SAMPLES.flatMap((s) => [[`${s.name}_1`, READ.repeat(3)], [`${s.name}_2`, READ.repeat(3)]])),
      [],
      Object.fromEntries(SAMPLES.map((s) => [s.name, { read_pairs: 1000, bytes: [1, 1] as const }])),
    );
  const run = (cmd: string) => runShell(station(), cmd, { text: shellText });

  it("offers the manuals of ls, zcat, head and wc, and one of the pipe, each citing a fact and the GNU documentation", () => {
    expect(launch.manuals).toEqual(["ls", "zcat", "head", "wc", "pipe"]);
    for (const id of launch.manuals) {
      const m = c.manuals.find((x) => x.id === id)!;
      expect(m, id).toBeDefined();
      expect(m.docs_url, id).toMatch(/^https:\/\/www\.gnu\.org\//);
      expect(m.facts.length, id).toBeGreaterThan(0);
    }
    expect(c.manuals.find((m) => m.id === "head")!.options.map((o) => o.flag)).toContain("-n");
    expect(c.manuals.find((m) => m.id === "wc")!.options.map((o) => o.flag)).toContain("-l");
  });

  it("explains the pipe on one short page (≤ 120 words), with an example that runs here and answers no task", () => {
    const m = c.manuals.find((x) => x.id === "pipe")!;
    const all = [plain(m.summary), ...m.synopsis, ...m.options.map((o) => `${o.flag} ${plain(o.what)}`), ...m.examples, ...m.notes.map(plain)].join(" ");
    expect(words(all)).toBeLessThanOrEqual(120);
    expect(m.synopsis).toContain("command1 | command2");
    for (const ex of m.examples) {
      expect(run(ex).err, ex).toEqual([]);
      for (const t of tasks) expect(t.re.test(ex), `${ex} ticks "${t.text}"`).toBe(false);
    }
    expect(run("ls fastq | wc -l").out).toEqual([String(SAMPLES.length * 2)]);
  });

  it("writes no command the station accepts in its tasks, hints, README, help or messages", () => {
    const readme = station().readFile("README.txt").content;
    const texts = [...tasks.map((t) => t.text), ...launch.hints.map(plain), readme, ui.shell_help!, ui.shell_gzip_binary!.replace("{path}", FILE)];
    for (const t of tasks) for (const s of texts) expect(inProse(t.re).test(s), `"${s}" gives the command for "${t.text}"`).toBe(false);
    // what the station says points to the manuals instead
    expect(launch.hints.map(plain).join(" ")).toContain("Pipe (|) manual");
    expect(readme).toContain("man ls");
    expect(run(`head ${FILE}`).out.join(" ")).toContain("man zcat");
  });

  it("ticks every correct way of typing the three commands, and the shell runs each of them", () => {
    const [list, look, count] = tasks;
    const accepted: [typeof list, string[]][] = [
      [list, ["ls -l fastq", "ls fastq", "ls -lh fastq/", "ls -l ./fastq", "ls -l fastq -h", "ls -l /home/trainee/helix-station/fastq"]],
      [look, [`zcat ${FILE} | head -n 4`, `zcat ${FILE}|head -n 4`, `zcat ${FILE} |head -n4`, `zcat ${FILE} | head -4`, `zcat ./${FILE} | head --lines=4`, `zcat ${FILE} | head`]],
      [count, [`zcat ${FILE} | wc -l`, `zcat ${FILE}|wc -l`, `zcat ./${FILE} | wc --lines`]],
    ];
    for (const [task, cmds] of accepted)
      for (const cmd of cmds) {
        const typed = cmd.replace(/\s+/g, " ").trim(); // as TerminalStep's noteTask sees it
        expect(task!.re.test(typed), `${cmd} should tick "${task!.text}"`).toBe(true);
        expect(run(cmd).err, cmd).toEqual([]);
      }
    for (const cmd of [`zcat ${FILE} | head -n 4`, `zcat ${FILE}|head -4`]) expect(run(cmd).out, cmd).toEqual(READ.trimEnd().split("\n"));
    for (const cmd of [`zcat ${FILE} | wc -l`, `zcat ${FILE}|wc --lines`]) expect(run(cmd).out, cmd).toEqual(["4000"]);
    // not the task: another folder, the compressed bytes, a count of the first lines only
    for (const cmd of ["ls -l raw_reads", "ls -l fastq/HM27_sensitive_rep1_1.fastq.gz", `head -n 4 ${FILE}`, `zcat ${FILE} | headx`]) expect(list!.re.test(cmd) || look!.re.test(cmd), cmd).toBe(false);
    for (const cmd of [`wc -l ${FILE}`, `zcat ${FILE} | head -n 4 | wc -l`, `zcat ${FILE} | wc`]) expect(count!.re.test(cmd), cmd).toBe(false);
  });

  it("gives the instructor's cheatsheet an answer for each task, one the task accepts and the shell runs", () => {
    for (const x of launch.tasks) {
      if (typeof x !== "object" || !("match" in x)) continue;
      expect(x.answer, plain(x.text)).toBeDefined();
      expect(new RegExp(x.match).test(x.answer!), x.answer).toBe(true);
      expect(run(x.answer!).err, x.answer).toEqual([]);
    }
  });
});

describe("the Command Deck replays the recorded nf-core/differentialabundance run (ADR-0024, decision 5)", () => {
  const CAPTURE = "../../../tools/nfcore-capture/captured/differentialabundance-2.0.0_nextflow-26.04.6/";
  const read = (f: string) => readFileSync(new URL(CAPTURE + f, import.meta.url), "utf8");
  const plain = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, "");
  const recorded = read("run_ansi-rendered.txt").split("\n").map((l) => l.trimEnd());
  const D = DE_PIPELINE;
  function launch() {
    const vfs = buildStation({});
    for (const f of [D.samples, D.matrix, D.lengths, D.gtf]) vfs.write(f, "x");
    vfs.write(D.contrasts, contrastsComplete(DE_REQUIRED_DESIGN));
    vfs.write(D.params, deParamsComplete());
    return executeNextflowDe(vfs, tokenize(DE_USAGE)[0]!.slice(1), { failing: {}, seed: 11, run: DE_RUN, cols: 120 }); // launched at the recording's own time
  }
  it("was launched with the files the game expects at the end of the station", () => {
    expect(DE_RUN, "run tools/nfcore-capture/build_de_run.py").not.toBeNull();
    expect(read("inputs/contrasts.csv")).toBe(contrastsComplete(DE_REQUIRED_DESIGN));
    expect(read("inputs/de_params.yaml")).toBe(deParamsComplete());
    // the class's tube split: the batch column of its scenario pack (as deFixture.ts writes de/samples.csv)
    const pack = JSON.parse(readFileSync(new URL(`../../client/public/data/scenarios/alloc_${CLASS_SPLIT_MASK}.json`, import.meta.url), "utf8")) as { batch: string[] };
    const samples = ["sample,line,condition,batch", ...ANALYSED_SAMPLES.map((s, i) => `${s.name},${s.line},${s.condition},${pack.batch[i]}`), ""].join("\n");
    expect(read("inputs/samples.csv")).toBe(samples);
  });
  it("prints the recorded header (without the two lines that depend on the recording machine)", () => {
    const res = launch();
    expect(res.ok).toBe(true);
    const name = recorded.find((l) => l.startsWith("  runName"))!.split(": ")[1]!;
    const from = recorded.findIndex((l) => l.includes("N E X T F L O W"));
    const to = recorded.findIndex((l) => l.startsWith("executor >"));
    const header = recorded.slice(from, to).filter((l) => !l.startsWith("WARN: This Nextflow version supports a new Multi-revision"));
    const game = res.lines.slice(0, header.length).map((l) => plain(l).trimEnd().replaceAll(`[${runName(14)}]`, `[${name}]`).replace(/(runName\s+: ).*/, `$1${name}`));
    expect(game).toEqual(header);
  });
  it("prints every process line of the recording, in its order, with its tags", () => {
    const res = launch();
    const norm = (l: string) => plain(l).trimEnd().replace(/^\[(-        |[0-9a-f]{2}\/[0-9a-f]{6})\]/, "[#]").replace(/ {2,}/g, " ");
    const rec = recorded.filter((l) => l.includes("] process > ")).map(norm);
    const game = res.lines.filter((l) => plain(l).includes("] process > ")).map(norm);
    expect(game.length).toBe(rec.length);
    rec.forEach((r, i) => {
      const [head, tail] = r.split("…"); // Nextflow shortens long process names in the middle
      if (tail === undefined) expect(game[i]).toBe(r);
      else expect(game[i]!.startsWith(head!) && game[i]!.endsWith(tail), `${game[i]} ~ ${r}`).toBe(true);
    });
    expect(res.submitted).toBe(Number(recorded.find((l) => l.startsWith("Succeeded"))!.split(": ")[1]));
  });
  it("prints the recorded outputs and closing lines, and fills the result folder with the recorded files", () => {
    const res = launch();
    const text = res.lines.map((l) => plain(l).trimEnd());
    const from = recorded.indexOf("Outputs:");
    const to = recorded.findIndex((l) => l.startsWith("Completed at:"));
    const shown = text.slice(text.indexOf("Outputs:"), text.findIndex((l) => l.startsWith("Completed at:")));
    expect(shown.length).toBe(to - from);
    shown.forEach((l, i) => {
      const r = recorded[from + i]!;
      if (r.length <= 119) expect(l).toBe(r);
      else expect(l).toBe(`${r.slice(0, 118)}…`); // cut at the terminal width (instructor, 2026-11-26)
    });
    for (const k of ["Completed at", "Duration    ", "CPU hours   ", "Succeeded   "]) expect(text).toContain(recorded.find((l) => l.startsWith(k)));
    const files = read("results_files.tsv").trim().split("\n").map((r) => r.split("\t"));
    expect(res.files.map((f) => [f.path, f.size])).toEqual(files.map(([p, s]) => [`results_de/${p}`, Number(s)]));
    // g:Profiler found terms (issue #4): its table has rows under the header
    expect(read(`heads/${files.find(([p]) => p!.endsWith(".gprofiler2.all_enriched_pathways.tsv"))![0]!.replaceAll("/", "~")}`).split("\n")[1]).toMatch(/\tTRUE\t.*\tGO:\d{7}\t/);
    // the game shows no contents of the pipeline's results: their numbers differ a little from the trainee's by-hand
    // ones, and the game presents them as the same (instructor, 2026-11-26; issue #5)
    expect(new Set(res.files.map((f) => f.content))).toEqual(new Set(["(not loaded in the game)\n"]));
    expect(JSON.stringify(DE_RUN)).not.toMatch(/log2FoldChange|padj|GO:\d{7}/);
  });
  it("shows the trainee's by-hand DESeq2 rows in the pipeline's results table, in its columns (instructor, 2026-11-26)", () => {
    // the class's by-hand results: what deFixture.ts writes to de/deseq2_results.csv
    type Pipeline = { filtered_head: string[]; n_filtered: number; sizefactors: string[]; normalised_head: string[] };
    type Pack = { designs: Record<string, { console: { csv_head: string[] }; pipeline: Pipeline }> };
    const pack = JSON.parse(readFileSync(new URL(`../../client/public/data/scenarios/alloc_${CLASS_SPLIT_MASK}.json`, import.meta.url), "utf8")) as Pack;
    const csv = pack.designs[DE_REQUIRED_DESIGN]!.console.csv_head;
    const tsv = pipelineResultsTsv(csv)!;
    const files = read("results_files.tsv").trim().split("\n").map((r) => r.split("\t")[0]!);
    const table = files.find((p) => DE_BY_HAND_FILES.results.test(p))!;
    // the pipeline's own header, the trainee's genes and numbers (no `stat`, which the pipeline does not write)
    expect(tsv.split("\n")[0]).toBe(read(`heads/${table.replaceAll("/", "~")}`).split("\n")[0]);
    const rows = tsv.trim().split("\n").slice(1).map((l) => l.split("\t"));
    expect(rows.length).toBe(csv.length - 1);
    rows.forEach((r, i) => {
      const c = csv[i + 1]!.split(",");
      expect(r).toEqual([c[0]!.replaceAll('"', ""), c[1], c[2], c[3], c[5], c[6]]);
    });
    // one file per analysis done by hand
    for (const re of Object.values(DE_BY_HAND_FILES)) expect(files.filter((p) => re.test(p)).length).toBe(1);
    const head = (re: RegExp) => read(`heads/${files.find((p) => re.test(p))!.replaceAll("/", "~")}`).split("\n");
    // the files the scenario builder made from the same by-hand fit, in the pipeline's columns
    const p = pack.designs[DE_REQUIRED_DESIGN]!.pipeline;
    const filtered = pipelineResultsTsv(p.filtered_head)!;
    expect(filtered.split("\n")[0]).toBe(head(DE_BY_HAND_FILES.filtered)[0]);
    for (const l of filtered.trim().split("\n").slice(1)) {
      const [, , lfc, , , padj] = l.split("\t").map(Number);
      expect(Math.abs(lfc!) >= 1 && padj! <= 0.05, l).toBe(true); // the pipeline's filter (fold change 2, q 0.05)
    }
    expect(p.n_filtered).toBeGreaterThan(p.filtered_head.length - 1);
    const sizes = head(DE_BY_HAND_FILES.sizefactors).filter(Boolean);
    expect(p.sizefactors[0]).toBe(sizes[0]);
    expect(p.sizefactors.slice(1).map((l) => l.split("\t")[0])).toEqual(ANALYSED_SAMPLES.map((s) => s.name));
    const norm = head(DE_BY_HAND_FILES.normalised);
    expect(p.normalised_head[0]).toBe(norm[0]);
    p.normalised_head.slice(1).forEach((l, i) => {
      // the same genes as the results table, and baseMean is the mean of their normalised counts
      const [id, ...values] = l.split("\t");
      const [rid, baseMean] = rows[i]!;
      expect(id).toBe(rid);
      const mean = values.map(Number).reduce((a, b) => a + b, 0) / values.length;
      expect(Math.abs(mean - Number(baseMean))).toBeLessThan(1e-6 * Math.max(1, Number(baseMean)));
    });
    const vfs = buildStation({});
    for (const f of [D.samples, D.matrix, D.lengths, D.gtf]) vfs.write(f, "x");
    vfs.write(D.contrasts, contrastsComplete(DE_REQUIRED_DESIGN));
    vfs.write(D.params, deParamsComplete());
    const byHand = {
      results: { content: tsv },
      filtered: { content: filtered },
      sizefactors: { content: p.sizefactors.join("\n") + "\n" },
      normalised: { content: p.normalised_head.join("\n") + "\n" },
      volcano: { content: "open {path}\n" },
    };
    const res = executeNextflowDe(vfs, tokenize(DE_USAGE)[0]!.slice(1), { failing: {}, seed: 11, run: DE_RUN, byHand });
    expect(res.files.find((f) => f.path === `results_de/${table}`)!.content).toBe(tsv);
    expect(res.files.filter((f) => f.content !== "(not loaded in the game)\n").length).toBe(Object.keys(DE_BY_HAND_FILES).length);
  });
  it("filters with the Sieve's two numbers (one route, ADR-0018): a blank, a missing line or any other rule is refused", () => {
    const rule = String((loadContent().ui as Record<string, unknown>).de_filter_rule);
    const vfs = buildStation({});
    for (const f of [D.samples, D.matrix, D.lengths, D.gtf]) vfs.write(f, "x");
    vfs.write(D.contrasts, contrastsComplete(DE_REQUIRED_DESIGN));
    const launchWith = (params: string) => {
      vfs.write(D.params, params);
      const res = executeNextflowDe(vfs, tokenize(DE_USAGE)[0]!.slice(1), { failing: {}, seed: 11, run: DE_RUN, text: { de_filter_rule: rule } });
      return { ok: res.ok, text: res.lines.map(plain).join("\n") };
    };
    expect(deParamsTemplate()).toMatch(/^filtering_min_abundance: ____ /m);
    expect(deParamsTemplate()).toMatch(/^filtering_min_samples: ____ /m);
    const done = deParamsComplete();
    expect(done).toContain("filtering_min_abundance: 10\nfiltering_min_samples: 3\n");
    expect(launchWith(done.replace("abundance: 10", "abundance: ____")).text).toContain("still has blanks (____) for: filtering_min_abundance.");
    expect(launchWith(done.replace(/^filtering_min_samples.*\n/m, "")).text).toContain("has no line for: filtering_min_samples.");
    const sieve = "filtering_min_abundance is your min_abundance, 10 reads; filtering_min_samples is your min_samples, 3 samples.";
    for (const [a, n] of [["1", "1"], ["3", "10"], ["10", "1"], ["5", "3"]] as const) {
      const res = launchWith(done.replace("abundance: 10", `abundance: ${a}`).replace("samples: 3", `samples: ${n}`));
      expect(res.ok, `${a} reads in ${n} samples`).toBe(false);
      expect(res.text).toContain(sieve);
    }
    expect(launchWith(done).ok).toBe(true);
  });
});
