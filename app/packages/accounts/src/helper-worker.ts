import { DocIndex, type DocChunk } from "../../helper/src/docs.ts";
import { DEFAULT_CONFIG, Helper, type AskRequest, type StationInfo } from "../../helper/src/helper.ts";
import docs from "../../helper/docs/index.json";
import stationJson from "../../helper/docs/stations.json?raw";
import instructions from "../../helper/skill.md?raw";
import { json, readJson, RequestError, sessionAccountId, type AccountStore } from "./core.ts";
import { reserveHelperQuestion } from "./helper-quota.ts";

export interface HostedHelperEnv {
  TTT_PUBLIC_URL?: string;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_WORKSPACE_ID?: string;
  HELPER_MAX_PER_DAY?: string;
}

type HelperEngine = Pick<Helper, "ask">;
let engine: HelperEngine | undefined;
const stations = JSON.parse(stationJson) as Record<string, StationInfo>;

function hostedHelper(env: HostedHelperEnv): HelperEngine {
  return engine ??= new Helper({
    ...DEFAULT_CONFIG,
    enabled: true,
    apiKey: env.ANTHROPIC_API_KEY!,
    workspaceId: env.ANTHROPIC_WORKSPACE_ID ?? "",
    effort: "low",
    maxTokens: 2048,
  }, new DocIndex(docs as DocChunk[]), stations, instructions);
}

function object(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}

function parseQuestion(value: unknown): AskRequest | null {
  const body = object(value);
  if (typeof body?.question !== "string" || !body.question.trim() || body.question.length > 600) return null;
  const short = (value: unknown): string | undefined => typeof value === "string" ? value.slice(0, 120) : undefined;
  const ids = (value: unknown): string[] => Array.isArray(value)
    ? value.slice(0, 20).filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 80))
    : [];
  const console = short(body.console);
  const attempt = object(body.attempt);
  const history: NonNullable<AskRequest["history"]> = Array.isArray(body.history) ? body.history.slice(-6).flatMap<NonNullable<AskRequest["history"]>[number]>((item: unknown) => {
    const entry = object(item);
    if ((entry?.role !== "user" && entry?.role !== "assistant") || typeof entry.text !== "string") return [];
    return [{ role: entry.role, text: entry.text.slice(0, 1500) }];
  }) : [];
  return {
    question: body.question.trim(),
    console: console && Object.hasOwn(stations, console) ? console : undefined,
    place: short(body.place),
    history,
    attempt: typeof attempt?.command === "string" ? { command: attempt.command.slice(0, 500), unmet: ids(attempt.unmet) } : undefined,
    done: ids(body.done),
  };
}

export async function helperRequest(
  request: Request, env: HostedHelperEnv, db: AccountStore, makeHelper = hostedHelper,
): Promise<Response> {
  const route = new URL(request.url).pathname;
  const enabled = Boolean(env.ANTHROPIC_API_KEY?.trim());
  if (route === "/api/helper/status" && request.method === "GET") return json(200, { enabled, name: "K-mer" });
  if (route !== "/api/helper/ask" || request.method !== "POST") return json(404, { error: "Not found." });
  if (!enabled) return json(503, { error: "K-mer is switched off." });
  if (!env.TTT_PUBLIC_URL || request.headers.get("origin") !== new URL(env.TTT_PUBLIC_URL).origin) {
    return json(403, { error: "Request rejected." });
  }
  try {
    const now = Math.floor(Date.now() / 1000);
    const account = await sessionAccountId(request, db, now);
    if (!account) return json(401, { error: "Sign in to ask K-mer." });
    const body = parseQuestion(await readJson(request, 20_000));
    if (!body) return json(400, { error: "Type a question of no more than 600 characters." });
    const dailyLimit = env.HELPER_MAX_PER_DAY === "20" ? 20 : 100;
    if (!await reserveHelperQuestion(db, account, now, dailyLimit)) {
      return json(429, { error: "K-mer has reached its question limit for now. Use the station hints or try again later." });
    }
    const result = await makeHelper(env).ask(body, account);
    if (result.ok) return json(200, { answer: result.answer });
    if (result.status === 429) return json(429, { error: "K-mer is busy. Try again later." });
    return json(502, { error: "K-mer could not answer right now. The station hints are still available." });
  } catch (error) {
    if (error instanceof RequestError) return json(error.status, { error: "K-mer could not read that request." });
    return json(503, { error: "K-mer is temporarily unavailable. The station hints are still available." });
  }
}
