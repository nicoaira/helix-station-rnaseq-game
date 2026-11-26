import { useEffect, useMemo, useRef, useState } from "react";
import * as echarts from "echarts/core";
import { BoxplotChart, LineChart, ScatterChart } from "echarts/charts";
import { GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent, TitleComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { LabelLayout } from "echarts/features";
import { FASTQ_QUALITY, LIBRARY_FILES, QC_METRICS } from "@ttt/content";
import { ANALYSED_SAMPLES, CELL_LINES, CONTRAST, formatPadj, GENES_TO_FIND, SAMPLES } from "@ttt/shared";
import { DEFAULT_DESIGN, loadGenes, loadManifest, loadPack, type AllocationPack, type DesignKey, type EnrichmentRun, type Genes, type ScenarioManifest } from "../../scenario";
import { me, useStore } from "../../store";

echarts.use([BoxplotChart, ScatterChart, LineChart, GridComponent, TooltipComponent, LegendComponent, MarkAreaComponent, MarkLineComponent, TitleComponent, CanvasRenderer, LabelLayout]);

/** Chart colours for the parchment panels (ADR-0011): dark warm ink on a light plot area. */
const INK = "#3b2620";
const LABEL = "#5c4337";
const AXIS = { axisLine: { lineStyle: { color: "#8a5536" } }, axisLabel: { color: LABEL }, splitLine: { lineStyle: { color: "#ecdcbf" } }, nameTextStyle: { color: LABEL } };
const TOOLTIP = { backgroundColor: "#fff4dc", borderColor: INK, borderWidth: 2, textStyle: { color: "#3d2a24" } };

export function useEChart(option: echarts.EChartsCoreOption | null, onClick?: (p: { dataIndex: number; seriesIndex: number; data: unknown }) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    chart.current = echarts.init(ref.current, undefined, { renderer: "canvas" });
    const ro = new ResizeObserver(() => chart.current?.resize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      chart.current?.dispose();
      chart.current = null;
    };
  }, []);
  useEffect(() => {
    if (chart.current && option) chart.current.setOption(option, true);
  }, [option]);
  useEffect(() => {
    if (!chart.current || !onClick) return;
    const handler = (p: unknown) => onClick(p as { dataIndex: number; seriesIndex: number; data: unknown });
    chart.current.on("click", handler);
    return () => {
      chart.current?.off("click", handler);
    };
  }, [onClick]);
  return ref;
}

export function ChartStep({ chart, labels }: { chart: "fastqc" | "pca" | "pca8" | "volcano" | "multiqc" | "enrichment"; labels?: Record<string, string> }) {
  if (chart === "fastqc") return <FastqcChart />;
  if (chart === "multiqc") return <MultiqcTable labels={labels} />;
  if (chart === "pca") return <PcaChart />;
  if (chart === "pca8") return <PcaChart eight />;
  if (chart === "enrichment") return <EnrichmentChart />;
  return <VolcanoChart />;
}

// ---------------------------------------------------------------- FastQC

function FastqcChart() {
  const keys = Object.keys(FASTQ_QUALITY.files).sort();
  const [key, setKey] = useState(keys[0]!);
  const f = FASTQ_QUALITY.files[key]!;
  const option = useMemo(
    () => ({
      backgroundColor: "transparent",
      tooltip: { ...TOOLTIP, trigger: "item" },
      grid: { left: 50, right: 20, top: 30, bottom: 45 },
      xAxis: { ...AXIS, type: "category", name: "Position in read (bp)", nameLocation: "middle", nameGap: 28, data: f.per_base_quality.map((_, i) => i + 1) },
      yAxis: { ...AXIS, type: "value", name: "Phred quality (Q)", min: 0, max: 42 },
      series: [
        {
          type: "boxplot",
          data: f.per_base_quality.map((q) => [q.p10, q.q1, q.median, q.q3, q.p90]),
          itemStyle: { color: "#f2c14e", borderColor: INK },
          markArea: {
            silent: true,
            data: [
              [{ yAxis: 28, itemStyle: { color: "rgba(63,154,79,0.14)" } }, { yAxis: 42 }],
              [{ yAxis: 20, itemStyle: { color: "rgba(217,138,28,0.16)" } }, { yAxis: 28 }],
              [{ yAxis: 0, itemStyle: { color: "rgba(212,72,60,0.14)" } }, { yAxis: 20 }],
            ],
          },
        },
      ],
    }),
    [f],
  );
  const ref = useEChart(option);
  return (
    <div data-testid="chart-fastqc">
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h3 style={{ margin: 0 }}>Per base sequence quality</h3>
        <span className="badge real">real reads</span>
        <select value={key} onChange={(e) => setKey(e.target.value)} aria-label="FASTQ file">
          {keys.map((k) => (
            <option key={k} value={k}>
              {k}.fastq.gz
            </option>
          ))}
        </select>
      </div>
      <div className="chart" ref={ref} />
      <p style={{ color: "var(--muted)", fontSize: 13, margin: 0 }}>
        Boxes: 25–75% of reads at each position; whiskers: 10–90%. Computed from the first {f.reads_sampled.toLocaleString("en")} real reads of this file (ENA).
        The first reads in a file can all come from one small area (tile) of the flow cell, so they may not represent the whole run. Mean GC: {f.mean_gc_percent}%.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- MultiQC

/** MultiQC general statistics columns shown in the QC table (keys as MultiQC writes them; labels from the content). */
const MULTIQC_COLUMNS: Array<{ key: string; label: string; digits: number }> = [
  { key: "fastqc_raw-percent_gc", label: "gc", digits: 1 },
  { key: "picard_mark_duplicates-PERCENT_DUPLICATION", label: "dup", digits: 1 },
  { key: "star-uniquely_mapped_percent", label: "mapped", digits: 1 },
  // where the reads fall along the transcripts: what settles the case of the tube flagged at the QC Observatory (ADR-0015)
  { key: "qualimap_rnaseq-5_3_bias", label: "bias", digits: 2 },
];

function MultiqcTable({ labels = {} }: { labels?: Record<string, string> }) {
  const L = (k: string) => labels[k] ?? k;
  const game = useStore((s) => s.game);
  const alloc = game?.allocation.locked;
  return (
    <div data-testid="chart-multiqc">
      <h3 style={{ marginTop: 0 }}>MultiQC — General Statistics</h3>
      <table className="data">
        <thead>
          <tr>
            <th>{L("sample")}</th>
            <th>{L("kit")}</th>
            <th>{L("pairs")}</th>
            {MULTIQC_COLUMNS.map((c) => (
              <th key={c.key}>{L(c.label)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SAMPLES.map((s) => {
            const kit = alloc?.[s.tube] ?? "A";
            const key = `${s.name}.kit${kit}`;
            const row = QC_METRICS?.libraries[key] ?? {};
            const pairs = LIBRARY_FILES?.libraries[key]?.read_pairs;
            return (
              <tr key={s.tube} data-sample={s.name}>
                <td className="mono">{s.name}</td>
                <td style={{ color: kit === "A" ? "var(--kit-a)" : "var(--kit-b)", fontWeight: 700 }}>{kit}</td>
                <td>{pairs ? pairs.toLocaleString("en") : "—"}</td>
                {MULTIQC_COLUMNS.map((c) => {
                  const v = row[c.key];
                  return <td key={c.key}>{typeof v === "number" ? v.toFixed(c.digits) : "—"}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p style={{ color: "var(--muted)", fontSize: 13 }} data-testid="multiqc-note">
        {L("note")}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- PCA

export function usePack(mask: number | null | undefined) {
  const [pack, setPack] = useState<AllocationPack | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (mask === null || mask === undefined) return;
    let alive = true;
    loadPack(mask).then((p) => alive && setPack(p)).catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [mask]);
  return { pack, error };
}

export function useManifest() {
  const [manifest, setManifest] = useState<ScenarioManifest | null>(null);
  useEffect(() => {
    let alive = true;
    void loadManifest().then((m) => alive && setManifest(m)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return manifest;
}

export function useGenes() {
  const [genes, setGenes] = useState<Genes | null>(null);
  useEffect(() => {
    let alive = true;
    void loadGenes().then((g) => alive && setGenes(g));
    return () => {
      alive = false;
    };
  }, []);
  return genes;
}

type ColourBy = "none" | "kit" | "condition" | "line";
const LINE_COLORS = ["#e0a526", "#3f9a4f", "#d4483c", "#2f7fc1"];
const lineColor = (line: string): string => LINE_COLORS[(CELL_LINES as readonly string[]).indexOf(line)] ?? "#a8988a";
const isTarget = (s: { condition: string }): boolean => s.condition === CONTRAST.target;

export function PcaPlot({ pack, small = false, colourBy = "kit", eight = false }: { pack: AllocationPack; small?: boolean; colourBy?: ColourBy; eight?: boolean }) {
  const option = useMemo(() => {
    // the seven samples of the analysis, in tube order; or all eight tubes, each with its tube number (ADR-0015)
    const pca = eight ? pack.pca8 : pack.pca;
    const batch = eight ? pack.pca8?.batch : pack.batch;
    if (!pca || !batch) return null;
    const points = (eight ? SAMPLES : ANALYSED_SAMPLES).map((s, k) => {
      const kit = batch[k]!;
      const color = colourBy === "none" ? "#a8988a" : colourBy === "kit" ? (kit === "A" ? "#2f7fc1" : "#8a5cd6") : colourBy === "condition" ? (isTarget(s) ? "#ff9f5a" : "#4fd1a5") : lineColor(s.line);
      return {
        value: [pca.pc1[k], pca.pc2[k]],
        name: `${eight ? `tube ${s.tube} · ` : ""}${s.line} · ${s.condition} · kit ${kit}`,
        symbol: isTarget(s) ? "diamond" : "circle",
        itemStyle: { color, borderColor: INK, borderWidth: 1.5 },
      };
    });
    return {
      backgroundColor: "transparent",
      tooltip: { ...TOOLTIP, formatter: (p: { name: string }) => p.name },
      // room at the right for the label of a point that stands far out (tube 6 among the eight)
      grid: { left: 55, right: eight ? 70 : 20, top: 20, bottom: 45 },
      xAxis: { ...AXIS, type: "value", name: `PC1 (${pca.pct[0]}% of variance)`, nameLocation: "middle", nameGap: 28, scale: true },
      yAxis: { ...AXIS, type: "value", name: `PC2 (${pca.pct[1]}%)`, nameLocation: "middle", nameGap: 36, scale: true },
      series: [
        {
          type: "scatter",
          symbolSize: small ? 14 : 20,
          data: points,
          label: { show: !small, formatter: (p: { name: string }) => p.name.split(" · ")[0], position: "right", color: LABEL, fontSize: 11 },
          // two cultures of one group can sit almost on top of each other: keep their labels apart
          labelLayout: { hideOverlap: true },
        },
      ],
    };
  }, [pack, small, colourBy, eight]);
  const ref = useEChart(option);
  return <div className={`chart ${small ? "small" : ""}`} ref={ref} />;
}

function PcaChart({ eight = false }: { eight?: boolean }) {
  const game = useStore((s) => s.game);
  const { pack, error } = usePack(game?.allocation.lockedMask);
  const [colourBy, setColourBy] = useState<ColourBy>("none");
  if (error) return <div className="errorbox">Could not load scenario data: {error}</div>;
  if (!pack) return <p>Loading the class data…</p>;
  return (
    <div data-testid={eight ? "chart-pca8" : "chart-pca"}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h3 style={{ margin: 0 }}>{eight ? "DESeq2 QC — PCA of the eight samples" : "DESeq2 QC — PCA of the seven samples"}</h3>
        <span className="badge real">real DESeq2</span>
        <label style={{ fontSize: 14 }}>
          Colour by{" "}
          <select value={colourBy} onChange={(e) => setColourBy(e.target.value as ColourBy)}>
            <option value="none">nothing (all the same)</option>
            <option value="kit">kit (who prepared the tube)</option>
            <option value="condition">condition</option>
            <option value="line">cell line</option>
          </select>
        </label>
      </div>
      <PcaPlot pack={pack} colourBy={colourBy} eight={eight} />
      <p style={{ color: "var(--muted)", fontSize: 13, margin: 0 }}>
        ● {CONTRAST.reference} · ◆ {CONTRAST.target}. Use “Colour by” to test which factor separates the samples. Variance-stabilised counts of the 500 most variable genes — one of
        the two PCA views made by the pipeline's DESeq2 QC step (its MultiQC PCA uses all genes).{" "}
        {eight ? "All eight tubes, each with its number." : "Tube 6 is left out."}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- Volcano

export function VolcanoPlot({ pack, design, genes, highlight, onPick }: { pack: AllocationPack; design: DesignKey; genes: Genes; highlight?: Set<string>; onPick?: (symbol: string) => void }) {
  const res = pack.designs[design];
  const controls = useMemo(() => new Set<string>(GENES_TO_FIND.map((c) => c.symbol)), []);
  const option = useMemo(() => {
    if (!res?.volcano) return null;
    const { i, lfc, nlp } = res.volcano;
    const up: unknown[] = [];
    const down: unknown[] = [];
    const ns: unknown[] = [];
    const ctrl: unknown[] = [];
    i.forEach((gi, k) => {
      const sym = genes.symbols[gi] ?? genes.ids[gi]!;
      const point = { value: [lfc[k], nlp[k]], name: sym };
      if (controls.has(sym)) ctrl.push({ ...point, label: { show: true, formatter: sym, color: INK, fontWeight: 700, position: "top", backgroundColor: "rgba(255,244,220,.85)", padding: [1, 3] }, itemStyle: { color: highlight?.has(sym) ? "#3f9a4f" : "#f2c14e", borderColor: INK, borderWidth: 1.5 } });
      else if ((nlp[k] ?? 0) > 1.301 && (lfc[k] ?? 0) > 0) up.push(point);
      else if ((nlp[k] ?? 0) > 1.301 && (lfc[k] ?? 0) < 0) down.push(point);
      else ns.push(point);
    });
    const fmt = (p: { name: string; value: number[] }) => `<b>${p.name}</b><br/>log2 fold change: ${p.value[0]}<br/>padj: ${(10 ** -(p.value[1] ?? 0)).toExponential(2)}`;
    return {
      backgroundColor: "transparent",
      animation: false,
      tooltip: { ...TOOLTIP, formatter: fmt },
      legend: { textStyle: { color: LABEL }, top: 0 },
      grid: { left: 55, right: 20, top: 34, bottom: 45 },
      xAxis: { ...AXIS, type: "value", name: `log2 fold change (${CONTRAST.target} vs ${CONTRAST.reference})`, nameLocation: "middle", nameGap: 28 },
      yAxis: { ...AXIS, type: "value", name: "−log10(padj)", nameLocation: "middle", nameGap: 36 },
      // Finish painting before the player can switch pages and dispose the canvas.
      series: [
        { name: "not significant", type: "scatter", progressive: 0, symbolSize: 3, data: ns, itemStyle: { color: "#bfae98" } },
        { name: "up (padj < 0.05)", type: "scatter", progressive: 0, symbolSize: 4, data: up, itemStyle: { color: "#d4483c" } },
        { name: "down (padj < 0.05)", type: "scatter", progressive: 0, symbolSize: 4, data: down, itemStyle: { color: "#2f7fc1" } },
        { name: "genes to find", type: "scatter", symbolSize: 11, data: ctrl, z: 10, itemStyle: { color: "#f2c14e", borderColor: INK }, labelLayout: { moveOverlap: "shiftY" }, markLine: { silent: true, symbol: "none", lineStyle: { color: "#8a5536", type: "dashed" }, label: { formatter: "padj = 0.05", color: LABEL }, data: [{ yAxis: 1.301 }] } },
      ],
    };
  }, [res, genes, controls, highlight]);
  const ref = useEChart(option, onPick ? (p) => onPick((p.data as { name: string }).name) : undefined);
  if (!res?.volcano) return <div className="errorbox">{res?.message ?? "No results for this design."}</div>;
  return <div className="chart" ref={ref} data-testid="chart-volcano" />;
}

function VolcanoChart() {
  const game = useStore((s) => s.game);
  const design = (me(game)?.choices.design as DesignKey | undefined) ?? DEFAULT_DESIGN;
  const { pack, error } = usePack(game?.allocation.lockedMask);
  const genes = useGenes();
  if (error) return <div className="errorbox">Could not load scenario data: {error}</div>;
  if (!pack || !genes) return <p>Loading results…</p>;
  const res = pack.designs[design];
  return (
    <div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <h3 style={{ margin: 0 }}>Volcano plot</h3>
        <span className="badge real">real DESeq2</span>
        <span className="formula">{res.formula}</span>
        {res.summary && <span className="badge">{res.summary.n_sig.toLocaleString("en")} genes with padj &lt; 0.05</span>}
      </div>
      <VolcanoPlot pack={pack} design={design} genes={genes} />
    </div>
  );
}

// ---------------------------------------------------------- enrichment

/** Bars of fold enrichment for the most enriched GO terms of one gene list (real clusterProfiler output). */
export function EnrichmentBars({ run, direction }: { run: EnrichmentRun; direction: "up" | "down" }) {
  const max = Math.max(1, ...run.top.map((x) => x.fold));
  const colour = direction === "up" ? "var(--kit-b, #7a4cc4)" : "var(--kit-a, #2a6fb3)";
  if (run.failed || run.top.length === 0) return <p style={{ color: "var(--muted)" }}>No GO term passed the thresholds for the {direction}-regulated genes.</p>;
  return (
    <div className="enrich" data-testid={`enrich-${direction}`}>
      <div className="enrich-head">
        <strong>{direction === "up" ? `Higher in ${CONTRAST.target} cells` : `Lower in ${CONTRAST.target} cells`}</strong>
        <span className="badge">
          {run.n_genes?.toLocaleString("en")} genes · {run.n} GO terms at adjusted p &lt; 0.05
        </span>
      </div>
      <table className="enrich-table">
        <thead>
          <tr>
            <th scope="col">GO term (biological process)</th>
            <th scope="col">Times more than expected</th>
            <th scope="col">Genes</th>
            <th scope="col">Adjusted p</th>
          </tr>
        </thead>
        <tbody>
          {run.top.map((x) => (
            <tr key={x.term}>
              <th scope="row">{x.term}</th>
              <td>
                <span className="enrich-bar" style={{ width: `${(100 * x.fold) / max}%`, background: colour }} aria-hidden />
                <span className="enrich-fold">×{x.fold.toFixed(1)}</span>
              </td>
              <td>{x.count}</td>
              <td>{formatPadj(x.padj, 3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EnrichmentChart() {
  const game = useStore((s) => s.game);
  const design = (me(game)?.choices.design as DesignKey | undefined) ?? DEFAULT_DESIGN;
  const { pack, error } = usePack(game?.allocation.lockedMask);
  const manifest = useManifest();
  if (error) return <div className="errorbox">Could not load scenario data: {error}</div>;
  if (!pack) return <p>Loading results…</p>;
  const c = pack.designs[design]?.console;
  if (!c) return <div className="errorbox">No enrichment was recorded for this design.</div>;
  return (
    <div data-testid="chart-enrichment">
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h3 style={{ margin: 0 }}>Over-representation of GO terms</h3>
        <span className="badge real">real clusterProfiler</span>
        <span className="formula">{pack.designs[design].formula}</span>
      </div>
      <p style={{ color: "var(--muted)", marginTop: 6 }}>
        Up and down genes are tested separately, against the {c.enrich.up.n_tested?.toLocaleString("en")} genes DESeq2 tested. Shown: terms with at least 10 of
        your genes, most enriched first. Several terms often share the same genes: read them as one signal, and as a hypothesis to test, not a result.
      </p>
      <div className="grid2">
        <EnrichmentBars run={c.enrich.up} direction="up" />
        <EnrichmentBars run={c.enrich.down} direction="down" />
      </div>
      <p className="file-note">
        Gene Ontology from org.Hs.eg.db {manifest?.versions["org.Hs.eg.db"] ?? ""} (GO dated {manifest?.versions.GO_source_date ?? "?"}), clusterProfiler{" "}
        {manifest?.versions.clusterProfiler ?? ""}.
      </p>
    </div>
  );
}
