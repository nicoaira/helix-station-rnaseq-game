import { t } from "@ttt/shared";
import { ROOMS, SEQUENCES, uiText } from "../content";
import type { UiState } from "../store";

/** Step `step` (0-based index into the sequence's steps) as a page id: "seq:<sequence>/<n>", n from 1. */
export const seqPageId = (sequence: string, step: number): string => `seq:${sequence}/${step + 1}`;
/** Page `page` (0-based) of an illustrated guide as a page id: "guide:<guide>/<n>", n from 1. */
export const guidePageId = (guide: string, page: number): string => `guide:${guide}/${page + 1}`;

type PageState = Pick<UiState, "helperPage" | "helperGuide">;

export function quizSuggestion({ helperPage, helperGuide }: PageState): string | undefined {
  if (!helperPage || helperGuide) return undefined;
  const step = SEQUENCES.get(helperPage.sequence)?.steps[helperPage.step];
  return step?.type === "mcq" ? uiText("helper_quiz_prompt") : undefined;
}

function whereOf({ helperPage, helperGuide }: PageState) {
  const sequencePage = helperPage && seqPageId(helperPage.sequence, helperPage.step);
  const passed = helperPage ? helperPage.passed.map((n) => seqPageId(helperPage.sequence, n)) : [];
  if (helperGuide && sequencePage) passed.push(sequencePage);
  return {
    page: helperGuide ? guidePageId(helperGuide.guide, helperGuide.page) : sequencePage ?? undefined,
    passed: passed.length ? passed : undefined,
  };
}

/** The body of POST api/helper/ask: the question, the short history, the console's state and where the student is. */
export function askBody(
  question: string,
  history: Array<{ role: "user" | "assistant"; text: string }>,
  ui: Pick<UiState, "helper" | "room" | "helperPage" | "helperGuide">,
) {
  const ctx = ui.helper;
  return {
    console: ctx?.console,
    place: t(ROOMS.get(ui.room)?.name),
    question,
    history,
    attempt: ctx?.attempt,
    done: ctx?.done,
    ...whereOf(ui),
  };
}
