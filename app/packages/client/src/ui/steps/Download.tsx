/**
 * The sequencer's workstation (ADR-0013): the run has been sorted by index
 * (demultiplexed) and other libraries shared the flow cell. The trainee reads the
 * index pair on each of its tube labels, ticks those pairs in the run, and
 * copies their reads to the data drive it then carries through the pipeline.
 *
 * The trainee's index pairs are those of the simulated reads (LIBRARY_INDEXES,
 * F-SIM-007); the others are real pairs of the same index set, with no reads
 * behind them (OTHER_RUN_INDEXES, F-SIM-011). All texts come from the step's
 * `labels` (content as data).
 */
import { useEffect, useMemo, useState } from "react";
import { createRng, LIBRARY_INDEXES, OTHER_RUN_INDEXES, partKey, SAMPLES } from "@ttt/shared";
import { CONTENT, fill } from "../../content";
import { drive } from "../../game/gfx/conduit";
import { currentAllocation } from "../../libraries";
import { me, useStore } from "../../store";

interface Row {
  pair: string;
  /** The sample, when the pair is on one of the trainee's tubes. */
  sample?: string;
}

const pairOf = (x: { i7: string; i5_rc: string }) => `${x.i7}+${x.i5_rc}`;

/** The sequence this step belongs to (its `work` part is recorded when the reads are on the drive). */
const OWNER = CONTENT.sequences.find((s) => s.steps.some((st) => st.type === "download"));

export function DownloadStep({ labels, onDone }: { labels: Record<string, string>; onDone: () => void }) {
  const game = useStore((s) => s.game);
  const p = me(game);
  const L = (id: string, vars: Record<string, string | number> = {}) => fill(labels[id] ?? id, vars);
  const alloc = currentAllocation();
  // the run's index pairs in an order that does not give the answer away; the same order every time for one game
  const rows = useMemo<Row[]>(() => {
    const own: Row[] = SAMPLES.map((s) => ({ pair: pairOf(LIBRARY_INDEXES[s.name]!), sample: s.name }));
    const others: Row[] = OTHER_RUN_INDEXES.map((x) => ({ pair: pairOf(x) }));
    const { next } = createRng((game?.seed ?? 1) + 6014);
    const all = [...own, ...others];
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [all[i], all[j]] = [all[j]!, all[i]!];
    }
    return all;
  }, [game?.seed]);
  const already = !!OWNER && (!!p?.parts?.includes(partKey(OWNER.id, "work")) || (!!OWNER.completes && !!p?.checkpoints.includes(OWNER.completes)));
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<{ wrong: number; missing: number } | null>(null);
  const [copied, setCopied] = useState(already);
  const icon = useMemo(() => drive("raw").toDataURL(4), []);

  const toggle = (pair: string) => {
    if (copied) return;
    setResult(null);
    setTicked((old) => {
      const next = new Set(old);
      if (next.has(pair)) next.delete(pair);
      else next.add(pair);
      return next;
    });
  };
  const copy = () => {
    const wrong = rows.filter((r) => !r.sample && ticked.has(r.pair)).length;
    const missing = rows.filter((r) => r.sample && !ticked.has(r.pair)).length;
    setResult({ wrong, missing });
    if (wrong === 0 && missing === 0) {
      setCopied(true);
      onDone();
    }
  };
  // a revisit: the step is complete as soon as it opens
  useEffect(() => {
    if (already) onDone();
  }, [already, onDone]);

  return (
    <div className="download" data-testid="download-step">
      <h3 style={{ marginTop: 0 }}>{L("title")}</h3>
      <p className="download-intro">{copied && already ? L("again") : L("intro")}</p>
      <div className="download-foot">
        {!copied && (
          <button className="btn primary" onClick={copy} disabled={ticked.size === 0} data-testid="download-copy">
            {L("copy")}
          </button>
        )}
        <div className={`feedback ${result && (result.wrong || result.missing) ? "bad" : ""}`} aria-live="polite" data-testid="download-feedback">
          {copied ? (
            <span className="download-done">
              <img src={icon} alt="" width={56} height={36} style={{ imageRendering: "pixelated" }} /> {already && !result ? L("again") : L("done")}
            </span>
          ) : result ? (
            <>
              {result.wrong > 0 && <div>{L("wrong", { n: result.wrong })}</div>}
              {result.missing > 0 && <div>{L("missing", { n: result.missing })}</div>}
            </>
          ) : ticked.size === 0 ? (
            L("none")
          ) : null}
        </div>
      </div>
      <div className="download-cols">
        <section aria-label={L("rack_title")}>
          <h4>{L("rack_title")}</h4>
          <p className="file-note">{L("rack_note")}</p>
          <ul className="tube-labels" data-testid="tube-labels">
            {SAMPLES.map((s) => (
              <li key={s.tube} className={`tube-label ${s.condition}`}>
                <span className="tube-no">
                  {L("tube")} {s.tube}
                </span>
                <span className="tube-kit" style={{ color: alloc[s.tube] === "A" ? "var(--kit-a)" : "var(--kit-b)" }}>
                  Kit {alloc[s.tube]}
                </span>
                <span className="mono tube-sample">{s.name}</span>
                <span className="mono tube-index">{pairOf(LIBRARY_INDEXES[s.name]!)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-label={L("run_title")}>
          <h4>{L("run_title")}</h4>
          <p className="file-note">{L("run_note")}</p>
          <table className="data run-table">
            <thead>
              <tr>
                <th>{L("col_pick")}</th>
                <th>{L("col_index")}</th>
                <th>{L("col_files")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, k) => {
                const on = copied ? !!r.sample : ticked.has(r.pair);
                return (
                  <tr key={r.pair} className={on ? "on" : ""}>
                    <td>
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={copied}
                        onChange={() => toggle(r.pair)}
                        aria-label={r.pair}
                        data-testid={`run-pair-${k}`}
                        data-own={r.sample ? "yes" : "no"}
                      />
                    </td>
                    <td className="mono">{r.pair}</td>
                    <td className="mono">{copied && r.sample ? `${r.sample}_1.fastq.gz, ${r.sample}_2.fastq.gz` : "2 × .fastq.gz"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
