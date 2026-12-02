import { describe, expect, it } from "vitest";
import {
  buildStation,
  referenceFiles,
  playbackDelay,
  executeNextflow,
  lsColumns,
  parseParamsYaml,
  runShell,
  SAMPLES,
  SAMPLESHEET_COMPLETE,
  SAMPLESHEET_TEMPLATE,
  SHELL_TEXTS,
  starterParams,
  tokenize,
  validateParams,
  validateSamplesheet,
  type NextflowContext,
  type Vfs,
} from "../src";

const READ = "@A00001:1:H7SIMDSXX:1:1101:1212:1000 1:N:0:CCGCGGTT+CTAGCGCT\nTGGGCTCAAGCAATCCTCC\n+\nFFFFFFFFFFFFFFFFFF,\n";
const heads = Object.fromEntries(SAMPLES.flatMap((s) => [[`${s.name}_1`, READ.repeat(3)], [`${s.name}_2`, READ.repeat(3)]]));
/** File sizes and read pairs as the content package ships them (libraries.json). */
const libraries = Object.fromEntries(SAMPLES.map((s) => [s.name, { read_pairs: s.name === "HM27_sensitive_rep1" ? 25253437 : 25000000, bytes: [1264231066, 1302820347] as const }]));
const strip = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, "");
/** Stand-in for ui.yaml's shell texts: each id, then its placeholders filled in (the real texts are checked in the content tests). */
const ECHO_TEXT = Object.fromEntries(Object.entries(SHELL_TEXTS).map(([id, ps]) => [id, [id, ...ps.map((p) => `${p}={${p}}`)].join(" ")]));

/** The workstation once the reference files are downloaded and unpacked. */
function station(): Vfs {
  const vfs = buildStation(heads, [], libraries);
  for (const f of referenceFiles()) vfs.write(f.path, f.text ?? "", { size: f.size, note: f.note });
  vfs.write("samplesheet.csv", SAMPLESHEET_COMPLETE);
  return vfs;
}

describe("shell", () => {
  it("makes directories like GNU mkdir", () => {
    const vfs = station();
    expect(runShell(vfs, "mkdir qc").err).toEqual([]);
    expect(vfs.isDir("qc")).toBe(true);
    expect(runShell(vfs, "mkdir qc").err[0]).toBe("mkdir: cannot create directory ‘qc’: File exists");
    expect(runShell(vfs, "mkdir a/b").err[0]).toBe("mkdir: cannot create directory ‘a/b’: No such file or directory");
    expect(runShell(vfs, "mkdir -p a/b").err).toEqual([]);
  });
  it("deletes with rm and rmdir as GNU coreutils does, options before or after the names (instructor's notes part 4)", () => {
    const vfs = station();
    const sh = (line: string) => runShell(vfs, line, { text: ECHO_TEXT });
    // the instructor's two examples: rmdir has no -r or -f, rm takes them after the name
    expect(sh("mkdir raqqq").err).toEqual([]);
    expect(sh("rmdir raqqq -rf").err).toEqual(["rmdir: invalid option -- 'r'", "Try 'rmdir --help' for more information."]);
    expect(vfs.isDir("raqqq")).toBe(true);
    expect(sh("rm raqqq").err).toEqual(["rm: cannot remove 'raqqq': Is a directory"]);
    expect(sh("rm raqqq -rf")).toMatchObject({ out: [], err: [] });
    expect(vfs.exists("raqqq")).toBe(false);
    // rmdir removes empty directories only; -p also tries the parents, and -v says so before each try
    sh("mkdir -p a/b/c");
    vfs.write("a/b/note.txt", "x\n", { own: true }); // a new file saved from the editor
    expect(sh("rmdir a/b").err).toEqual(["rmdir: failed to remove 'a/b': Directory not empty"]);
    expect(sh("rmdir -pv a/b/c")).toMatchObject({
      out: ["rmdir: removing directory, 'a/b/c'", "rmdir: removing directory, 'a/b'"],
      err: ["rmdir: failed to remove directory 'a/b': Directory not empty"],
    });
    expect(sh("rm -d a").err).toEqual(["rm: cannot remove 'a': Directory not empty"]);
    expect(sh("rm --rec -v a").out).toEqual(["removed 'a/b/note.txt'", "removed directory 'a/b'", "removed directory 'a'"]);
    expect(vfs.exists("a")).toBe(false);
    // rm's own messages, word for word
    expect(sh("rm nothing").err).toEqual(["rm: cannot remove 'nothing': No such file or directory"]);
    expect(sh("rm -f nothing").err).toEqual([]);
    expect(sh("rm").err).toEqual(["rm: missing operand", "Try 'rm --help' for more information."]);
    expect(sh("rm -x nothing").err).toEqual(["rm: invalid option -- 'x'", "Try 'rm --help' for more information."]);
    expect(sh("rm --nothing x").err).toEqual(["rm: unrecognized option '--nothing'", "Try 'rm --help' for more information."]);
    expect(sh("rm -r .").err).toEqual(["rm: refusing to remove '.' or '..' directory: skipping '.'"]);
    expect(sh("rm -rf /").err).toEqual(["rm: it is dangerous to operate recursively on '/'", "rm: use --no-preserve-root to override this failsafe"]);
    expect(sh("rm --help").out).toEqual(["shell_rm_help"]);
    expect(sh("rm -i x").err.map(strip)).toEqual(["(shell_rm_interactive)"]);
  });
  it("never lets rm or rmdir delete a file the game or a tool put on the workstation (instructor's notes part 4)", () => {
    const vfs = station();
    const sh = (line: string) => runShell(vfs, line, { text: ECHO_TEXT });
    sh("mkdir qc"); // FastQC needs its output directory made first; then its reports land in it
    vfs.write("qc/HM27_sensitive_rep1_1_fastqc.html", "<html>\n");
    const before = JSON.stringify(vfs.snapshot());
    const denied = sh("rm -r qc");
    expect(denied.err.map(strip)).toEqual(["rm: cannot remove 'qc/HM27_sensitive_rep1_1_fastqc.html': Permission denied", "(shell_rm_kept)"]);
    expect(denied.err.at(-1)!.startsWith("\u001b[0m")).toBe(true); // the note is grey, not red
    expect(sh("rm -f samplesheet.csv").err[0]).toBe("rm: cannot remove 'samplesheet.csv': Permission denied");
    expect(sh("rm -rf fastq/").err[0]).toBe("rm: cannot remove 'fastq/': Permission denied");
    expect(sh("rm fastq/*").err.filter((e) => e.endsWith("Permission denied")).length).toBe(16); // 8 samples x 2 files
    expect(sh("rmdir fastq").err).toEqual(["rmdir: failed to remove 'fastq': Directory not empty"]);
    // rm -rf * in the home: every top-level entry refused, nothing deleted
    const all = sh("rm -rf *");
    expect(all.err.filter((e) => e.includes("Permission denied")).length).toBe(vfs.list(".").length);
    expect(JSON.stringify(vfs.snapshot())).toBe(before);
    // an empty directory the game made is kept too; the trainee's own empty one goes
    vfs.mkdirp("quant");
    expect(sh("rmdir quant").err.map(strip)).toEqual(["rmdir: failed to remove 'quant': Permission denied", "(shell_rm_kept)"]);
    sh("mkdir mine");
    expect(sh("rmdir mine").err).toEqual([]);
  });
  it("hands tool commands and man pages to the console", () => {
    expect(runShell(station(), "fastqc --threads 2 x").effects).toEqual([{ type: "tool", argv: ["fastqc", "--threads", "2", "x"] }]);
    expect(runShell(station(), "man STAR").effects).toEqual([{ type: "manual", tool: "STAR" }]);
  });
  it("lays out ls in columns like GNU ls on a terminal, one name per line in a pipe", () => {
    // Column-major, each column as wide as its longest name plus two spaces, as many columns as fit.
    const names = ["alpha", "b", "charlie_long_name", "d", "echo"];
    expect(lsColumns(names, 80)).toEqual(["alpha  b  charlie_long_name  d  echo"]);
    expect(lsColumns(names, 31)).toEqual(["alpha  charlie_long_name  echo", "b      d"]);
    expect(lsColumns(names, 30)).toEqual(["alpha              d", "b                  echo", "charlie_long_name"]);
    expect(lsColumns(names, 10)).toEqual(names);
    const vfs = station();
    vfs.write("fastq/zz_extra.txt", "");
    const screen = runShell(vfs, "ls fastq", { cols: 60 }).out.map(strip);
    expect(screen.length).toBeGreaterThan(1);
    expect(screen.every((l) => l.length < 60)).toBe(true);
    const piped = runShell(vfs, "ls fastq | head -n 3").out.map(strip);
    expect(piped).toEqual(vfs.list("fastq").slice(0, 3).map(([name]) => name));
  });
  it("tokenizes quotes and pipes", () => {
    expect(tokenize(`zcat a.gz | head -n 4`)).toEqual([["zcat", "a.gz"], ["head", "-n", "4"]]);
    expect(tokenize(`--extra_trimgalore_args '--quality 30'`)).toEqual([["--extra_trimgalore_args", "--quality 30"]]);
  });
  it("shows real reads with zcat | head", () => {
    const r = runShell(station(), "zcat fastq/HM27_sensitive_rep1_1.fastq.gz | head -n 4");
    expect(r.out).toHaveLength(4);
    expect(r.out[0]).toMatch(/^@A00001:1:H7SIMDSXX:/);
  });
  it("wc -l reports the real line count of the library file", () => {
    const r = runShell(station(), "zcat fastq/HM27_sensitive_rep1_1.fastq.gz | wc -l");
    expect(r.out[0]).toBe(String(25253437 * 4));
  });
  it("takes head's number of lines in each form GNU head accepts, and pipes with or without spaces", () => {
    const four = runShell(station(), "zcat fastq/HM27_sensitive_rep1_1.fastq.gz | head -n 4").out;
    expect(four).toHaveLength(4);
    for (const cmd of ["head -n4", "head -4", "head --lines=4", "head --lines 4"]) {
      const r = runShell(station(), `zcat fastq/HM27_sensitive_rep1_1.fastq.gz | ${cmd}`);
      expect(r.err, cmd).toEqual([]);
      expect(r.out, cmd).toEqual(four);
    }
    expect(runShell(station(), "zcat fastq/HM27_sensitive_rep1_1.fastq.gz|head -n 4").out).toEqual(four);
    expect(runShell(station(), "zcat fastq/HM27_sensitive_rep1_1.fastq.gz|wc --lines").out).toEqual([String(25253437 * 4)]);
  });
  it("cat prints params.yaml, even with invisible characters typed or pasted into the line", () => {
    const vfs = station();
    vfs.write("params.yaml", "input: samplesheet.csv\noutdir: results\n");
    for (const line of ["cat params.yaml", "\u0001cat params.yaml", "cat\u200b params.yaml", "\u0005\u0015cat params.yaml\u007f"]) {
      const r = runShell(vfs, line);
      expect(r.err, JSON.stringify(line)).toEqual([]);
      expect(r.out).toEqual(["input: samplesheet.csv", "outdir: results"]);
    }
  });
  it("cuts a long file on the screen after 50 lines and says so; head and tail print what was asked for", () => {
    const vfs = station();
    vfs.write("gene_counts.tsv", Array.from({ length: 300 }, (_, i) => `ENSG${i}\t${i}`).join("\n") + "\n");
    const r = runShell(vfs, "cat gene_counts.tsv", { text: ECHO_TEXT });
    expect(r.out).toHaveLength(52);
    expect(r.out[49]).toBe("ENSG49\t49");
    expect(strip(r.out[50]!)).toBe("shell_cut max=50 total=300");
    expect(strip(r.out[51]!)).toBe("shell_cut_file");
    expect(runShell(vfs, "head -n 120 gene_counts.tsv").out).toHaveLength(120);
    expect(runShell(vfs, "cat gene_counts.tsv | tail -n 60").out).toHaveLength(60);
    expect(runShell(vfs, "cat gene_counts.tsv | wc -l").out).toEqual(["300"]);
    expect(runShell(vfs, "grep ENSG gene_counts.tsv").out).toHaveLength(52);
    // a short file is printed whole
    vfs.write("short.txt", "a\nb\n");
    expect(runShell(vfs, "cat short.txt").out).toEqual(["a", "b"]);
  });
  it("mimics coreutils errors", () => {
    expect(runShell(station(), "cat nope.txt").err[0]).toBe("cat: nope.txt: No such file or directory");
    expect(runShell(station(), "multiqc .").err[0]).toBe("bash: multiqc: command not found");
    expect(runShell(station(), "star --help").err[0]).toMatch(/^bash: star: command not found/); // STAR is upper-case
  });
  it("takes its own texts (help, notes) from the client, and shows the id of a text it was not given", () => {
    const help = runShell(station(), "help", { text: { shell_help: "Title\n  ls  list files\n" } }).out;
    expect(help.map(strip)).toEqual(["Title", "  ls  list files"]);
    expect(runShell(station(), "star --help", { text: ECHO_TEXT }).err[0]).toBe("bash: star: command not found  shell_case_sensitive");
    expect(runShell(station(), "man").err[0]).toBe("[shell_man_missing]");
  });
});

describe("nf-schema messages (verbatim formats from real 3.27.0 runs)", () => {
  const exists = () => true;
  it("enum", () => {
    const v = validateParams({ input: "s.csv", outdir: "r", aligner: "star" }, new Set(), exists);
    expect(v.errors).toContain("* --aligner (star): Expected any of [[star_salmon, star_rsem, hisat2, bowtie2_salmon]]");
  });
  it("boolean typed on the command line", () => {
    const v = validateParams({ input: "s.csv", outdir: "r", skip_alignment: "true" }, new Set(["skip_alignment"]), exists);
    expect(v.errors).toContain("* --skip_alignment (true): Value is [string] but should be [boolean]");
  });
  it("pattern and missing file", () => {
    const v = validateParams({ input: "samples.txt", outdir: "r" }, new Set(), () => false);
    expect(v.errors).toContain(`* --input (samples.txt): "samples.txt" does not match regular expression [^\\S+\\.csv$] (The input must be a valid CSV file path with no spaces, ending in '.csv', and must exist.)`);
    expect(v.errors).toContain("* --input (samples.txt): the file or directory 'samples.txt' does not exist (The input must be a valid CSV file path with no spaces, ending in '.csv', and must exist.)");
  });
  it("missing required and unknown params", () => {
    const v = validateParams({ input: "s.csv", trimer: "fastp" }, new Set(), exists);
    expect(v.errors).toContain("* Missing required parameter(s): outdir");
    expect(v.warnings).toContain("* --trimer: fastp");
  });
  it("samplesheet strandedness", () => {
    const errs = validateSamplesheet("bad_sheet.csv", "sample,fastq_1,fastq_2,strandedness\nHM27_sensitive_rep1,r1.fastq.gz,r2.fastq.gz,stranded\n", exists);
    expect(errs).toEqual([
      "* --input (bad_sheet.csv): Validation of file failed:",
      "\t-> Entry 1: Error for field 'strandedness' (stranded): Expected any of [[forward, reverse, unstranded, auto]] (Strandedness must be provided and be one of 'auto', 'forward', 'reverse' or 'unstranded')",
    ]);
  });
  it("the samplesheet template leaves the last row's FASTQ files and the last tube to the trainee", () => {
    const lines = SAMPLESHEET_TEMPLATE.trimEnd().split("\n");
    expect(lines).toHaveLength(SAMPLES.length); // the header and seven tubes: the eighth is added
    expect(lines.at(-1)).toBe(`${SAMPLES[SAMPLES.length - 2]!.name},,,`);
    expect(SAMPLESHEET_TEMPLATE).not.toContain(SAMPLES[SAMPLES.length - 1]!.name);
    const errs = validateSamplesheet("samplesheet.csv", SAMPLESHEET_TEMPLATE, exists);
    expect(errs.filter((e) => e.includes("Entry 7") && e.includes("fastq_1"))).toHaveLength(1);
  });
});

describe("Checkpoint Protocol dummy runs", () => {
  const ctx = (over: Partial<NextflowContext> = {}): NextflowContext => ({ chamber: "qc", lastParams: null, cache: {}, runIndex: 0, seed: 7, ...over });
  const CMD = ["run", "nf-core/rnaseq", "-r", "3.27.0", "-profile", "docker", "-params-file", "params.yaml"];

  it("QC run succeeds with the starter params and runs only QC", () => {
    const vfs = station();
    vfs.write("params.yaml", starterParams());
    const r = executeNextflow(vfs, CMD, ctx());
    expect(r.ok).toBe(true);
    expect(r.reached).toBe("qc");
    const text = strip(r.lines.join("\n"));
    expect(text).toContain("FASTQ_FASTQC_UMITOOLS_TRIMGALORE:FASTQC (HM41_resistant_rep2) [100%] 8 of 8");
    expect(text).toContain("[-        ] process > NFCORE_RNASEQ:RNASEQ:ALIGN_STAR:STAR_ALIGN -");
  });

  it("refuses CLI booleans with the real error", () => {
    const vfs = station();
    vfs.write("params.yaml", parseParamsYaml(starterParams()).errors.length ? "" : starterParams());
    const r = executeNextflow(vfs, [...CMD, "--skip_alignment"], ctx());
    expect(r.ok).toBe(false);
    expect(r.lines).toContain("* --skip_alignment (true): Value is [string] but should be [boolean]");
  });

  it("trimming relaunch needs -resume, then reuses QC from the cache", () => {
    const vfs = station();
    vfs.write("params.yaml", starterParams());
    const qc = executeNextflow(vfs, CMD, ctx());
    vfs.write("params.yaml", starterParams().replace("skip_trimming: true", "skip_trimming: false"));
    const noResume = executeNextflow(vfs, CMD, ctx({ chamber: "trim", lastParams: qc.params!, cache: qc.plan!.cache, runIndex: 1 }));
    expect(noResume.ok).toBe(false);
    const r = executeNextflow(vfs, [...CMD, "-resume"], ctx({ chamber: "trim", lastParams: qc.params!, cache: qc.plan!.cache, runIndex: 1 }));
    expect(r.ok).toBe(true);
    const text = strip(r.lines.join("\n"));
    expect(text).toMatch(/FASTQ_FASTQC_UMITOOLS_TRIMGALORE:FASTQC \(HM41_resistant_rep2\) \[100%\] 8 of 8, cached: 8/);
    expect(text).toMatch(/TRIMGALORE \(HM41_resistant_rep2\) \[100%\] 8 of 8 /);
    expect(text).toMatch(/MULTIQC \(multiqc_report\) \[100%\] 1 of 1 /); // never cached
  });

  it("each console only accepts its own parameters", () => {
    const vfs = station();
    vfs.write("params.yaml", starterParams());
    const qc = executeNextflow(vfs, CMD, ctx());
    vfs.write("params.yaml", starterParams().replace("skip_trimming: true", "skip_trimming: false").replace("skip_alignment: true", "skip_alignment: false"));
    const r = executeNextflow(vfs, [...CMD, "-resume"], ctx({ chamber: "trim", lastParams: qc.params!, cache: qc.plan!.cache, runIndex: 1 }));
    expect(r.ok).toBe(false);
    expect(strip(r.lines.join("\n"))).toContain("You also changed: skip_alignment");
  });
});

describe("pipeline playback timing (line by line, like a real run)", () => {
  it("prints the header quickly, processes about a second apart, alignment slower, cached steps fast", () => {
    expect(playbackDelay(" N E X T F L O W   ~  version 26.04.6")).toBeLessThan(100);
    expect(playbackDelay("[\u001b[34mab/12cd34\u001b[0m] process > NFCORE_RNASEQ:RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_FASTQC_UMITOOLS_TRIMGALORE:FASTQC (HM27_sensitive_rep1) [100%] 8 of 8 \u001b[32m✔\u001b[0m")).toBe(1000);
    expect(playbackDelay("[\u001b[34mab/12cd34\u001b[0m] process > NFCORE_RNASEQ:RNASEQ:ALIGN_STAR:STAR_ALIGN (HM27_sensitive_rep1) [100%] 8 of 8 \u001b[32m✔\u001b[0m")).toBe(3000);
    expect(playbackDelay("[\u001b[34mab/12cd34\u001b[0m] process > NFCORE_RNASEQ:RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_FASTQC_UMITOOLS_TRIMGALORE:FASTQC (HM27_sensitive_rep1) [100%] 8 of 8, cached: 8 \u001b[32m✔\u001b[0m")).toBeLessThan(300);
    expect(playbackDelay("\u001b[2m[-        ] process > NFCORE_RNASEQ:RNASEQ:DESEQ2_QC_PSEUDO -\u001b[0m")).toBeLessThan(300);
  });
});

describe("Trim Galore rules used by the trimming animation", () => {
  it("cuts a full adapter, a 1-base partial match and low-quality 3′ ends; drops reads under 20 bases", async () => {
    const { trimRead, qualityCut } = await import("../src");
    const J = (n: number) => "J".repeat(n);
    expect(trimRead("ACGTACGTACGTACGTACGTACGTACGTAGATCGGAAGAGCACACGT", J(48)).keep).toBe(28);
    expect(trimRead("ACGTACGTACGTACGTACGTACGTACGTCCA", J(31))).toMatchObject({ keep: 30, adapterAt: 30 });
    expect(trimRead("ACGTACGTACGTACGTACGTACGTACGTCCC", J(31))).toMatchObject({ keep: 31, adapterAt: null });
    expect(qualityCut(J(25) + "#####", 20)).toBe(25);
    expect(trimRead("ACGTACGTAAGATCGGAAGAGCACAC", J(26)).tooShort).toBe(true);
  });

  it("each made-up read of the read-through scene shows the rule it is drawn for", async () => {
    const { trimRead, TRIM_EXAMPLES } = await import("../src");
    const got = TRIM_EXAMPLES.map(({ rule, seq, qual }) => {
      expect(seq).toHaveLength(100);
      expect(qual).toHaveLength(100);
      const t = trimRead(seq, qual);
      const qualityCut = t.afterQuality < 100;
      const adapter = t.adapterAt !== null;
      const kind = t.tooShort ? "too_short" : qualityCut && adapter ? "both" : qualityCut ? "quality" : adapter ? (t.keep === 99 ? "one_base" : "adapter") : "none";
      return [rule, kind];
    });
    for (const [rule, kind] of got) expect(kind).toBe(rule);
    // the too-short read loses its poor end first, then the adapter: all three steps act on it
    const short = trimRead(TRIM_EXAMPLES[5]!.seq, TRIM_EXAMPLES[5]!.qual);
    expect(short).toMatchObject({ afterQuality: 82, adapterAt: 16, keep: 16, tooShort: true });
  });
});
