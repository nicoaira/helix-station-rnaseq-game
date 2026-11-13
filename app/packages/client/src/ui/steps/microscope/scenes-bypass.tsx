/**
 * The bypass (skill `microscope-storyboard`), shown before the second-drug question in the Council:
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

function Protein({ x, y, name, color, cls, sub }: { x: number; y: number; name: string; color: string; cls: string; sub?: string }): ReactElement {
  return (
    <g className={cls}>
      <rect x={x - BOX.w / 2} y={y - BOX.h / 2} width={BOX.w} height={BOX.h} rx={12} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={2.4} />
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

export const bypass: SceneDef = {
  legend: (L) => [
    { color: NORMAL, label: L("normal", "the normal road in these melanoma cells") },
    { color: SIDE, label: L("side", "the side road (bypass)") },
    { color: DRUG, label: L("drug", "HXS-6014 molecule") },
  ],
  render: (L) => (
    <>
      <Defs />
      {/* the cell membrane, outside on the left */}
      <g className="bp-membrane" opacity={0}>
        <rect x={MEMBRANE_X - 9} y={30} width={18} height={310} rx={8} fill="#2a3a6e" stroke="#86c5ea" strokeWidth={1.4} />
        <Label x={MEMBRANE_X - 22} y={52} size={11} color={MUTED} anchor="end">
          {L("outside", "outside")}
        </Label>
        <Label x={MEMBRANE_X + 22} y={52} size={11} color={MUTED} anchor="start">
          {L("inside", "inside the cell")}
        </Label>
      </g>
      {/* normal road */}
      <g className="bp-normal" opacity={0}>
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
          <Label x={MEMBRANE_X - 52} y={P.egfr.y + 30} size={10.5} color={SIDE}>
            {L("gf", "EREG, HBEGF")}
          </Label>
        </g>
        <g className="bp-egfr">
          {[-56, 0, 56].map((dy, i) => (
            <rect key={i} x={MEMBRANE_X - 7} y={P.egfr.y + dy - 18} width={14} height={36} rx={6} fill={SIDE} fillOpacity={i === 1 ? 0.9 : 0.5} stroke={SIDE} strokeWidth={1.6} />
          ))}
          <Label x={MEMBRANE_X + 20} y={P.egfr.y - 44} size={13} color={SIDE} anchor="start">
            EGFR
          </Label>
          <Label x={MEMBRANE_X + 20} y={P.egfr.y - 29} size={10.5} color={MUTED} anchor="start">
            {L("many", "much more of it")}
          </Label>
        </g>
        <Arrow x1={MEMBRANE_X + 12} y1={P.egfr.y} x2={P.ras.x - BOX.w / 2 - 6} y2={P.ras.y} color={SIDE} className="bp-s1" width={3} />
        <Protein x={P.ras.x} y={P.ras.y} name="RAS" color={SIDE} cls="bp-ras" />
        <Arrow x1={P.ras.x + BOX.w / 2 + 4} y1={P.ras.y} x2={P.craf.x - BOX.w / 2 - 6} y2={P.craf.y} color={SIDE} className="bp-s2" width={3} />
        <Protein x={P.craf.x} y={P.craf.y} name="CRAF" color={SIDE} cls="bp-craf" />
      </g>
      <g className="bp-join" opacity={0}>
        <Arrow x1={P.craf.x + BOX.w / 2 - 6} y1={P.craf.y - BOX.h / 2 - 2} x2={P.mek.x - 10} y2={P.mek.y + BOX.h / 2 + 6} color={SIDE} width={3.4} />
        <Label x={P.mek.x + 52} y={P.mek.y + 62} size={12} color={SIDE} anchor="start">
          {L("meet", "the two roads meet at MEK")}
        </Label>
      </g>
      {/* where a second drug could act */}
      <g className="bp-targets" opacity={0}>
        <circle cx={MEMBRANE_X} cy={P.egfr.y} r={74} fill="none" stroke={DRUG} strokeWidth={2.6} strokeDasharray="7 5" />
        <Label x={MEMBRANE_X + 82} y={P.egfr.y + 64} size={12} color={DRUG} anchor="start">
          {L("t_start", "where the side road starts")}
        </Label>
        <circle cx={P.mek.x} cy={P.mek.y} r={50} fill="none" stroke={DRUG} strokeWidth={2.6} strokeDasharray="7 5" />
        <Label x={P.mek.x} y={P.mek.y - 58} size={12} color={DRUG}>
          {L("t_meet", "where the roads meet")}
        </Label>
      </g>
    </>
  ),
  build: (tl, q) => {
    // 1: the normal road carries the signal
    tl.addLabel("s0");
    tl.to(q(".bp-membrane"), { opacity: 1, duration: 0.4 }, "s0");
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
    tl.to(q(".bp-targets"), { opacity: 1, duration: 0.6 }, "s4");
  },
};
