import { afterEach, expect, it, vi } from "vitest";
import { loadGenes, loadManifest, loadPack, loadSieveExamples, loadTruth } from "../src/scenario";

afterEach(() => vi.unstubAllGlobals());

it.each([
  { name: "the allocation pack", load: () => loadPack(170), respond: () => Promise.reject(new DOMException("Aborted", "AbortError")) },
  { name: "the gene list", load: loadGenes, respond: () => new Response(null, { status: 503 }) },
  { name: "the manifest", load: loadManifest, respond: () => new Response("broken JSON") },
  { name: "the Sieve examples", load: loadSieveExamples, respond: () => new Response(null, { status: 503 }) },
  { name: "the reference results", load: loadTruth, respond: () => new Response(null, { status: 503 }) },
])("retries $name after a failure, sharing in-flight and successful requests", async ({ load, respond }) => {
  const payload = { ready: true };
  const fetch = vi.fn().mockImplementationOnce(async () => respond()).mockResolvedValueOnce(Response.json(payload));
  vi.stubGlobal("fetch", fetch);

  const first = load();
  expect(load()).toBe(first);
  await expect(first).rejects.toThrow();

  const next = load();
  expect(next).not.toBe(first);
  expect(load()).toBe(next);
  await expect(next).resolves.toEqual(payload);
  expect(load()).toBe(next);
  expect(fetch).toHaveBeenCalledTimes(2);
});
