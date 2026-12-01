import { describe, expect, it } from "vitest";
import { CONSOLES } from "../src/content";
import { restoreTasks, savedTicks } from "../src/terminalState";

// Instructor's report (2026-12-01): ticked tasks at the FASTQ inspection computer and the STAR station's "Also do"
// came back undone after talking to someone and returning to the computer. They are now saved with the workstation.
describe("console tasks ticked on an earlier visit", () => {
  it("come back ticked, by their pattern, for every console with tasks", () => {
    for (const spec of CONSOLES.values()) {
      const patterns = spec.tasks.flatMap((x) => (typeof x === "object" && "match" in x ? [x.match] : []));
      const indexes = spec.tasks.flatMap((x, k) => (typeof x === "object" && "match" in x ? [k] : []));
      expect([...savedTicks(spec, patterns)]).toEqual(indexes);
      expect(savedTicks(spec, []).size).toBe(0);
    }
  });

  it("ignores patterns the console no longer has (content changed since the save)", () => {
    const launch = CONSOLES.get("launch")!;
    expect(savedTicks(launch, ["^no such task$"]).size).toBe(0);
  });

  it("restores only well-formed lists from a save", () => {
    expect(restoreTasks(undefined)).toEqual({});
    expect(restoreTasks(["^a$"])).toEqual({});
    expect(restoreTasks({ launch: ["^a$", 3, null, "^b$"], star: "nope", fastqc: [] })).toEqual({ launch: ["^a$", "^b$"] });
  });
});
