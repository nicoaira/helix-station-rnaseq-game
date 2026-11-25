import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { keepOptions } from "../src/ui/keepOptions";

const parts = (n: ReactNode): ReactNode[] => (Array.isArray(n) ? n : [n]);
const text = (n: ReactNode): string =>
  parts(n)
    .map((p) => (isValidElement(p) ? String((p as ReactElement<{ children: string }>).props.children) : String(p)))
    .join("");
const kept = (n: ReactNode): string[] =>
  parts(n)
    .filter(isValidElement)
    .map((p) => String((p as ReactElement<{ children: string }>).props.children));

describe("keepOptions (Microscope captions, 2026-11-25)", () => {
  it("keeps each command option on one line and leaves the text exactly as written", () => {
    const caption = "With --fastqc, Trim Galore then checks the trimmed reads; -a names the adapter.";
    const out = keepOptions(caption);
    expect(kept(out)).toEqual(["--fastqc", "-a"]);
    expect(text(out)).toBe(caption); // what a student copies is what they would type: no hidden characters
  });

  it("leaves hyphenated words, ranges and plain text alone", () => {
    expect(keepOptions("A well-known 5'-3' bias, reads 1-100.")).toBe("A well-known 5'-3' bias, reads 1-100.");
    expect(kept(keepOptions("(--libType A) and \"-l A\""))).toEqual(["--libType", "-l"]);
  });
});
