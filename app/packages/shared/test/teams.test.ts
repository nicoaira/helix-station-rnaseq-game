import { describe, expect, it } from "vitest";
import {
  allocationFromMask,
  autoParamsComplete,
  buildStation,
  referenceFiles,
  carriedDrive,
  driveInHands,
  cleanTeamName,
  CONDUIT,
  createGame,
  eachHasBothConditions,
  executeNextflow,
  PARTNER_ID,
  reduce,
  robotTarget,
  SAMPLES,
  SAMPLESHEET_COMPLETE,
  TEAM_COLORS,
  teamCheckpoints,
  teamOf,
  type GameState,
} from "../src";

describe("teams of two", () => {
  it("gives a solo player a team with the chosen name and colour", () => {
    const g = createGame({ mode: "solo", seed: 1, humanId: "you", humanName: "You", team: { name: "  Los   Ribosomas ", color: TEAM_COLORS[3] } });
    expect(teamOf(g, "you")).toMatchObject({ id: "team-1", name: "Los Ribosomas", color: TEAM_COLORS[3] });
  });
  it("starts the team's robot beside one member, picked by the seed, and lets the team change it", () => {
    const odd = createGame({ mode: "solo", seed: 1, humanId: "you", humanName: "You" });
    const even = createGame({ mode: "solo", seed: 2, humanId: "you", humanName: "You" });
    expect(robotTarget(odd, odd.teams[0]!)).toBe(PARTNER_ID);
    expect(robotTarget(even, even.teams[0]!)).toBe("you");
    const moved = reduce(odd, { type: "robotFollow", team: "team-1", follow: "you" });
    expect(robotTarget(moved, moved.teams[0]!)).toBe("you");
    // only a member of the team (or, in solo play, the lab partner) can be followed
    expect(reduce(moved, { type: "robotFollow", team: "team-1", follow: "stranger" })).toBe(moved);
  });
  it("in a class, a team's robot follows one of its two members", () => {
    let g: GameState = createGame({ mode: "rehearsal", seed: 7, humanId: "director", humanName: "Director" });
    g = reduce(g, { type: "addTeam", team: { id: "team-1", name: "Team Adenine", color: TEAM_COLORS[0] } });
    for (const id of ["bot-1", "bot-2"]) g = reduce(g, { type: "join", id, name: id, kind: "bot", team: "team-1" });
    expect(["bot-1", "bot-2"]).toContain(robotTarget(g, g.teams[0]!));
    expect(reduce(g, { type: "robotFollow", team: "team-1", follow: PARTNER_ID })).toBe(g); // no NPC partner in a class
    g = reduce(g, { type: "robotFollow", team: "team-1", follow: "bot-2" });
    expect(robotTarget(g, g.teams[0]!)).toBe("bot-2");
  });
  it("cleans team names (length, control characters, angle brackets) and falls back to a default", () => {
    expect(cleanTeamName("<script>x</script> a very long team name indeed")).toBe("scriptx/script a v");
    expect(cleanTeamName("   ")).toBe("Team Helix");
  });
  it("lights a team's lane only as far as every member has got", () => {
    let g: GameState = createGame({ mode: "rehearsal", seed: 1, humanId: "director", humanName: "Director" });
    expect(g.teams).toEqual([]); // the Director has no team
    g = reduce(g, { type: "addTeam", team: { id: "team-1", name: "Team Adenine", color: TEAM_COLORS[0] } });
    for (const id of ["bot-1", "bot-2"]) g = reduce(g, { type: "join", id, name: id, kind: "bot", team: "team-1" });
    for (const cp of ["alloc", "ligation"]) g = reduce(g, { type: "reach", playerId: "bot-1", checkpoint: cp });
    g = reduce(g, { type: "reach", playerId: "bot-2", checkpoint: "alloc" });
    expect(teamCheckpoints(g, "team-1")).toEqual(["alloc"]);
    expect(teamCheckpoints(g, "nobody")).toEqual([]);
  });
});

describe("splitting the tubes between two partners", () => {
  it("accepts splits where each partner has both conditions and refuses one colour per person", () => {
    expect(eachHasBothConditions(allocationFromMask(0b11110000))).toBe(true); // each line with one person
    expect(eachHasBothConditions(allocationFromMask(0b11001100))).toBe(false); // all resistant tubes with one person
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
