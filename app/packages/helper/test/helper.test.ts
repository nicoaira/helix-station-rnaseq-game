import { readFileSync } from "node:fs";
import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { SCENE_IDS } from "../../shared/src/content-schema";
import { DocIndex, PAGE_ID, renderPassage, tokens, type DocChunk } from "../src/docs";
import { configFromEnv, DEFAULT_CONFIG, Helper, pageFields, type StationInfo } from "../src/helper";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const chunks = JSON.parse(read("docs/index.json")) as DocChunk[];
const stations = JSON.parse(read("docs/stations.json")) as Record<string, StationInfo>;
const skill = read("skill.md");
const docs = new DocIndex(chunks);

describe("helper bot: documentation lookup", () => {
  it("indexes every tool's own help plus the course's explanations", () => {
    for (const tool of ["fastqc", "trim_galore", "STAR", "salmon", "nextflow", "concepts"]) expect(chunks.some((c) => c.tool === tool), tool).toBe(true);
    expect(chunks.every((c) => c.text.length <= 1800)).toBe(true);
  });
  it("keeps option names whole and also splits them into words", () => {
    expect(tokens("--outSAMtype BAM Unsorted")).toEqual(expect.arrayContaining(["outsamtype", "out", "sam", "type", "bam", "unsorted"]));
  });
  it("finds the passage for an option, within one tool's documentation", () => {
    expect(docs.search("--quantMode TranscriptomeSAM", "STAR")[0]!.title).toContain("--quantMode");
    expect(docs.search("outdir output directory must exist", "fastqc")[0]!.text).toContain("must exist");
    expect(docs.search("stringency minimum overlap adapter", "trim_galore")[0]!.title).toContain("--stringency");
    expect(docs.search("libType library type", "salmon").some((c) => c.title.includes("--libType"))).toBe(true);
    expect(docs.search("why does an aligner need an index", "concepts")[0]!.title).toMatch(/index/i);
  });
  it("gives the model a few short passages, not the manual", () => {
    const total = chunks.filter((c) => c.tool === "STAR").reduce((n, c) => n + c.text.length, 0);
    const hits = docs.search("--outFilterMultimapNmax", "STAR");
    expect(hits.length).toBeLessThanOrEqual(3);
    expect(hits.reduce((n, c) => n + c.text.length, 0)).toBeLessThan(total / 20);
  });
});

describe("helper bot: the game's own pages, as text", () => {
  const pages = chunks.filter((c) => PAGE_ID.test(c.id));

  it("has every page of every conversation, numbered without gaps", () => {
    const seqPages = pages.filter((c) => c.id.startsWith("seq:"));
    expect(seqPages.length).toBeGreaterThan(50);
    expect(seqPages.every((c) => c.tool === "dialogue")).toBe(true);
    for (const c of seqPages) {
      const [, seq, n] = /^seq:(.+)\/(\d+)$/.exec(c.id)!;
      const of = Number(/page \d+ of (\d+)/.exec(c.title)![1]);
      for (let k = 1; k <= of; k++) expect(docs.get(`seq:${seq}/${k}`), `seq:${seq}/${k}`).toBeDefined();
      expect(Number(n)).toBeLessThanOrEqual(of);
    }
    // what a character says is searchable
    const info = seqPages.find((c) => c.text.includes(" says:"))!;
    expect(docs.search(info.text.split("\n").at(-1)!.slice(0, 80), "dialogue").map((c) => c.id)).toContain(info.id);
  });

  it("describes every Microscope scene in words, never as a picture", () => {
    for (const id of SCENE_IDS) {
      const scene = docs.get(`scene:${id}`);
      expect(scene, id).toBeDefined();
      const full = renderPassage(docs, scene!);
      expect(full).toContain("What it shows, step by step:");
      expect(full).toContain("What the picture simplifies:"); // the last part of a long scene is reached through `see`
    }
    for (const c of pages) {
      expect(c.text, c.id).not.toMatch(/<svg|<path|<img|data:image|gsap|\.png\b|\.svg\b/i);
      if (c.see) expect(docs.get(c.see), `${c.id} -> ${c.see}`).toBeDefined();
    }
    // a page that shows a scene brings the scene's description when it is read
    const scenePage = pages.find((c) => c.id.startsWith("seq:") && c.see)!;
    expect(renderPassage(docs, scenePage)).toContain("What it shows, step by step:");
  });

  it("indexes quiz prompts and options without storing answer or feedback fields", () => {
    const questions = pages.filter((c) => c.text.includes("asks (multiple choice"));
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.text, q.id).toMatch(/Options:\n1\. .+\n2\. /);
      expect(Object.keys(q).sort(), q.id).toEqual(["id", "text", "title", "tool"]);
    }
  });
});

describe("helper bot: settings (app/.env)", () => {
  it("is off by default and defaults to Claude Haiku at max effort", () => {
    expect(configFromEnv("")).toEqual(DEFAULT_CONFIG);
    expect(DEFAULT_CONFIG).toMatchObject({ enabled: false, model: "claude-haiku-5-5", effort: "max" });
  });
  it("reads the switch, key, model and effort; comments and quotes are fine", () => {
    const c = configFromEnv('HELPER_BOT=on  # switch\nANTHROPIC_API_KEY="sk-test"\nHELPER_MODEL=claude-sonnet-5-5\nHELPER_EFFORT=low\n# HELPER_EFFORT=high\nHELPER_MAX_PER_DAY=5');
    expect(c).toMatchObject({ enabled: true, apiKey: "sk-test", model: "claude-sonnet-5-5", effort: "low", perDay: 5 });
    expect(configFromEnv("HELPER_EFFORT=turbo").effort).toBe("max");
    expect(configFromEnv("HELPER_BOT=off", { HELPER_BOT: "on" }).enabled).toBe(true);
    expect(configFromEnv("ANTHROPIC_WORKSPACE_ID=wrkspc_123  # from the Console").workspaceId).toBe("wrkspc_123");
  });

});

/** A stand-in for the API: first asks for a lookup, then answers. Records what it was sent. */
function fakeClient(script: Array<Partial<Anthropic.Message>>) {
  const calls: Anthropic.MessageCreateParamsNonStreaming[] = [];
  const client = {
    messages: {
      stream: (params: Anthropic.MessageCreateParamsNonStreaming) => {
        calls.push(structuredClone(params));
        const next = script[Math.min(calls.length - 1, script.length - 1)]!;
        const message = { usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, ...next } as Anthropic.Message;
        return { finalMessage: async () => message };
      },
    },
  } as unknown as Pick<Anthropic, "messages">;
  return { client, calls };
}
const text = (t: string): Partial<Anthropic.Message> => ({ stop_reason: "end_turn", content: [{ type: "text", text: t, citations: null }] as Anthropic.ContentBlock[] });
const lookup = (tool: string, query: string): Partial<Anthropic.Message> => ({
  stop_reason: "tool_use",
  content: [{ type: "tool_use", id: "tu_1", name: "search_docs", input: { tool, query } }] as Anthropic.ContentBlock[],
});

describe("helper bot: answering", () => {
  const on = { ...DEFAULT_CONFIG, enabled: true, apiKey: "sk-test" };

  it("does nothing when switched off", async () => {
    const h = new Helper(DEFAULT_CONFIG, docs, stations, skill);
    expect(h.status().enabled).toBe(false);
    expect(await h.ask({ question: "hi" }, "c1")).toMatchObject({ ok: false, status: 503 });
  });

  it("sends a cached skill + station prefix, the student's attempt, and runs lookups locally", async () => {
    const { client, calls } = fakeClient([lookup("STAR", "--readFilesCommand"), text("Add `--readFilesCommand zcat`.")]);
    const h = new Helper(on, docs, stations, skill, () => 1_000_000, client);
    const res = await h.ask({ console: "star", question: "why does it fail?", attempt: { command: "STAR --genomeDir star_index", unmet: ["align.zcat"] } }, "c1");
    expect(res).toMatchObject({ ok: true, answer: "Add `--readFilesCommand zcat`.", lookups: 1 });
    expect(calls).toHaveLength(2);
    const first = calls[0]!;
    expect(first.model).toBe("claude-haiku-5-5");
    expect(first.output_config).toEqual({ effort: "max" });
    const system = first.system as Anthropic.TextBlockParam[];
    expect(system[0]!.text).toBe(skill);
    expect(system[0]!.cache_control).toEqual({ type: "ephemeral" });
    expect(system[1]!.text).toContain("Alignment Starfield console");
    expect(system[1]!.text).not.toContain("A command that meets them");
    const user = first.messages.at(-1)!.content as string;
    expect(user).toContain("Last command typed: STAR --genomeDir star_index");
    expect(user).toContain("Tell STAR which command prints them as text"); // requirement text, not its id
    // the lookup result goes back as a tool_result holding a short passage
    const toolResult = (calls[1]!.messages.at(-1)!.content as Anthropic.ToolResultBlockParam[])[0]!;
    expect(toolResult.type).toBe("tool_result");
    expect(String(toolResult.content)).toContain("readFilesCommand");
    expect(String(toolResult.content).length).toBeLessThan(3000);
  });

  it("limits questions per student and per day, and reuses an identical first answer", async () => {
    let now = 0;
    const { client, calls } = fakeClient([text("ok")]);
    const h = new Helper({ ...on, perStudentPerHour: 2, perDay: 3 }, docs, stations, skill, () => now, client);
    expect((await h.ask({ question: "q1" }, "a")).ok).toBe(true);
    expect(await h.ask({ question: "q2" }, "a")).toMatchObject({ ok: false, status: 429 }); // too soon
    now += 5000;
    expect((await h.ask({ question: "q1" }, "a")).ok).toBe(true); // same question: answered from the cache
    expect(calls).toHaveLength(1);
    expect((await h.ask({ question: "q2" }, "a")).ok).toBe(true);
    now += 5000;
    expect(await h.ask({ question: "q3" }, "a")).toMatchObject({ ok: false, status: 429 }); // 2 per hour for this student
    expect((await h.ask({ question: "q3" }, "b")).ok).toBe(true);
    now += 5000;
    expect(await h.ask({ question: "q4" }, "c")).toMatchObject({ ok: false, status: 429 }); // 3 per day for the class
  });

  it("uses the Oracle's open quiz when the student asks for help away from a console", async () => {
    const prompt = "Which pipeline output should go into DESeq2 for differential expression?";
    const quiz = chunks.find((c) => c.id.startsWith("seq:oracle/") && c.text.includes(prompt))!;
    const prior = chunks.filter((c) => c.id.startsWith("seq:oracle/") && Number(c.id.split("/")[1]) < Number(quiz.id.split("/")[1]));
    const { client, calls } = fakeClient([text("Think about what each file measures before normalisation.")]);
    const h = new Helper(on, docs, stations, skill, () => 0, client);
    const request = {
      question: "Help me with this question", page: quiz.id,
      passed: [...prior.map((c) => c.id), "seq:no_such_sequence/1"],
      picks: { [quiz.id]: [0, 1, 2] }, // old or hand-built requests cannot unlock feedback
    };
    expect(await h.ask(request, "private-account-id")).toMatchObject({ ok: true });
    const first = calls[0]!;
    const user = first.messages.at(-1)!.content as string;
    expect(user).toContain(`Page open now (${quiz.id})`);
    expect(user).toContain("Student's question: Help me with this question");
    expect(user).toContain(prompt);
    expect(user).toContain("salmon.merged.gene_counts.tsv (estimated counts)");
    expect(user).toContain("salmon.merged.gene_tpm.tsv (already normalised)");
    expect(user).toContain("The BAM files, one per sample");
    expect(prior.length).toBeGreaterThan(0);
    for (const c of prior) {
      expect(user).toContain(c.id);
      expect(user).not.toContain(c.text);
      expect(h.runTool("read_doc", { id: c.id })).toContain(c.text);
    }
    expect(user).not.toContain("no_such_sequence");
    expect(JSON.stringify(first)).not.toContain("private-account-id");
    expect((first.system as Anthropic.TextBlockParam[]).map((b) => b.text).join("\n")).not.toContain(quiz.id);

    const rendered = [user, h.runTool("read_doc", { id: quiz.id }), h.runTool("search_docs", { tool: "dialogue", query: prompt })];
    for (const passage of rendered) {
      expect(passage).not.toMatch(/Right option:|DESeq2 needs counts because it estimates its own size factors|it is not suitable DESeq2 input|Quantification turns them into a matrix first/);
    }
  });

  it("keeps only well-formed content page IDs", () => {
    const fields = pageFields({
      page: "seq:docking_vega/3",
      passed: ["seq:docking_vega/1", "Zoë <script>", 42, "https://example.test/?n=Zoë"],
      picks: { "seq:docking_vega/5": [1] },
      nickname: "Zoë",
    });
    expect(fields).toEqual({ page: "seq:docking_vega/3", passed: ["seq:docking_vega/1"] });
    expect(pageFields({ page: "STAR-42" }).page).toBeUndefined();
  });

  it("stops after a few lookups and keeps history short", async () => {
    const { client, calls } = fakeClient([lookup("STAR", "x")]);
    const h = new Helper(on, docs, stations, skill, () => 0, client);
    const history = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? ("assistant" as const) : ("user" as const), text: `m${i}` }));
    const res = await h.ask({ question: "loop", history }, "a");
    expect(res.ok).toBe(false);
    expect(calls).toHaveLength(4);
    expect(calls[0]!.messages).toHaveLength(7); // 6 turns of history + the question
  });
});
