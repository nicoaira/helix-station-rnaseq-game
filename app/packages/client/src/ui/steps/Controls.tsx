import { useCallback, useState } from "react";
import { CONTRAST, GENES_TO_FIND, formatPadj } from "@ttt/shared";
import { DEFAULT_DESIGN, type DesignKey } from "../../scenario";
import { me, useStore } from "../../store";
import { useGenes, usePack, VolcanoPlot } from "./Charts";

/** Marked genes to click before going on, EGFR among them (the gene the ending turns on). */
const NEEDED = 3;
const MUST = "EGFR";

export function ControlsStep({ onDone }: { onDone: () => void }) {
  const game = useStore((s) => s.game);
  const design = (me(game)?.choices.design as DesignKey | undefined) ?? DEFAULT_DESIGN;
  const { pack } = usePack(game?.allocation.lockedMask);
  const genes = useGenes();
  const [found, setFound] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | null>(null);
  const onPick = useCallback(
    (symbol: string) => {
      setLast(symbol);
      if (GENES_TO_FIND.some((c) => c.symbol === symbol)) {
        setFound((f) => {
          const n = new Set(f).add(symbol);
          if (n.size >= NEEDED && n.has(MUST)) onDone();
          return n;
        });
      }
    },
    [onDone],
  );
  if (!pack || !genes) return <p>Loading…</p>;
  const res = pack.designs[design];
  return (
    <div data-testid="controls">
      <p style={{ marginTop: 0 }}>
        {GENES_TO_FIND.length} genes are marked on the plot (yellow rings). Click <strong>{MUST}</strong> and at least {NEEDED - 1} more to read their fold change: how many
        times more, or less, expressed are they in the {CONTRAST.target} cells? Is the biggest change also the smallest p-value?
      </p>
      <VolcanoPlot pack={pack} design={design} genes={genes} highlight={found} onPick={onPick} />
      <table className="data">
        <thead>
          <tr>
            <th>Gene</th>
            <th>log2 fold change</th>
            <th>fold change</th>
            <th>padj</th>
            <th>found</th>
          </tr>
        </thead>
        <tbody>
          {res.summary?.controls.map((c) => (
            <tr key={c.symbol}>
              <td className="mono">{c.symbol}</td>
              <td>{found.has(c.symbol) ? c.lfc : "?"}</td>
              <td>{found.has(c.symbol) ? (c.lfc >= 0 ? `×${(2 ** c.lfc).toFixed(1)}` : `÷${(2 ** -c.lfc).toFixed(1)}`) : "?"}</td>
              <td>{found.has(c.symbol) && c.padj !== null ? formatPadj(c.padj) : "?"}</td>
              <td>{found.has(c.symbol) ? <span className="mk-ok" role="img" aria-label="found" /> : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="feedback" aria-live="polite">
        {found.size >= NEEDED && found.has(MUST) ? `Well spotted — ${found.size} found.` : last ? `You clicked ${last}. ${found.size}/${NEEDED} marked genes found${found.has(MUST) ? "" : `; ${MUST} not yet`}.` : "Hover to read gene names; click to check one."}
      </div>
    </div>
  );
}
