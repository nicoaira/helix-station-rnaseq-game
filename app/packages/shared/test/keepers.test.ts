/**
 * The keepers repeat the trainee's command on the full files (ADR-0020, ADR-0021): which tubes and libraries they
 * run, the command they type (fastq/ in, full/ out), and the files their recorded runs leave on the workstation.
 * Also the checkpoint order without the practice MultiQC report.
 */
import { describe, expect, it } from "vitest";
import {
  allocationFromMask,
  buildStation,
  CHECKPOINT_IDS,
  CLASS_SPLIT_MASK,
  executeTool,
  expandGlobs,
  KEEPER_CHANGED,
  KEEPER_OUT_DIR,
  KEEPER_STEPS,
  keeperCommand,
  keeperRuns,
  keepersRecorded,
  keeperSamples,
  PRACTICE,
  PRACTICE_TUBE,
  replayUpTo,
  routePrefix,
  SAMPLES,
  TOOL_STEPS,
  tokenize,
  writeKeeperRun,
  type ManualRun,
  type ManualRuns,
  type Sample,
  type Vfs,
} from "../src";

const P = PRACTICE;
const alloc = allocationFromMask(CLASS_SPLIT_MASK);
const libraryOf = (s: Sample) => `${s.name}.kit${alloc[s.tube] ?? "A"}`;
const file = (path: string) => ({ path, size: 1, text: "x\n" });

/** One recorded keeper run per step and library: the step's output in its folder under full/, named after the tube. */
const keeperRun = (step: (typeof KEEPER_STEPS)[number], s: Sample): ManualRun => ({
  command: `${step} ${s.name}`,
  output: [`ran ${step} on ${s.name}`],
  seconds: 1,
  files: [file(`${KEEPER_OUT_DIR[step]}/${s.name}_out`)],
});

/** A stand-in for the captured runs: the trainee's runs (the practice slice of tube 1) and, if asked, the keepers'. */
function fixture(withKeepers: boolean): ManualRuns {
  return {
    source: "test",
    date: "2026-11-26",
    generator: "test",
    sample: P.sample,
    read_pairs: 10,
    versions: { fastqc: "FastQC v0.12.1" },
    runs: Object.fromEntries(TOOL_STEPS.map((s) => [s.run ?? s.id, { command: s.id, output: [], seconds: 1, files: [file(s.doneFile)] }])),
    errors: {},
    ...(withKeepers
      ? { keepers: Object.fromEntries(KEEPER_STEPS.map((step) => [step, Object.fromEntries(keeperSamples().map((s) => [libraryOf(s), keeperRun(step, s)]))])) }
      : {}),
  };
}

function station(fx: ManualRuns): Vfs {
  const heads = Object.fromEntries(SAMPLES.flatMap((s) => [[`${s.name}_1`, "@r\nACGT\n+\nIIII\n"], [`${s.name}_2`, "@r\nACGT\n+\nIIII\n"]]));
  const reads = [P.r1, P.r2].map((path) => ({ path, size: 10, text: "@r\nACGT\n+\nIIII\n", gz: true, lines: 800000 }));
  return buildStation(heads, reads);
}

/** The station's four per-sample commands as the class types them (the recordings' commands). */
const S = P.sample;
const TRAINEE: Record<(typeof KEEPER_STEPS)[number], string> = {
  "fastqc.run": `fastqc --outdir qc raw_reads/${S}_1.fastq.gz raw_reads/${S}_2.fastq.gz`,
  "trimgalore.run": `trim_galore --paired --cores 4 --fastqc --adapter AGATCGGAAGAGC --output_dir trimmed raw_reads/${S}_1.fastq.gz raw_reads/${S}_2.fastq.gz`,
  "star.align": `STAR --genomeDir star_index --readFilesIn trimmed/${S}_1_val_1.fq.gz trimmed/${S}_2_val_2.fq.gz --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix aligned/${S}. --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM`,
  "salmon.quant": `salmon quant --alignments aligned/${S}.Aligned.toTranscriptome.out.bam --libType A --threads 8 --output quant/${S}`,
};

describe("the keepers repeat the trainee's command on the full files (ADR-0020, ADR-0021)", () => {
  it("repeat only required per-sample steps, and each writes to its own folder under full/", () => {
    for (const id of KEEPER_STEPS) {
      const step = TOOL_STEPS.find((s) => s.id === id);
      expect(step, id).toBeDefined();
      expect(step!.optional, id).toBeFalsy();
    }
    expect(Object.keys(KEEPER_OUT_DIR).sort()).toEqual([...KEEPER_STEPS].sort());
    expect(Object.values(KEEPER_OUT_DIR).every((d) => d.startsWith("full/"))).toBe(true);
  });

  it("run all eight tubes in order, tube 1 first (its full files: the practice slice was a test), each with the class's library", () => {
    expect(keeperSamples().map((s) => s.tube)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(keeperSamples()[0]!.tube).toBe(PRACTICE_TUBE);
    const runs = keeperRuns(fixture(true), "star.align", libraryOf);
    expect(runs.map((k) => k.library)).toEqual(keeperSamples().map(libraryOf));
    expect(runs.every((k) => k.run?.command === `star.align ${k.sample.name}`)).toBe(true);
    // the class split has libraries of both kits; tube 1 is always made with Kit A
    expect(new Set(runs.map((k) => k.library.slice(-1)))).toEqual(new Set(["A", "B"]));
    expect(runs[0]!.library).toBe(`${S}.kitA`);
  });

  it("say when this build has no recording of their runs yet", () => {
    expect(keepersRecorded(fixture(false), "fastqc.run", libraryOf)).toBe(false);
    expect(keepersRecorded(null, "fastqc.run", libraryOf)).toBe(false);
    expect(keepersRecorded(fixture(true), "fastqc.run", libraryOf)).toBe(true);
    // a recording of the other kit's library does not count
    expect(keepersRecorded(fixture(true), "fastqc.run", (s) => `${s.name}.kitX`)).toBe(false);
  });

  it("type the trainee's command with the full reads in fastq/, the outputs under full/ and the tube's name", () => {
    const other = keeperSamples()[3]!;
    const expected: Record<(typeof KEEPER_STEPS)[number], string> = {
      "fastqc.run": `fastqc --outdir full/qc fastq/${other.name}_1.fastq.gz fastq/${other.name}_2.fastq.gz`,
      "trimgalore.run": `trim_galore --paired --cores 4 --fastqc --adapter AGATCGGAAGAGC --output_dir full/trimmed fastq/${other.name}_1.fastq.gz fastq/${other.name}_2.fastq.gz`,
      "star.align": `STAR --genomeDir star_index --readFilesIn full/trimmed/${other.name}_1_val_1.fq.gz full/trimmed/${other.name}_2_val_2.fq.gz --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix full/aligned/${other.name}. --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM`,
      "salmon.quant": `salmon quant --alignments full/aligned/${other.name}.Aligned.toTranscriptome.out.bam --libType A --threads 8 --output full/quant/${other.name}`,
    };
    for (const step of KEEPER_STEPS) {
      const k = keeperCommand(TRAINEE[step], other);
      expect(k, step).toBe(expected[step]);
      expect(k, step).not.toContain(S);
      expect(k.split(/\s+/).length, step).toBe(TRAINEE[step].split(/\s+/).length);
    }
    // tube 1 keeps its name; only the folders change
    expect(keeperCommand(TRAINEE["fastqc.run"], keeperSamples()[0]!)).toBe(`fastqc --outdir full/qc fastq/${S}_1.fastq.gz fastq/${S}_2.fastq.gz`);
  });

  it("change the folders however the trainee wrote them, and leave the reference and index folders alone", () => {
    const t = keeperSamples()[1]!.name;
    expect(keeperCommand(`fastqc -o qc ./raw_reads/${S}_1.fastq.gz`, keeperSamples()[1]!)).toBe(`fastqc -o full/qc ./fastq/${t}_1.fastq.gz`);
    expect(keeperCommand(`fastqc --outdir=./qc raw_reads/${S}_1.fastq.gz`, keeperSamples()[1]!)).toBe(`fastqc --outdir=./full/qc fastq/${t}_1.fastq.gz`);
    expect(keeperCommand(`fastqc -o qc/ raw_reads/${S}_1.fastq.gz`, keeperSamples()[1]!)).toBe(`fastqc -o full/qc/ fastq/${t}_1.fastq.gz`);
    // a folder name inside a file name is not a folder
    expect(keeperCommand(`fastqc -o qc raw_reads/qc_${S}_1.fastq.gz`, keeperSamples()[1]!)).toBe(`fastqc -o full/qc fastq/qc_${t}_1.fastq.gz`);
    const star = keeperCommand(TRAINEE["star.align"], keeperSamples()[1]!);
    expect(star).toContain("--genomeDir star_index ");
    // (the counting command names no reference file since ADR-0026 H; the rule still holds for any command that does)
    expect(keeperCommand(`salmon index --transcripts genome/gencode.v50.transcripts.fa --index salmon_index`, keeperSamples()[1]!)).toBe("salmon index --transcripts genome/gencode.v50.transcripts.fa --index salmon_index");
  });

  it("highlight what differs from the trainee's command: the sample name, fastq/ and full/", () => {
    const k = keeperCommand(TRAINEE["star.align"], keeperSamples()[1]!);
    const marked = new Set(k.match(KEEPER_CHANGED));
    expect(marked).toEqual(new Set(["full/", keeperSamples()[1]!.name]));
    expect(new Set(keeperCommand(TRAINEE["fastqc.run"], keeperSamples()[1]!).match(KEEPER_CHANGED))).toEqual(new Set(["full/", "fastq/", keeperSamples()[1]!.name]));
  });

  it("leave their files under full/ only: the full reads are already in fastq/, nothing goes to raw_reads/", () => {
    const fx = fixture(true);
    const vfs = station(fx);
    for (const s of SAMPLES) expect(vfs.exists(`fastq/${s.name}_1.fastq.gz`) && vfs.exists(`fastq/${s.name}_2.fastq.gz`), s.name).toBe(true);
    const first = keeperRuns(fx, "fastqc.run", libraryOf)[1]!;
    writeKeeperRun(vfs, fx, "fastqc.run", first);
    expect(vfs.exists(`full/qc/${first.sample.name}_out`)).toBe(true);
    expect(vfs.exists(`raw_reads/${first.sample.name}_1.fastq.gz`)).toBe(false);
    const trim = keeperRuns(fx, "trimgalore.run", libraryOf)[2]!;
    writeKeeperRun(vfs, fx, "trimgalore.run", trim);
    expect(vfs.exists(`full/trimmed/${trim.sample.name}_out`)).toBe(true);
    expect(vfs.exists(`trimmed/${trim.sample.name}_out`)).toBe(false);
  });

  it("are replayed on a jump to a later station, also when the trainee's own run is already there", () => {
    const fx = fixture(true);
    const vfs = station(fx);
    replayUpTo(vfs, fx, ["fastqc", "trimgalore"], libraryOf);
    for (const s of keeperSamples()) {
      expect(vfs.exists(`full/qc/${s.name}_out`) && vfs.exists(`full/trimmed/${s.name}_out`), s.name).toBe(true);
      expect(vfs.exists(`full/aligned/${s.name}_out`), s.name).toBe(false);
    }
    // the trainee's own runs are there too, outside full/
    expect(TOOL_STEPS.filter((s) => s.console === "fastqc" && !s.optional).every((s) => vfs.exists(s.doneFile))).toBe(true);
    // without the class's split (or without recordings) only the trainee's files are written
    const plain = station(fx);
    replayUpTo(plain, fx, ["fastqc"]);
    expect(plain.exists(`full/qc/${S}_out`)).toBe(false);
    const bare = station(fixture(false));
    replayUpTo(bare, fixture(false), ["fastqc"], libraryOf);
    expect(bare.exists(`full/qc/${S}_out`)).toBe(false);
    // a save from before ADR-0021: the trainee's FastQC is done, the keepers' runs are not there yet
    const old = station(fx);
    replayUpTo(old, fx, ["fastqc"]);
    replayUpTo(old, fx, ["fastqc"], libraryOf);
    expect(keeperSamples().every((s) => old.exists(`full/qc/${s.name}_out`))).toBe(true);
  });

  it("never touch raw_reads/, so a wildcard there finds tube 1's two practice files only", () => {
    const fx = fixture(true);
    const vfs = station(fx);
    expect(expandGlobs(vfs, ["fastqc", "raw_reads/*.fastq.gz"]).slice(1).sort()).toEqual([P.r1, P.r2].sort());
    const r = executeTool(vfs, expandGlobs(vfs, tokenize(`fastqc -o qc raw_reads/*.fastq.gz`)[0]!), fx, "fastqc");
    expect(r.unmet).not.toContain("fastqc.reads");
    replayUpTo(vfs, fx, ["fastqc", "trimgalore", "star", "salmon"], libraryOf);
    expect(expandGlobs(vfs, ["ls", "raw_reads/*.fastq.gz"]).slice(1).sort()).toEqual([P.r1, P.r2].sort());
  });
});

describe("checkpoints without the practice MultiQC report (ADR-0020)", () => {
  it("go from Salmon Run to the launch, its report, then the Sieve (ADR-0028)", () => {
    expect(CHECKPOINT_IDS).not.toContain("manual_qc");
    const at = (id: string) => CHECKPOINT_IDS.indexOf(id);
    expect([at("quant"), at("auto"), at("pca"), at("filter"), at("design"), at("volcano"), at("enrich"), at("autode")])
      .toEqual([...Array(8).keys()].map((i) => at("quant") + i));
  });

  it("keep what a save made under an earlier order still has on today's route", () => {
    const upTo = (id: string) => CHECKPOINT_IDS.slice(0, CHECKPOINT_IDS.indexOf(id) + 1);
    expect(routePrefix([])).toEqual([]);
    expect(routePrefix(upTo("pca"))).toEqual(upTo("pca"));
    // the Observatory Deck done before the launch (ADR-0019): it is done again after the launch and the report
    expect(routePrefix([...upTo("quant"), "filter", "design", "volcano", "enrich"])).toEqual(upTo("quant"));
    expect(routePrefix([...upTo("quant"), "filter", "design", "volcano", "enrich", "auto"])).toEqual(upTo("auto"));
    // a save with both, in the old order, keeps everything, in today's order
    expect(routePrefix([...upTo("quant"), "filter", "design", "volcano", "enrich", "auto", "pca"])).toEqual(upTo("enrich"));
    expect(routePrefix(["fastq", "alloc", "nope"])).toEqual(["alloc"]);
  });
});
