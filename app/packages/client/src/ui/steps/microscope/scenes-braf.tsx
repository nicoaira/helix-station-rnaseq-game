/**
 * BRAF, BRAF V600E and the drug (skill `microscope-storyboard`): the first scene of the game, shown by Dr. Vega
 * before the puzzle is told (instructor's notes, 2026-11-23).
 *  1. a healthy cell divides when a growth signal arrives: RAS → BRAF → MEK → ERK (F-BIO-003);
 *  2. in these melanoma cells BRAF carries V600E: it is on without a signal from RAS (F-BIO-003);
 *  3. so the pathway is up all the time and the cells keep dividing;
 *  4. HXS-6014 binds BRAF V600E and blocks it (F-SIM-001, F-SIM-002);
 *  5. MEK and ERK are no longer switched on: the cells stop dividing (the sensitive cells; F-BIO-003);
 *  6. weeks later cells divide again with the drug still bound: the puzzle (the resistant cells; F-SIM-001, F-CLIN-001).
 * Schematic: proteins are boxes, arrows are signals; the receptor and the adapter proteins before RAS, RAF pairs and
 * the nucleus are not drawn; where the drug sits on the protein is not to scale. The answer (the bypass) is not shown
 * here: it is the `bypass` scene of the Council. Sensitive cells are teal and resistant cells orange (canon); nothing
 * else in the picture uses those colours.
 */
import type { ReactElement } from "react";
import { Arrow, Defs, DrugMol, INK, Label } from "./kit";
import type { SceneDef } from "./types";

const ROAD = "#6ec6ff";
const DRUG = "#ffd166";
const STOP = "#ff7a7a";
const MUTED = "#9aa6d6";
const SENSITIVE = "#4fd1a5";
const RESISTANT = "#ff9f5a";
const BOX = { w: 108, h: 42 };
const Y = 182;
/** Box centres. */
const P = { ras: { x: 205, y: Y }, braf: { x: 345, y: Y }, mek: { x: 485, y: Y }, erk: { x: 625, y: Y } };
const CELL = { x0: 112, x1: 700, y0: 74, y1: 292 };
const DISH = { x0: 738, x1: 940, y0: 74, y1: 262 };
/** Places of the cells in the dish, in the order in which they appear. */
const SLOT = (i: number) => ({ x: DISH.x0 + 29 + 48 * (i % 4), y: DISH.y0 + 36 + 58 * Math.floor(i / 4) });
const FIRST = [5, 6];
const GROWN = [1, 2, 9, 10, 4, 7];
const REGROWN = [0, 3, 8, 11];

function Protein({ x, y, name, cls, color = ROAD, bold = false }: { x: number; y: number; name: string; cls: string; color?: string; bold?: boolean }): ReactElement {
  return (
    <g className={cls}>
      <rect x={x - BOX.w / 2} y={y - BOX.h / 2} width={BOX.w} height={BOX.h} rx={12} fill={color} fillOpacity={bold ? 0.34 : 0.18} stroke={color} strokeWidth={bold ? 3.2 : 2.4} />
      <Label x={x} y={y + 5} size={15} color="#e8ecff">
        {name}
      </Label>
    </g>
  );
}

/** "On" (an arrow up) or "off" (an arrow down) above a protein: the shape and the word say it, not the colour alone. */
function Activity({ x, up, text, cls }: { x: number; up: boolean; text: string; cls: string }): ReactElement {
  const y = Y - BOX.h / 2 - 34;
  const d = up ? "M0,-15 L11,-1 L4.5,-1 L4.5,13 L-4.5,13 L-4.5,-1 L-11,-1 Z" : "M0,15 L11,1 L4.5,1 L4.5,-13 L-4.5,-13 L-4.5,1 L-11,1 Z";
  return (
    <g className={cls} opacity={0}>
      <path d={d} transform={`translate(${x - 20},${y})`} fill={up ? "#e8ecff" : MUTED} stroke={INK} strokeWidth={1.2} />
      <Label x={x - 4} y={y + 5} size={14} color={up ? "#e8ecff" : MUTED} anchor="start">
        {text}
      </Label>
    </g>
  );
}

function CellDot({ i, cls, ring }: { i: number; cls: string; ring?: string }): ReactElement {
  const { x, y } = SLOT(i);
  return (
    <g className={cls} opacity={0}>
      <circle cx={x} cy={y} r={19} fill="#1f4a6e" stroke="#86c5ea" strokeWidth={2} />
      <circle cx={x} cy={y} r={7} fill="#6a66d6" />
      {ring && <circle cx={x} cy={y} r={19} fill="none" stroke={ring} strokeWidth={3.4} className={`${cls}-ring`} />}
    </g>
  );
}

export const braf: SceneDef = {
  render: (L) => (
    <>
      <Defs />
      {/* one cell, seen from inside */}
      <g className="bf-cell">
        <rect x={CELL.x0} y={CELL.y0} width={CELL.x1 - CELL.x0} height={CELL.y1 - CELL.y0} rx={46} fill="#16224a" stroke="#86c5ea" strokeWidth={2} />
        <Label x={CELL.x0 + 30} y={CELL.y1 - 16} size={13} color={MUTED} anchor="start">
          {L("inside", "inside one cell")}
        </Label>
      </g>
      {/* the growth signal from outside, and the chain that passes it on */}
      <g className="bf-signal">
        <circle cx={66} cy={Y} r={12} fill="#c9b6ff" stroke={INK} strokeWidth={1.5} className="bf-signal-dot" />
        <Label x={66} y={Y - 26} size={13} color="#c9b6ff">
          {L("signal", "growth signal")}
        </Label>
        <rect x={CELL.x0 - 7} y={Y - 20} width={14} height={40} rx={6} fill="#c9b6ff" fillOpacity={0.6} stroke="#c9b6ff" strokeWidth={1.6} />
        <Arrow x1={CELL.x0 + 12} y1={Y} x2={P.ras.x - BOX.w / 2 - 6} y2={Y} color={ROAD} width={3} />
      </g>
      <Protein x={P.ras.x} y={Y} name="RAS" cls="bf-ras" />
      <Arrow x1={P.ras.x + BOX.w / 2 + 4} y1={Y} x2={P.braf.x - BOX.w / 2 - 6} y2={Y} color={ROAD} className="bf-a0" width={3} />
      <Protein x={P.braf.x} y={Y} name="BRAF" cls="bf-braf-wt" />
      <g className="bf-braf-mut" opacity={0}>
        <Protein x={P.braf.x} y={Y} name="BRAF V600E" cls="bf-braf-box" bold />
        <Label x={P.braf.x} y={Y + BOX.h / 2 + 22} size={13} color={ROAD}>
          {L("v600e", "position 600: E instead of V")}
        </Label>
        <Label x={P.braf.x} y={Y + BOX.h / 2 + 42} size={13} color="#e8ecff">
          {L("no_signal", "on without any signal")}
        </Label>
      </g>
      <Arrow x1={P.braf.x + BOX.w / 2 + 4} y1={Y} x2={P.mek.x - BOX.w / 2 - 6} y2={Y} color={ROAD} className="bf-a1" width={3} />
      <Protein x={P.mek.x} y={Y} name="MEK" cls="bf-mek" />
      <Arrow x1={P.mek.x + BOX.w / 2 + 4} y1={Y} x2={P.erk.x - BOX.w / 2 - 6} y2={Y} color={ROAD} className="bf-a2" width={3} />
      <Protein x={P.erk.x} y={Y} name="ERK" cls="bf-erk" />
      <Arrow x1={P.erk.x + BOX.w / 2 + 4} y1={Y} x2={DISH.x0 - 8} y2={Y} color={ROAD} className="bf-a3" width={3} />
      <Label x={(P.erk.x + BOX.w / 2 + DISH.x0) / 2 + 2} y={Y - 14} size={13} color={ROAD} className="bf-divide">
        {L("divide", "divide!")}
      </Label>
      {/* is each protein of the pathway on or off? */}
      <Activity x={P.braf.x} up text={L("on", "on")} cls="bf-up-braf" />
      <Activity x={P.mek.x} up text={L("on", "on")} cls="bf-up-mek" />
      <Activity x={P.erk.x} up text={L("on", "on")} cls="bf-up-erk" />
      <Activity x={P.mek.x} up={false} text={L("off", "off")} cls="bf-down-mek" />
      <Activity x={P.erk.x} up={false} text={L("off", "off")} cls="bf-down-erk" />
      {/* the drug on BRAF V600E */}
      <g className="bf-drug" opacity={0}>
        <DrugMol x={P.braf.x - 36} y={Y - BOX.h / 2 - 20} s={1.7} />
        <Label x={P.braf.x + 4} y={Y - BOX.h / 2 - 44} size={15} color={DRUG} anchor="start">
          HXS-6014
        </Label>
        <Label x={P.braf.x + 4} y={Y - BOX.h / 2 - 26} size={13} color={DRUG} anchor="start" className="bf-blocked">
          {L("blocked", "BRAF blocked")}
        </Label>
      </g>
      <path
        className="bf-stop"
        opacity={0}
        d={`M${P.braf.x + BOX.w / 2 + 8},${Y - 12} l24,24 M${P.braf.x + BOX.w / 2 + 32},${Y - 12} l-24,24`}
        stroke={STOP}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {/* the puzzle */}
      <g className="bf-puzzle" opacity={0}>
        <circle cx={(P.mek.x + P.erk.x) / 2} cy={Y + 62} r={22} fill="#2a1f52" stroke={DRUG} strokeWidth={2.4} />
        <Label x={(P.mek.x + P.erk.x) / 2} y={Y + 71} size={26} color={DRUG}>
          ?
        </Label>
        <Label x={(P.mek.x + P.erk.x) / 2 + 32} y={Y + 67} size={13} color={DRUG} anchor="start">
          {L("question", "what changed?")}
        </Label>
      </g>
      {/* the cells in the dish */}
      <g className="bf-dish">
        <rect x={DISH.x0} y={DISH.y0} width={DISH.x1 - DISH.x0} height={DISH.y1 - DISH.y0} rx={18} fill="#101936" stroke={MUTED} strokeWidth={1.6} />
        <Label x={(DISH.x0 + DISH.x1) / 2} y={DISH.y0 - 12} size={13} color={MUTED}>
          {L("dish", "the cells in the dish")}
        </Label>
        {FIRST.map((i, k) => (
          <CellDot key={i} i={i} cls={`bf-c bf-c-first${k}`} ring={SENSITIVE} />
        ))}
        {GROWN.map((i) => (
          <CellDot key={i} i={i} cls="bf-c bf-c-grown" ring={SENSITIVE} />
        ))}
        {REGROWN.map((i) => (
          <CellDot key={i} i={i} cls="bf-c bf-c-regrown" ring={RESISTANT} />
        ))}
        <Label x={(DISH.x0 + DISH.x1) / 2} y={DISH.y1 + 22} size={14} color="#e8ecff" className="bf-s-grow" opacity={0}>
          {L("growing", "dividing again and again")}
        </Label>
        <Label x={(DISH.x0 + DISH.x1) / 2} y={DISH.y1 + 22} size={14} color={SENSITIVE} className="bf-s-stop" opacity={0}>
          {L("stopped", "growth stops: sensitive cells")}
        </Label>
        <Label x={(DISH.x0 + DISH.x1) / 2} y={DISH.y1 + 22} size={14} color={RESISTANT} className="bf-s-again" opacity={0}>
          {L("again", "new cells: resistant")}
        </Label>
        <Label x={(DISH.x0 + DISH.x1) / 2} y={DISH.y1 + 42} size={13} color={MUTED} className="bf-weeks" opacity={0}>
          {L("weeks", "weeks later, drug still there")}
        </Label>
      </g>
    </>
  ),
  build: (tl, q) => {
    // the rings that name the cells (sensitive, resistant) come with the drug, not before
    tl.set(q(".bf-c-first0-ring, .bf-c-first1-ring, .bf-c-grown-ring, .bf-c-regrown-ring"), { opacity: 0 }, 0);
    // 1: a growth signal arrives, the chain passes it on, the cell divides
    tl.addLabel("s0");
    tl.to(q(".bf-c-first0"), { opacity: 1, duration: 0.3 }, "s0");
    tl.from(q(".bf-signal-dot"), { x: -46, duration: 0.7, ease: "power2.out" }, "s0+=0.1");
    tl.from(q(".bf-ras, .bf-a0, .bf-braf-wt, .bf-a1, .bf-mek, .bf-a2, .bf-erk, .bf-a3, .bf-divide"), { opacity: 0.25, duration: 0.25, stagger: 0.16 }, "s0+=0.7");
    tl.to(q(".bf-c-first1"), { opacity: 1, duration: 0.5 }, "s0+=2.1");
    // 2: BRAF V600E is on without a signal
    tl.addLabel("s1");
    tl.to(q(".bf-braf-wt"), { opacity: 0, duration: 0.4 }, "s1");
    tl.to(q(".bf-braf-mut"), { opacity: 1, duration: 0.5 }, "s1+=0.2");
    tl.to(q(".bf-signal, .bf-ras, .bf-a0"), { opacity: 0.22, duration: 0.6 }, "s1+=0.6");
    // 3: the pathway is up all the time: the cells keep dividing
    tl.addLabel("s2");
    tl.to(q(".bf-up-braf, .bf-up-mek, .bf-up-erk"), { opacity: 1, duration: 0.3, stagger: 0.25 }, "s2");
    tl.to(q(".bf-c-grown"), { opacity: 1, duration: 0.3, stagger: 0.22 }, "s2+=0.8");
    tl.to(q(".bf-s-grow"), { opacity: 1, duration: 0.4 }, "s2+=1");
    // 4: the drug binds BRAF V600E
    tl.addLabel("s3");
    tl.to(q(".bf-drug"), { opacity: 1, duration: 0.4 }, "s3");
    tl.from(q(".bf-drug"), { y: -44, duration: 0.7, ease: "power2.out" }, "s3");
    tl.to(q(".bf-up-braf"), { opacity: 0, duration: 0.3 }, "s3+=0.5");
    tl.to(q(".bf-braf-box"), { opacity: 0.6, duration: 0.4 }, "s3+=0.6");
    // 5: downstream goes down: the cells stop dividing
    tl.addLabel("s4");
    tl.to(q(".bf-stop"), { opacity: 1, duration: 0.3 }, "s4");
    tl.to(q(".bf-up-mek, .bf-up-erk"), { opacity: 0, duration: 0.3, stagger: 0.25 }, "s4+=0.3");
    tl.to(q(".bf-down-mek, .bf-down-erk"), { opacity: 1, duration: 0.3, stagger: 0.25 }, "s4+=0.45");
    tl.to(q(".bf-a1, .bf-a2, .bf-a3, .bf-mek, .bf-erk, .bf-divide"), { opacity: 0.28, duration: 0.5 }, "s4+=0.6");
    tl.to(q(".bf-s-grow"), { opacity: 0, duration: 0.3 }, "s4+=0.9");
    tl.to(q(".bf-s-stop"), { opacity: 1, duration: 0.4 }, "s4+=1.1");
    tl.to(q(".bf-c-first0-ring, .bf-c-first1-ring, .bf-c-grown-ring"), { opacity: 1, duration: 0.4 }, "s4+=1.1");
    // 6: weeks later the cells divide again, with the drug still bound
    tl.addLabel("s5");
    tl.to(q(".bf-s-stop, .bf-down-mek, .bf-down-erk"), { opacity: 0, duration: 0.3 }, "s5");
    tl.to(q(".bf-weeks"), { opacity: 1, duration: 0.4 }, "s5+=0.2");
    // the new cells are the resistant ones (orange ring); the cells that stopped keep their teal ring
    tl.to(q(".bf-c-regrown"), { opacity: 1, duration: 0.3, stagger: 0.3 }, "s5+=0.5");
    tl.to(q(".bf-c-regrown-ring"), { opacity: 1, duration: 0.4 }, "s5+=1.6");
    tl.to(q(".bf-s-again"), { opacity: 1, duration: 0.4 }, "s5+=1.6");
    tl.to(q(".bf-puzzle"), { opacity: 1, duration: 0.5 }, "s5+=2");
  },
};
