import { DocIndex, type DocChunk } from "../../helper/src/docs.ts";
import { DEFAULT_CONFIG, Helper, pageFields, type AskRequest, type StationInfo } from "../../helper/src/helper.ts";
import docs from "../../helper/docs/index.json";
import stationJson from "../../helper/docs/stations.json?raw";
import instructions from "../../helper/skill.md?raw";
import { json, readJson, RequestError, sessionAccountId, type AccountStore } from "./core.ts";
import { helperLimits, reserveHelperQuestion, type HelperLimitEnv, type QuotaRefusal } from "./helper-quota.ts";

export interface HostedHelperEnv extends HelperLimitEnv {
  TTT_PUBLIC_URL?: string;
  TTT_ADMIN_EMAIL?: string;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_WORKSPACE_ID?: string;
}

/** What a student reads when a limit refuses a question (ADR-0027): the Director can reset it from the panel. */
const REFUSED: Record<QuotaRefusal, string> = {
  class: "K-mer has answered all the questions it can today. Ask the Director, or use the station hints.",
  student: "You have asked K-mer as many questions as it answers in an hour. Use the station hints, or ask the Director to reset your count.",
  wait: "Wait a few seconds before asking K-mer again.",
};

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
    ...pageFields(body),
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
    // The instructor's own questions have no limit and are not counted (instructor's notes part 4, ADR-0027).
    const admin = env.TTT_ADMIN_EMAIL?.trim().toLowerCase();
    const email = admin ? (await db.first<{ email: string }>("SELECT email FROM accounts WHERE id = ?", account))?.email : undefined;
    if (!admin || email?.toLowerCase() !== admin) {
      const refused = await reserveHelperQuestion(db, account, now, await helperLimits(db, env));
      if (refused) return json(429, { error: REFUSED[refused] });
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
