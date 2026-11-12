/** Virtual filesystem for the simulated terminal (pure, serialisable). */

export interface VFile {
  kind: "file";
  content: string;
  /** Size in bytes to show in `ls -l` (real file size when known). */
  size?: number;
  /** Real total line count (e.g. a 90M-line FASTQ of which only a sample is loaded). */
  lines?: number;
  gz?: boolean;
  /** Shown when the loaded content is only a sample of the real file. */
  note?: string;
}

export interface VDir {
  kind: "dir";
  children: Record<string, VNode>;
}

export type VNode = VFile | VDir;

export const HOME = "/home/trainee/helix-station";

export const dir = (children: Record<string, VNode> = {}): VDir => ({ kind: "dir", children });
export const file = (content: string, opts: Omit<VFile, "kind" | "content"> = {}): VFile => ({
  kind: "file",
  content,
  ...opts,
});

export class FsError extends Error {}

export class Vfs {
  constructor(
    public root: VDir,
    public cwd: string = HOME,
  ) {}

  normalize(path: string): string {
    let p = path.trim();
    if (p === "~" || p === "") p = HOME;
    else if (p.startsWith("~/")) p = HOME + p.slice(1);
    const parts = (p.startsWith("/") ? p : `${this.cwd}/${p}`).split("/");
    const out: string[] = [];
    for (const part of parts) {
      if (part === "" || part === ".") continue;
      if (part === "..") out.pop();
      else out.push(part);
    }
    return "/" + out.join("/");
  }

  get(path: string): VNode | undefined {
    const norm = this.normalize(path);
    if (norm === "/") return this.root;
    let node: VNode = this.root;
    for (const part of norm.split("/").slice(1)) {
      if (node.kind !== "dir") return undefined;
      const next: VNode | undefined = node.children[part];
      if (!next) return undefined;
      node = next;
    }
    return node;
  }

  exists(path: string): boolean {
    return this.get(path) !== undefined;
  }

  isDir(path: string): boolean {
    return this.get(path)?.kind === "dir";
  }

  list(path: string): Array<[string, VNode]> {
    const node = this.get(path);
    if (!node) throw new FsError(`cannot access '${path}': No such file or directory`);
    if (node.kind === "file") return [[path.split("/").pop() ?? path, node]];
    return Object.entries(node.children).sort(([a], [b]) => a.localeCompare(b));
  }

  readFile(path: string): VFile {
    const node = this.get(path);
    if (!node) throw new FsError(`${path}: No such file or directory`);
    if (node.kind === "dir") throw new FsError(`${path}: Is a directory`);
    return node;
  }

  mkdirp(path: string): VDir {
    const norm = this.normalize(path);
    let node: VDir = this.root;
    for (const part of norm.split("/").slice(1)) {
      const next: VNode | undefined = node.children[part];
      if (!next) {
        const created = dir();
        node.children[part] = created;
        node = created;
      } else if (next.kind === "dir") node = next;
      else throw new FsError(`${part}: Not a directory`);
    }
    return node;
  }

  write(path: string, content: string, opts: Omit<VFile, "kind" | "content"> = {}): void {
    const norm = this.normalize(path);
    const idx = norm.lastIndexOf("/");
    const parent = this.mkdirp(norm.slice(0, idx) || "/");
    parent.children[norm.slice(idx + 1)] = file(content, opts);
  }

  /** Delete a file or a directory (with its contents). Returns false when nothing was there. */
  remove(path: string): boolean {
    const norm = this.normalize(path);
    const idx = norm.lastIndexOf("/");
    const parent = this.get(norm.slice(0, idx) || "/");
    const name = norm.slice(idx + 1);
    if (!parent || parent.kind !== "dir" || !(name in parent.children)) return false;
    delete parent.children[name];
    return true;
  }

  cd(path: string): void {
    const norm = this.normalize(path);
    const node = this.get(norm);
    if (!node) throw new FsError(`cd: ${path}: No such file or directory`);
    if (node.kind !== "dir") throw new FsError(`cd: ${path}: Not a directory`);
    this.cwd = norm;
  }

  /** Short prompt path (~ for the station home). */
  prettyCwd(): string {
    return this.cwd === HOME ? "~" : this.cwd.startsWith(HOME + "/") ? "~" + this.cwd.slice(HOME.length) : this.cwd;
  }

  snapshot(): { root: VDir; cwd: string } {
    return { root: structuredClone(this.root), cwd: this.cwd };
  }
}

export function humanSize(bytes: number): string {
  const units = ["B", "K", "M", "G", "T"];
  let v = bytes;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return u === 0 ? `${v}` : `${v < 10 ? v.toFixed(1) : Math.round(v)}${units[u]}`;
}
