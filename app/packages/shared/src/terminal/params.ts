/**
 * params.yaml handling + validation that reproduces nf-schema's real message
 * formats for nf-core/rnaseq 3.27.0 (captured verbatim, see
 * app/tools/nfcore-capture/captured/.../validation_messages.md).
 */
import pipelineSchema from "../data/nextflow_schema_rnaseq_3.27.0.json";
import samplesheetSchema from "../data/schema_input_rnaseq_3.27.0.json";

export type ParamValue = string | number | boolean;
export type Params = Record<string, ParamValue>;

// ------------------------------------------------------------- YAML subset

export function parseParamsYaml(text: string): { params: Params; errors: string[] } {
  const params: Params = {};
  const errors: string[] = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.replace(/\s+#.*$/, "").replace(/^#.*$/, "");
    if (!line.trim()) return;
    if (/^\s/.test(line)) {
      errors.push(`params.yaml line ${i + 1}: unexpected indentation`);
      return;
    }
    const m = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!m) {
      errors.push(`params.yaml line ${i + 1}: expected "key: value"`);
      return;
    }
    params[m[1]!] = parseScalar(m[2]!.trim());
  });
  return { params, errors };
}

export function parseScalar(v: string): ParamValue {
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?\d+$/.test(v)) return Number.parseInt(v, 10);
  if (/^-?\d*\.\d+$/.test(v)) return Number.parseFloat(v);
  return v;
}

export function serializeParams(p: Params): string {
  return Object.entries(p)
    .map(([k, v]) => `${k}: ${typeof v === "string" && /[:#'"\s]/.test(v) ? JSON.stringify(v) : String(v)}`)
    .join("\n") + "\n";
}

// ------------------------------------------------------------- schema

export interface SchemaParam {
  name: string;
  group: string;
  type: string;
  enum?: string[];
  pattern?: string;
  errorMessage?: string;
  exists?: boolean;
  default?: unknown;
  hidden?: boolean;
}

interface RawProp {
  type?: string | string[];
  enum?: string[];
  pattern?: string;
  errorMessage?: string;
  exists?: boolean;
  default?: unknown;
  hidden?: boolean;
}

export const SCHEMA_PARAMS: ReadonlyMap<string, SchemaParam> = (() => {
  const out = new Map<string, SchemaParam>();
  const defs = (pipelineSchema as unknown as { $defs: Record<string, { title?: string; properties?: Record<string, RawProp> }> }).$defs;
  for (const group of Object.values(defs)) {
    for (const [name, p] of Object.entries(group.properties ?? {})) {
      const type = Array.isArray(p.type) ? p.type.join("|") : (p.type ?? "string");
      out.set(name, { name, group: group.title ?? "Other", type, enum: p.enum, pattern: p.pattern, errorMessage: p.errorMessage, exists: p.exists, default: p.default, hidden: p.hidden });
    }
  }
  return out;
})();

export const REQUIRED_PARAMS = ["input", "outdir"];

/** Pipeline defaults for booleans live in nextflow.config (all false except these). */
export const BOOLEAN_DEFAULT_TRUE = new Set(["skip_bbsplit", "skip_preseq", "deseq2_vst"]);

export function defaultOf(name: string): unknown {
  const p = SCHEMA_PARAMS.get(name);
  if (!p) return undefined;
  if (p.type === "boolean") return BOOLEAN_DEFAULT_TRUE.has(name);
  return p.default;
}

// ------------------------------------------------------------- validation

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

/**
 * @param params merged params (params file + CLI)
 * @param fromCli names whose value came from the command line as raw text
 * @param exists file-existence check against the virtual filesystem
 */
export function validateParams(params: Params, fromCli: ReadonlySet<string>, exists: (path: string) => boolean): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const missing = REQUIRED_PARAMS.filter((r) => params[r] === undefined || params[r] === "");
  if (missing.length) errors.push(`* Missing required parameter(s): ${missing.join(", ")}`);

  for (const [name, value] of Object.entries(params)) {
    const spec = SCHEMA_PARAMS.get(name);
    if (!spec) {
      warnings.push(`* --${name}: ${String(value)}`);
      continue;
    }
    const shown = String(value);
    const actualType = fromCli.has(name) ? "string" : typeof value === "number" ? (Number.isInteger(value) ? "integer" : "number") : typeof value;
    const typeOk = spec.type.split("|").some((ty) =>
      ty === "string" ? actualType === "string" :
      ty === "boolean" ? actualType === "boolean" :
      ty === "integer" ? actualType === "integer" :
      ty === "number" ? actualType === "integer" || actualType === "number" : true);
    if (!typeOk) {
      errors.push(`* --${name} (${shown}): Value is [${actualType}] but should be [${spec.type}]`);
      continue;
    }
    const suffix = spec.errorMessage ? ` (${spec.errorMessage})` : "";
    if (spec.enum && !spec.enum.includes(shown)) {
      errors.push(`* --${name} (${shown}): Expected any of [[${spec.enum.join(", ")}]]${suffix}`);
    }
    if (spec.pattern && typeof value === "string" && !new RegExp(spec.pattern).test(value)) {
      errors.push(`* --${name} (${shown}): "${shown}" does not match regular expression [${spec.pattern}]${suffix}`);
    }
    if (spec.exists && typeof value === "string" && !exists(value)) {
      errors.push(`* --${name} (${shown}): the file or directory '${shown}' does not exist${suffix}`);
    }
  }
  return { errors, warnings };
}

// ------------------------------------------------------------- samplesheet

interface SheetProp {
  type?: string | string[];
  pattern?: string;
  enum?: string[];
  errorMessage?: string;
  exists?: boolean;
}

const SHEET = samplesheetSchema as { items: { required: string[]; properties: Record<string, SheetProp> } };

export interface SheetRow {
  sample: string;
  fastq_1: string;
  fastq_2: string;
  strandedness: string;
}

export function parseCsv(text: string): { header: string[]; rows: Record<string, string>[] } {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const header = (lines[0] ?? "").split(",").map((h) => h.trim());
  const rows = lines.slice(1).map((l) => {
    const cells = l.split(",");
    return Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? "").trim()]));
  });
  return { header, rows };
}

/** Returns nf-schema style entry errors (empty when valid). */
export function validateSamplesheet(path: string, text: string, exists: (p: string) => boolean): string[] {
  const { rows } = parseCsv(text);
  const entryErrors: string[] = [];
  rows.forEach((row, i) => {
    const entry = i + 1;
    const missing = SHEET.items.required.filter((f) => !row[f]);
    if (missing.length) entryErrors.push(`\t-> Entry ${entry}: Missing required field(s): ${missing.join(", ")}`);
    for (const [field, spec] of Object.entries(SHEET.items.properties)) {
      const value = row[field];
      if (!value) continue;
      const suffix = spec.errorMessage ? ` (${spec.errorMessage})` : "";
      if (spec.enum && !spec.enum.includes(value)) {
        entryErrors.push(`\t-> Entry ${entry}: Error for field '${field}' (${value}): Expected any of [[${spec.enum.join(", ")}]]${suffix}`);
      } else if (spec.pattern && !new RegExp(spec.pattern).test(value)) {
        entryErrors.push(`\t-> Entry ${entry}: Error for field '${field}' (${value}): "${value}" does not match regular expression [${spec.pattern}]${suffix}`);
      } else if ((field === "fastq_1" || field === "fastq_2") && !exists(value)) {
        entryErrors.push(`\t-> Entry ${entry}: Error for field '${field}' (${value}): the file or directory '${value}' does not exist${suffix}`);
      }
    }
  });
  if (rows.length === 0) entryErrors.push("\t-> The samplesheet has no entries");
  return entryErrors.length ? [`* --input (${path}): Validation of file failed:`, ...entryErrors] : [];
}

export const VALIDATION_HEADER = [
  "ERROR ~ Validation of pipeline parameters failed!",
  "",
  " -- Check '.nextflow.log' file for details",
  "The following invalid input values have been detected:",
  "",
];
