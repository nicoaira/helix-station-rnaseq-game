import { useCallback, useState } from "react";
import { POSITIVE_CONTROLS } from "@ttt/shared";
import type { DesignKey } from "../../scenario";
import { me, useStore } from "../../store";
import { useGenes, usePack, VolcanoPlot } from "./Charts";

const NEEDED = 3;

export function ControlsStep({ onDone }: { onDone: () => void }) {
  const game = useStore((s) => s.game);
  const design = (me(game)?.choices.design as DesignKey | undefined) ?? "cell_dex";
  const { pack } = usePack(game?.allocation.lockedMask);
  const genes = useGenes();
  const [found, setFound] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | null>(null);
  const onPick = useCallback(
    (symbol: string) => {
      setLast(symbol);
      if (POSITIVE_CONTROLS.some((c) => c.symbol === symbol)) {
        setFound((f) => {
          const n = new Set(f).add(symbol);
          if (n.size >= NEEDED) onDone();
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
        Glucocorticoids are known to switch on a set of genes in airway cells (yellow). Click at least <strong>{NEEDED}</strong> of them to
        read their fold change: how many times more expressed are they with dexamethasone? Is the biggest change also the smallest p-value?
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
              <td>{found.has(c.symbol) ? `×${(2 ** c.lfc).toFixed(1)}` : "?"}</td>
              <td>{found.has(c.symbol) && c.padj !== null ? c.padj.toExponential(1) : "?"}</td>
              <td>{found.has(c.symbol) ? "✔" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="feedback" aria-live="polite">
        {found.size >= NEEDED ? `Well spotted — ${found.size} found. These are among the most strongly induced genes; CRISPLD2 was the highlight of the original study.` : last ? `You clicked ${last}. ${found.size}/${NEEDED} known response genes found.` : "Hover to read gene names; click to check one."}
      </div>
    </div>
  );
}
