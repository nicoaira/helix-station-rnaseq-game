/**
 * Searchable documentation for the helper bot (ADR-0008). The model never
 * receives whole manuals: it calls search_docs / read_doc and gets a few
 * short chunks (docs/index.json, built by tools/helper-bot/build_docs.py).
 * Ranking is BM25 over words; option names (--outSAMtype) are kept whole
 * and also split at capitals so "sam type" finds them.
 */
export interface DocChunk {
  id: string;
  tool: string;
  title: string;
  text: string;
  /** This page shows another passage (a Microscope scene, or the next part of a long one): read_doc adds its text. */
  see?: string;
}

/** Pages of the game (sequences, guides, Microscope scenes): the ids the client may send. */
export const PAGE_ID = /^(seq|guide|scene):[\w-]+(\/\d{1,3})?$/;

export const DOC_TOOLS = ["wget", "fastqc", "trim_galore", "STAR", "salmon", "nextflow", "R", "concepts", "dialogue"] as const;
export type DocTool = (typeof DOC_TOOLS)[number];

const STOP = new Set(["the", "a", "an", "of", "to", "in", "is", "for", "and", "or", "what", "does", "do", "how", "it", "this", "that", "with", "on", "be", "are", "i", "my"]);

export function tokens(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.match(/[A-Za-z][A-Za-z0-9_]+|\d+/g) ?? []) {
    const lower = raw.toLowerCase();
    if (!STOP.has(lower)) out.push(lower);
    // camelCase and snake_case parts: outSAMtype -> out, sam, type
    const parts = raw.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").split(/[\s_]+/);
    // STAR writes acronyms straight into the next word (outSAMtype): also split "SAM" + "type"
    const acronym = raw.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]{2,})([a-z]+)/g, "$1 $2").split(/[\s_]+/);
    for (const p of new Set([...parts, ...acronym])) if ((parts.length > 1 || acronym.length > 1) && p.length > 1 && !STOP.has(p.toLowerCase())) out.push(p.toLowerCase());
  }
  return out;
}

export class DocIndex {
  private readonly byId = new Map<string, DocChunk>();
  private readonly tf: Array<Map<string, number>> = [];
  private readonly len: number[] = [];
  private readonly df = new Map<string, number>();
  private avg = 1;

  constructor(private readonly chunks: DocChunk[]) {
    for (const c of chunks) {
      this.byId.set(c.id, c);
      const counts = new Map<string, number>();
      // title words count three times: a chunk titled after an option should win a search for it
      const words = [...tokens(c.title), ...tokens(c.title), ...tokens(c.title), ...tokens(c.text)];
      for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
      for (const w of counts.keys()) this.df.set(w, (this.df.get(w) ?? 0) + 1);
      this.tf.push(counts);
      this.len.push(words.length);
    }
    this.avg = this.len.reduce((a, b) => a + b, 0) / Math.max(1, this.len.length);
  }

  get size(): number {
    return this.chunks.length;
  }

  get(id: string): DocChunk | undefined {
    return this.byId.get(id);
  }

  /** Best chunks for a query, optionally within one tool's documentation. */
  search(query: string, tool?: string, k = 3): DocChunk[] {
    const q = [...new Set(tokens(query))];
    const N = this.chunks.length;
    const scored: Array<[number, number]> = [];
    this.chunks.forEach((c, i) => {
      if (tool && c.tool !== tool) return;
      let s = 0;
      for (const w of q) {
        const f = this.tf[i]!.get(w);
        if (!f) continue;
        const idf = Math.log(1 + (N - (this.df.get(w) ?? 0) + 0.5) / ((this.df.get(w) ?? 0) + 0.5));
        s += (idf * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * this.len[i]!) / this.avg));
      }
      if (s > 0) scored.push([s, i]);
    });
    return scored
      .sort((a, b) => b[0] - a[0])
      .slice(0, k)
      .map(([, i]) => this.chunks[i]!);
  }
}

/** What the model sees for a search: titles plus the first lines of each chunk (never a question's answers). */
export function renderHits(hits: DocChunk[], snippet = 700): string {
  if (!hits.length) return "No passage found. Try other words, or another tool.";
  return hits.map((c) => `[${c.id}] ${c.title}\n${c.text.length > snippet ? c.text.slice(0, snippet) + ` … (cut; read_doc("${c.id}") for the rest)` : c.text}`).join("\n\n");
}

/** Render a page and its linked text descriptions. */
export function renderPassage(docs: DocIndex, c: DocChunk): string {
  const out = [`[${c.id}] ${c.title}`, c.text];
  const seen = new Set([c.id]);
  for (let next = c.see; next && !seen.has(next) && seen.size < 5; ) {
    const s = docs.get(next);
    if (!s) break;
    seen.add(next);
    out.push(s.text);
    next = s.see;
  }
  return out.join("\n");
}
