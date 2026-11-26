/**
 * `samtools view` playback (ADR-0021, How 6): the first alignments of the trainee's BAM (the Alignment Starfield's
 * required task, `samtools view aligned/<sample>.Aligned.out.bam | head`), the header with samtools' own @PG line,
 * counts, the screen cap, real errors, and the keepers' BAM files (header only). A small stand-in recording here;
 * the real one is checked in the content tests.
 */
import { describe, expect, it } from "vitest";
import {
  allocationFromMask,
  buildStation,
  CLASS_SPLIT_MASK,
  MAX_SCREEN_LINES,
  PRACTICE,
  runShell,
  SAMPLES,
  SHELL_TEXTS,
  type Sample,
  type SamtoolsRecording,
  type ShellContext,
  type Vfs,
} from "../src";

const S = PRACTICE.sample;
const alloc = allocationFromMask(CLASS_SPLIT_MASK);
const libraryOf = (s: Sample) => `${s.name}.kit${alloc[s.tube] ?? "A"}`;
const other = SAMPLES.find((s) => s.tube === 2)!;
const GENOME = `aligned/${S}.Aligned.out.bam`;
const TX = `aligned/${S}.Aligned.toTranscriptome.out.bam`;
const record = (i: number, ref: string) => `read${i}\t99\t${ref}\t${1000 + i}\t255\t100M\t=\t${1100 + i}\t200\tACGT\tIIII\tNH:i:1`;

const rec: SamtoolsRecording = {
  version: ["samtools 1.24", "Using htslib 1.24"],
  usage: ["", "Program: samtools (Tools for alignments in the SAM format)", "Version: 1.24"],
  view_usage: ["", "Usage: samtools view [options] <in.bam>|<in.sam>|<in.cram> [region ...]"],
  errors: {
    missing: ['[E::hts_open_format] Failed to open file "{x}" : No such file or directory', 'samtools view: failed to open "{x}" for reading: No such file or directory'],
    not_bam: ['[main_samview] fail to read the header from "{x}".'],
  },
  sq: ["@SQ\tSN:chr1\tLN:248956422", "@SQ\tSN:chr2\tLN:242193529"],
  pg: { genome: "@PG\tID:samtools\tPN:samtools\tPP:STAR\tVN:1.24\tCL:", transcriptome: "@PG\tID:samtools\tPN:samtools\tPP:STAR\tVN:1.24\tCL:" },
  transcriptome_header: { head: ["@HD\tVN:1.4", "@SQ\tSN:ENST0001\tLN:100"], tail: ["@SQ\tSN:ENST0999\tLN:50", "@PG\tID:STAR\tPN:STAR", "@CO\tuser command line: STAR"], lines: 1000 },
  trainee: { genome: ["@HD\tVN:1.4", "{SQ}", "@PG\tID:STAR\tPN:STAR", "{PG}", "@CO\tuser command line: STAR --outFileNamePrefix aligned/"] },
  keepers: { [libraryOf(other)]: { genome: ["@HD\tVN:1.4", "{SQ}", "@PG\tID:STAR\tPN:STAR", "{PG}", "@CO\tuser command line: STAR --outFileNamePrefix full/aligned/"] } },
  records: {
    [GENOME]: { first: Array.from({ length: 60 }, (_, i) => record(i + 1, i % 2 ? "chr2" : "chr1")), count: 4243530 },
    [TX]: { first: Array.from({ length: 60 }, (_, i) => record(i + 1, "ENST0001")), count: 76634092 },
  },
};

function station(): Vfs {
  const vfs = buildStation({});
  for (const p of [GENOME, TX, `full/aligned/${other.name}.Aligned.out.bam`, `aligned/${S}.Log.final.out`]) vfs.write(p, "(binary data)\n", { size: 1000 });
  return vfs;
}
/** Stand-in for ui.yaml's shell texts: each id, then its placeholders filled in (the real texts are checked in the content tests). */
const text = Object.fromEntries(Object.entries(SHELL_TEXTS).map(([id, ps]) => [id, [id, ...ps.map((p) => `${p}={${p}}`)].join(" ")]));
const ctx: ShellContext = { samtools: { rec, libraryOf }, text };
const sh = (line: string, vfs = station(), c = ctx) => runShell(vfs, line, c);

describe("samtools view on the trainee's BAM (ADR-0021)", () => {
  it("| head prints the first ten alignments, as samtools and head would", () => {
    const r = sh(`samtools view ${GENOME} | head`);
    expect(r.err).toEqual([]);
    expect(r.out).toEqual(rec.records[GENOME]!.first.slice(0, 10));
    expect(sh(`samtools view ./${GENOME} | head -n 5`).out).toEqual(rec.records[GENOME]!.first.slice(0, 5));
    expect(sh(`samtools view ${GENOME} | head -3`).out).toHaveLength(3);
  });

  it("says when more lines are asked for than the game loads", () => {
    const out = sh(`samtools view ${GENOME} | head -n 100`).out;
    expect(out.slice(0, 60)).toEqual(rec.records[GENOME]!.first);
    expect(out.at(-1)).toContain("shell_head_partial shown=60 total=4,243,530");
  });

  it("cuts the screen after the cap and points to | head, not to head -n on a file", () => {
    const out = sh(`samtools view ${GENOME}`).out;
    expect(out).toHaveLength(MAX_SCREEN_LINES + 2);
    expect(out[MAX_SCREEN_LINES]).toContain(`shell_cut max=${MAX_SCREEN_LINES} total=4,243,530`);
    expect(out[MAX_SCREEN_LINES + 1]).toContain(`shell_cut_samtools typed=samtools view ${GENOME}\u001b`);
  });

  it("the cut note repeats the typed command, -H included (playtest 2026-11-26)", () => {
    // the real genome header has 198 lines; the stand-in's is short, so give it 60 @SQ lines
    const sq = Array.from({ length: 60 }, (_, i) => `@SQ\tSN:chr${i + 1}\tLN:1000`);
    const out = sh(`samtools view -H ${GENOME}`, station(), { samtools: { rec: { ...rec, sq }, libraryOf }, text }).out;
    expect(out).toHaveLength(MAX_SCREEN_LINES + 2);
    expect(out[MAX_SCREEN_LINES + 1]).toContain(`shell_cut_samtools typed=samtools view -H ${GENOME}\u001b`);
  });

  it("counts the real number of alignments with -c and with | wc -l", () => {
    expect(sh(`samtools view -c ${GENOME}`).out).toEqual(["4243530"]);
    expect(sh(`samtools view --count ${TX}`).out).toEqual(["76634092"]);
    expect(sh(`samtools view ${GENOME} | wc -l`).out).toEqual(["4243530"]);
  });

  it("grep searches only what is loaded, and says so", () => {
    const out = sh(`samtools view ${GENOME} | grep chr2`).out;
    expect(out.filter((l) => l.includes("\tchr2\t"))).toHaveLength(30);
    expect(out.at(-1)).toContain("shell_grep_partial shown=60 total=4,243,530");
  });

  it("prints the header with -H, adding samtools' own @PG line with the command as typed, unless --no-PG", () => {
    const h = sh(`samtools view -H ${GENOME}`).out;
    expect(h).toEqual(["@HD\tVN:1.4", ...rec.sq, "@PG\tID:STAR\tPN:STAR", `${rec.pg.genome}samtools view -H ${GENOME}`, rec.trainee.genome.at(-1)]);
    expect(sh(`samtools view --no-PG -H ${GENOME}`).out.some((l) => l.includes("ID:samtools"))).toBe(false);
    // -h: the header, then the alignments
    const withHeader = sh(`samtools view -h ${GENOME} | head -n 7`).out;
    expect(withHeader.slice(0, 6)).toEqual(h.map((l) => l.replace("view -H", "view -h")));
    expect(withHeader[6]).toBe(rec.records[GENOME]!.first[0]);
    expect(sh(`samtools view -h ${GENOME} | wc -l`).out).toEqual([String(h.length + 4243530)]);
  });

  it("knows the transcriptome header's real length and last lines, although its middle is not loaded", () => {
    expect(sh(`samtools view -H ${TX} | wc -l`).out).toEqual(["1001"]);
    expect(sh(`samtools view -H --no-PG ${TX} | wc -l`).out).toEqual(["1000"]);
    const tail = sh(`samtools view -H ${TX} | tail -n 2`).out;
    expect(tail).toEqual(["@CO\tuser command line: STAR", `${rec.pg.transcriptome}samtools view -H ${TX}`]);
  });

  it("gives samtools' real errors for a missing file and for a file that is not a BAM", () => {
    const missing = sh("samtools view aligned/nope.bam | head");
    expect(missing.err).toEqual(rec.errors.missing.map((l) => l.split("{x}").join("aligned/nope.bam")));
    expect(missing.out).toEqual([]);
    const notBam = sh(`samtools view aligned/${S}.Log.final.out`);
    expect(notBam.err).toEqual([`[main_samview] fail to read the header from "aligned/${S}.Log.final.out".`]);
    // before STAR has run, the required task's command fails: the task cannot be ticked early
    expect(sh(`samtools view ${GENOME} | head`, buildStation({})).err.length).toBeGreaterThan(0);
  });

  it("prints its usage, its version, and a note for what is not recorded", () => {
    expect(sh("samtools").out).toEqual(rec.usage);
    expect(sh("samtools --version").out).toEqual(rec.version);
    expect(sh("samtools view").out).toEqual(rec.view_usage);
    expect(sh(`samtools sort ${GENOME}`).out[0]).toContain("plays back samtools view only");
    expect(sh(`samtools view -q 10 ${GENOME}`).out[0]).toContain("-q is not recorded");
    expect(sh(`samtools view ${GENOME} chr1:1-1000`).out[0]).toContain("regions are not recorded");
    expect(sh(`samtools view ${GENOME}`, station(), { text }).err).toEqual(["shell_samtools_missing"]);
  });
});

describe("samtools view on a keeper's BAM (ADR-0021)", () => {
  const KEEPER = `full/aligned/${other.name}.Aligned.out.bam`;
  it("prints the header of the class's library, with the full files' paths", () => {
    const h = sh(`samtools view -H ${KEEPER}`).out;
    expect(h.at(-1)).toContain("full/aligned/");
    expect(h).toContain(`${rec.pg.genome}samtools view -H ${KEEPER}`);
  });

  it("says that the game keeps only the header of the keepers' BAM files", () => {
    expect(sh(`samtools view ${KEEPER} | head`).out[0]).toContain("keeps only the header of the keepers' BAM files");
    expect(sh(`samtools view -c ${KEEPER}`).out[0]).toContain("keeps only the header");
    // without the class's tube split the library is unknown
    expect(sh(`samtools view -H ${KEEPER}`, station(), { samtools: { rec } }).out[0]).toContain("header is not recorded in this build");
  });
});
