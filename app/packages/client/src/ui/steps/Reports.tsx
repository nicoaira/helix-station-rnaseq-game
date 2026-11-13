/**
 * Real FastQC reports: those nf-core/rnaseq 3.27.0 made of the whole raw files
 * of the simulated libraries, and those of the trainee's own run on the
 * practice reads (tools/qc-reports/build_qc_assets.py,
 * tools/manual-capture/capture_manual.py). Shown in a sandboxed frame, with
 * the module verdicts as text and a download link so students can open the
 * same file on their own computer.
 */
import { useState } from "react";
import { ADAPTER_READS, FASTQC_SUMMARY, MANUAL_RUNS } from "@ttt/content";
import { SAMPLES } from "@ttt/shared";

const MARK = { PASS: "✔", WARN: "!", FAIL: "✖" } as const;

const stemOf = (file: string): string => file.replace(/_fastqc\.html$/, "");
/** Reports of the manual FastQC run (qc/…) live beside those of the pipeline run (results/fastqc/raw/…). */
const isManual = (file: string): boolean => !!MANUAL_RUNS?.fastqc[stemOf(file)];

export function reportUrl(file: string): string {
  return `data/fastqc/${isManual(file) ? "manual" : "raw"}/${file}`;
}

/** Report files that exist in this build, keyed by file name. */
export function knownReport(name: string): boolean {
  return !!FASTQC_SUMMARY?.reports[stemOf(name)] || isManual(name);
}

export function FastqcReport({ file }: { file: string }) {
  const stem = stemOf(file);
  const manual = isManual(file);
  const summary = manual ? MANUAL_RUNS!.fastqc[stem] : FASTQC_SUMMARY?.reports[stem];
  const sample = SAMPLES.find((s) => stem.startsWith(`${s.name}_raw_`));
  const mate = stem.endsWith("_2") ? 2 : 1;
  const ar = sample ? ADAPTER_READS?.files[`${sample.name}_${mate}`] : undefined;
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
        {ar ? ` (${ar.run_read_pairs.toLocaleString("en")} reads)` : ""}, named as the pipeline names it:{" "}
        <span className="mono">results/fastqc/raw/{file}</span>. The reads are simulated (ADR-0009). The Kit A/B differences
        elsewhere in the game are added to the counts later; these reports do not contain them.
      </div>
      )}
      <div className="report-body">
        <ul className="report-modules" aria-label="FastQC module verdicts">
          {summary.modules.map((m) => (
            <li key={m.module} className={m.status.toLowerCase()}>
              <span className="mk" aria-hidden>
                {MARK[m.status]}
              </span>
              {m.module} <span className="st">{m.status}</span>
            </li>
          ))}
        </ul>
        <iframe className="report-frame" src={reportUrl(file)} title={`FastQC report ${file}`} sandbox="" loading="lazy" data-testid="report-frame" />
      </div>
      <div className="report-actions">
        <a className="btn" href={reportUrl(file)} download={file} data-testid="report-download">
          ⬇ Download this report
        </a>
        <a className="btn" href={reportUrl(file)} target="_blank" rel="noopener noreferrer">
          ↗ Open full screen
        </a>
      </div>
    </div>
  );
}

export function FastqcReportsStep() {
  const files = SAMPLES.flatMap((s) => [1, 2].map((m) => `${s.name}_raw_${m}_fastqc.html`)).filter(knownReport);
  const [file, setFile] = useState(files[0] ?? "");
  if (!files.length) return <div className="feedback bad">No FastQC reports in this build yet.</div>;
  return (
    <div data-testid="fastqc-reports">
      <h3 style={{ margin: "0 0 8px" }}>📄 Real FastQC reports</h3>
      <label style={{ fontSize: 14 }}>
        Report:{" "}
        <select value={file} onChange={(e) => setFile(e.target.value)} data-testid="report-select" className="report-select">
          {files.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </label>
      <FastqcReport file={file} />
    </div>
  );
}
