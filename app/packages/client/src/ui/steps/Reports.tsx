/**
 * Real FastQC reports (FastQC 0.12.1 on the first reads of each airway FASTQ
 * file; tools/qc-reports/build_qc_assets.py). Shown in a sandboxed frame, with
 * the module verdicts as text and a download link so students can open the
 * same file on their own computer.
 */
import { useState } from "react";
import { ADAPTER_READS, FASTQC_SUMMARY, MANUAL_RUNS } from "@ttt/content";
// airway names until the reports are rebuilt from the new reads (see samples-airway.ts)
import { AIRWAY_SAMPLES as SAMPLES } from "@ttt/shared";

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
  const ar = sample ? ADAPTER_READS?.files[`${sample.run}_${mate}`] : undefined;
  if (!summary) return <div className="feedback bad">This report is not part of this build yet (run tools/qc-reports/build_qc_assets.py).</div>;
  return (
    <div className="report">
      {manual ? (
        <div className="report-note">
          Real <strong>{MANUAL_RUNS!.versions.fastqc}</strong> report: the one your command made, recorded from a real run on{" "}
          <span className="mono">practice/{stem}.fastq.gz</span> (the first {MANUAL_RUNS!.read_pairs.toLocaleString("en")} reads of the sample).
        </div>
      ) : (
      <div className="report-note">
        Real <strong>{FASTQC_SUMMARY!.fastqc}</strong> report, computed on the first {FASTQC_SUMMARY!.reads_per_file.toLocaleString("en")} reads of{" "}
        <span className="mono">{sample ? `${sample.run}_${mate}.fastq.gz` : stem}</span>
        {ar ? ` (the whole file has ${ar.run_read_pairs.toLocaleString("en")} reads)` : ""}. File name as nf-core/rnaseq names it:{" "}
        <span className="mono">results/fastqc/raw/{file}</span>. The Kit A/B differences elsewhere in the game are simulated; these real
        reports do not contain them.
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
