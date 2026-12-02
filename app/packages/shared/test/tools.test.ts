import { describe, expect, it } from "vitest";
import {
  buildStation,
  checkContrasts,
  consoleDone,
  contrastsComplete,
  contrastsTemplate,
  DE_PIPELINE,
  DE_REQUIRED_DESIGN,
  applyKey,
  commonPrefix,
  cursorLayout,
  DE_USAGE,
  pipelineResultsTsv,
  type DeRunCapture,
  insertText,
  deParamsComplete,
  deParamsTemplate,
  designFormula,
  designOf,
  executeNextflowDe,
  executeTool,
  expandGlobs,
  GENCODE,
  parseTool,
  pastedLine,
  PRACTICE,
  REF_GZ,
  referenceFiles,
  replayUpTo,
  runShell,
  SAMPLES,
  scriptBlanks,
  stepDone,
  stepsOf,
  tokenize,
  TOOL_STEPS,
  type DeContext,
  type DesignKey,
  type LineState,
  type ManualRuns,
  type Vfs,
} from "../src";

const heads = Object.fromEntries(SAMPLES.flatMap((s) => [[`${s.name}_1`, "@r\nACGT\n+\nIIII\n"], [`${s.name}_2`, "@r\nACGT\n+\nIIII\n"]]));
const P = PRACTICE;

/** A tiny stand-in for the captured runs (the real file is checked in the content tests). */
const FX: ManualRuns = {
  source: "test",
  date: "2026-11-11",
  generator: "test",
  sample: P.sample,
  read_pairs: 10,
  versions: { fastqc: "FastQC v0.12.1", STAR: "2.7.11b" },
  runs: Object.fromEntries(
    TOOL_STEPS.map((s) => [
      s.run ?? s.id,
      {
        command: s.id,
        output: [`ran ${s.id}`],
        seconds: 1,
        // gunzip's recording lists every file it can unpack
        files: (s.run === "refs.unzip" ? referenceFiles().map((f) => f.path) : [s.doneFile, ...(s.id === "trimgalore.run" ? [P.t2] : [])]).map((path) => ({ path, size: 1, text: "x\n" })),
      },
    ]),
  ),
  errors: {
    "fastqc.nodir": ["Specified output directory '{x}' does not exist"],
    "STAR.unknown": ['EXITING: FATAL INPUT ERROR: unrecognized parameter name "{xb}" in input "Command-Line-Initial"'],
    "fastqc.unknown": ["Unknown option: {xl}"],
  },
};

/** The workstation as it is once the reference files are downloaded and unpacked; `bare` = as it is at the very start. */
function station(bare = false): Vfs {
  const vfs = buildStation(
    heads,
    [
      { path: P.r1, size: 10, text: "@r\nACGT\n+\nIIII\n", gz: true, lines: 800000 },
      { path: P.r2, size: 10, text: "@r\nACGT\n+\nIIII\n", gz: true, lines: 800000 },
    ],
  );
  if (!bare) for (const f of referenceFiles()) vfs.write(f.path, f.text ?? "", { size: f.size });
  return vfs;
}
const run = (vfs: Vfs, line: string, consoleId: Parameters<typeof executeTool>[3]) => executeTool(vfs, expandGlobs(vfs, tokenize(line)[0]!), FX, consoleId);
const apply = (vfs: Vfs, r: ReturnType<typeof run>) => {
  r.remove.forEach((gone) => vfs.remove(gone));
  r.files.forEach((f) => vfs.write(f.path, f.text ?? "", { size: f.size }));
};

describe("tool command parsing", () => {
  it("reads short and long options, = forms and positionals", () => {
    const a = parseTool(tokenize("fastqc -t 2 --outdir=qc a.gz b.gz")[0]!);
    expect(a.opts.get("--threads")).toEqual(["2"]);
    expect(a.opts.get("--outdir")).toEqual(["qc"]);
    expect(a.positional).toEqual(["a.gz", "b.gz"]);
  });
  it("reads STAR parameters with several values", () => {
    const a = parseTool(tokenize("STAR --outSAMtype BAM Unsorted --readFilesCommand gunzip -c --runThreadN 12")[0]!);
    expect(a.opts.get("outSAMtype")).toEqual(["BAM", "Unsorted"]);
    expect(a.opts.get("readFilesCommand")).toEqual(["gunzip", "-c"]);
  });
  it("splits salmon sub-commands", () => {
    const a = parseTool(tokenize("salmon quant --libType=IU -a x.bam")[0]!);
    expect(a.sub).toBe("quant");
    expect(a.opts.get("--libType")).toEqual(["IU"]);
    expect(a.opts.has("--alignments")).toBe(true);
  });
});

describe("FastQC console", () => {
  const good = `fastqc --outdir qc ${P.r1} ${P.r2}`;
  it("names the requirements a command does not meet", () => {
    const r = run(station(), `fastqc ${P.r1}`, "fastqc");
    expect(r.ok).toBe(false);
    expect(r.step).toBe("fastqc.run");
    expect(r.unmet.sort()).toEqual(["fastqc.outdir", "fastqc.reads"]);
  });
  it("needs no --threads option, and takes the files from a wildcard", () => {
    const vfs = station();
    vfs.mkdirp("qc");
    expect(run(vfs, "fastqc --outdir qc raw_reads/*", "fastqc").ok).toBe(true); // the shell expands raw_reads/* to the two files
    expect(run(vfs, `fastqc --threads 2 --outdir qc ${P.r1} ${P.r2}`, "fastqc").ok).toBe(true); // still allowed
  });
  it("fails like FastQC when the output folder does not exist", () => {
    const r = run(station(), good, "fastqc");
    expect(r.ok).toBe(false);
    expect(r.lines).toEqual(["Specified output directory 'qc' does not exist"]);
    expect(r.problem?.kind).toBe("environment");
  });
  it("plays back the real run once every requirement is met", () => {
    const vfs = station();
    vfs.mkdirp("qc");
    const r = run(vfs, good, "fastqc");
    expect(r.ok).toBe(true);
    expect(r.lines).toEqual(["ran fastqc.run"]);
    apply(vfs, r);
    expect(consoleDone(vfs, "fastqc")).toBe(true);
  });
  it("accepts short options and files in either order", () => {
    const vfs = station();
    vfs.mkdirp("qc");
    expect(run(vfs, `fastqc -t 2 -o qc/ ${P.r2} ./${P.r1}`, "fastqc").ok).toBe(true);
  });
  it("shows the tool's own message for an option it does not have", () => {
    const r = run(station(), `fastqc --Thread 2 ${P.r1}`, "fastqc");
    expect(r.problem).toEqual({ kind: "unknown-option", option: "--Thread" });
    expect(r.lines).toEqual(["Unknown option: thread"]);
  });
  it("only has its own tool installed", () => {
    expect(run(station(), "STAR --runMode genomeGenerate", "fastqc").problem).toEqual({ kind: "wrong-console", tool: "STAR" });
    expect(run(station(), "fastqc --help", "fastqc").problem).toEqual({ kind: "help", manual: "fastqc" });
  });
});

describe("Trim Galore console", () => {
  const AD = "--adapter AGATCGGAAGAGC";
  it("needs paired mode with read 1 first, and accepts the defaults left out or spelled out", () => {
    const vfs = station();
    expect(run(vfs, `trim_galore ${AD} --cores 4 --fastqc -o trimmed ${P.r1} ${P.r2}`, "trimgalore").unmet).toEqual(["trim.paired"]);
    expect(run(vfs, `trim_galore --paired ${AD} --cores 4 --fastqc -o trimmed ${P.r2} ${P.r1}`, "trimgalore").unmet).toEqual(["trim.paired"]);
    expect(run(vfs, `trim_galore --paired ${AD} --quality 30 --cores 4 --fastqc -o trimmed ${P.r1} ${P.r2}`, "trimgalore").unmet).toEqual(["trim.defaults"]);
    expect(run(vfs, `trim_galore --paired ${AD} -q 20 --length 20 -j 4 --fastqc --output_dir trimmed ${P.r1} ${P.r2}`, "trimgalore").ok).toBe(true);
  });
  it("needs the adapter named on the command line: --adapter or -a, the 13 letters (instructor's decision, 2026-11-24)", () => {
    const vfs = station();
    expect(run(vfs, `trim_galore --paired --cores 4 --fastqc -o trimmed ${P.r1} ${P.r2}`, "trimgalore").unmet).toEqual(["trim.adapter"]);
    expect(run(vfs, `trim_galore --paired -a AGATCGG --cores 4 --fastqc -o trimmed ${P.r1} ${P.r2}`, "trimgalore").unmet).toEqual(["trim.adapter"]);
    expect(run(vfs, `trim_galore --paired ${AD} -a2 AGATCGGAAGAGC --cores 4 --fastqc -o trimmed ${P.r1} ${P.r2}`, "trimgalore").unmet).toEqual(["trim.adapter"]);
    expect(run(vfs, `trim_galore --paired -a AGATCGGAAGAGC --cores 4 --fastqc -o trimmed ${P.r1} ${P.r2}`, "trimgalore").ok).toBe(true);
  });
  it("asks for the quality check of the trimmed reads", () => {
    const vfs = station();
    expect(run(vfs, `trim_galore --paired ${AD} --cores 4 -o trimmed ${P.r1} ${P.r2}`, "trimgalore").unmet).toEqual(["trim.fastqc"]);
    expect(run(vfs, `trim_galore --paired ${AD} --cores 4 --fastqc -o trimmed ${P.r1} ${P.r2}`, "trimgalore").ok).toBe(true);
  });
});

describe("reference downloads (wget, gunzip) at the stations that need them", () => {
  const base = `https://${GENCODE.host}${GENCODE.folder}`;
  it("starts without the reference files and without any ready-made index: both are built at their stations", () => {
    const vfs = station(true);
    expect(vfs.exists("genome")).toBe(false);
    // no ready-made indexes (instructor's notes part 4 for STAR; instructor, 2026-12-01 for Salmon)
    expect(vfs.exists("index")).toBe(false);
    expect(vfs.exists(P.starIndex)).toBe(false);
    expect(vfs.exists(P.salmonIndex)).toBe(false);
  });
  it("checks the release, the file and the folder of each download", () => {
    const vfs = station(true);
    // another release
    expect(run(vfs, `wget -P genome https://${GENCODE.host}/pub/databases/gencode/Gencode_human/release_47/gencode.v47.annotation.gtf.gz`, "star")).toMatchObject({ step: "refs.gtf", unmet: ["gtf.release", "gtf.file"] });
    // the basic annotation instead of the comprehensive one
    expect(run(vfs, `wget -P genome ${base}${GENCODE.gtf.replace("annotation", "basic.annotation")}`, "star")).toMatchObject({ step: "refs.gtf", unmet: ["gtf.file"] });
    // no folder
    expect(run(vfs, `wget ${base}${GENCODE.gtf}`, "star").unmet).toEqual(["gtf.dir"]);
    // the genome with alternative copies instead of the primary assembly
    expect(run(vfs, `wget -P genome ${base}GRCh38.p14.genome.fa.gz`, "star")).toMatchObject({ step: "refs.fasta", unmet: ["fasta.file"] });
    // at the Salmon console: protein-coding transcripts only
    expect(run(vfs, `wget -P genome ${base}${GENCODE.transcripts.replace("transcripts", "pc_transcripts")}`, "salmon")).toMatchObject({ step: "refs.transcripts", unmet: ["transcripts.file"] });
    // an option the recording does not cover
    expect(run(vfs, `wget -q -P genome ${base}${GENCODE.gtf}`, "star").problem).toEqual({ kind: "not-recorded", option: "--quiet" });
    // ftp:// links and the long option are the same download
    expect(run(vfs, `wget --directory-prefix=genome ftp://${GENCODE.host}${GENCODE.folder}${GENCODE.gtf}`, "star").ok).toBe(true);
  });
  it("STAR console: two downloads, then gunzip (also with a wildcard) unpacks them", () => {
    const vfs = station(true);
    for (const f of [GENCODE.gtf, GENCODE.fasta]) {
      const r = run(vfs, `wget -P genome ${base}${f}`, "star");
      expect(r.ok, f).toBe(true);
      apply(vfs, r);
    }
    expect(run(vfs, "gunzip genome/nothing.gz", "star").unmet).toEqual(["unzip.star"]);
    // one file by name: only that one is unpacked, and its .gz is gone
    const one = run(vfs, `gunzip genome/${GENCODE.gtf}`, "star");
    expect(one.files.map((f) => f.path)).toEqual([P.gtf]);
    apply(vfs, one);
    expect(vfs.exists(P.gtf) && !vfs.exists(`genome/${GENCODE.gtf}`)).toBe(true);
    expect(stepsOf("star").filter((s) => stepDone(vfs, s)).map((s) => s.id)).toEqual(["refs.gtf", "refs.fasta"]); // a download stays done once unpacked
    const rest = run(vfs, "gunzip genome/*.gz", "star");
    expect(rest.ok).toBe(true);
    apply(vfs, rest);
    expect([P.fasta, P.gtf].every((f) => vfs.exists(f))).toBe(true);
    expect(stepsOf("star").find((s) => s.id === "star.unzip") && stepDone(vfs, stepsOf("star").find((s) => s.id === "star.unzip")!)).toBe(true);
    expect(vfs.exists(P.transcripts)).toBe(false); // that file belongs to the Salmon station
  });
  it("Salmon console: the transcript sequences are fetched there", () => {
    const vfs = station(true);
    const r = run(vfs, `wget -P genome ${base}${GENCODE.transcripts}`, "salmon");
    expect(r).toMatchObject({ ok: true, step: "refs.transcripts" });
    apply(vfs, r);
    const u = run(vfs, "gunzip genome/*.gz", "salmon");
    expect(u).toMatchObject({ ok: true, step: "salmon.unzip" });
    apply(vfs, u);
    expect(vfs.exists(P.transcripts)).toBe(true);
    expect(REF_GZ.length).toBe(3);
  });
  it("a jump to a later station leaves the reference files of the earlier ones unpacked", () => {
    const vfs = station(true);
    replayUpTo(vfs, FX, ["star"]);
    expect(vfs.exists(P.gtf) && vfs.exists(P.fasta) && !vfs.exists(P.transcripts)).toBe(true);
    // the transcript sequences are fetched only for Salmon's optional index (ADR-0026 H): a jump fetches none
    replayUpTo(vfs, FX, ["salmon"]);
    expect(vfs.exists(P.transcripts)).toBe(false);
  });
  it("expands a wildcard like bash: sorted matches, or the pattern itself when nothing matches", () => {
    const vfs = station();
    expect(expandGlobs(vfs, ["ls", "genome/*.fa"])).toEqual(["ls", P.transcripts, P.fasta]); // gencode… sorts before GRCh38…, as in ls
    expect(expandGlobs(vfs, ["ls", "genome/*.zip"])).toEqual(["ls", "genome/*.zip"]);
    expect(runShell(vfs, "ls genome/*.gtf").out.join(" ")).toContain("gencode.v50.annotation.gtf");
  });
});

describe("line editing, as in bash", () => {
  const st = (line: string, cursor = line.length): LineState => ({ line, cursor, kill: "" });
  it("moves by characters, words and to the ends", () => {
    const s = st("wget -P genome https://host/a_b.gz");
    expect(applyKey(s, "\u0001")!.cursor).toBe(0); // Ctrl-A
    expect(applyKey(st(s.line, 0), "\u0005")!.cursor).toBe(s.line.length); // Ctrl-E
    expect(applyKey(s, "\u001b[1;5D")!.cursor).toBe(s.line.length - 2); // Ctrl-←: before "gz"
    expect(applyKey(st(s.line, 0), "\u001b[1;5C")!.cursor).toBe(4); // Ctrl-→: after "wget"
    expect(applyKey(st(s.line, 5), "\u001bb")!.cursor).toBe(0); // Alt-B
    expect(applyKey(st("ab", 1), "\u001b[D")!.cursor).toBe(0);
    expect(applyKey(st("ab", 2), "\u001b[C")!.cursor).toBe(2); // already at the end
  });
  it("deletes characters, words and line ends, and can put the last deletion back", () => {
    expect(applyKey(st("abc"), "\u007f")).toMatchObject({ line: "ab", cursor: 2 });
    expect(applyKey(st("abc", 0), "\u001b[3~")).toMatchObject({ line: "bc", cursor: 0 });
    // Alt-Backspace stops at _, -, . and /: one part of a file name at a time
    let s = applyKey(st("ls genome/gencode.v48_x-y"), "\u001b\u007f")!;
    expect(s.line).toBe("ls genome/gencode.v48_x-");
    s = applyKey(s, "\u001b\u007f")!;
    expect(s.line).toBe("ls genome/gencode.v48_");
    // Ctrl-W takes the whole blank-separated word
    expect(applyKey(st("ls genome/gencode.v48_x-y"), "\u0017")!.line).toBe("ls ");
    expect(applyKey(st("fastqc --outdir qc", 7), "\u0015")).toMatchObject({ line: "--outdir qc", cursor: 0, kill: "fastqc " }); // Ctrl-U
    const k = applyKey(st("fastqc --outdir qc", 6), "\u000b")!; // Ctrl-K
    expect(k).toMatchObject({ line: "fastqc", kill: " --outdir qc" });
    expect(applyKey(k, "\u0019")!.line).toBe("fastqc --outdir qc"); // Ctrl-Y
    expect(applyKey(st("one two", 0), "\u001bd")!.line).toBe(" two"); // Alt-D
  });
  it("leaves other keys to the caller and inserts typed or pasted text at the cursor", () => {
    expect(applyKey(st("x"), "\r")).toBeNull();
    expect(applyKey(st("x"), "\t")).toBeNull();
    expect(applyKey(st("x"), "\u001b[A")).toBeNull();
    expect(insertText(st("wget ", 5), "https://x")).toMatchObject({ line: "wget https://x", cursor: 14 });
    expect(insertText(st("ad", 1), "bc")).toMatchObject({ line: "abcd", cursor: 3 });
  });
  it("joins a pasted command continued with a backslash, as bash does (copied from the cheatsheet)", () => {
    const url = "https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/GRCh38.primary_assembly.genome.fa.gz";
    for (const nl of ["\r", "\n", "\r\n"]) {
      const line = pastedLine(`wget -P genome \\${nl}  ${url}`);
      expect(line).toBe(`wget -P genome   ${url}`);
      expect(tokenize(line)).toEqual([["wget", "-P", "genome", url]]);
    }
    expect(pastedLine("STAR --runMode genomeGenerate \\\r  --genomeDir star_index \\\r  --runThreadN 12")).toBe("STAR --runMode genomeGenerate   --genomeDir star_index   --runThreadN 12");
    // without the backslash a line break is only a space, and a paste never runs anything
    expect(pastedLine("ls\rpwd\r")).toBe("ls pwd ");
  });
  it("Tab completes as far as the candidates agree", () => {
    expect(commonPrefix(["raw_reads/HM27_sensitive_rep1_1.fastq.gz", "raw_reads/HM27_sensitive_rep1_2.fastq.gz"])).toBe("raw_reads/HM27_sensitive_rep1_");
    expect(commonPrefix(["genome/"])).toBe("genome/");
    expect(commonPrefix(["abc", "xbc"])).toBe("");
    expect(commonPrefix([])).toBe("");
  });
  it("knows where the cursor is when the command wraps over several rows", () => {
    // a 10-character prompt and 25 characters on a screen 20 wide: the text ends on the second row
    expect(cursorLayout(10, 25, 25, 20)).toEqual({ endRow: 1, endsAtEdge: false, row: 1, col: 15 });
    // cursor moved back into the first row
    expect(cursorLayout(10, 25, 4, 20)).toEqual({ endRow: 1, endsAtEdge: false, row: 0, col: 14 });
    // the text fills the row exactly: the cursor belongs at the start of the next row
    expect(cursorLayout(10, 30, 30, 20)).toEqual({ endRow: 2, endsAtEdge: true, row: 2, col: 0 });
    expect(cursorLayout(10, 0, 0, 20)).toEqual({ endRow: 0, endsAtEdge: false, row: 0, col: 10 });
  });
});

describe("STAR console", () => {
  const index = `STAR --runMode genomeGenerate --genomeDir star_index --genomeFastaFiles ${P.fasta} --sjdbGTFfile ${P.gtf} --runThreadN 12`;
  const alignWith = (dir: string) => `STAR --genomeDir ${dir} --readFilesIn ${P.t1} ${P.t2} --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix ${P.alignPrefix} --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM`;
  const align = alignWith(P.starIndex);
  it("tells the two commands apart and checks each against its own requirements", () => {
    const vfs = station();
    expect(run(vfs, "STAR --runMode genomeGenerate --genomeDir star_index --runThreadN 4", "star")).toMatchObject({ step: "star.index", unmet: ["star.fasta", "star.gtf", "star.threads"] });
    apply(vfs, run(vfs, index, "star"));
    expect(run(vfs, `STAR --genomeDir ${P.starIndex} --readFilesIn ${P.t1} ${P.t2} --runThreadN 12`, "star")).toMatchObject({
      step: "star.align",
      unmet: ["align.zcat", "align.prefix", "align.bam", "align.quant"],
    });
  });
  it("is case-sensitive, with STAR's own error text", () => {
    const r = run(station(), "STAR --runmode genomeGenerate", "star");
    expect(r.problem).toEqual({ kind: "unknown-option", option: "--runmode" });
    expect(r.lines[0]).toContain('unrecognized parameter name "runmode"');
  });
  it("builds the index with the command it gives, then aligns with that index (instructor's notes part 4)", () => {
    const vfs = station();
    replayUpTo(vfs, FX, ["trimgalore"]);
    expect(stepsOf("star").map((s) => [s.id, !!s.optional])).toEqual([["refs.gtf", false], ["refs.fasta", false], ["star.unzip", false], ["star.index", false], ["star.align", false]]);
    expect(run(vfs, align, "star").unmet).toEqual(["align.index"]); // not built yet
    expect(run(vfs, alignWith("index/star"), "star").unmet).toEqual(["align.index"]); // the old ready-made folder is gone
    const built = run(vfs, index, "star");
    expect(built.ok).toBe(true);
    apply(vfs, built);
    expect(vfs.exists("star_index/SA")).toBe(true);
    expect(consoleDone(vfs, "star")).toBe(false);
    const r = run(vfs, align, "star"); // STAR creates the folder aligned itself (F-TOOL-007)
    expect(r.ok).toBe(true);
    apply(vfs, r);
    expect(consoleDone(vfs, "star")).toBe(true);
  });
  it("cannot build an index before the reference files are downloaded", () => {
    expect(run(station(true), index, "star").problem?.kind).toBe("environment");
  });
  it("does not replay the recording for options that would change the result", () => {
    const vfs = station();
    replayUpTo(vfs, FX, ["trimgalore", "star"]);
    expect(vfs.exists(`${P.starIndex}/SA`)).toBe(true); // a jump past the station builds the index too: a required step
    const r = run(vfs, `${align} --outFilterMultimapNmax 1`, "star");
    expect(r.ok).toBe(false);
    expect(r.problem).toEqual({ kind: "not-recorded", option: "--outFilterMultimapNmax" });
    // a default spelled out is the same run
    expect(run(vfs, `${index} --sjdbOverhang 100`, "star").ok).toBe(true);
    expect(run(vfs, `${index} --sjdbOverhang 62`, "star").problem).toEqual({ kind: "not-recorded", option: "--sjdbOverhang" });
  });
});

describe("Salmon console", () => {
  it("counts with library type A and no index; the optional index build and strand check use the trainee's index", () => {
    const vfs = station();
    replayUpTo(vfs, FX, ["trimgalore", "star"]);
    // counting from STAR's alignments is the station's only required step: no Salmon index (ADR-0026 G, 2026-12-02)
    // and no transcript sequences (ADR-0026 H): STAR's BAM alone, on a workstation without the transcript file
    const counted = station(true);
    replayUpTo(counted, FX, ["trimgalore", "star"]);
    expect(counted.exists(P.transcripts)).toBe(false);
    // the pipeline's -t is refused under the BAM requirement: the BAM already says which transcripts each read fits
    expect(run(counted, `salmon quant -t ${P.transcripts} -a ${P.txBam} --libType A --threads 8 -o ${P.quantDir}`, "salmon")).toMatchObject({ step: "salmon.quant", unmet: ["quant.bam"] });
    const alone = run(counted, `salmon quant -a ${P.txBam} --libType A --threads 8 -o ${P.quantDir}`, "salmon");
    expect(alone).toMatchObject({ ok: true, step: "salmon.quant" });
    apply(counted, alone);
    expect(counted.exists(P.salmonIndex) || counted.exists(P.transcripts)).toBe(false);
    expect(consoleDone(counted, "salmon")).toBe(true);
    // a jump past the station builds no Salmon index and fetches no transcripts: those steps are optional
    const jumped = station(true);
    replayUpTo(jumped, FX, ["trimgalore", "star", "salmon"]);
    expect(jumped.exists(P.salmonIndex) || jumped.exists(P.transcripts)).toBe(false);
    expect(consoleDone(jumped, "salmon")).toBe(true);
    const check = (index: string, extra = "") => `salmon quant -i ${index} -l A -1 ${P.t1} -2 ${P.t2} --skipQuant${extra} -o strandcheck`;
    // no index yet, and no ready-made one (instructor, 2026-12-01)
    expect(run(vfs, check(P.salmonIndex), "salmon").unmet).toEqual(["strand.index"]);
    expect(run(vfs, check("index/salmon"), "salmon").unmet).toEqual(["strand.index"]);
    // the given command; the same run with the short options and the default word length left out; another k is not
    const given = `salmon index --transcripts ${P.transcripts} --index ${P.salmonIndex} --kmerLen 31 --threads 8`;
    expect(run(vfs, `salmon index -t ${P.transcripts} -i ${P.salmonIndex} -p 8`, "salmon").ok).toBe(true);
    expect(run(vfs, `salmon index -t ${P.transcripts} -i ${P.salmonIndex} -k 25 -p 8`, "salmon").ok).toBe(false);
    const idx = run(vfs, given, "salmon");
    expect(idx).toMatchObject({ ok: true, step: "salmon.index" });
    apply(vfs, idx);
    expect(consoleDone(vfs, "salmon")).toBe(false); // the counting is still to do: the index does not count
    // A is Salmon's default library type: leaving it out is the same run
    expect(run(vfs, `salmon quant -i ${P.salmonIndex} -1 ${P.t1} -2 ${P.t2} --skipQuant -o strandcheck`, "salmon").ok).toBe(true);
    expect(run(vfs, check(P.salmonIndex, " --gcBias"), "salmon").problem).toEqual({ kind: "not-recorded", option: "--gcBias" });
    const strand = run(vfs, check(P.salmonIndex), "salmon");
    expect(strand).toMatchObject({ ok: true, step: "salmon.strand" });
    apply(vfs, strand);
    // in class Salmon finds the library type itself (A); the type the check reported is not what was recorded
    expect(run(vfs, `salmon quant -a ${P.txBam} --libType ISR --threads 8 -o ${P.quantDir}`, "salmon")).toMatchObject({ step: "salmon.quant", unmet: ["quant.libtype"] });
    const quant = run(vfs, `salmon quant -a ${P.txBam} --libType=A --threads 8 -o ${P.quantDir}`, "salmon");
    expect(quant.ok).toBe(true);
    apply(vfs, quant);
    expect(consoleDone(vfs, "salmon")).toBe(true);
  });
  it("lists every step's requirement ids exactly once", () => {
    const ids = TOOL_STEPS.flatMap((s) => Object.keys(s.checks));
    expect(new Set(ids).size).toBe(ids.length);
    // counting is the route (ADR-0026 G, H); the transcripts, then the index built from them, then the check that uses
    // it are optional, in that order
    expect(stepsOf("salmon").map((s) => s.id)).toEqual(["salmon.quant", "refs.transcripts", "salmon.unzip", "salmon.index", "salmon.strand"]);
    expect(stepsOf("salmon").filter((s) => !s.optional).map((s) => s.id)).toEqual(["salmon.quant"]);
  });
});

describe("R scripts with blanks", () => {
  const T = ["# fill in ____ (a comment may show blanks)", "library(DESeq2)", "x <- f(a = ____, b = c(\"k\", \"____\"))   # note", "summary(x)", ""].join("\n");
  it("reads the blanks, tolerant of spacing, strict about every other line", () => {
    expect(scriptBlanks(T, T)).toEqual({ ok: false, reason: "blanks", left: 2 });
    const filled = T.replace("a = ____", "a = ~ line + condition").replace('"____"', '"resistant"');
    expect(scriptBlanks(T, filled)).toEqual({ ok: true, values: ["~ line + condition", "resistant"] });
    expect(scriptBlanks(T, filled.replace("x <- f(", "x  <-  f("))).toMatchObject({ ok: true }); // re-spaced
    expect(scriptBlanks(T, filled.replace("summary(x)", "print(x)"))).toEqual({ ok: false, reason: "changed", line: 4 });
    expect(scriptBlanks(T, filled.replace("   # note", ""))).toEqual({ ok: false, reason: "changed", line: 3 });
    expect(scriptBlanks(T, filled + "extra()\n")).toEqual({ ok: false, reason: "changed", line: 5 }); // a line added at the end
    expect(scriptBlanks(T, filled.replace(/\n/g, "\r\n"))).toMatchObject({ ok: true }); // saved on Windows
  });
  it("maps a design formula to its recorded design, in any order", () => {
    expect(designOf("~ condition").key).toBe("condition");
    expect(designOf("~condition+line").key).toBe("line_condition");
    expect(designOf("~ batch + condition").key).toBe("batch_condition");
    expect(designOf("~ batch + line + condition").key).toBe("line_batch_condition");
    expect(designOf("~ line")).toEqual({ valid: true }); // a formula, but without the condition
    expect(designOf("~ treatment").valid).toBe(false);
    expect(designOf("~ cell + dex").valid).toBe(false); // the columns of the airway data are gone
    expect(designOf("condition").valid).toBe(false);
    expect(designOf("~ condition + condition").valid).toBe(false);
    for (const key of ["condition", "line_condition", "batch_condition", "line_batch_condition"] as const) expect(designOf(designFormula(key)).key).toBe(key);
    expect(designFormula("line_batch_condition")).toBe("~ line + batch + condition");
  });
});

describe("nf-core/differentialabundance console", () => {
  const D = DE_PIPELINE;
  const plain = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, "");
  const launch = tokenize(DE_USAGE)[0]!.slice(1);
  function ready(design: DesignKey = "line_batch_condition"): Vfs {
    const vfs = station();
    vfs.write(D.samples, "sample,line,condition,batch\n");
    vfs.write(D.matrix, "x");
    vfs.write(D.lengths, "x");
    vfs.write(D.contrasts, contrastsComplete(design));
    vfs.write(D.params, deParamsComplete());
    return vfs;
  }
  const ctx: DeContext = { failing: {}, seed: 1, text: { de_design_required: "de_design_required formula={formula}" } };
  it("reads the contrasts file as documented for release 2.0.0", () => {
    expect(checkContrasts(contrastsTemplate()).problems[0]).toContain("blanks");
    expect(contrastsComplete("line_batch_condition")).toBe("id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,sensitive,resistant,line;batch\n");
    expect(contrastsComplete("condition")).toBe("id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,sensitive,resistant,\n");
    expect(checkContrasts(contrastsComplete("line_batch_condition"))).toEqual({ problems: [], design: "line_batch_condition", id: "condition_resistant_vs_sensitive" });
    expect(checkContrasts("id,variable,reference,target,blocking\nx,condition,sensitive,resistant,\n")).toEqual({ problems: [], design: "condition", id: "x" });
    expect(checkContrasts("id,variable,reference,target,blocking\nx,condition,sensitive,resistant,batch;line\n").design).toBe("line_batch_condition");
    expect(checkContrasts("id,variable,reference,target,blocking\nx,condition,resistant,sensitive,line\n").problems[0]).toContain("swapped");
    expect(checkContrasts("id,variable,reference,target,blocking\nx,condition,sensitive,resistant,line,batch\n").problems[0]).toContain("semicolon");
    expect(checkContrasts("id,variable,reference,target,blocking\nx,treatment,sensitive,resistant,donor\n").problems.length).toBe(2);
    expect(checkContrasts("id,variable,reference,target,blocking\nx,dex,untrt,trt,cell\n").problems.length).toBe(4); // the airway names are not columns or values any more
    expect(checkContrasts("variable,reference,target\ncondition,sensitive,resistant\n").problems[0]).toContain("column names");
  });
  it("launches when the two files describe the required analysis", () => {
    const r = executeNextflowDe(ready(), launch, ctx);
    expect(r.ok, r.lines.join("\n")).toBe(true);
    expect(r.submitted).toBe(13); // DESEQ2_DIFFERENTIAL runs twice (DESEQ2_NORM, DESEQ2_DIFFERENTIAL)
    const text = plain(r.lines.join("\n"));
    expect(text).toContain("nf-core/differentialabundance 2.0.0");
    expect(text).toContain("ABUNDANCE_DIFFERENTIAL_FILTER:DESEQ2_DIFFERENTIAL (condition_resistant_vs_sensitive_hxs6014_resistance) [100%] 1 of 1 ✔");
    expect(text).toContain("PLOT_EXPLORATORY (condition)");
    expect(text).toContain("[-        ] process > NFCORE_DIFFERENTIALABUNDANCE:DIFFERENTIALABUNDANCE:UNTAR -"); // created, no task
    expect(text).not.toMatch(/airway|dex\b|untrt/);
    expect(text).toContain("GPROFILER2_GOST");
    expect(text).toContain("Pipeline completed successfully");
    expect(text).toContain("Limma specific options"); // header groups as the real pipeline prints them
    expect(r.files.map((f) => f.path)).toEqual(["results_de/README.txt"]); // without the recording: no invented result files
  });
  it("shows the recorded run's outputs and result folder, under the trainee's names", () => {
    const run: DeRunCapture = {
      study: "hxs6014_resistance",
      contrast: "condition_resistant_vs_sensitive",
      ts: "2026-11-26_18-22-12",
      params_offset_s: 5,
      completed_offset_s: 167,
      closing: { Duration: "2m 45s", "CPU hours": "0.1", Succeeded: "13" },
      outputs: [
        ["Outputs:", 8],
        ["", 0],
        ["  /home/trainee/helix-station/results_de", 39],
        [`    - [${"x".repeat(200)}`, 3000],
      ],
      files: [
        { path: "tables/differential/condition_resistant_vs_sensitive.deseq2.results.tsv", size: 4000000 },
        { path: "pipeline_info/execution_report_{ts}.html", size: 3000000 },
        { path: "pipeline_info/params_{ts_params}.json", size: 2000 },
      ],
    };
    const vfs = ready();
    vfs.write(D.contrasts, contrastsComplete("line_batch_condition").replace("condition_resistant_vs_sensitive", "resist_vs_sens"));
    const r = executeNextflowDe(vfs, launch, { ...ctx, run, cols: 80, now: new Date(2027, 0, 5, 9, 0, 0) });
    expect(r.ok).toBe(true);
    const lines = r.lines.map(plain);
    expect(lines.find((l) => l.includes("trace_report_suffix"))).toMatch(/: 2027-01-05_09-00-00$/);
    expect(lines).toContain("  /home/trainee/helix-station/results_de");
    const cut = lines.find((l) => l.startsWith("    - [x"))!;
    expect(cut.length).toBe(79); // cut at the terminal width
    expect(cut.endsWith("…")).toBe(true);
    expect(lines).toContain("Completed at: 05-Jan-2027 09:02:47");
    expect(lines).toContain("Succeeded   : 13");
    expect(r.files.map((f) => f.path)).toEqual([
      "results_de/tables/differential/resist_vs_sens.deseq2.results.tsv",
      "results_de/pipeline_info/execution_report_2027-01-05_09-00-00.html",
      "results_de/pipeline_info/params_2027-01-05_09-00-05.json",
    ]);
    // never the pipeline's own numbers (instructor, 2026-11-26); without the trainee's results, names and sizes only
    expect(r.files[0]).toEqual({ path: r.files[0]!.path, size: 4000000, content: "(not loaded in the game)\n" });
    expect(lines.join("\n")).toContain("DESEQ2_DIFFERENTIAL (resist_vs_sens_hxs6014_resistance)");
  });
  it("shows the trainee's by-hand results in the pipeline's DESeq2 table and volcano plot (instructor, 2026-11-26)", () => {
    const csv = [
      '"","baseMean","log2FoldChange","lfcSE","stat","pvalue","padj"',
      '"ENSG00000000003.18",683.168393425192,0.0940057081405635,0.13809052576478,0.680754219885373,0.496027022061666,0.843412275636253',
      '"ENSG00000000005.6",0,NA,NA,NA,NA,NA',
    ];
    const tsv = pipelineResultsTsv(csv)!;
    expect(tsv.split("\n")).toEqual([
      "gene_id\tbaseMean\tlog2FoldChange\tlfcSE\tpvalue\tpadj",
      "ENSG00000000003.18\t683.168393425192\t0.0940057081405635\t0.13809052576478\t0.496027022061666\t0.843412275636253",
      "ENSG00000000005.6\t0\tNA\tNA\tNA\tNA",
      "",
    ]);
    expect(pipelineResultsTsv(['"","baseMean","log2FoldChange"'])).toBeNull();
    const run: DeRunCapture = {
      study: "hxs6014_resistance",
      contrast: "condition_resistant_vs_sensitive",
      ts: "2026-11-26_18-22-12",
      params_offset_s: 5,
      completed_offset_s: 167,
      closing: { Duration: "2m 45s", "CPU hours": "0.1", Succeeded: "13" },
      outputs: [["Outputs:", 8]],
      files: [
        { path: "tables/differential/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance.deseq2.results.tsv", size: 1936878 },
        { path: "tables/differential/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance.deseq2.results_filtered.tsv", size: 35305 },
        { path: "plots/differential/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance/png/volcano.png", size: 88341 },
        { path: "plots/exploratory/rnaseq_deseq2_gprofiler2/condition/png/pca2d.png", size: 31662 },
      ],
    };
    const byHand = { results: { content: tsv, note: "first rows only" }, volcano: { content: "(a PNG image: type  open {path}  to look at it)\n" } };
    const r = executeNextflowDe(ready(), launch, { ...ctx, run, byHand });
    const volcano = "results_de/plots/differential/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance/png/volcano.png";
    expect(r.files).toEqual([
      { path: "results_de/tables/differential/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance.deseq2.results.tsv", size: 1936878, content: tsv, note: "first rows only" },
      // no by-hand content given for it: name and size only
      { path: "results_de/tables/differential/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance.deseq2.results_filtered.tsv", size: 35305, content: "(not loaded in the game)\n" },
      { path: volcano, size: 88341, content: `(a PNG image: type  open ${volcano}  to look at it)\n` },
      { path: "results_de/plots/exploratory/rnaseq_deseq2_gprofiler2/condition/png/pca2d.png", size: 31662, content: "(not loaded in the game)\n" },
    ]);
    const all = executeNextflowDe(ready(), launch, { ...ctx, run, byHand: { ...byHand, filtered: { content: "filtered rows\n" } } });
    expect(all.files[1]!.content).toBe("filtered rows\n");
  });
  it("explains what is missing from the command and the params file", () => {
    const say = (argv: string[], vfs = ready()) => executeNextflowDe(vfs, argv, ctx).lines.join("\n");
    expect(say(tokenize(`nextflow run ${D.name} -profile ${D.profile},docker -params-file ${D.params}`)[0]!.slice(1))).toContain("Pin the release");
    expect(say(tokenize(`nextflow run ${D.name} -r 2.0.0 -profile rnaseq,docker -params-file ${D.params}`)[0]!.slice(1))).toContain(D.profile);
    expect(say(tokenize(`nextflow run ${D.name} -r 2.0.0 -profile ${D.profile} -params-file ${D.params}`)[0]!.slice(1))).toContain("docker");
    expect(say(tokenize(`nextflow run nf-core/rnaseq -r 2.0.0 -profile ${D.profile},docker -params-file ${D.params}`)[0]!.slice(1))).toContain(D.name);
    const blank = ready();
    blank.write(D.params, deParamsTemplate());
    expect(say(launch, blank)).toContain("still has blanks (____) for: contrasts, matrix, gtf");
    const tpm = ready();
    tpm.write("results/star_salmon/salmon.merged.gene_tpm.tsv", "x");
    tpm.write(D.params, deParamsComplete().replace("gene_counts", "gene_tpm"));
    expect(say(launch, tpm)).toContain("DESeq2 needs counts");
    const nofile = ready();
    nofile.write(D.params, deParamsComplete().replace(P.gtf, "genome/genes.gtf"));
    expect(say(launch, nofile)).toContain("* --gtf (genome/genes.gtf): the file or directory 'genome/genes.gtf' does not exist");
  });
  it("accepts only ~ line + batch + condition (decision B8), and reports it when DESeq2 cannot fit it", () => {
    expect(DE_REQUIRED_DESIGN).toBe("line_batch_condition");
    for (const weaker of ["condition", "line_condition", "batch_condition"] as const) {
      const r = executeNextflowDe(ready(weaker), launch, ctx);
      expect(r.ok).toBe(false);
      expect(r.submitted).toBe(0);
      expect(r.lines.join("\n")).toContain(`de_design_required formula=${designFormula(weaker)}`);
      expect(r.lines.join("\n")).not.toContain("process >"); // nothing submitted
    }
    // whatever design was fitted last by hand: the launch does not depend on it
    expect(executeNextflowDe(ready(), launch, ctx).ok).toBe(true);
    // without its text the refusal names its id (the real text is checked in the content tests)
    expect(executeNextflowDe(ready("condition"), launch, { failing: {}, seed: 1 }).lines.join("\n")).toContain("[de_design_required]");
    const r = executeNextflowDe(ready("line_batch_condition"), launch, { failing: { line_batch_condition: "the model matrix is not full rank" }, seed: 1 });
    expect(r.ok).toBe(false);
    expect(r.failed).toBe(true);
    expect(r.lines.join("\n")).toContain("the model matrix is not full rank");
    expect(r.lines.join("\n")).toContain("Pipeline completed with errors");
    expect(r.lines.join("\n")).toContain("DESeq2 cannot fit ~ line + batch + condition");
  });
});
