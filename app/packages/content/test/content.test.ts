import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  allocationFromMask,
  buildStation,
  CHECKPOINT_IDS,
  CHECKPOINTS,
  CLASS_SPLIT_MASK,
  CONDUIT,
  consoleDone,
  crossCheck,
  DE_SCRIPTS,
  executeTool,
  expandGlobs,
  readyIndexFiles,
  runShell,
  SAMPLES,
  tokenize,
  TOOL_STEPS,
  type ToolConsoleId,
} from "@ttt/shared";
import { FASTQ_HEADS, FASTQ_QUALITY, loadContent, MANUAL_RUNS } from "../src";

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

  it("the sample table is one page that names the tubes of the game's split: no question, board or decision (ADR-0014)", () => {
    const seq = c.sequences.find((s) => s.id === "briefing_allocation")!;
    expect(seq.steps.map((st) => st.type)).toEqual(["info"]);
    const page = seq.steps[0]!;
    const body = (page.type === "info" ? (typeof page.body === "string" ? page.body : page.body.en) : "").replace(/\s+/g, " ");
    const split = allocationFromMask(CLASS_SPLIT_MASK);
    for (const kit of ["A", "B"] as const) {
      const tubes = SAMPLES.filter((s) => split[s.tube] === kit).map((s) => s.tube);
      expect(body).toContain(`tubes ${tubes.slice(0, -1).join(", ")} and ${tubes.at(-1)} with Kit ${kit}`);
    }
    // the batch effect is not raised at the start of the game, and Liga asks no RIN question
    const act1 = c.sequences.filter((s) => ["docking_vega", "briefing_allocation", "library_liga"].includes(s.id));
    expect(JSON.stringify(act1)).not.toMatch(/\bbatch|\bRIN\b|RNA integrity/);
    expect(act1.flatMap((s) => s.steps).filter((st) => st.type === "decision")).toEqual([]);
    // nothing later in the game refers back to what was removed
    expect(JSON.stringify(c.sequences)).not.toMatch(/RIN question|kit box|you locked|split the tubes/);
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
    expect(LOS.size).toBeGreaterThanOrEqual(18);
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

  it("keeps the extra text of Microscope steps (detail, note) short (≤ 45 words) and parameter notes shorter (≤ 14)", () => {
    for (const m of c.microscope)
      m.steps.forEach((st, i) => {
        if (st.detail !== undefined) expect(words(typeof st.detail === "string" ? st.detail : st.detail.en), `${m.id} step ${i + 1} detail`).toBeLessThanOrEqual(45);
        if (st.note !== undefined) expect(words(typeof st.note === "string" ? st.note : st.note.en), `${m.id} step ${i + 1} note`).toBeLessThanOrEqual(45);
        for (const p of st.params) expect(words(typeof p.note === "string" ? p.note : p.note.en), `${m.id} step ${i + 1} ${p.flag}`).toBeLessThanOrEqual(14);
      });
  });

  it("keeps guide slides short (≤ 70 words of bullets per slide)", () => {
    for (const g of c.guides)
      for (const p of g.pages)
        if (p.type === "slide") {
          const n = p.bullets.reduce((sum, b) => sum + words(typeof b === "string" ? b : b.en), 0);
          expect(n, `${g.id}: ${typeof p.title === "string" ? p.title : p.title.en}`).toBeLessThanOrEqual(70);
        }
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

  it("the commands that were run for real meet the game's requirements", () => {
    // as they were recorded: each index was built first, then used from its own folder
    const vfs = buildStation(FASTQ_HEADS, MANUAL_RUNS!.inputs);
    // within a station: the downloads, then the index build (optional in the game), then the rest
    const rank = (x: (typeof RECORDED)[number]) => (x.tool === "wget" || x.tool === "gunzip" ? 0 : x.id.endsWith(".index") ? 1 : 2);
    const order = [...RECORDED].sort((a, b) => (a.console === b.console ? rank(a) - rank(b) : 0));
    for (const s of order) {
      const run = MANUAL_RUNS!.runs[s.run ?? s.id]!;
      if (s.id === "fastqc.run") vfs.mkdirp("qc");
      const res = executeTool(vfs, expandGlobs(vfs, tokenize(run.command)[0]!), MANUAL_RUNS, s.console as ToolConsoleId);
      expect(res.unmet, `${s.id}: ${run.command}`).toEqual([]);
      expect(res.ok, `${s.id}: ${JSON.stringify(res.problem)} ${res.lines.join(" ")}`).toBe(true);
      apply(vfs, res);
    }
  });

  it("gives the full command as the last hint of every step, and that command works on the class route", () => {
    // the class route: the station's ready indexes; index building left out
    const vfs = buildStation(FASTQ_HEADS, MANUAL_RUNS!.inputs, readyIndexFiles(MANUAL_RUNS));
    const classRoute = consoles.filter((t) => RECORDED.some((s) => s.console === t.id));
    for (const optional of [false, true])
      for (const t of classRoute)
        for (const s of t.steps.filter((x) => x.optional === optional)) {
          const hints = s.hints.map((h) => (typeof h === "string" ? h : h.en));
          expect(hints.length, `${s.id}: a ladder of at least three hints`).toBeGreaterThanOrEqual(3);
          const commands = hints.at(-1)!.split(" — then: ");
          const last = commands.at(-1)!;
          for (const pre of commands.slice(0, -1)) expect(runShell(vfs, pre).err, `${s.id}: ${pre}`).toEqual([]);
          const res = executeTool(vfs, expandGlobs(vfs, tokenize(last)[0]!), MANUAL_RUNS, t.id as ToolConsoleId);
          expect(res.step, `${s.id}: ${last}`).toBe(s.id);
          expect(res.unmet, `${s.id}: ${last}`).toEqual([]);
          expect(res.ok, `${s.id}: ${JSON.stringify(res.problem)} ${res.lines.join(" ")}`).toBe(true);
          apply(vfs, res);
          // earlier hints point the way without giving the command
          for (const h of hints.slice(0, -1)) expect(h, `${s.id}: an early hint gives the full command`).not.toContain(last);
        }
    for (const t of classRoute) expect(consoleDone(vfs, t.id as ToolConsoleId), t.id).toBe(true);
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
      "deseq.fit": ["~ condition", "resistant", "sensitive"],
      "deseq.block": ["~ line + condition", "resistant", "sensitive"],
      "volcano.plot": ["0.05", "1", "log2FoldChange", "padj"],
      "enrich.go": ["up", "tested", "BH"],
    };
    const scriptOf: Record<string, string> = { "deseq.fit": DE_SCRIPTS.deseq, "deseq.block": DE_SCRIPTS.deseq, "volcano.plot": DE_SCRIPTS.volcano, "enrich.go": DE_SCRIPTS.enrich };
    const fill = (template: string, values: string[]) => {
      let k = 0;
      return template
        .split("\n")
        .map((line) => (line.trim().startsWith("#") ? line : line.replace(/____/g, () => values[k++] ?? "____")))
        .join("\n");
    };
    const file = (path: string) => ({ path, size: 1, text: "x" });
    const fake = (out: string, files: string[]) => ({ command: "Rscript", output: [out, "a", "b", "c"], seconds: 1, files: files.map(file) });
    const fx = {
      ...MANUAL_RUNS!,
      runs: {
        ...MANUAL_RUNS!.runs,
        "deseq.fit:condition": fake("condition", [DE_SCRIPTS.results, `${DE_SCRIPTS.runs}/condition.txt`]),
        "deseq.block:line_condition": fake("line_condition", [DE_SCRIPTS.results, `${DE_SCRIPTS.runs}/line_condition.txt`]),
        "deseq.block:line_batch_condition": { ...fake("Error", []), fails: true },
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
      vfs.write(path, fill(template, answers[s.id]!).replace("library(", "library( "));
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
      // the DESeq2 station needs both of its runs
      if (s.id === "deseq.fit") expect(consoleDone(vfs, "deseq")).toBe(false);
      if (s.id === "deseq.block") expect(consoleDone(vfs, "deseq")).toBe(true);
    }
    // a wrong answer is named by its requirement; a design DESeq2 cannot fit gives the real error
    const deseq = `${DE_SCRIPTS.dir}/${DE_SCRIPTS.deseq}`;
    vfs.write(deseq, fill(scripts[DE_SCRIPTS.deseq]!, ["~ line + condition", "sensitive", "resistant"]));
    expect(executeTool(vfs, ["Rscript", deseq], fx, "deseq").unmet).toEqual(["block.contrast"]);
    vfs.write(deseq, fill(scripts[DE_SCRIPTS.deseq]!, ["~ treatment", "resistant", "sensitive"]));
    expect(executeTool(vfs, ["Rscript", deseq], fx, "deseq").unmet).toEqual(["fit.design"]);
    // the names of the airway data are not columns or groups any more
    vfs.write(deseq, fill(scripts[DE_SCRIPTS.deseq]!, ["~ cell + dex", "trt", "untrt"]));
    expect(executeTool(vfs, ["Rscript", deseq], fx, "deseq").unmet).toEqual(["fit.design", "fit.contrast"]);
    vfs.write(deseq, fill(scripts[DE_SCRIPTS.deseq]!, ["~ batch+line + condition", "resistant", "sensitive"]));
    const bad = executeTool(vfs, ["Rscript", deseq], fx, "deseq");
    expect(bad.variant).toBe("line_batch_condition");
    expect(bad.problem?.kind).toBe("tool-error");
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
});
