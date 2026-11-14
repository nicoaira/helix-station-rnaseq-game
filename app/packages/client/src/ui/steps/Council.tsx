import { allocationFromMask, classifyAllocation, counterfactualMask, type DesignClass } from "@ttt/shared";
import { DEFAULT_DESIGN, DESIGNS, type AllocationPack, type DesignKey } from "../../scenario";
import { me, useStore } from "../../store";
import { PcaPlot, useManifest, usePack } from "./Charts";

const EXPLAIN: Record<DesignClass, string> = {
  confounded: "Every resistant tube went to one kit. Kit and condition carry the same information — no statistics can separate them.",
  blocked: "Each cell line's sensitive and resistant tubes used the same kit. Kit differences are absorbed by the cell-line term (blocking).",
  crossed: "Each kit processed both conditions from different cell lines. Batch is estimable — and must be in the design formula.",
  partial: "The kits are unevenly spread over the conditions. Batch is partly tangled with condition; adding it to the design helps.",
};

function bestOk(pack: AllocationPack, preferred?: DesignKey): DesignKey {
  if (preferred && pack.designs[preferred]?.status === "ok") return preferred;
  for (const k of ["line_batch_condition", "line_condition", "batch_condition", "condition"] as const) if (pack.designs[k]?.status === "ok") return k;
  return "condition";
}

function Side({ title, pack, design }: { title: string; pack: AllocationPack; design: DesignKey }) {
  const cls = classifyAllocation(allocationFromMask(pack.mask));
  const res = pack.designs[design];
  const formula = DESIGNS.find((d) => d.key === design)?.formula;
  return (
    <div className="stat" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>{title}</strong>
        <span className="badge" style={{ color: cls === "confounded" ? "var(--bad)" : "var(--good)", borderColor: "currentColor" }}>
          {cls}
        </span>
      </div>
      <div style={{ fontSize: 14 }}>{EXPLAIN[cls]}</div>
      <PcaPlot pack={pack} small />
      {res?.summary && (
        <table className="data">
          <tbody>
            <tr>
              <th>Design</th>
              <td className="formula">{formula}</td>
            </tr>
            <tr>
              <th>Genes called (padj &lt; 0.05)</th>
              <td>{res.summary.n_sig.toLocaleString("en")}</td>
            </tr>
            <tr>
              <th>Of which probably false*</th>
              <td style={{ color: res.summary.false_pos_null > 100 ? "var(--bad)" : undefined }}>{res.summary.false_pos_null.toLocaleString("en")}</td>
            </tr>
            <tr>
              <th>Real difference recovered*</th>
              <td>{res.summary.recall_pct}%</td>
            </tr>
          </tbody>
        </table>
      )}
    </div>
  );
}

export function CouncilStep() {
  const game = useStore((s) => s.game);
  const mask = game?.allocation.lockedMask ?? null;
  const preferred = me(game)?.choices.design as DesignKey | undefined;
  const { pack: ours } = usePack(mask);
  const { pack: other } = usePack(mask === null ? null : counterfactualMask(mask));
  const manifest = useManifest();
  if (!ours || !other) return <p>The hologram flickers into view…</p>;
  const oursClass = classifyAllocation(allocationFromMask(ours.mask));
  return (
    <div data-testid="council">
      <p style={{ marginTop: 0 }}>
        Same cells, same biology, two designs. {oursClass === "confounded" ? "Your class made the Haste Lab's choice." : "Here is what the Haste Lab's choice would have done to the same samples."}
      </p>
      <div className="grid2">
        <Side title="Your class's design" pack={ours} design={bestOk(ours, preferred)} />
        <Side title={oursClass === "confounded" ? "A blocked design (for comparison)" : "The Haste Lab's design"} pack={other} design={bestOk(other)} />
      </div>
      <p style={{ color: "var(--muted)", fontSize: 13 }}>
        * Compared with the reference analysis, every tube with its Kit A library, so no batch (DESeq2, {DESIGNS.find((d) => d.key === DEFAULT_DESIGN)?.formula}
        {manifest ? `: ${manifest.truth_n_sig.toLocaleString("en")} genes` : ""}). "Probably false" =
        genes with no evidence of change in that reference analysis (padj &gt; 0.5 or not tested) — no evidence of change is not proof of no change.
      </p>
    </div>
  );
}
