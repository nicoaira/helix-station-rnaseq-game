import { useEffect, useState } from "react";
import { CONTRAST, eachHasBothConditions, isBalancedSize, isComplete, majorityAllocation, PARTNER_NAME, PRACTICE_TUBE, SAMPLES, type Allocation, type Kit } from "@ttt/shared";
import { useStore } from "../../store";

export function AllocationStep({ onDone }: { onDone: () => void }) {
  const game = useStore((s) => s.game);
  const dispatch = useStore((s) => s.dispatch);
  const locked = game?.allocation.locked;
  // the practice tube is always made with Kit A: its first reads are the files of the by-hand stations
  const [draft, setDraft] = useState<Partial<Allocation>>(locked ?? { [PRACTICE_TUBE]: "A" });
  useEffect(() => {
    if (locked) onDone();
  }, [locked, onDone]);
  if (!game) return null;
  const votes = game.allocation.votes;
  const nVotes = Object.keys(votes).length;
  const shown: Partial<Allocation> = locked ?? draft;
  const nA = SAMPLES.filter((s) => shown[s.tube] === "A").length;
  const nB = SAMPLES.filter((s) => shown[s.tube] === "B").length;
  const complete = isComplete(shown);
  const balanced = complete && isBalancedSize(shown as Allocation);
  const mixed = complete && eachHasBothConditions(shown as Allocation);
  // A team must give each partner both conditions. The Director of a class may still lock any 4 + 4 split.
  const solo = game.mode === "solo";
  const valid = balanced && (mixed || !solo);
  const who = { A: solo ? "You" : "Kit A", B: solo ? PARTNER_NAME : "Kit B" } as const;
  const toggle = (tube: number) => {
    if (locked || tube === PRACTICE_TUBE) return;
    const cur = draft[tube];
    const next: Kit | undefined = cur === undefined ? "A" : cur === "A" ? "B" : undefined;
    const d = { ...draft };
    if (next) d[tube] = next;
    else delete d[tube];
    setDraft(d);
  };
  return (
    <div data-testid="allocation">
      <p style={{ marginTop: 0 }}>
        {solo ? (
          <>
            Click a tube to take it yourself (<strong style={{ color: "var(--kit-a)" }}>You · Kit A</strong>); click again to give it to your
            partner (<strong style={{ color: "var(--kit-b)" }}>{PARTNER_NAME} · Kit B</strong>). Four tubes each, and each of you takes{" "}
            <span style={{ color: "var(--untrt-ink)", fontWeight: 700 }}>{CONTRAST.reference}</span> and <span style={{ color: "var(--trt-ink)", fontWeight: 700 }}>{CONTRAST.target}</span> tubes.
            Tube {PRACTICE_TUBE} is yours already: it is the practice tube of the by-hand stations.
          </>
        ) : (
          <>
            Click a tube to give it to <strong style={{ color: "var(--kit-a)" }}>Kit A</strong> (the first partner of every team), click again
            for <strong style={{ color: "var(--kit-b)" }}>Kit B</strong> (the second partner). Four tubes each. Tube {PRACTICE_TUBE} is the practice
            tube of the by-hand stations: it always goes to Kit A.
          </>
        )}
      </p>
      <div className="tubes">
        {SAMPLES.map((s) => {
          const kit = s.tube === PRACTICE_TUBE ? "A" : shown[s.tube];
          const bVotes = Object.values(votes).filter((v) => v[s.tube] === "B").length;
          return (
            <button key={s.tube} className={`tube ${kit ? `kit-${kit}` : ""}`} onClick={() => toggle(s.tube)} disabled={!!locked || s.tube === PRACTICE_TUBE} data-testid={`tube-${s.tube}`} aria-label={`Tube ${s.tube}, cell line ${s.line}, ${s.condition}, culture ${s.replicate}, ${kit ? `kit ${kit}` : "unassigned"}`}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>Tube {s.tube}</strong>
                <span style={{ fontWeight: 800, color: kit === "A" ? "var(--kit-a)" : kit === "B" ? "var(--kit-b)" : "var(--muted)" }}>{kit ? who[kit] : "—"}</span>
              </div>
              <div className={`cond ${s.condition}`}>{s.condition}</div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                cell line {s.line} · culture {s.replicate}
              </div>
              {s.tube === PRACTICE_TUBE && <div style={{ fontSize: 12, color: "var(--muted)" }}>practice tube: always Kit A</div>}
              {nVotes > 0 && (
                <div style={{ fontSize: 12, marginTop: 4 }} title="Trainee votes for Kit B">
                  votes B: {bVotes}/{nVotes}
                </div>
              )}
            </button>
          );
        })}
      </div>
      <div className="kitbar">
        <span className="a">
          {who.A}: {nA}/4
        </span>
        <span className="b">
          {who.B}: {nB}/4
        </span>
        {locked && (
          <span style={{ color: "var(--good)" }}>
            <span className="mk-ok" aria-hidden />
            Design locked
          </span>
        )}
      </div>
      {!locked && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {nVotes > 0 && (
            <button className="btn" onClick={() => setDraft(majorityAllocation(votes))}>
              Adopt the class majority ({nVotes} votes)
            </button>
          )}
          <button className="btn primary" disabled={!valid} onClick={() => dispatch({ type: "lockAllocation", allocation: shown as Allocation })} data-testid="lock-allocation">
            Lock the design
          </button>
          {complete && !balanced && <span style={{ color: "var(--warn)" }}>Each of you prepares exactly four tubes.</span>}
          {balanced && !mixed && (
            <span style={{ color: "var(--warn)" }} data-testid="alloc-mixed-warning">
              {solo
                ? `One of you has only one condition. Each of you needs ${CONTRAST.reference} and ${CONTRAST.target} tubes — otherwise the difference between the cells cannot be separated from the person's.`
                : "Warning: one kit holds a single condition. Condition and kit cannot be told apart in this design."}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
