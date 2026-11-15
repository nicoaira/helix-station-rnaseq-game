/**
 * Real FastQC reports: those nf-core/rnaseq 3.27.0 made of the whole raw files
 * of the simulated libraries, and those of the trainee's own run on the
 * practice reads (tools/qc-reports/build_qc_assets.py,
 * tools/manual-capture/capture_manual.py). Shown in a sandboxed frame, with
 * the module verdicts as text and a download link so students can open the
 * same file on their own computer.
 */
import { useEffect, useRef, useState } from "react";
import { ADAPTER_READS, FASTQC_SUMMARY, MANUAL_RUNS } from "@ttt/content";
import { SAMPLES, type Kit, type Sample } from "@ttt/shared";
import { kitOf, libraryKey } from "../../libraries";

/** FastQC's own verdict marks (tick, "!", cross), drawn as small pixel icons. */
const Mark = ({ st }: { st: "PASS" | "WARN" | "FAIL" }) => <span className={`smk smk-${st.toLowerCase()}`} aria-hidden />;

const stemOf = (file: string): string => file.replace(/_fastqc\.html$/, "");
/** Reports of the manual FastQC run (qc/…) live beside those of the pipeline run (results/fastqc/raw/…). */
const isManual = (file: string): boolean => !!MANUAL_RUNS?.fastqc[stemOf(file)];

/** The sample a pipeline report belongs to, and the kit of this class's library of it (ADR-0010). */
function pipelineReport(stem: string): { sample: Sample; kit: Kit } | null {
  const sample = SAMPLES.find((s) => stem.startsWith(`${s.name}_raw_`));
  return sample ? { sample, kit: kitOf(sample) } : null;
}

export function reportUrl(file: string): string {
  if (isManual(file)) return `data/fastqc/manual/${file}`;
  const r = pipelineReport(stemOf(file));
  return `data/fastqc/raw/kit${r?.kit ?? "A"}/${file}`;
}

/** Report files that exist in this build, keyed by file name. */
export function knownReport(name: string): boolean {
  const r = pipelineReport(stemOf(name));
  return (!!r && !!FASTQC_SUMMARY?.reports[`kit${r.kit}/${stemOf(name)}`]) || isManual(name);
}

export function FastqcReport({ file }: { file: string }) {
  const stem = stemOf(file);
  const manual = isManual(file);
  const r = pipelineReport(stem);
  const sample = r?.sample;
  const summary = manual ? MANUAL_RUNS!.fastqc[stem] : r ? FASTQC_SUMMARY?.reports[`kit${r.kit}/${stem}`] : undefined;
  const mate = stem.endsWith("_2") ? 2 : 1;
  const ar = r ? ADAPTER_READS?.files[`${libraryKey(r.sample)}_${mate}`] : undefined;
  if (!summary) return <div className="feedback bad">This report is not part of this build yet (run tools/qc-reports/build_qc_assets.py).</div>;
  return (
    <div className="report">
      {manual ? (
        <div className="report-note">
          Real <strong>{MANUAL_RUNS!.versions.fastqc}</strong> report: the one your command made, recorded from a real run on{" "}
          <span className="mono">{/_val_\d$/.test(stem) ? `trimmed/${stem}.fq.gz` : `raw_reads/${stem}.fastq.gz`}</span> (from the first{" "}
          {MANUAL_RUNS!.read_pairs.toLocaleString("en")} read pairs of the sample).
        </div>
      ) : (
      <div className="report-note">
        Real <strong>{FASTQC_SUMMARY!.fastqc}</strong> report that nf-core/rnaseq 3.27.0 made of the whole file{" "}
        <span className="mono">{sample ? `fastq/${sample.name}_${mate}.fastq.gz` : stem}</span>
        {ar ? ` (${ar.run_read_pairs.toLocaleString("en")} reads)` : ""}
        {r ? `, the library made with Kit ${r.kit}` : ""}, named as the pipeline names it: <span className="mono">results/fastqc/raw/{file}</span>. The
        reads are simulated (ADR-0009); the two kits made libraries that differ, and these reports show it.
      </div>
      )}
      <div className="report-body">
        <ul className="report-modules" aria-label="FastQC module verdicts">
          {summary.modules.map((m) => (
            <li key={m.module} className={m.status.toLowerCase()}>
              <span className="mk" aria-hidden>
                <Mark st={m.status} />
              </span>
              {m.module} <span className="st">{m.status}</span>
            </li>
          ))}
        </ul>
        <iframe className="report-frame" src={reportUrl(file)} title={`FastQC report ${file}`} sandbox="" loading="lazy" data-testid="report-frame" />
      </div>
      <div className="report-actions">
        <a className="btn" href={reportUrl(file)} download={file} data-testid="report-download">
          Download this report
        </a>
        <a className="btn" href={reportUrl(file)} target="_blank" rel="noopener noreferrer">
          Open full screen
        </a>
      </div>
    </div>
  );
}

/**
 * The class's 16 whole-file reports at a glance: one row per file, one column per module that flags a file (as
 * MultiQC's "FastQC: Status Checks" does), the read count; a row opens its report below.
 */
export function FastqcReportsStep({ labels = {} }: { labels?: Record<string, string> }) {
  const L = (k: string) => labels[k] ?? k;
  const rows = SAMPLES.flatMap((s) =>
    [1, 2].map((mate) => {
      const file = `${s.name}_raw_${mate}_fastqc.html`;
      const kit = kitOf(s);
      const summary = FASTQC_SUMMARY?.reports[`kit${kit}/${stemOf(file)}`];
      return { s, mate, kit, file, summary };
    }),
  ).filter((r) => r.summary);
  const [file, setFile] = useState(rows[0]?.file ?? "");
  const gridRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  // the selected row stays in view inside the grid, whichever way it was chosen
  useEffect(() => {
    const row = gridRef.current?.querySelector<HTMLTableRowElement>("tr.sel");
    if (row && gridRef.current) {
      const g = gridRef.current;
      if (row.offsetTop < g.scrollTop + 28 || row.offsetTop + row.offsetHeight > g.scrollTop + g.clientHeight) g.scrollTop = row.offsetTop - 28;
    }
  }, [file]);
  const open = (f: string) => {
    setFile(f);
    setTimeout(() => reportRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 0);
  };
  if (!rows.length) return <div className="feedback bad">No FastQC reports in this build yet.</div>;
  const status = (r: (typeof rows)[number], module: string) => r.summary!.modules.find((m) => m.module === module)?.status ?? "PASS";
  // the modules that flag at least one of these files, in FastQC's order; the others pass everywhere
  const allModules = rows[0]!.summary!.modules.map((m) => m.module);
  const flagged = allModules.filter((m) => rows.some((r) => status(r, m) !== "PASS"));
  const quiet = allModules.length - flagged.length;
  const optionLabel = (r: (typeof rows)[number]) => `${L("tube")} ${r.s.tube} · ${r.s.name} · ${L("read")} ${r.mate} · Kit ${r.kit}`;
  return (
    <div data-testid="fastqc-reports">
      <h3 style={{ margin: "0 0 8px" }}>{L("title")}</h3>
      <div className="status-grid-wrap" ref={gridRef}>
        <table className="data status-grid" data-testid="fastqc-grid">
          <thead>
            <tr>
              <th>{L("tube")}</th>
              <th>{L("file")}</th>
              <th>Kit</th>
              <th>{L("pairs")}</th>
              {flagged.map((m) => (
                <th key={m}>{m}</th>
              ))}
              <th>{`${L("others")} (${quiet})`}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.file}
                className={r.file === file ? "sel" : undefined}
                onClick={() => open(r.file)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    open(r.file);
                  }
                }}
                tabIndex={0}
                aria-label={optionLabel(r)}
                data-testid={`grid-${r.s.tube}-${r.mate}`}
              >
                <td>{r.s.tube}</td>
                <td className="mono">{`${r.s.name}_${r.mate}`}</td>
                <td style={{ color: r.kit === "A" ? "var(--kit-a)" : "var(--kit-b)", fontWeight: 700 }}>{r.kit}</td>
                <td>{Number(r.summary!.basic["Total Sequences"] ?? 0).toLocaleString("en")}</td>
                {flagged.map((m) => {
                  const st = status(r, m);
                  return (
                    <td key={m} className={`st-${st.toLowerCase()}`}>
                      <Mark st={st} /> {st}
                    </td>
                  );
                })}
                <td className="st-pass">
                  <Mark st="PASS" /> PASS
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 13, color: "var(--muted)", margin: "6px 0" }}>{L("hint")}</p>
      <label style={{ fontSize: 14 }}>
        {L("report")}:{" "}
        <select value={file} onChange={(e) => setFile(e.target.value)} data-testid="report-select" className="report-select">
          {rows.map((r) => (
            <option key={r.file} value={r.file}>
              {optionLabel(r)}
            </option>
          ))}
        </select>
      </label>
      <div ref={reportRef}>
        <FastqcReport file={file} />
      </div>
    </div>
  );
}
