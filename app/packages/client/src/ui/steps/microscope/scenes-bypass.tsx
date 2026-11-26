/**
 * The bypass (skill `microscope-storyboard`), shown before the second-drug question in the finale on the Command Deck:
 *  - the normal road in these melanoma cells: BRAF V600E → MEK → ERK → the cell divides (F-BIO-003);
 *  - HXS-6014 blocks BRAF V600E: the signal stops (the sensitive cells);
 *  - the side road in the resistant cells: a growth factor switches on EGFR, EGFR switches on RAS, RAS switches
 *    on CRAF (F-BIO-004, F-BIO-007);
 *  - CRAF passes the signal to MEK, where the two roads meet: ERK is on again with BRAF still blocked (F-BIO-008);
 *  - two places a second drug could act: where the side road starts (EGFR) and where the roads meet (MEK).
 * Schematic: proteins are boxes, arrows are signals; adapter proteins between EGFR and RAS, RAF pairs and the other
 * receptors that rose (PDGFRB, AXL) are not drawn. Whether EGFR is active is not measured by RNA-seq: the scene shows
 * the hypothesis that the students' results point to (instructor's decision, 2026-11-13).
 */
import type { ReactElement } from "react";
import { Arrow, Defs, DrugMol, INK, Label } from "./kit";
import type { SceneDef } from "./types";

const NORMAL = "#6ec6ff";
const SIDE = "#ff9f5a";
const DRUG = "#ffd166";
const STOP = "#ff7a7a";
const MUTED = "#9aa6d6";
const GOOD = "#5fd38d";
const BOX = { w: 118, h: 40 };
/** Box centres. */
const P = {
  braf: { x: 250, y: 110 },
  mek: { x: 500, y: 110 },
  erk: { x: 680, y: 110 },
  egfr: { x: 110, y: 262 },
  ras: { x: 250, y: 262 },
  craf: { x: 390, y: 262 },
};
const MEMBRANE_X = 110;

/**
 * A protein of the pathway. Its outline is dashed: the pathway is known from earlier research, and RNA-seq does not
 * measure whether a protein is active. What the students' data did measure (more mRNA) carries a badge instead.
 */
function Protein({ x, y, name, color, cls, sub }: { x: number; y: number; name: string; color: string; cls: string; sub?: string }): ReactElement {
  return (
    <g className={cls}>
      <rect x={x - BOX.w / 2} y={y - BOX.h / 2} width={BOX.w} height={BOX.h} rx={12} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={2.4} strokeDasharray="8 5" />
      <Label x={x} y={y + 5} size={15} color="#e8ecff">
        {name}
      </Label>
      {sub && (
        <Label x={x} y={y + BOX.h / 2 + 15} size={11} color={MUTED}>
          {sub}
        </Label>
      )}
    </g>
  );
}

/** A small badge: this is what the students' RNA-seq data showed. */
function Measured({ x, y, text, className }: { x: number; y: number; text: string; className?: string }): ReactElement {
  const w = text.length * 7.4 + 18;
  return (
    <g className={className}>
      <rect x={x} y={y - 15} width={w} height={21} rx={5} fill="#12331f" stroke={GOOD} strokeWidth={1.6} />
      <text x={x + w / 2} y={y} fill="#b9f2c9" fontSize={13} fontWeight={700} fontFamily="system-ui, sans-serif" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

export const bypass: SceneDef = {
  render: (L) => (
    <>
      <Defs />
      {/* the cell membrane, outside on the left */}
      <g className="bp-membrane" opacity={0}>
        <rect x={MEMBRANE_X - 9} y={24} width={18} height={308} rx={8} fill="#2a3a6e" stroke="#86c5ea" strokeWidth={1.4} />
        <Label x={MEMBRANE_X - 18} y={348} size={11} color={MUTED} anchor="end">
          {L("outside", "outside")}
        </Label>
        <Label x={MEMBRANE_X + 18} y={348} size={11} color={MUTED} anchor="start">
          {L("inside", "inside the cell")}
        </Label>
      </g>
      {/* normal road */}
      <g className="bp-normal" opacity={0}>
        <Label x={P.braf.x - BOX.w / 2} y={P.braf.y - 58} size={12.5} color={NORMAL} anchor="start" className="bp-road-n">
          {L("normal", "the normal road in these melanoma cells")}
        </Label>
        <Protein x={P.braf.x} y={P.braf.y} name="BRAF V600E" color={NORMAL} cls="bp-braf" sub={L("stuck", "stuck on")} />
        <Arrow x1={P.braf.x + BOX.w / 2 + 4} y1={P.braf.y} x2={P.mek.x - BOX.w / 2 - 6} y2={P.mek.y} color={NORMAL} className="bp-a1" width={3} />
        <Protein x={P.mek.x} y={P.mek.y} name="MEK" color={NORMAL} cls="bp-mek" />
        <Arrow x1={P.mek.x + BOX.w / 2 + 4} y1={P.mek.y} x2={P.erk.x - BOX.w / 2 - 6} y2={P.erk.y} color={NORMAL} className="bp-a2" width={3} />
        <Protein x={P.erk.x} y={P.erk.y} name="ERK" color={NORMAL} cls="bp-erk" />
        <Arrow x1={P.erk.x + BOX.w / 2 + 4} y1={P.erk.y} x2={858} y2={P.erk.y} color={NORMAL} className="bp-a3" width={3} />
        <g className="bp-divide">
          <circle cx={892} cy={P.erk.y} r={26} fill="#1f4a6e" stroke="#86c5ea" strokeWidth={2} />
          <circle cx={892} cy={P.erk.y} r={10} fill="#6a66d6" />
          <Label x={892} y={P.erk.y + 46} size={12}>
            {L("divide", "the cell divides")}
          </Label>
        </g>
      </g>
      {/* the drug on BRAF, and the stop */}
      <g className="bp-drug" opacity={0}>
        <DrugMol x={P.braf.x - 22} y={P.braf.y - 40} s={1.5} />
        <Label x={P.braf.x + 30} y={P.braf.y - 36} size={12} color={DRUG} anchor="start">
          HXS-6014
        </Label>
        <path d={`M${P.braf.x + BOX.w / 2 + 40},${P.braf.y - 14} l28,28 M${P.braf.x + BOX.w / 2 + 68},${P.braf.y - 14} l-28,28`} stroke={STOP} strokeWidth={5} strokeLinecap="round" />
      </g>
      {/* side road */}
      <g className="bp-side" opacity={0}>
        <g className="bp-gf">
          <circle cx={MEMBRANE_X - 52} cy={P.egfr.y} r={11} fill={SIDE} stroke={INK} strokeWidth={1.5} />
          <Label x={MEMBRANE_X - 14} y={P.egfr.y - 22} size={10.5} color={SIDE} anchor="end">
            {L("gf", "EREG, HBEGF")}
          </Label>
          <Label x={MEMBRANE_X - 14} y={P.egfr.y - 40} size={10.5} color={MUTED} anchor="end">
            {L("gf_what", "growth factors")}
          </Label>
        </g>
        <g className="bp-egfr">
          {[-56, 0, 56].map((dy, i) => (
            <rect key={i} x={MEMBRANE_X - 7} y={P.egfr.y + dy - 18} width={14} height={36} rx={6} fill={SIDE} fillOpacity={i === 1 ? 0.9 : 0.5} stroke={SIDE} strokeWidth={1.6} />
          ))}
          <Label x={MEMBRANE_X + 20} y={P.egfr.y - 76} size={14} color={SIDE} anchor="start">
            EGFR
          </Label>
          <Label x={MEMBRANE_X + 68} y={P.egfr.y - 76} size={10.5} color={MUTED} anchor="start">
            {L("many", "much more of it")}
          </Label>
          {/* measured: this is what the students' own tables showed */}
          <Measured x={MEMBRANE_X + 20} y={P.egfr.y - 48} text={L("measured", "more mRNA in your data: EGFR, EREG, HBEGF")} />
        </g>
        <Arrow x1={MEMBRANE_X + 12} y1={P.egfr.y} x2={P.ras.x - BOX.w / 2 - 6} y2={P.ras.y} color={SIDE} className="bp-s1" width={3} />
        <Protein x={P.ras.x} y={P.ras.y} name="RAS" color={SIDE} cls="bp-ras" />
        <Arrow x1={P.ras.x + BOX.w / 2 + 4} y1={P.ras.y} x2={P.craf.x - BOX.w / 2 - 6} y2={P.craf.y} color={SIDE} className="bp-s2" width={3} />
        <Protein x={P.craf.x} y={P.craf.y} name="CRAF" color={SIDE} cls="bp-craf" />
        <Label x={P.ras.x - BOX.w / 2} y={P.ras.y + 44} size={12.5} color={SIDE} anchor="start">
          {L("side", "the side road (bypass)")}
        </Label>
      </g>
      {/* what the dashed outlines mean: said on the picture, at every step */}
      <g className="bp-key" opacity={0}>
        <rect x={560} y={284} width={30} height={18} rx={6} fill="none" stroke={MUTED} strokeWidth={2} strokeDasharray="6 4" />
        <Label x={600} y={298} size={12} color={MUTED} anchor="start">
          {L("known", "known pathway: RNA-seq does not measure")}
        </Label>
        <Label x={600} y={314} size={12} color={MUTED} anchor="start">
          {L("known2", "whether these proteins are active")}
        </Label>
      </g>
      <g className="bp-join" opacity={0}>
        <Arrow x1={P.craf.x + BOX.w / 2 - 6} y1={P.craf.y - BOX.h / 2 - 2} x2={P.mek.x - 10} y2={P.mek.y + BOX.h / 2 + 6} color={SIDE} width={3.4} />
        <Label x={P.mek.x + 52} y={P.mek.y + 62} size={12} color={SIDE} anchor="start" className="bp-meet">
          {L("meet", "the two roads meet at MEK")}
        </Label>
      </g>
      {/* where a second drug could act */}
      <g className="bp-targets" opacity={0}>
        <circle cx={MEMBRANE_X} cy={P.egfr.y} r={30} fill="none" stroke={DRUG} strokeWidth={3} />
        <Label x={MEMBRANE_X - 100} y={P.egfr.y + 66} size={13} color={DRUG} anchor="start">
          {L("t_start", "where the side road starts")}
        </Label>
        <path d={`M${MEMBRANE_X - 24},${P.egfr.y + 52} L${MEMBRANE_X - 10},${P.egfr.y + 30}`} stroke={DRUG} strokeWidth={2} fill="none" />
        <ellipse cx={P.mek.x} cy={P.mek.y} rx={78} ry={34} fill="none" stroke={DRUG} strokeWidth={3} />
        <Label x={P.mek.x} y={P.mek.y - 44} size={13} color={DRUG}>
          {L("t_meet", "where the roads meet")}
        </Label>
      </g>
    </>
  ),
  build: (tl, q) => {
    // 1: the normal road carries the signal
    tl.addLabel("s0");
    tl.to(q(".bp-membrane, .bp-key"), { opacity: 1, duration: 0.4 }, "s0");
    tl.to(q(".bp-normal"), { opacity: 1, duration: 0.6 }, "s0+=0.2");
    tl.from(q(".bp-a1, .bp-a2, .bp-a3"), { opacity: 0, duration: 0.3, stagger: 0.3 }, "s0+=0.6");
    // 2: HXS-6014 blocks BRAF V600E: the signal stops
    tl.addLabel("s1");
    tl.to(q(".bp-drug"), { opacity: 1, duration: 0.5 }, "s1");
    tl.to(q(".bp-a1, .bp-a2, .bp-a3, .bp-mek, .bp-erk, .bp-divide"), { opacity: 0.25, duration: 0.6 }, "s1+=0.5");
    // 3: the side road: a growth factor switches on EGFR, then RAS, then CRAF
    tl.addLabel("s2");
    tl.to(q(".bp-side"), { opacity: 1, duration: 0.3 }, "s2");
    tl.from(q(".bp-gf"), { x: -40, opacity: 0, duration: 0.6 }, "s2");
    tl.from(q(".bp-egfr, .bp-s1, .bp-ras, .bp-s2, .bp-craf"), { opacity: 0, duration: 0.4, stagger: 0.35 }, "s2+=0.5");
    // 4: CRAF joins MEK: ERK is on again, with BRAF still blocked
    tl.addLabel("s3");
    tl.to(q(".bp-join"), { opacity: 1, duration: 0.5 }, "s3");
    tl.to(q(".bp-mek, .bp-a2, .bp-erk, .bp-a3, .bp-divide"), { opacity: 1, duration: 0.6, stagger: 0.2 }, "s3+=0.5");
    // 5: where a second drug could act
    tl.addLabel("s4");
    tl.to(q(".bp-meet"), { opacity: 0, duration: 0.3 }, "s4");
    tl.to(q(".bp-targets"), { opacity: 1, duration: 0.6 }, "s4+=0.2");
  },
};
