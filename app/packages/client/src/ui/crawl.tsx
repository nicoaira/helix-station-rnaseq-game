/**
 * Dialogue crawl: text appears letter by letter, like classic RPG text
 * boxes. Clicking the text, pressing Space/Enter or the Next button shows
 * the rest at once; the panel only advances once the text is complete.
 * Screen readers get the full text immediately; reduced motion → instant.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "../store";
import { parseMarkup, richSlice } from "./richText";

export { TEXT_SPEEDS, type TextSpeed } from "./prefs";
import { TEXT_SPEEDS } from "./prefs";

interface CrawlControl {
  /** Incremented by the panel to complete every running crawl. */
  skipToken: number;
  report: (id: string, busy: boolean) => void;
}

export const CrawlContext = createContext<CrawlControl>({ skipToken: 0, report: () => {} });

let seq = 0;

export function useCrawl(text: string): { shown: number; done: boolean; finish: () => void } {
  const cps = TEXT_SPEEDS[useStore((s) => s.ui.textSpeed)];
  const { skipToken, report } = useContext(CrawlContext);
  const [id] = useState(() => `crawl${++seq}`);
  const [shown, setShown] = useState(() => (cps === 0 ? text.length : 0));
  const nRef = useRef(shown);
  const rafRef = useRef(0);

  const finish = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    nRef.current = text.length;
    setShown(text.length);
  }, [text]);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    if (cps === 0) {
      nRef.current = text.length;
      setShown(text.length);
      return;
    }
    nRef.current = 0;
    setShown(0);
    let last = performance.now();
    let acc = 0;
    let pause = 0;
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      if (pause > 0) pause -= dt;
      else acc += (dt * cps) / 1000;
      let n = nRef.current;
      while (acc >= 1 && n < text.length && pause <= 0) {
        acc -= 1;
        n++;
        const ch = text[n - 1]!;
        const after = text[n];
        if (".!?".includes(ch) && (after === undefined || after === " " || after === "\n")) pause = 260;
        else if (",;:".includes(ch) && after === " ") pause = 100;
        else if (ch === "—") pause = 140;
        if (pause > 0) acc = 0;
      }
      if (n !== nRef.current) {
        nRef.current = n;
        setShown(n);
      }
      if (n < text.length) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [text, cps]);

  const firstToken = useRef(skipToken);
  useEffect(() => {
    if (skipToken !== firstToken.current) finish();
  }, [skipToken, finish]);

  const done = shown >= text.length;
  useEffect(() => {
    report(id, !done);
    return () => report(id, false);
  }, [id, done, report]);

  return { shown, done, finish };
}

/**
 * `onBusy(true)` while letters are still appearing, `onBusy(false)` once the
 * text is complete (or the crawl unmounts) — the speaker's mouth moves meanwhile.
 * The text may carry the markup of richText.tsx (`**keyword**`, `***s***`): the letters crawl, the marks never show.
 */
export function CrawlText({ text, onDone, onBusy, className = "" }: { text: string; onDone?: () => void; onBusy?: (busy: boolean) => void; className?: string }) {
  const parts = useMemo(() => parseMarkup(text), [text]);
  const plain = useMemo(() => parts.map((p) => p.text).join(""), [parts]);
  const { shown, done, finish } = useCrawl(plain);
  const cb = useRef(onDone);
  cb.current = onDone;
  const busyCb = useRef(onBusy);
  busyCb.current = onBusy;
  useEffect(() => {
    if (done) cb.current?.();
  }, [done]);
  useEffect(() => {
    busyCb.current?.(!done);
  }, [done]);
  useEffect(() => () => busyCb.current?.(false), []);
  return (
    <p className={`crawl ${done ? "done" : ""} ${className}`} onClick={finish} data-testid="crawl" data-done={done}>
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">
        {richSlice(parts, 0, shown)}
        <span className="crawl-rest">{richSlice(parts, shown, Infinity)}</span>
      </span>
    </p>
  );
}
