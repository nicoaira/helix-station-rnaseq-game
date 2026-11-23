/** Growth signalling in one cell and the response of the cells in the dish. */
import type { ReactElement, ReactNode } from "react";
import { Arrow, DrugMol, INK, Label } from "./kit";
import type { L, Q, SceneDef } from "./types";

const ACTIVE = "#8ddfff";
const MUTED = "#a5b4d3";
const DRUG = "#ffd166";
const STOP = "#ff8a8d";
const SENSITIVE = "#4fd1a5";
const RESISTANT = "#ff9f5a";
const AXIS = 228;
const NAME = 279;
const STATUS = 435;
const DISH_X = 774;

const SHAPES = {
  ras: "M-25,1 C-25,-8 -17,-15 -8,-12 C-2,-15 9,-9 16,-10 C27,-10 28,1 21,5 C17,9 4,13 -3,10 C-12,15 -25,10 -25,1 Z",
  braf: "M-27,5 C-33,2 -28,-6 -20,-7 C-16,-16 -5,-15 3,-9 C10,-16 25,-14 28,-6 C34,1 24,10 15,9 C4,16 -4,11 -10,10 C-18,13 -28,12 -27,5 Z",
  mek: "M-28,1 C-28,-7 -20,-12 -9,-10 C-2,-15 5,-13 10,-8 C22,-11 31,-3 27,5 C22,12 10,8 1,11 C-7,15 -12,8 -18,10 C-25,10 -29,5 -28,1 Z",
  erk: "M-23,0 C-28,-9 -18,-13 -10,-10 C-5,-14 4,-16 10,-9 C18,-12 29,-7 28,2 C24,8 17,13 8,9 C3,14 -7,12 -13,8 C-19,9 -24,5 -23,0 Z",
};
// Same path commands as BRAF above so the outline can change continuously.
const MUTANT = "M-22,5 C-25,2 -21,-4 -15,-5 C-23,-13 -9,-20 3,-12 C12,-20 29,-12 32,-2 C37,4 25,13 16,11 C4,17 -4,10 -10,9 C-15,15 -26,12 -22,5 Z";
type ProteinId = keyof typeof SHAPES;
type ActivityId = ProteinId | "receptor";
const ROW = { ras: 111, braf: 154, mek: 197, erk: 239 } satisfies Record<ProteinId, number>;

function Activity({ id, y, L }: { id: ActivityId; y: number; L: L }): ReactElement {
  return (
    <>
      <g className={`bf-${id}-active`} opacity={0}>
        <circle cx={AXIS + 23} cy={y - 8} r={7} fill={ACTIVE} stroke={INK} strokeWidth={1.3} />
        <path d={`M${AXIS + 19},${y - 8} h8 M${AXIS + 23},${y - 12} v8`} stroke={INK} strokeWidth={1.6} />
        <Label x={STATUS} y={y + 5} anchor="start" color={ACTIVE}>{L("active", "Active")}</Label>
      </g>
      <Label x={STATUS} y={y + 5} anchor="start" color={MUTED} className={`bf-${id}-inactive`}>
        {L("inactive", "Inactive")}
      </Label>
    </>
  );
}

function Protein({ id, label, L }: { id: ProteinId; label: ReactNode; L: L }): ReactElement {
  const y = ROW[id];
  return (
    <g>
      <path
        className={`bf-${id}-shape`}
        transform={`translate(${AXIS} ${y})`}
        d={SHAPES[id]}
        fill="#25365a"
        stroke={MUTED}
        strokeWidth={2}
      />
      <Label x={NAME} y={y + 5} size={15} anchor="start">{label}</Label>
      <Activity id={id} y={y} L={L} />
    </g>
  );
}

function Signal({ id, start, end }: { id: string; start: number; end: number }): ReactElement {
  return <Arrow x1={AXIS} y1={start} x2={AXIS} y2={end} color={ACTIVE} className={`bf-link-${id}`} opacity={0.3} />;
}

function setActivity(tl: Parameters<SceneDef["build"]>[0], q: Q, id: ActivityId, state: "active" | "inactive" | "blocked", at: string): void {
  const duration = 0.25;
  const active = state === "active";
  tl.to(q(`.bf-${id}-active`), { opacity: active ? 1 : 0, duration }, at);
  tl.to(q(`.bf-${id}-inactive`), { opacity: state === "inactive" ? 1 : 0, duration }, at);
  tl.to(q(`.bf-${id}-shape`), { attr: { fill: active ? "#36618a" : "#25365a", stroke: active ? ACTIVE : MUTED }, duration }, at);
}

function Receptor({ L }: { L: L }): ReactElement {
  return (
    <>
      <g className="bf-ligand">
        <path d={`M${AXIS},45 l10,9 -10,9 -10,-9 Z`} fill="#b89aff" stroke="#efe6ff" strokeWidth={1.7} />
        <Label x={NAME} y={54} anchor="start" color="#d9c8ff">{L("signal", "Growth signal")}</Label>
      </g>
      <path
        className="bf-receptor-shape"
        transform={`translate(${AXIS} 70)`}
        d="M-32,-12 Q-32,-22 -18,-18 L-8,-10 Q0,-1 8,-10 L18,-18 Q32,-22 32,-12 Q32,-1 15,3 L10,10 L10,19 Q0,25 -10,19 L-10,10 L-15,3 Q-32,-1 -32,-12 Z"
        fill="#25365a"
        stroke={MUTED}
        strokeWidth={2}
      />
      <Label x={NAME} y={75} size={15} anchor="start">{L("receptor", "Receptor")}</Label>
      <Activity id="receptor" y={70} L={L} />
    </>
  );
}

function Nucleus({ L }: { L: L }): ReactElement {
  return (
    <g>
      <rect x={60} y={269} width={489} height={64} rx={19} fill="#1d2148" stroke="#6476a5" strokeWidth={1.4} />
      <Label x={75} y={291} anchor="start" color={MUTED}>{L("nucleus", "Nucleus")}</Label>
      <path
        className="bf-regulator"
        d="M215,284 Q218,276 228,279 Q235,275 241,282 L239,291 Q230,296 225,290 Q214,294 215,284 Z"
        fill="#3e416d"
        stroke={MUTED}
        strokeWidth={1.6}
      />
      <Signal id="genes" start={294} end={303} />
      <g fill="none" stroke="#8eb5e1" strokeWidth={1.8}>
        <path d="M186,309 C200,309 202,323 214,323 S231,309 244,309 S260,323 273,323" />
        <path d="M186,323 C200,323 202,309 214,309 S231,323 244,323 S260,309 273,309" />
      </g>
      <rect className="bf-gene-highlight" x={217} y={306} width={24} height={20} rx={4} fill="#ffe098" fillOpacity={0.22} stroke="#ffe098" opacity={0} />
      <Label x={NAME} y={290} anchor="start">{L("regulators", "Gene regulators")}</Label>
      <Label x={NAME} y={321} anchor="start">{L("division_genes", "Cell-division genes")}</Label>
      <Label x={STATUS} y={321} anchor="start" color={ACTIVE} className="bf-expression-up" opacity={0}>{L("expression_up", "More RNA")}</Label>
      <Label x={STATUS} y={321} anchor="start" color={MUTED} className="bf-expression-down" opacity={0}>{L("expression_down", "Less RNA")}</Label>
    </g>
  );
}

const STARTING_CELLS = [5, 6];
const DIVIDED_CELLS = [1, 2, 9, 10, 4, 7];
const RESISTANT_CELLS = [0, 3, 8, 11];

function Dish({ L }: { L: L }): ReactElement {
  return (
    <g>
      <rect x={608} y={14} width={334} height={332} rx={20} fill="#111a34" stroke="#40557c" strokeWidth={1.5} />
      <Label x={630} y={38} size={16} anchor="start">{L("dish", "Cells in the dish")}</Label>
      <ellipse cx={DISH_X} cy={169} rx={140} ry={108} fill="#152a48" stroke="#8298c0" strokeWidth={2.3} />
      <ellipse cx={DISH_X} cy={169} rx={131} ry={99} fill="#172f4a" stroke="#526c96" strokeWidth={1.4} />
      {[...STARTING_CELLS, ...DIVIDED_CELLS, ...RESISTANT_CELLS].map((slot, index) => {
        const resistant = RESISTANT_CELLS.includes(slot);
        const phase = resistant ? "resistant" : index < STARTING_CELLS.length ? "first" : "divided";
        const x = DISH_X - 78 + 52 * (slot % 4);
        const y = 116 + 53 * Math.floor(slot / 4);
        return (
          <g key={slot} className={`bf-cell-${phase}`} opacity={0}>
            <circle cx={x} cy={y} r={17} fill="#214969" stroke="#8ab9dc" strokeWidth={2} />
            <ellipse cx={x - 1} cy={y + 1} rx={7} ry={8} fill="#8c80cb" />
            <circle cx={x} cy={y} r={17} fill="none" opacity={0} stroke={resistant ? RESISTANT : SENSITIVE} strokeWidth={3.5} className={`bf-ring-${phase}`} />
          </g>
        );
      })}
      <Label x={DISH_X} y={306} size={16} className="bf-dish-base" opacity={0}>{L("baseline", "Cells divide")}</Label>
      <Label x={DISH_X} y={306} size={16} className="bf-dish-growing" opacity={0}>{L("growing", "Cells keep dividing")}</Label>
      <Label x={DISH_X} y={306} size={16} color={DRUG} className="bf-dish-treated" opacity={0}>{L("treated", "Drug added")}</Label>
      <Label x={DISH_X} y={306} size={16} color={SENSITIVE} className="bf-dish-stopped" opacity={0}>{L("stopped", "Sensitive cells stop dividing")}</Label>
      <g className="bf-dish-again" opacity={0}>
        <Label x={DISH_X} y={306} size={16} color={RESISTANT}>{L("again", "Resistant cells grow again")}</Label>
        <Label x={DISH_X} y={326} color={MUTED}>{L("weeks", "Weeks later")}</Label>
      </g>
    </g>
  );
}

export const braf: SceneDef = {
  render: (L) => (
    <>
      <rect x={18} y={14} width={554} height={332} rx={20} fill="#111a34" stroke="#40557c" strokeWidth={1.5} />
      <rect x={36} y={77} width={518} height={260} rx={22} fill="#172648" />
      <path d="M63,77 H529 M63,82 H529" stroke="#58769e" strokeWidth={1.6} />
      <Label x={40} y={38} size={16} anchor="start">{L("inside", "Signalling in one cell")}</Label>
      <line x1={590} y1={22} x2={590} y2={338} stroke="#687ca8" strokeWidth={2} />

      <Receptor L={L} />
      <Signal id="ras" start={92} end={99} />
      <Protein id="ras" label="RAS" L={L} />
      <Signal id="braf" start={125} end={135} />
      <Protein id="braf" label={<><tspan className="bf-normal-name">BRAF</tspan><tspan className="bf-mutant-name" x={NAME} opacity={0}>BRAF V600E</tspan></>} L={L} />
      <Signal id="mek" start={171} end={182} />
      <Protein id="mek" label="MEK" L={L} />
      <Signal id="erk" start={211} end={224} />
      <Protein id="erk" label="ERK" L={L} />
      <Nucleus L={L} />
      <Signal id="nucleus" start={253} end={275} />

      <g className="bf-mutation" opacity={0}>
        <Label x={57} y={152} anchor="start" color="#d9c8ff">{L("v600e", "V → E at 600")}</Label>
        <path d="M58,159 H177 L201,152" fill="none" stroke="#b89aff" strokeWidth={1.4} />
      </g>
      <g className="bf-drug" opacity={0}>
        <DrugMol x={173} y={155} s={1.6} />
        <Label x={149} y={160} anchor="end" color={DRUG}>HXS-6014</Label>
      </g>
      <Label x={STATUS} y={ROW.braf + 5} anchor="start" color={DRUG} className="bf-blocked" opacity={0}>{L("blocked", "Blocked")}</Label>
      <path className="bf-stop" opacity={0} d={`M${AXIS - 6},170 l12,12 m0,-12 l-12,12`} stroke={STOP} strokeWidth={3} strokeLinecap="round" />
      {[70, ROW.ras, ROW.mek, ROW.erk].map((y) => (
        <Label key={y} x={STATUS} y={y + 5} anchor="start" color={DRUG} className="bf-unknown" opacity={0}>{L("unknown", "Unknown")}</Label>
      ))}
      <Dish L={L} />
    </>
  ),
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".bf-ligand"), { y: -14, opacity: 0, duration: 0.55 }, "s0");
    setActivity(tl, q, "receptor", "active", "s0+=0.52");
    setActivity(tl, q, "ras", "active", "s0+=0.74");
    setActivity(tl, q, "braf", "active", "s0+=0.96");
    setActivity(tl, q, "mek", "active", "s0+=1.18");
    setActivity(tl, q, "erk", "active", "s0+=1.4");
    tl.to(q(".bf-link-ras, .bf-link-braf, .bf-link-mek, .bf-link-erk, .bf-link-nucleus, .bf-link-genes"),
      { opacity: 1, duration: 0.2, stagger: 0.22 }, "s0+=0.6");
    tl.to(q(".bf-regulator"), { attr: { fill: "#437aa0", stroke: ACTIVE }, duration: 0.25 }, "s0+=1.55");
    tl.to(q(".bf-gene-highlight, .bf-expression-up"), { opacity: 1, duration: 0.32 }, "s0+=1.73");
    tl.to(q(".bf-cell-first"), { opacity: 1, duration: 0.32, stagger: 1.75 }, "s0");
    tl.to(q(".bf-dish-base"), { opacity: 1, duration: 0.3 }, "s0+=1.8");

    tl.addLabel("s1");
    tl.to(q(".bf-ligand, .bf-normal-name"), { opacity: 0, duration: 0.3 }, "s1");
    setActivity(tl, q, "receptor", "inactive", "s1");
    setActivity(tl, q, "ras", "inactive", "s1+=0.12");
    tl.to(q(".bf-link-ras, .bf-link-braf"), { opacity: 0.3, duration: 0.3 }, "s1");
    tl.to(q(".bf-braf-shape"), { attr: { d: MUTANT }, duration: 0.65, ease: "power2.inOut" }, "s1+=0.15");
    tl.to(q(".bf-mutant-name, .bf-mutation"), { opacity: 1, duration: 0.38 }, "s1+=0.45");

    tl.addLabel("s2");
    tl.to(q(".bf-dish-base"), { opacity: 0, duration: 0.25 }, "s2");
    tl.to(q(".bf-cell-divided"), { opacity: 1, duration: 0.3, stagger: 0.16 }, "s2");
    tl.to(q(".bf-dish-growing"), { opacity: 1, duration: 0.3 }, "s2+=0.55");

    tl.addLabel("s3");
    tl.to(q(".bf-dish-growing, .bf-mutation"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".bf-dish-treated"), { opacity: 1, duration: 0.3 }, "s3+=0.25");
    tl.to(q(".bf-drug"), { opacity: 1, duration: 0.3 }, "s3");
    tl.from(q(".bf-drug"), { x: -38, duration: 0.65, ease: "power2.out" }, "s3");
    setActivity(tl, q, "braf", "blocked", "s3+=0.6");
    tl.to(q(".bf-blocked, .bf-stop"), { opacity: 1, duration: 0.3 }, "s3+=0.65");
    tl.to(q(".bf-link-mek"), { opacity: 0.25, duration: 0.3 }, "s3+=0.65");

    tl.addLabel("s4");
    setActivity(tl, q, "mek", "inactive", "s4");
    setActivity(tl, q, "erk", "inactive", "s4+=0.22");
    tl.to(q(".bf-regulator"), { attr: { fill: "#3e416d", stroke: MUTED }, duration: 0.3 }, "s4+=0.43");
    tl.to(q(".bf-link-erk, .bf-link-nucleus, .bf-link-genes"), { opacity: 0.3, duration: 0.2, stagger: 0.18 }, "s4+=0.15");
    tl.to(q(".bf-gene-highlight, .bf-expression-up, .bf-dish-treated"), { opacity: 0, duration: 0.3 }, "s4+=0.45");
    tl.to(q(".bf-expression-down, .bf-dish-stopped, .bf-ring-first, .bf-ring-divided"), { opacity: 1, duration: 0.4 }, "s4+=0.7");

    tl.addLabel("s5");
    // The growth signal in the resistant cells is still a question for the player.
    tl.to(q(".bf-dish-stopped, .bf-receptor-inactive, .bf-ras-inactive, .bf-mek-inactive, .bf-erk-inactive, .bf-expression-down"),
      { opacity: 0, duration: 0.3 }, "s5");
    tl.to(q(".bf-unknown"), { opacity: 1, duration: 0.3 }, "s5+=0.3");
    tl.to(q(".bf-cell-resistant, .bf-ring-resistant"), { opacity: 1, duration: 0.35, stagger: 0.15 }, "s5+=0.25");
    tl.to(q(".bf-dish-again"), { opacity: 1, duration: 0.35 }, "s5+=0.8");
  },
};
