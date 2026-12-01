/**
 * The `counts` chart step: a few real rows of the class's count table, like a spreadsheet, with the sensitive and the
 * resistant tubes in two groups of columns (teal and orange, each named in text). Data: sieve_examples.json
 * (tools/scenario-builder/build_sieve_examples.R); texts: the step's labels.
 */
import { Fragment, useEffect, useState } from "react";
import { countTableModel } from "../../countTable";
import { loadSieveExamples, type SieveExamples } from "../../scenario";
import { useStore } from "../../store";
import "./countTable.css";

/** A tube name that may wrap after its underscores (HM27_sensitive_rep1). */
function tubeName(name: string) {
  const parts = name.split("_");
  return parts.map((p, i) => (
    <Fragment key={i}>
      {p}
      {i < parts.length - 1 && (
        <>
          _<wbr />
        </>
      )}
    </Fragment>
  ));
}

export function CountTable({ labels = {} }: { labels?: Record<string, string> }) {
  const L = (k: string, n?: number) => (labels[k] ?? k).replace("{n}", n === undefined ? "" : n.toLocaleString("en"));
  const mask = useStore((s) => s.game?.allocation.lockedMask);
  const [ex, setEx] = useState<SieveExamples | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadSieveExamples()
      .then((e) => alive && setEx(e))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);
  const model = ex && mask !== null && mask !== undefined ? countTableModel(ex, mask) : null;
  if (error || (ex && mask !== null && mask !== undefined && !model)) return <div className="errorbox">{`${L("error")} ${error ?? `(split ${mask})`}`}</div>;
  if (!model) return <p>{L("loading")}</p>;
  // one entry per tube column, in the order of the counts; the first column of each group draws the line between them
  const cols = model.groups.flatMap((g) => g.samples.map((sample, j) => ({ sample, cls: `${g.condition}${j === 0 ? " first" : ""}` })));
  return (
    <div className="count-step" data-testid="chart-counts">
      <h3 id="count-table-title">{L("title")}</h3>
      <p className="ct-intro">{L("intro")}</p>
      <table className="count-table" aria-labelledby="count-table-title" data-testid="count-table">
        <colgroup span={2} />
        {model.groups.map((g) => <colgroup key={g.condition} span={g.samples.length} />)}
        <thead>
          <tr>
            <th rowSpan={2} scope="col" className="ct-line">
              {L("row")}
            </th>
            <th rowSpan={2} scope="col" className="ct-gene">
              {L("gene")}
            </th>
            {model.groups.map((g) => (
              <th key={g.condition} colSpan={g.samples.length} scope="colgroup" className={`ct-group ${g.condition}`} data-testid={`ct-group-${g.condition}`}>
                {L(g.condition, g.samples.length)}
              </th>
            ))}
          </tr>
          <tr>
            {cols.map((c) => (
              <th key={c.sample} scope="col" className={`ct-tube ${c.cls}`} data-sample={c.sample}>
                {tubeName(c.sample)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.rows.map((r, i) =>
            r.kind === "gap" ? (
              <tr key={i} className="ct-gap">
                <td className="ct-line">⋮</td>
                <td colSpan={cols.length + 1}>{L("gap", r.rows)}</td>
              </tr>
            ) : (
              <tr key={i} data-gene={r.name}>
                <td className="ct-line">{r.line}</td>
                <th scope="row" className="ct-gene">
                  <span className="ct-id">{r.id}</span>
                  <span className="ct-name">{r.name}</span>
                </th>
                {cols.map((c, k) => (
                  <td key={c.sample} className={`ct-n ${c.cls}`}>
                    {r.counts[k]}
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
      <p className="ct-note">{L("note")}</p>
    </div>
  );
}
