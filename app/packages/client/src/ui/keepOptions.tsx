import type { ReactNode } from "react";

/**
 * Draws a text with every command option (`--fastqc`, `-a`) kept on one line: browsers may break a line after a
 * hyphen, leaving "-" and "-fastqc" on two lines. The text itself stays plain, so a copied caption pastes into the
 * terminal as typed (no invisible joiner characters in the content).
 */
export function keepOptions(text: string): ReactNode {
  const parts = text.split(/(?<=^|[\s("'“‘])(--?[A-Za-z][\w-]*)/);
  if (parts.length === 1) return text;
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <span key={i} className="opt-nowrap" style={{ whiteSpace: "nowrap" }}>
        {p}
      </span>
    ) : (
      p
    ),
  );
}
