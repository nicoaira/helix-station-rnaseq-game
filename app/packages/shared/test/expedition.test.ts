import { describe, expect, it } from "vitest";
import {
  allocationFromMask,
  autoParamsComplete,
  buildStation,
  referenceFiles,
  carriedDrive,
  driveInHands,
  CONDUIT,
  eachHasBothConditions,
  executeNextflow,
  SAMPLES,
  SAMPLESHEET_COMPLETE,
} from "../src";

describe("splitting the tubes between two kits", () => {
  it("accepts splits where each kit has both conditions and rejects assigning each condition its own kit", () => {
    expect(eachHasBothConditions(allocationFromMask(0b11110000))).toBe(true); // each line with one kit
    expect(eachHasBothConditions(allocationFromMask(0b11001100))).toBe(false); // resistant and sensitive tubes use separate kits
    const three = Object.fromEntries(SAMPLES.map((s) => [s.tube, [1, 2, 5, 8].includes(s.tube) ? "A" : "B"])) as Record<number, "A" | "B">;
    expect(eachHasBothConditions(three)).toBe(true); // 3 + 1 still has both
  });
});

describe("what the trainee carries", () => {
  it("is the output of the last manual station, until the pipeline is automated", () => {
    // the drive is filled at the sequencer's workstation (checkpoint fastq) and is never lost
    expect(carriedDrive(["alloc"])).toBeNull();
    expect(carriedDrive(["alloc", "fastq"])).toBe("raw");
    expect(carriedDrive(["fastq", "reads", "qc"])).toBe("raw");
    expect(carriedDrive(["fastq", "reads", "qc", "trim"])).toBe("trimmed");
    expect(carriedDrive(["fastq", "reads", "qc", "trim", "align"])).toBe("bam");
    expect(carriedDrive(["fastq", "reads", "qc", "trim", "align", "quant"])).toBe("counts");
    expect(carriedDrive(["fastq", ...CONDUIT])).toBe("counts");
    // in the hands while the pipeline is run by hand; in the pocket once the courier cart takes over
    expect(driveInHands(["alloc"])).toBe(false);
    expect(driveInHands(["fastq", "reads"])).toBe(true);
    expect(driveInHands(["fastq", ...CONDUIT])).toBe(false);
  });
});

describe("the automated run (Flow Engine console)", () => {
  const heads = Object.fromEntries(SAMPLES.flatMap((s) => [[`${s.name}_1`, "@r\nA\n+\nI\n"], [`${s.name}_2`, "@r\nA\n+\nI\n"]]));
  const argv = ["run", "nf-core/rnaseq", "-r", "3.27.0", "-profile", "docker", "-params-file", "params.yaml"];
  const launch = (params: string) => {
    const vfs = buildStation(heads);
    for (const f of referenceFiles()) vfs.write(f.path, f.text ?? "", { size: f.size });
    vfs.write("samplesheet.csv", SAMPLESHEET_COMPLETE);
    vfs.write("params.yaml", params);
    return executeNextflow(vfs, argv, { chamber: "auto", lastParams: null, cache: {}, runIndex: 0, seed: 3 });
  };
  const strip = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, "");

  it("refuses a params file that still has blanks, or leaves the tools unnamed", () => {
    expect(strip(launch("input: ____\noutdir: results\n").lines.join("\n"))).toContain("still has blanks (____) for: input");
    const noTools = launch("input: samplesheet.csv\noutdir: results\nfasta: genome/GRCh38.primary_assembly.genome.fa\ngtf: genome/gencode.v48.annotation.gtf\n");
    expect(noTools.ok).toBe(false);
    expect(strip(noTools.lines.join("\n"))).toContain("Write trimmer and aligner");
  });
  it("runs every stage for all samples and builds its own Salmon index when none is given", () => {
    const r = launch(autoParamsComplete());
    expect(r.ok).toBe(true);
    expect(r.reached).toBe("auto");
    const log = strip(r.lines.join("\n"));
    expect(log).toContain("FASTQ_SUBSAMPLE_FQ_SALMON:SALMON_INDEX (null)");
    expect(log).toContain("PREPARE_GENOME_REFERENCES:MAKE_TRANSCRIPTS_FASTA (rsem/GRCh38.primary_assembly.genome.fa)");
    // GENCODE has gene_type, not gene_biotype: the real pipeline skips biotype QC and says so
    expect(log).toContain("Biotype QC will be skipped");
    expect(log).toMatch(/\[-\s+\] process > NFCORE_RNASEQ:RNASEQ:BAM_QC_RNASEQ:SUBREAD_FEATURECOUNTS -/);
    expect(log).not.toContain("UNTAR_SALMON_INDEX (");
    expect(log).toContain("ALIGN_STAR:STAR_ALIGN");
    expect(log).toContain("Pipeline completed successfully");
  });
});
