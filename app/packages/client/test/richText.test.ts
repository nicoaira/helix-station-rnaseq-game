import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ansiRich, parseMarkup, plainText, richSlice, richText } from "../src/ui/richText";

const rule = "At least ***s*** tubes have at least ***a*** reads.";
const html = (node: ReturnType<typeof richText>) => renderToStaticMarkup(createElement(Fragment, null, node));

describe("content markup", () => {
  it("renders symbols in bold italic and preserves existing bold and command markup", () => {
    expect(html(richText(`${rule} **Check** with \`head\`.`))).toBe(
      'At least <strong class="kw sym"><em>s</em></strong> tubes have at least <strong class="kw sym"><em>a</em></strong> reads. <strong class="kw">Check</strong> with <code class="cmd-block">head</code>.',
    );
  });

  it("strips marks for plain text and terminal output", () => {
    expect(plainText(`${rule} **Check** with \`head\`.`)).toBe("At least s tubes have at least a reads. Check with head.");
    expect(ansiRich(rule, "1;32")).toBe("At least s tubes have at least a reads.");
  });

  it("slices the dialogue crawl by visible letters and keeps emphasis on both sides", () => {
    const parts = parseMarkup("A ***symbol*** here");
    expect(html(richSlice(parts, 0, 5))).toBe('A <strong class="kw sym"><em>sym</em></strong>');
    expect(html(richSlice(parts, 5, Infinity))).toBe('<strong class="kw sym"><em>bol</em></strong> here');
  });
});
