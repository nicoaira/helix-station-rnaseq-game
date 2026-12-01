/**
 * The station world: one open-plan Act I lab plus the pipeline chambers,
 * drawn in 3/4 top-down view with procedural art (see gfx/). Characters
 * walk with animated legs; depth follows the feet so you can walk behind
 * benches. Text-heavy UI lives in the React overlay (ADR-0001).
 */
import * as Phaser from "phaser";
import { carriedDrive, CHECKPOINTS, CONTRAST, doorOpen, driveInHands, partKey, SAMPLES, sequenceDone, stationForNextPart, t, type DriveContent } from "@ttt/shared";
import { useAccount } from "../account";
import { bus } from "../bus";
import { CONTENT, SEQUENCES, STATIONS, uiText } from "../content";
import { me, useStore } from "../store";
import { FEET, FH, HEAD_TOP } from "./gfx/characters";
import { hasPilotNpc, PILOT_CARRY_TOP, PILOT_HEAD_TOP, PILOT_ORIGIN, pilotStrideLift } from "./gfx/pilotCharacters";
import { getRes } from "./gfx/paint";
import { col, PX, Pix } from "./gfx/pixel";
import {
  buildGrid,
  CONDUIT_NODES,
  conduitSegment,
  type ConduitNode,
  OBSERVATORY_NODES,
  Cell,
  type CellType,
  DECALS,
  type Dir,
  doorCells,
  type DoorDef,
  DOORS,
  EXTRAS,
  findPath,
  hatchAt,
  hatchToward,
  HATCHES,
  MAP_FLOORS,
  MAP_H,
  MAP_W,
  mapFloorAt,
  MULTIQC_PASSAGE,
  OBSERVATORY_WAY_DOWN,
  PROP_KINDS,
  PROPS,
  roomAt,
  roomCenter,
  ROOMS,
  SAMPLE_RUG,
  SPAWN,
  STATION_SPOTS,
  TILE,
  WALL_DECOR,
  type Tile,
} from "./map";
import { CART_H, CART_WHEEL_Y, cartCradleRise, TABLE_PAD, TABLE_RISE } from "./gfx/conduit";
import { PROP_ANIM } from "./gfx/props";
import { LOOP_FPS } from "./loop";
import { CARTRIDGE_TRIP_MS, type MetroLine, nextPanelStep, PANEL_PX, PANEL_STEP_MS, panelGoesBack, panelState, type PanelState, pipePorts } from "./panels";
import { buildWorldTextures, CONSOLE_RISE_W, COUNT_CARTRIDGE_KEY, decalTexture, decorKey, doorKey, kmerTexture, metroTexture, propTexture, rackTexture, SEQ_RISE_W, setTextRes, stationTexture, tableTexture, tagScale, tagTexture, traineeCharacter, themeAt, wallCapsKey } from "./textures";

const PLAYER_SPEED = 150;
const doorId = (d: DoorDef): string => `${d.x},${d.y}`;
/** Extra camera room above the map so the HUD never hides the top wall. */
const TOP_PAD = 56;
/** Screen pixels covered by the HUD (top) and the interaction prompt (bottom). */
const PROMPT_PX = 74;

/** Screen pixels covered by the HUD at the top (measured: its plates grow with the screen size). */
let hudCache = { at: 0, px: 72 };
function hudPx(): number {
  const now = performance.now();
  if (now - hudCache.at > 500) {
    const hud = document.querySelector<HTMLElement>("[data-testid=hud], .hud");
    hudCache = { at: now, px: hud ? Math.max(48, Math.ceil(hud.getBoundingClientRect().bottom)) : 72 };
  }
  return hudCache.px;
}

/** True while the keyboard belongs to a form control. */
function formFocused(): boolean {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName) || el.isContentEditable);
}
const T = TILE;

interface StationRuntime {
  id: string;
  /** False for the spots where a roaming character (Dr. Vega) is not standing right now. */
  on: boolean;
  /** Feet-space rectangle where pressing E uses the station. */
  zone: Phaser.Geom.Rectangle;
  use: { x: number; y: number };
  /** Anchor above which the name tag and the objective marker float. */
  top: { x: number; y: number };
  /** What a click or tap on the station covers: its footprint and the machine or person standing on it. */
  click: Phaser.Geom.Rectangle;
}

/** A walk started by a click or tap: way points in world pixels, and the station to use on arrival. */
interface AutoWalk {
  pts: Array<{ x: number; y: number }>;
  i: number;
  use: string | null;
  /** Milliseconds without progress (something is in the way): the walk is given up. */
  stalled: number;
}

interface Turner {
  sprite: Phaser.GameObjects.Sprite;
  key: string;
  x: number;
  y: number;
  facing: Dir;
}

/** Conduit colours: dark until a station's tool has been run by hand, then green. */
const CONDUIT_OFF = 0x3c4458;
const CONDUIT_ON = 0x5df2a4;
const CART_SPEED = 95;
/** What the courier cart carries after passing each Conduit node. */
const CART_LOAD: readonly DriveContent[] = ["raw", "raw", "trimmed", "bam", "counts", "counts"];
const SAMPLE_RACK_MASK = SAMPLES.reduce((mask, sample, i) => mask | (sample.condition === CONTRAST.target ? 1 << i : 0), 0);

const BLOCKING: readonly CellType[] = [Cell.VOID, Cell.WALL, Cell.PROP, Cell.WATER];

/** Where to go for a checkpoint: the character who explains, then the computer, then the character again (parts.ts). */
function stationForCheckpoint(cp: string, p: { checkpoints: readonly string[]; parts?: readonly string[] }): string | null {
  const seq = [...SEQUENCES.values()].find((s) => s.completes === cp);
  if (!seq) return null;
  return stationForNextPart([...STATIONS.values()], seq, p)?.id ?? null;
}

function dirFrom(dx: number, dy: number, current: Dir): Dir {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return current;
  if (Math.abs(dx) > Math.abs(dy) + 0.01) return dx < 0 ? "left" : "right";
  if (Math.abs(dy) > Math.abs(dx) + 0.01) return dy < 0 ? "up" : "down";
  return (current === "left" || current === "right") && Math.sign(dx) === (current === "left" ? -1 : 1) ? current : dx < 0 ? "left" : "right";
}

/** A floor line in world pixels: its points, the distance at each point and at each node, and each node's segment. */
interface FloorRoute {
  pts: Array<[number, number]>;
  cum: number[];
  stops: number[];
  total: number;
  /** For each node, the first and last point (indexes into `pts`) of the segment that leads to it. */
  seg: Array<[number, number]>;
}

function routeOf(nodes: readonly ConduitNode[]): FloorRoute {
  const pts: Array<[number, number]> = [];
  const stops: number[] = [];
  const cum: number[] = [];
  const seg: Array<[number, number]> = [];
  let total = 0;
  nodes.forEach((_, i) => {
    const from = Math.max(0, pts.length - 1);
    for (const [x, y] of conduitSegment(i, nodes)) {
      const p: [number, number] = [x * TILE, y * TILE];
      const last = pts[pts.length - 1];
      if (last && last[0] === p[0] && last[1] === p[1]) continue;
      if (last) total += Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]);
      pts.push(p);
      cum.push(total);
    }
    stops.push(total);
    seg.push([from, pts.length - 1]);
  });
  return { pts, cum, stops, total, seg };
}

export class WorldScene extends Phaser.Scene {
  private feet!: Phaser.GameObjects.Zone;
  private player!: Phaser.GameObjects.Sprite;
  private facing: Dir = "down";
  /** Sprite sheet of the trainee. */
  private avatar = "";
  private collisionLayers = new Map<number, Phaser.Tilemaps.TilemapLayer>();
  private stars!: Phaser.GameObjects.TileSprite;
  /** Brighter stars and a far planet, scrolled faster for depth; they twinkle slowly. */
  private starsNear!: Phaser.GameObjects.TileSprite;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private stations: StationRuntime[] = [];
  private turners: Turner[] = [];
  /** Everyone who stands at a station (keepers and robots): the speech bubble appears beside the one in reach. */
  private people: Phaser.GameObjects.Sprite[] = [];
  /** Spots of the characters who are in one place at a time (Dr. Vega): only the spot where the trainee needs them is shown. */
  private roamers: Array<{ id: string; who: string; sprite: Phaser.GameObjects.Sprite; tag: Phaser.GameObjects.Image; tx: number; ty: number; zone: string | null }> = [];
  private roamAt = new Map<string, string>();
  private bubble!: Phaser.GameObjects.Image;
  /** Time (ms) at which the trainee last reached a checkpoint: they hop twice (not with reduced motion). */
  private hopAt = -1e9;
  private nCheckpoints = -1;
  private doorImgs: Array<{ door: DoorDef; img: Phaser.GameObjects.Image; theme: ReturnType<typeof themeAt> }> = [];
  private doorState = new Map<string, boolean>();
  private marker!: Phaser.GameObjects.Image;
  private ring!: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Image;
  private objective: string | null = null;
  /** Station name tags; `baseY` is where the tag belongs (it may slide down to stay clear of the HUD). */
  private tags: Array<{ img: Phaser.GameObjects.Image; rect: Phaser.Geom.Rectangle; id: string; text: string; accent: string; baseY: number }> = [];
  // the Conduit (ADR-0007)
  private conduit!: Phaser.GameObjects.Graphics;
  private conduitLit = "";
  /** Lit Conduit nodes control how far the data packets travel. */
  private litNodes: boolean[] = [];
  /** Little glowing data packets running along the lit Conduit (none with reduced motion). */
  private packets: Phaser.GameObjects.Image[] = [];
  /** Ambient life: dust motes in window light, sparkles around the Oracle (none with reduced motion). */
  private motes: Array<{ img: Phaser.GameObjects.Image; x0: number; y0: number; w: number; h: number; phase: number; speed: number }> = [];
  private sparkles: Array<{ img: Phaser.GameObjects.Image; cx: number; cy: number; phase: number }> = [];
  private drive!: Phaser.GameObjects.Image;
  private driveKind: DriveContent | null = null;
  private cart!: Phaser.GameObjects.Sprite;
  private cartDrive!: Phaser.GameObjects.Image;
  /** Sample tubes carried in a rack during the wet lab (after the split, until they go into the sequencer). */
  private rack!: Phaser.GameObjects.Image;
  private hasRack = false;
  private sampleTable!: Phaser.GameObjects.Image;
  private robot: { sprite: Phaser.GameObjects.Sprite; x: number; y: number } | null = null;
  /** The Command Deck's metro-map panels and the count cartridge (ADR-0019, decisions 9–10). */
  private metro: Partial<Record<MetroLine, { img: Phaser.GameObjects.Image; w: number }>> = {};
  private panelShown: PanelState = { rnaseq: 0, de: 0, docked: false };
  /** A panel step is playing (a room about to light, or the cartridge on its way). */
  private panelBusy = false;
  private panelTimer: Phaser.Time.TimerEvent | null = null;
  private cartridge: Phaser.GameObjects.Image | null = null;
  private cartridgePath = { x0: 0, x1: 0, y: 0 };
  /** The MultiQC Room's screen wall: dark until the first launch (ADR-0020, decision 4). */
  private screenWalls: Array<{ img: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image; key: string }> = [];
  private screensLit: boolean | null = null;
  /** The floor glow under that wall: shown only while the screens are lit. */
  private screenGlows: Phaser.GameObjects.Image[] = [];
  private cartOn = false;
  private cartDist = 0;
  private cartPause = 0;
  private cartStop = 0;
  /** Courier route (the Conduit) in world pixels, with the distance at which each node is reached. */
  private route: FloorRoute = { pts: [], cum: [], stops: [], total: 0, seg: [] };
  /** The Observatory line (ADR-0019): drawn like the Conduit; no cart or packets run on it. */
  private obsRoute: FloorRoute = { pts: [], cum: [], stops: [], total: 0, seg: [] };
  private reduced = false;
  private inputOn = true;
  /** Click-to-move: the walk in progress, the mark on its destination, the tile grid it is planned on. */
  private auto: AutoWalk | null = null;
  private moveMark!: Phaser.GameObjects.Image;
  private grid: CellType[][] = [];
  /** The avatar's velocity, eased towards the keys or the walk (a short run-up and a short stop). */
  private vel = { x: 0, y: 0 };
  private near: string | null = null;
  private room = "";
  private unsub: Array<() => void> = [];
  /** True once create() has finished (textures built, player placed). */
  ready = false;

  constructor() {
    super("world");
  }

  create(): void {
    this.reduced = useStore.getState().ui.reducedMotion;
    const zoom = this.zoomFor(this.scale.height);
    const R = getRes();
    setTextRes(zoom * (window.devicePixelRatio || 1));
    const t0 = performance.now();
    buildWorldTextures(this, CONTENT.stations);
    if (import.meta.env.DEV) console.info(`[world] textures built in ${Math.round(performance.now() - t0)} ms at ${R}x`);
    this.physics.world.setBounds(0, 0, MAP_W * T, MAP_H * T);

    this.stars = this.add.tileSprite(-200, -200, MAP_W * T + 400, MAP_H * T + 400, "starfield").setOrigin(0).setTileScale(1 / R).setDepth(-1000);
    this.starsNear = this.add.tileSprite(-200, -200, MAP_W * T + 400, MAP_H * T + 400, "starfield-near").setOrigin(0).setTileScale(1 / R).setDepth(-999);
    if (!this.reduced) this.tweens.add({ targets: this.starsNear, alpha: { from: 1, to: 0.55 }, duration: 2300, yoyo: true, repeat: -1, ease: "Stepped", easeParams: [4] });
    this.buildRooms(R);
    this.buildProps(R);
    this.buildStations(R);
    this.buildSampleTable(R);
    this.buildCollision();
    this.buildAmbient();

    // player: a small physics body at the feet + the animated sprite
    const start = this.startTile();
    const px = start.tx * T + T / 2;
    const py = start.ty * T + T / 2 + 4;
    this.feet = this.add.zone(px, py, 14, 8);
    this.physics.add.existing(this.feet);
    const body = this.feet.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    for (const layer of this.collisionLayers.values()) this.physics.add.collider(this.feet, layer);
    const st = useStore.getState();
    this.avatar = traineeCharacter(this, st.ui.avatar, this.reduced);
    this.player = this.add.sprite(px, py + 3, this.avatar, 0).setOrigin(0.5, PILOT_ORIGIN).setScale(1 / R);
    this.player.play(`${this.avatar}-idle-down`);

    // the Conduit: floor line + nodes, the carried data drive, the courier cart
    this.conduit = this.add.graphics().setDepth(-59);
    if (!this.textures.exists("packet")) {
      const pk = new Pix(4, 4);
      pk.rect(0, 1, 4, 2, col("#5df2a4")).rect(1, 0, 2, 4, col("#5df2a4")).rect(1, 1, 2, 2, col("#e8fff4"));
      this.textures.addCanvas("packet", pk.toCanvas());
    }
    if (!this.reduced) for (let k = 0; k < 5; k++) this.packets.push(this.add.image(0, 0, "packet").setScale(PX).setDepth(-57).setVisible(false));
    this.buildRoute();
    this.drive = this.add.image(px, py, "drive-raw").setOrigin(0.5, 1).setScale(1 / R).setVisible(false);
    this.rack = this.add.image(px, py, rackTexture(this, SAMPLE_RACK_MASK)).setOrigin(0.5, 1).setScale(1 / R).setVisible(false);
    this.cart = this.add.sprite(0, 0, "cart-side", 0).setOrigin(0.5, CART_WHEEL_Y / CART_H).setScale(1 / R).setVisible(false);
    this.cartDrive = this.add.image(0, 0, "drive-raw").setOrigin(0.5, 1).setScale(1 / R).setVisible(false);

    // objective marker + ring (no pulsing when the player prefers reduced motion)
    this.ring = this.add.image(0, 0, "ring").setScale(1 / R).setDepth(-85).setVisible(false);
    if (!this.reduced) this.tweens.add({ targets: this.ring, alpha: { from: 0.35, to: 1 }, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.marker = this.add.image(0, 0, "marker").setScale(1 / R).setDepth(9500).setVisible(false);
    this.arrow = this.add.image(0, 0, "arrow").setScale(1 / R).setDepth(9600).setVisible(false);
    if (!this.textures.exists("bubble")) {
      // a small speech bubble with three dots: "you can talk to me"
      const b = new Pix(15, 12);
      b.stamp(
        ["..wwwwwwwww..", ".wwwwwwwwwww.", "wwwwwwwwwwwww", "wwdwwwdwwwdww", "wwwwwwwwwwwww", ".wwwwwwwwwww.", "..wwwwwwwww..", "..www........", "..w.........."],
        { w: col("#fff4dc"), d: col("#3b2620") },
        1,
        1,
      );
      b.outline(col("#3b2620"));
      this.textures.addCanvas("bubble", b.toCanvas());
    }
    this.bubble = this.add.image(0, 0, "bubble").setScale(PX).setOrigin(0, 1).setDepth(9400).setVisible(false);

    this.focusFloor();
    this.scale.on("resize", () => { if (this.cameras.main) this.focusFloor(); });

    const kb = this.input.keyboard!;
    kb.disableGlobalCapture();
    this.keys = kb.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE", false) as Record<string, Phaser.Input.Keyboard.Key>;
    const tryInteract = () => {
      if (this.inputOn && this.near && !formFocused()) bus.emit("interact", { stationId: this.near });
    };
    this.keys.E!.on("down", tryInteract);
    this.keys.SPACE!.on("down", tryInteract);

    // click or tap: walk there; on a station, walk to it and use it
    if (!this.textures.exists("movemark")) {
      // a small ring on the floor where the walk will end: cream, with an ink line under it
      const mk = new Pix(13, 8);
      mk.ring(6.5, 4.5, 6, 3, col("#3b2620"));
      mk.ring(6.5, 3.5, 6, 3, col("#fff4dc"));
      mk.px(6, 3, col("#fff4dc")).px(6, 4, col("#3b2620"));
      this.textures.addCanvas("movemark", mk.toCanvas());
    }
    this.moveMark = this.add.image(0, 0, "movemark").setScale(PX).setDepth(-84).setVisible(false);
    if (!this.reduced) this.tweens.add({ targets: this.moveMark, alpha: { from: 1, to: 0.45 }, duration: 420, yoyo: true, repeat: -1, ease: "Stepped", easeParams: [2] });
    this.input.on("pointerdown", (ptr: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length || (!ptr.wasTouch && ptr.button !== 0)) return;
      this.walkTo(ptr.worldX, ptr.worldY);
    });
    this.input.on("pointermove", (ptr: Phaser.Input.Pointer) => {
      const tile = { tx: Math.floor(ptr.worldX / T), ty: Math.floor(ptr.worldY / T) };
      const on = this.inputOn && (!!this.stationAt(ptr.worldX, ptr.worldY) || !!this.hatchUnderPointer(ptr.worldX, ptr.worldY) || !!hatchAt(tile));
      this.game.canvas.style.cursor = on ? "pointer" : "";
    });

    this.unsub.push(
      bus.on("inputEnabled", ({ enabled }) => {
        this.inputOn = enabled;
        // Key-ups are lost while the keyboard is paused: forget every held key both ways,
        // or the avatar keeps walking and the next E press is swallowed.
        if (this.input?.keyboard) {
          this.input.keyboard.resetKeys();
          this.input.keyboard.enabled = enabled;
        }
        if (this.feet?.body) (this.feet.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        this.vel = { x: 0, y: 0 };
        this.cancelWalk();
      }),
      bus.on("teleport", ({ roomId }) => {
        if (!this.feet?.body) return;
        this.jumpToTile(roomCenter(roomId));
      }),
      useAccount.subscribe((now, previous) => {
        if (now.session?.maxAct !== previous.session?.maxAct || now.session?.rooms !== previous.session?.rooms) this.syncDoors();
      }),
      useStore.subscribe(() => {
        this.checkCelebrate();
        this.syncDoors();
        this.syncConduit();
        this.syncPanels();
        this.syncScreens();
        this.updateObjective();
      }),
    );
    const cleanup = () => {
      this.unsub.forEach((u) => u());
      this.unsub = [];
    };
    // StrictMode mounts the game twice in development: listen for both events.
    this.events.once("shutdown", cleanup);
    this.events.once("destroy", cleanup);
    this.nCheckpoints = me(useStore.getState().game)?.checkpoints.length ?? 0;
    this.syncDoors(true);
    this.syncConduit(true);
    this.syncPanels(true);
    this.syncScreens();
    this.updateObjective();
    this.ready = true;
  }

  // ------------------------------------------------------------ building

  private buildRooms(R: number): void {
    for (const floor of MAP_FLOORS) this.add.image(0, floor.top * T, wallCapsKey(floor.top)).setOrigin(0).setScale(1 / R).setDepth(-65);
    const sh = this.add.graphics().setDepth(-95);
    for (const room of ROOMS) {
      const { x0, y0, x1, y1 } = room.rect;
      const w = x1 - x0 + 1;
      const h = y1 - y0 + 1;
      // repeats are anchored to the world (tile position in texture pixels), so rooms show different parts of them
      this.add.tileSprite(x0 * T, y0 * T, w * T, h * T, `floor-${room.floor}`).setOrigin(0).setTileScale(1 / R).setTilePosition(x0 * T * R, y0 * T * R).setDepth(-100);
      this.add.tileSprite(x0 * T, (y0 - 2) * T, w * T, 2 * T, `wall-${room.theme}`).setOrigin(0).setTileScale(1 / R).setTilePosition(x0 * T * R, 0).setDepth(-80);
      // shadow cast by the walls onto the floor: three fading art-pixel rows under the top wall,
      // one column along the left wall (the light comes from the top left)
      sh.fillStyle(0x2a1c26, 0.24);
      sh.fillRect(x0 * T, y0 * T, w * T, PX * 2);
      sh.fillStyle(0x2a1c26, 0.12);
      sh.fillRect(x0 * T, y0 * T + PX * 2, w * T, PX);
      sh.fillStyle(0x2a1c26, 0.06);
      sh.fillRect(x0 * T, y0 * T + PX * 3, w * T, PX);
      sh.fillStyle(0x2a1c26, 0.14);
      sh.fillRect(x0 * T, y0 * T + PX * 3, PX, h * T - PX * 3);
    }
    for (const d of DOORS) {
      const theme = themeAt(d.kind === "side" ? d.x - 1 : d.x, d.kind === "side" ? d.y : d.y + 3);
      const img = this.add.image(d.x * T, d.y * T, doorKey(d.kind, d.len, false, theme)).setOrigin(0).setScale(1 / R).setDepth(-60);
      this.doorImgs.push({ door: d, img, theme });
    }
    for (const hatch of HATCHES) {
      const text = uiText(hatch.cp ? "launch_door_locked" : "launch_door_exit");
      const accent = "#7fd6e6";
      const tag = tagTexture(this, hatch.id, text, accent);
      const x = (hatch.sign.tx + 0.5) * T;
      const y = hatch.sign.ty * T;
      const img = this.add.image(x, y, tag.key).setOrigin(0.5, 1).setScale(tagScale()).setDepth(9000);
      this.tags.push({ img, id: hatch.id, text, accent, rect: new Phaser.Geom.Rectangle(x - tag.w / 2, y - tag.h, tag.w, tag.h), baseY: y });
    }
    for (const w of WALL_DECOR) {
      const img = this.add.image(w.tx * T, w.ty * T, decorKey(w)).setOrigin(0).setScale(1 / R).setDepth(-70);
      if (w.kind === "metro_rnaseq") this.metro.rnaseq = { img, w: w.w * 16 };
      if (w.kind === "metro_de") this.metro.de = { img, w: w.w * 16 };
      if (w.kind === "count_pipe") {
        // the cartridge rides in the glass tube, from under Salmon's node to the right panel's entry
        const ports = pipePorts();
        const y = (w.ty * 16 + (PANEL_PX.pipeTop + PANEL_PX.pipeBottom + 1) / 2) * PX;
        this.cartridgePath = { x0: (w.tx * 16 + ports.left + 0.5) * PX, x1: (w.tx * 16 + ports.right + 0.5) * PX, y };
        this.cartridge = this.add.image(this.cartridgePath.x0, y, COUNT_CARTRIDGE_KEY).setScale(1 / R).setDepth(-69).setVisible(false);
      }
    }
    // a screen wall's floor glow (same columns, the row of its use spot) follows the wall: dark until the first launch
    const walls = Object.values(STATION_SPOTS).filter((s) => s.look === "screen_wall" && s.wall);
    this.screenGlows = [];
    for (const d of DECALS) {
      const img = this.add.image(d.tx * T, d.ty * T, `decal-${d.kind}-${d.w}x${d.d}`).setOrigin(0).setScale(1 / R).setDepth(-90);
      if (d.kind === "screen_glow" && walls.some((s) => s.wall!.tx === d.tx && s.wall!.w === d.w && s.ty === d.ty)) this.screenGlows.push(img);
    }
  }

  private buildProps(R: number): void {
    for (const p of PROPS) {
      const k = PROP_KINDS[p.kind];
      const tex = propTexture(p.kind);
      const bottom = (p.ty + k.d) * T;
      // animated props (blinking racks, the river, the volcano…) loop their idle frames; still with reduced motion
      const animated = !this.reduced && this.anims.exists(`${tex.key}-idle`);
      const obj = animated ? this.add.sprite(p.tx * T - tex.pad, p.ty * T - tex.rise, tex.key, 0) : this.add.image(p.tx * T - tex.pad, p.ty * T - tex.rise, tex.key, PROP_ANIM[p.kind] ? 0 : undefined);
      if (animated) {
        (obj as Phaser.GameObjects.Sprite).play({ key: `${tex.key}-idle`, startFrame: (p.tx + p.ty) % (PROP_ANIM[p.kind]?.frames ?? 1) });
      }
      obj
        .setOrigin(0)
        .setScale(1 / R)
        .setDepth(p.kind === "river" ? -88 : k.block ? bottom : bottom - 12);
    }
  }

  private buildStations(R: number): void {
    this.screenWalls = [];
    this.screensLit = null;
    for (const st of CONTENT.stations) {
      const spot = STATION_SPOTS[st.id];
      if (!spot) continue;
      const cx = (spot.tx + Math.max(spot.w, 1) / 2) * T;
      let topY: number;
      let person: Phaser.GameObjects.Sprite | null = null;
      if (spot.wall) {
        const img =
          spot.look === "screen_wall" && !this.reduced
            ? this.add.sprite(spot.wall.tx * T, (spot.ty - 2) * T, stationTexture(st.id), 0).play(`${stationTexture(st.id)}-idle`)
            : this.add.image(spot.wall.tx * T, (spot.ty - 2) * T, stationTexture(st.id));
        img.setOrigin(0).setScale(1 / R).setDepth(-70);
        if (spot.look === "screen_wall") this.screenWalls.push({ img, key: stationTexture(st.id) });
        topY = (spot.ty - 2) * T + 6;
      } else if (spot.look === "tube_table") {
        // Leave room for the full rack drawn by buildSampleTable.
        topY = spot.ty * T - (TABLE_RISE + 1) * PX;
      } else if (spot.look === "sequencer" || spot.look === "console") {
        const rise = spot.look === "sequencer" ? SEQ_RISE_W : CONSOLE_RISE_W;
        const obj = this.reduced
          ? this.add.image(spot.tx * T - PX, spot.ty * T - rise, stationTexture(st.id), 0)
          : this.add.sprite(spot.tx * T - PX, spot.ty * T - rise, stationTexture(st.id), 0).play({ key: `${stationTexture(st.id)}-idle`, startFrame: spot.tx % 2 });
        obj.setOrigin(0).setScale(1 / R).setDepth((spot.ty + spot.d) * T);
        // tags sit just above the machine itself (the textures have head-room above it)
        topY = spot.ty * T - (spot.look === "sequencer" ? 54 : 30);
      } else {
        const id = spot.sprite ?? st.id;
        const key = `ch-${id}`;
        const pilot = hasPilotNpc(id);
        const fx = cx;
        const fy = spot.ty * T + 26;
        const s = this.add.sprite(fx, fy, key, 0).setOrigin(0.5, pilot ? PILOT_ORIGIN : FEET / FH).setScale(1 / R).setDepth(fy);
        this.people.push(s);
        person = s;
        if (spot.look === "npc") {
          s.play(`${key}-idle-down`);
          this.turners.push({ sprite: s, key, x: fx, y: fy, facing: "down" });
        } else s.play(`${key}-idle`);
        if (spot.look === "oracle" && !this.reduced) this.tweens.add({ targets: s, y: fy - 3, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        topY = fy - (spot.look === "robot" ? 44 : (pilot ? PILOT_HEAD_TOP : HEAD_TOP) + 4);
      }
      // name tag (text from content)
      const accent = st.color ?? "#5ad1c8";
      const tag = tagTexture(this, st.id, t(st.name), accent);
      const tagImg = this.add.image(cx, topY, tag.key).setOrigin(0.5, 1).setScale(tagScale()).setDepth(9000).setAlpha(0.95);
      this.tags.push({ img: tagImg, rect: new Phaser.Geom.Rectangle(cx - tag.w / 2, topY - tag.h, tag.w, tag.h), id: st.id, text: t(st.name), accent, baseY: topY });
      // where pressing E works: one tile around the footprint (or two rows in front of a wall
      // station), plus a little slack so nobody has to stand pixel-perfect
      const slack = 10;
      const zone = spot.wall
        ? new Phaser.Geom.Rectangle(spot.wall.tx * T - slack, spot.ty * T, spot.wall.w * T + 2 * slack, 2 * T + slack)
        : new Phaser.Geom.Rectangle((spot.tx - 1) * T - slack, (spot.ty - 1) * T - slack, (spot.w + 2) * T + 2 * slack, (spot.d + 2) * T + 2 * slack);
      // a click or tap anywhere on the station (the wall screen, the machine, the person) walks there and uses it
      const above = spot.tx * T === 0 ? 0 : Math.max(0, spot.ty * T - topY);
      const sideSlack = spot.look === "tube_table" ? TABLE_PAD * PX : 2;
      const click = spot.wall
        ? new Phaser.Geom.Rectangle(spot.wall.tx * T, (spot.ty - 2) * T, spot.wall.w * T, 2 * T)
        : new Phaser.Geom.Rectangle(spot.tx * T - sideSlack, spot.ty * T - above, Math.max(spot.w, 1) * T + 2 * sideSlack, Math.max(spot.d, 1) * T + above);
      // the objective marker floats just above the name tag
      this.stations.push({ id: st.id, on: true, zone, use: { x: spot.use.tx * T + T / 2, y: spot.use.ty * T + T / 2 }, top: { x: cx, y: topY - tag.h - 16 }, click });
      if (spot.roams && person) this.roamers.push({ id: st.id, who: spot.roams, sprite: person, tag: tagImg, tx: spot.tx, ty: spot.ty, zone: roomAt(spot.tx, spot.ty) });
    }
    for (const e of EXTRAS) {
      const key = `ch-${e.id}`;
      if (!this.textures.exists(key)) continue;
      const fx = e.tx * T + T / 2;
      const fy = e.ty * T + 26;
      const s = this.add.sprite(fx, fy, key, 0).setOrigin(0.5, hasPilotNpc(e.id) ? PILOT_ORIGIN : FEET / FH).setScale(1 / R).setDepth(fy);
      this.people.push(s);
      if (this.anims.exists(`${key}-idle-down`)) {
        s.play(`${key}-idle-down`);
        this.turners.push({ sprite: s, key, x: fx, y: fy, facing: "down" });
      } else {
        // not a walking character (the Oracle): its own idle animation, gently floating
        s.play(`${key}-idle`);
        if (!this.reduced) this.tweens.add({ targets: s, y: fy - 3, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      }
    }
  }

  private buildSampleTable(R: number): void {
    const rug = SAMPLE_RUG;
    this.add.image(rug.tx * T, rug.ty * T, decalTexture(this, "rug_lab", rug.w, rug.d)).setOrigin(0).setScale(1 / R).setDepth(-90);
    const table = STATION_SPOTS.board!;
    this.sampleTable = this.add
      .image(table.tx * T - TABLE_PAD * PX, table.ty * T - TABLE_RISE * PX, tableTexture(this, true, SAMPLE_RACK_MASK))
      .setOrigin(0)
      .setScale(1 / R)
      .setDepth((table.ty + 1) * T);
  }

  private buildCollision(): void {
    const grid = buildGrid();
    this.grid = grid;
    const data = grid.map((row) => row.map((c) => (BLOCKING.includes(c) || c === Cell.DOOR ? 1 : 0)));
    if (!this.textures.exists("coll")) {
      const c = document.createElement("canvas");
      c.width = T * 2;
      c.height = T;
      this.textures.addCanvas("coll", c);
    }
    for (const { top, height } of MAP_FLOORS) {
      const map = this.make.tilemap({ data: data.slice(top, top + height), tileWidth: T, tileHeight: T });
      const tileset = map.addTilesetImage("coll", "coll", T, T, 0, 0)!;
      const layer = map.createLayer(0, tileset, 0, top * T) as Phaser.Tilemaps.TilemapLayer;
      layer.setVisible(false);
      layer.setCollision([1]);
      this.collisionLayers.set(top, layer);
    }
  }

  private putCollision(index: number, x: number, y: number): void {
    const { top } = mapFloorAt(y);
    this.collisionLayers.get(top)?.putTileAt(index, x, y - top);
  }

  private refreshCollision(): void {
    for (const layer of this.collisionLayers.values()) layer.setCollision([1]);
  }

  private redrawTag(tag: WorldScene["tags"][number]): void {
    const texture = tagTexture(this, tag.id, tag.text, tag.accent);
    tag.img.setTexture(texture.key).setScale(tagScale());
    tag.rect.setTo(tag.img.x - texture.w / 2, tag.img.y - texture.h, texture.w, texture.h);
  }

  // ------------------------------------------------------------ state sync

  private startTile(): Tile {
    const g = useStore.getState().game;
    const room = g?.players[g.humanId]?.room;
    if (room && room !== "docking") return roomCenter(room);
    return SPAWN;
  }

  /**
   * Camera zoom: a whole number of screen pixels per art pixel (crisp pixel
   * art), about 15 tiles of height on screen (16 tiles at 720p).
   */
  private zoomFor(h: number): number {
    if (this.qaZoom) return this.qaZoom / PX;
    const perArtPixel = Math.max(2, Math.min(6, Math.round(h / 250)));
    return perArtPixel / PX;
  }

  /** Visual QA only (test API): show the world at `perArtPixel` screen pixels per art pixel (1 = a whole deck on screen); null = normal. */
  private qaZoom: number | null = null;
  setQaZoom(perArtPixel: number | null): void {
    this.qaZoom = perArtPixel;
    this.focusFloor();
  }

  /** Each floor has a separate camera volume, with empty space around the command deck. */
  private cameraLimits(): { top: number; bottom: number } {
    const floor = mapFloorAt(Math.floor(this.feet.y / T));
    if (floor.top === 0) return { top: -TOP_PAD, bottom: floor.height * T };
    const top = (MAP_FLOORS[0]!.height + 2) * T;
    return { top, bottom: (2 * floor.top + floor.height) * T - top };
  }

  private focusFloor(): void {
    if (!this.feet) return;
    const { top, bottom } = this.cameraLimits();
    const height = bottom - top;
    const zoom = Math.max(this.zoomFor(this.scale.height), Math.ceil(this.scale.height * PX / height) / PX);
    this.cameras.main.setBounds(0, top, MAP_W * T, height).setZoom(zoom);
    this.updateCamera(0, true);
  }

  private jumpToTile(tile: Tile): void {
    this.cancelWalk();
    this.vel = { x: 0, y: 0 };
    this.input.keyboard?.resetKeys();
    (this.feet.body as Phaser.Physics.Arcade.Body).reset(tile.tx * T + T / 2, tile.ty * T + T / 2 + 4);
    this.player.setPosition(this.feet.x, this.feet.y + 3);
    this.focusFloor();
  }

  private syncDoors(initial = false): void {
    const g = useStore.getState().game;
    if (!g || !this.collisionLayers.size) return;
    const R = getRes();
    const allowed = useAccount.getState().session?.maxAct ?? 4;
    const rooms = useAccount.getState().session?.rooms ?? [];
    for (const { door, img, theme } of this.doorImgs) {
      // Act IV starts behind the Launch Bay hatch, after Salmon Run (ADR-0028); the way down follows it
      const actFour = door === OBSERVATORY_WAY_DOWN || HATCHES.some((h) => h === door && h.id === "launch_hatch");
      const nextAct = door.cp === "fastq" ? 2 : door.cp === "trim" ? 3 : actFour ? 4 : 1;
      // an act door also opens when the room of the station behind it is unlocked for this student (ADR-0025)
      const behind = nextAct > 1 && door.cp ? CHECKPOINTS[CHECKPOINTS.findIndex((c) => c.id === door.cp) + 1] : undefined;
      const open = (nextAct <= allowed || (!!behind && rooms.includes(behind.room))) && (door.cp === null || doorOpen(g, g.humanId, door.cp));
      const key = doorId(door);
      if (this.doorState.get(key) === open) continue;
      this.doorState.set(key, open);
      img.setTexture(doorKey(door.kind, door.len, open, theme)).setScale(1 / R);
      for (const c of doorCells(door)) this.putCollision(open ? 0 : 1, c.tx, c.ty);
      const hatch = HATCHES.find((h) => h === door);
      const sign = this.tags.find((tag) => tag.id === hatch?.id);
      if (sign && hatch?.cp) {
        sign.text = uiText(open ? "launch_door_open" : "launch_door_locked");
        this.redrawTag(sign);
      }
      if (open && door.cp && !initial && !this.reduced) {
        this.cameras.main.flash(160, 90, 209, 200);
        this.animateDoorOpening(door, theme);
      }
    }
    this.refreshCollision();
  }

  /**
   * A blast door opening: the closed door is laid over the open one and
   * retracts in whole art pixels — side doors part into the frame posts,
   * bottom doors roll up like a shutter into the lintel.
   */
  private animateDoorOpening(door: DoorDef, theme: ReturnType<typeof themeAt>): void {
    const key = doorKey(door.kind, door.len, false, theme);
    const src = this.textures.get(key).getSourceImage() as { width: number; height: number };
    const W = src.width;
    const H = src.height;
    const R = getRes();
    const make = () => this.add.image(door.x * T, door.y * T, key).setOrigin(0).setScale(1 / R).setDepth(-59.5);
    const leaves = door.kind === "side" ? [make(), make()] : [make()];
    const LINTEL = 18; // art rows of a bottom door that stay (cap row and lintel)
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 620,
      ease: "Quad.easeIn",
      onUpdate: (tw) => {
        const v = tw.getValue() ?? 0;
        if (door.kind === "side") {
          const k = Math.round((v * H) / 2);
          leaves[0]!.setCrop(0, 0, W, Math.max(0, H / 2 - k));
          leaves[1]!.setCrop(0, H / 2 + k, W, Math.max(0, H / 2 - k));
        } else leaves[0]!.setCrop(0, 0, W, LINTEL + Math.round((1 - v) * (H - LINTEL)));
      },
      onComplete: () => leaves.forEach((l) => l.destroy()),
    });
  }

  // ------------------------------------------------------------ the Conduit

  private buildRoute(): void {
    this.route = routeOf(CONDUIT_NODES);
    this.obsRoute = routeOf(OBSERVATORY_NODES);
  }

  /** Position and heading on the courier route at distance `d` from its start. */
  private routeAt(d: number): { x: number; y: number; heading: Dir } {
    const { pts, cum } = this.route;
    for (let i = 1; i < pts.length; i++) {
      if (d <= cum[i]!) {
        const span = cum[i]! - cum[i - 1]! || 1;
        const k = (d - cum[i - 1]!) / span;
        const [x, y] = pts[i - 1]!;
        const dx = pts[i]![0] - x;
        const dy = pts[i]![1] - y;
        return { x: x + dx * k, y: y + dy * k, heading: dirFrom(dx, dy, "right") };
      }
    }
    const end = pts[pts.length - 1] ?? [0, 0];
    return { x: end[0], y: end[1], heading: "right" };
  }

  /**
   * Redraw the floor lines (the Conduit and the Observatory line) when a station is completed or a door opens; start
   * the cart once the pipeline is automated.
   */
  private syncConduit(initial = false): void {
    if (!this.conduit) return;
    const g = useStore.getState().game;
    const p = me(g);
    const reached = p?.checkpoints ?? [];
    const lines = [
      { nodes: CONDUIT_NODES, route: this.route },
      { nodes: OBSERVATORY_NODES, route: this.obsRoute },
    ].map((line) => ({ ...line, lit: line.nodes.map((node) => reached.includes(node.cp)) }));
    const lit = lines.flatMap((line) => line.lit);
    const nodes = lines.flatMap((line) => line.nodes);
    this.litNodes = lines[0]!.lit;
    const closed = new Set<string>();
    for (const d of DOORS) if (!this.doorState.get(`${d.x},${d.y}`)) for (const c of doorCells(d)) closed.add(`${c.tx},${c.ty}`);
    const sig = lit.map((v) => (v ? 1 : 0)).join("") + "|" + [...closed].join(";");
    const before = this.conduitLit;
    if (sig !== before) {
      this.conduitLit = sig;
      const gfx = this.conduit;
      gfx.clear();
      for (const line of lines) this.drawFloorLine(gfx, line.nodes, line.route, line.lit, closed);
      // a node that just lit up: one expanding ring
      if (!initial && !this.reduced && before && before.split("|")[0]!.length === lit.length) {
        const was = before.split("|")[0]!;
        lit.forEach((v, i) => {
          if (!v || was[i] === "1") return;
          const n = nodes[i]!;
          const ring = this.add.rectangle(n.x * T, n.y * T, 12 * PX, 12 * PX).setStrokeStyle(PX, CONDUIT_ON, 1).setDepth(-58);
          this.tweens.add({ targets: ring, scale: 3.2, alpha: 0, duration: 900, ease: "Cubic.easeOut", onComplete: () => ring.destroy() });
        });
      }
    }
    const collectedTubes = reached.includes("alloc");
    const table = tableTexture(this, !collectedTubes, SAMPLE_RACK_MASK);
    if (table !== this.sampleTable.texture.key) this.sampleTable.setTexture(table);
    // The trainee carries the rack until the libraries go into the sequencer.
    const loaded = reached.includes("fastq") || !!p?.parts?.includes(partKey(STATIONS.get("lumen")?.sequence ?? "", "brief"));
    this.hasRack = collectedTubes && !loaded;
    // the carried drive
    const kind = driveInHands(reached) ? carriedDrive(reached) : null;
    if (kind !== this.driveKind) {
      this.driveKind = kind;
      if (kind) this.drive.setTexture(`drive-${kind}`).setScale(1 / getRes());
    }
    // the courier cart takes over once the pipeline is automated
    const on = reached.includes("auto");
    if (on !== this.cartOn) {
      this.cartOn = on;
      this.cartDist = this.reduced ? this.route.total : 0;
      this.cartPause = 0;
      this.cartStop = 0;
      this.cart.setVisible(on);
      this.cartDrive.setVisible(on);
      if (!on) this.cart.stop();
      else if (!this.reduced) this.cart.play("cart-side-roll");
    }
  }

  /**
   * The MultiQC Room's screen wall stays dark until the first launch (`auto`), then shows the full run's report
   * (ADR-0020, decision 4). Going back (a reset, a jump to an earlier station) switches it off again.
   */
  private syncScreens(): void {
    const lit = (me(useStore.getState().game)?.checkpoints ?? []).includes("auto");
    if (lit === this.screensLit) return;
    this.screensLit = lit;
    for (const glow of this.screenGlows) glow.setVisible(lit);
    for (const { img, key } of this.screenWalls) {
      const animated = img instanceof Phaser.GameObjects.Sprite ? img : null;
      if (!lit) {
        animated?.stop();
        img.setTexture(`${key}-off`);
      } else if (animated) animated.setTexture(key, 0).play(`${key}-idle`);
      else img.setTexture(key, 0);
    }
  }

  /**
   * The Command Deck's panels follow the player's checkpoints (ADR-0019, decisions 9–10): after a launch its panel's
   * rooms light one by one in the run's order; after the first launch the count cartridge then travels along the
   * tube and docks at the right panel. A launch's terminal covers the deck while its log plays, so this runs once
   * the dialogue has closed and the checkpoint is granted. Loading, reduced motion and going back (a reset, a jump
   * to an earlier station) show the result at once.
   */
  private syncPanels(initial = false): void {
    if (!this.metro.rnaseq || !this.metro.de) return;
    const want = panelState(me(useStore.getState().game)?.checkpoints ?? []);
    if (initial || this.reduced || panelGoesBack(this.panelShown, want)) {
      this.panelTimer?.remove();
      this.panelTimer = null;
      if (this.cartridge) this.tweens.killTweensOf(this.cartridge);
      this.panelBusy = false;
      this.showPanels(want);
      return;
    }
    if (!this.panelBusy) this.stepPanels();
  }

  /** Play the next panel step, then the one after it, until the panels show what the checkpoints say. */
  private stepPanels(): void {
    const step = nextPanelStep(this.panelShown, panelState(me(useStore.getState().game)?.checkpoints ?? []));
    this.panelBusy = step !== null;
    if (!step) return;
    if (step === "cartridge" && this.cartridge) {
      const { x0, x1, y } = this.cartridgePath;
      this.cartridge.setPosition(x0, y).setVisible(true);
      this.tweens.add({
        targets: this.cartridge,
        x: x1,
        duration: CARTRIDGE_TRIP_MS,
        ease: "Sine.easeInOut",
        onComplete: () => {
          this.showPanels({ ...this.panelShown, docked: true });
          this.stepPanels();
        },
      });
      return;
    }
    this.panelTimer = this.time.delayedCall(PANEL_STEP_MS, () => {
      this.panelTimer = null;
      const next = { ...this.panelShown };
      if (step === "rnaseq") next.rnaseq++;
      else if (step === "de") next.de++;
      else next.docked = true;
      this.showPanels(next);
      this.stepPanels();
    });
  }

  private showPanels(s: PanelState): void {
    this.panelShown = s;
    for (const line of ["rnaseq", "de"] as const) {
      const m = this.metro[line];
      if (m) m.img.setTexture(metroTexture(this, line, s[line], line === "de" && s.docked, m.w));
    }
    if (this.cartridge) {
      this.cartridge.setVisible(s.docked);
      if (s.docked) this.cartridge.setPosition(this.cartridgePath.x1, this.cartridgePath.y);
    }
  }

  /** One floor line: a channel sunk into the floor, the lanes in it, and a hatch at every node. */
  private drawFloorLine(
    gfx: Phaser.GameObjects.Graphics,
    nodes: readonly ConduitNode[],
    floorRoute: FloorRoute,
    lit: readonly boolean[],
    closed: Set<string>,
  ): void {
    // widths on the art-pixel grid (PX = one art pixel)
    const width = 2 * PX;
    const route = floorRoute.pts;
    // A channel sunk into the floor, drawn once along the whole route: a dark rim, the bed, a shaded upper edge and
    // a lit lower edge (light from the top-left), joints every tile, a riveted plate at every bend and at the start.
    const w = 4 * PX;
    this.strokeConduit(gfx, route, w + 2 * PX, 0x0b0e16, 0.9, closed, true);
    this.strokeConduit(gfx, route, w, 0x1b2233, 1, closed, true);
    this.strokeConduit(gfx, route.map(([x, y]) => [x - w / 2 + PX / 2, y - w / 2 + PX / 2] as [number, number]), PX, 0x05070c, 0.55, closed);
    this.strokeConduit(gfx, route.map(([x, y]) => [x + w / 2 - PX / 2, y + w / 2 - PX / 2] as [number, number]), PX, 0x8a97ad, 0.4, closed);
    this.conduitJoints(gfx, route, w, closed);
    nodes.forEach((_, i) => {
      const [from, to] = floorRoute.seg[i]!;
      const pts = route.slice(from, to + 1);
      if (lit[i]) this.strokeConduit(gfx, pts, width + 2 * PX, CONDUIT_ON, 0.22, closed, true);
      this.strokeConduit(gfx, pts, width, lit[i] ? CONDUIT_ON : CONDUIT_OFF, lit[i] ? 1 : 0.75, closed, true);
    });
    this.conduitPlates(gfx, route, w, closed);
    nodes.forEach((n, i) => {
      const x = n.x * T;
      const y = n.y * T;
      // a square pixel hatch: dark plate, coloured rim, a lit core
      const s = 6 * PX;
      if (lit[i]) {
        gfx.fillStyle(CONDUIT_ON, 0.22);
        gfx.fillRect(x - s - PX * 2, y - s - PX * 2, 2 * s + PX * 4, 2 * s + PX * 4);
      }
      gfx.fillStyle(lit[i] ? CONDUIT_ON : CONDUIT_OFF, 1);
      gfx.fillRect(x - s, y - s + PX, 2 * s, 2 * s - 2 * PX);
      gfx.fillRect(x - s + PX, y - s, 2 * s - 2 * PX, 2 * s);
      gfx.fillStyle(0x1b2030, 1);
      gfx.fillRect(x - s + PX, y - s + PX, 2 * s - 2 * PX, 2 * s - 2 * PX);
      gfx.fillStyle(lit[i] ? CONDUIT_ON : CONDUIT_OFF, lit[i] ? 1 : 0.7);
      gfx.fillRect(x - 2 * PX, y - 2 * PX, 4 * PX, 4 * PX);
      if (lit[i]) {
        gfx.fillStyle(0xe8fff4, 1);
        gfx.fillRect(x - 2 * PX, y - 2 * PX, PX, PX);
      }
    });
  }

  /** A riveted steel plate over every bend of the Conduit, and a port where it comes out of the wall. */
  private conduitPlates(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, w: number, closed: Set<string>): void {
    const plate = (x: number, y: number, s: number) => {
      if (closed.has(`${Math.floor(x / T)},${Math.floor(y / T)}`)) return;
      g.fillStyle(0x0b0e16, 1);
      g.fillRect(x - s - PX, y - s - PX, 2 * s + 2 * PX, 2 * s + 2 * PX);
      g.fillStyle(0x3a4358, 1);
      g.fillRect(x - s, y - s, 2 * s, 2 * s);
      // lit top and left edge, shaded bottom and right edge
      g.fillStyle(0x67738d, 1);
      g.fillRect(x - s, y - s, 2 * s, PX);
      g.fillRect(x - s, y - s, PX, 2 * s);
      g.fillStyle(0x232a3a, 1);
      g.fillRect(x - s, y + s - PX, 2 * s, PX);
      g.fillRect(x + s - PX, y - s, PX, 2 * s);
      // four rivets
      g.fillStyle(0xaab4c8, 1);
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) g.fillRect(x + dx * (s - 2 * PX) - (dx > 0 ? PX : 0), y + dy * (s - 2 * PX) - (dy > 0 ? PX : 0), PX, PX);
    };
    const s = Math.round((w / 2 + 2 * PX) / PX) * PX;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1]!;
      const [x, y] = pts[i]!;
      const [x1, y1] = pts[i + 1]!;
      const turns = (x0 === x) !== (x === x1) || (y0 === y) !== (y === y1);
      if (turns && !CONDUIT_NODES.some((n) => n.x * T === x && n.y * T === y)) plate(x, y, s);
    }
    const first = pts[0];
    if (first) plate(first[0], first[1] + s, s);
  }

  /** Thin dark joints across the Conduit channel, one per tile (none under closed doors). */
  private conduitJoints(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, w: number, closed: Set<string>): void {
    g.fillStyle(0x0b0e16, 0.9);
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]!;
      const [x1, y1] = pts[i]!;
      const len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
      for (let d = T / 2; d < len; d += T) {
        const x = x0 + (Math.sign(x1 - x0) * d);
        const y = y0 + (Math.sign(y1 - y0) * d);
        if (closed.has(`${Math.floor(x / T)},${Math.floor(y / T)}`)) continue;
        if (y0 === y1) g.fillRect(Math.round(x / PX) * PX, y - w / 2, PX, w);
        else g.fillRect(x - w / 2, Math.round(y / PX) * PX, w, PX);
      }
    }
  }

  /** Little dust puffs behind the walking trainee (none with reduced motion). */
  private dust: Phaser.GameObjects.Image[] = [];
  private dustAt = 0;
  private dustSide = 1;
  private kickDust(time: number, x: number, y: number): void {
    if (this.reduced || time - this.dustAt < 240) return;
    this.dustAt = time;
    if (!this.textures.exists("dust")) {
      const d = new Pix(3, 2);
      d.px(1, 0, col("#b4a796", 150)).px(0, 1, col("#b4a796", 150)).px(1, 1, col("#cfc3b2", 150)).px(2, 1, col("#b4a796", 150));
      this.textures.addCanvas("dust", d.toCanvas());
    }
    let puff = this.dust.find((d) => !d.visible);
    if (!puff) {
      if (this.dust.length >= 6) return;
      puff = this.add.image(0, 0, "dust").setScale(PX);
      this.dust.push(puff);
    }
    this.dustSide = -this.dustSide;
    const px = Math.round((x + this.dustSide * 3) / PX) * PX;
    const py = Math.round((y - 1) / PX) * PX;
    puff.setPosition(px, py).setDepth(y - 1).setAlpha(1).setVisible(true);
    this.tweens.add({
      targets: puff,
      y: py - 2 * PX,
      alpha: 0,
      duration: 360,
      ease: "Stepped",
      easeParams: [3],
      onComplete: () => puff!.setVisible(false),
    });
  }

  /** Dust motes drifting up through the window light, and the Oracle's sparkles. */
  private buildAmbient(): void {
    if (this.reduced) return;
    if (!this.textures.exists("mote")) {
      const m = new Pix(1, 1);
      m.px(0, 0, col("#fff3d6"));
      this.textures.addCanvas("mote", m.toCanvas());
      const sp = new Pix(5, 5);
      sp.px(2, 0, col("#e9dcff")).px(2, 4, col("#e9dcff")).px(0, 2, col("#e9dcff")).px(4, 2, col("#e9dcff"));
      sp.px(2, 1, col("#ffffff")).px(2, 3, col("#ffffff")).px(1, 2, col("#ffffff")).px(3, 2, col("#ffffff")).px(2, 2, col("#ffffff"));
      this.textures.addCanvas("sparkle", sp.toCanvas());
    }
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const d of DECALS) {
      if (d.kind !== "window_light") continue;
      const n = 2 + d.w;
      for (let k = 0; k < n; k++)
        this.motes.push({
          img: this.add.image(0, 0, "mote").setScale(PX).setDepth(-80).setAlpha(0.8),
          x0: d.tx * T,
          y0: d.ty * T - 2 * T,
          w: d.w * T,
          h: (d.d + 2) * T,
          phase: rnd(),
          speed: 0.25 + rnd() * 0.35,
        });
    }
    const oracle = STATION_SPOTS.npc_oracle;
    if (oracle)
      for (let k = 0; k < 3; k++)
        this.sparkles.push({ img: this.add.image(0, 0, "sparkle").setScale(PX).setDepth(9000).setVisible(false), cx: oracle.tx * T + T / 2, cy: oracle.ty * T - 4, phase: k / 3 });
  }

  private updateAmbient(time: number): void {
    for (const m of this.motes) {
      // rise slowly through the light, drifting sideways; positions snap to the art-pixel grid
      const t = (time / 1000) * m.speed * 0.12 + m.phase;
      const f = t - Math.floor(t);
      const x = m.x0 + ((m.phase * 997) % 1) * m.w + Math.sin(t * 6.3 + m.phase * 9) * 6;
      const y = m.y0 + m.h - f * m.h;
      m.img.setPosition(Math.round(x / PX) * PX, Math.round(y / PX) * PX);
      m.img.setAlpha(f < 0.15 || f > 0.85 ? 0.35 : 0.8);
    }
    for (const sp of this.sparkles) {
      // each sparkle appears for a moment somewhere around the Oracle, then moves on
      const cycle = 1700;
      const t = time / cycle + sp.phase;
      const i = Math.floor(t);
      const f = t - i;
      const ang = ((i * 2654435761) % 360) * (Math.PI / 180);
      sp.img
        .setPosition(Math.round((sp.cx + Math.cos(ang) * 18) / PX) * PX, Math.round((sp.cy - 20 + Math.sin(ang) * 14) / PX) * PX)
        .setVisible(f < 0.35)
        .setAlpha(f < 0.12 || f > 0.24 ? 0.55 : 1);
    }
  }

  /** Data packets run from the Launch Bay to the furthest lit node, on a loop. */
  private updatePackets(time: number): void {
    if (!this.packets.length) return;
    let last = -1;
    for (let i = 0; i < this.litNodes.length && this.litNodes[i]; i++) last = i;
    const span = last >= 0 ? this.route.stops[last]! : 0;
    const n = this.packets.length;
    this.packets.forEach((pk, k) => {
      if (span <= 0) {
        pk.setVisible(false);
        return;
      }
      const d = ((time * 0.07 + (k * span) / n) % span + span) % span;
      const at = this.routeAt(d);
      pk.setPosition(Math.round(at.x / PX) * PX, Math.round(at.y / PX) * PX).setVisible(true);
    });
  }

  /** Stroke an axis-aligned polyline, leaving out the parts under closed doors. */
  private strokeConduit(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, width: number, color: number, alpha: number, closed: Set<string>, joinEnds = false): void {
    g.lineStyle(width, color, alpha);
    g.fillStyle(color, alpha);
    const STEP = 4;
    // a piece of a longer line: its two ends are squared like the bends, so that it joins the next piece without a notch
    if (joinEnds)
      for (const end of [pts[0], pts[pts.length - 1]]) {
        if (end && !closed.has(`${Math.floor(end[0] / T)},${Math.floor(end[1] / T)}`)) g.fillRect(end[0] - width / 2, end[1] - width / 2, width, width);
      }
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]!;
      const [x1, y1] = pts[i]!;
      const len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
      const n = Math.max(1, Math.round(len / STEP));
      let start: [number, number] | null = null;
      let last: [number, number] = [x0, y0];
      for (let k = 0; k <= n; k++) {
        const x = x0 + ((x1 - x0) * k) / n;
        const y = y0 + ((y1 - y0) * k) / n;
        // a vertical run on a tile boundary belongs to the door when either neighbour cell is a closed door
        const hidden = closed.has(`${Math.floor((x - 0.01) / T)},${Math.floor(y / T)}`) || closed.has(`${Math.floor((x + 0.01) / T)},${Math.floor(y / T)}`);
        if (!hidden && !start) start = [x, y];
        if ((hidden || k === n) && start) {
          const end: [number, number] = hidden ? last : [x, y];
          g.lineBetween(start[0], start[1], end[0], end[1]);
          start = null;
        }
        last = [x, y];
      }
      // square the corners (Graphics lines have no joins)
      if (i < pts.length - 1 && !closed.has(`${Math.floor(x1 / T)},${Math.floor(y1 / T)}`)) g.fillRect(x1 - width / 2, y1 - width / 2, width, width);
    }
  }

  /** True while the avatar holds the data drive or the tube rack overhead. */
  private carrying(): boolean {
    return this.inputOn && (this.driveKind !== null || this.hasRack);
  }

  private updateCourier(delta: number): void {
    // the drive (pipeline by hand) or the tube rack (wet lab), held overhead with both hands
    const drive = this.driveKind !== null && this.inputOn;
    const tubes = !drive && this.hasRack && this.inputOn;
    this.drive.setVisible(drive);
    this.rack.setVisible(tubes);
    const held = drive ? this.drive : tubes ? this.rack : null;
    if (held) {
      const lift = pilotStrideLift(Number(this.player.frame.name), this.reduced) * PX;
      held.setPosition(this.player.x, this.player.y - PILOT_CARRY_TOP - lift).setDepth(this.player.depth + 0.5);
    }
    if (!this.cartOn) return;
    const { stops, total } = this.route;
    if (!this.reduced) {
      if (this.cartPause > 0) this.cartPause -= delta;
      else {
        this.cartDist += (CART_SPEED * delta) / 1000;
        if (this.cartStop < stops.length && this.cartDist >= stops[this.cartStop]!) {
          this.cartDist = stops[this.cartStop]!;
          this.cartStop++;
          this.cartPause = this.cartStop === stops.length ? 2200 : 1100;
        } else if (this.cartDist >= total) {
          this.cartDist = 0;
          this.cartStop = 0;
        }
      }
    }
    const pos = this.routeAt(this.cartDist);
    const loadIndex = this.reduced ? CART_LOAD.length - 1 : Math.max(0, Math.min(CART_LOAD.length - 1, this.cartStop - 1));
    const load = CART_LOAD[loadIndex] ?? "raw";
    if (this.cartDrive.texture.key !== `drive-${load}`) this.cartDrive.setTexture(`drive-${load}`).setScale(1 / getRes());
    const view = pos.heading === "up" || pos.heading === "down" ? "front" : "side";
    const cartKey = `cart-${view}`;
    if (this.cart.texture.key !== cartKey) {
      if (this.reduced) this.cart.setTexture(cartKey, 0);
      else this.cart.play(`${cartKey}-roll`);
    }
    this.cart.setFlipX(pos.heading === "left");
    if (this.cartPause > 0 || this.reduced) this.cart.anims.pause();
    else this.cart.anims.resume();
    this.cart.setPosition(pos.x, pos.y + 6).setDepth(pos.y + 6);
    this.cartDrive.setPosition(pos.x, pos.y + 6 - cartCradleRise(view) * PX).setDepth(pos.y + 6.5);
  }

  /** K-mer hovers beside the trainee while the optional helper is enabled. */
  private updateRobot(time: number, delta: number): void {
    if (!useStore.getState().ui.helperOn) {
      this.robot?.sprite.destroy();
      this.robot = null;
      return;
    }
    // The trainee reaches 12 art pixels out from its centre (raised arms, wide hair) and K-mer is 16 wide,
    // so 21 art pixels to the side leaves one pixel of floor between them instead of K-mer tucked behind.
    const gx = this.player.x + 21 * PX;
    const gy = this.player.y - 5;
    if (!this.robot) {
      const key = kmerTexture(this, "#5ab8b0");
      const sprite = this.add.sprite(gx, gy, key, 0).setOrigin(0.5, 0.92).setScale(1 / getRes());
      if (!this.reduced) sprite.play(`${key}-idle`);
      sprite.setInteractive({ useHandCursor: true });
      sprite.on("pointerdown", () => bus.emit("openHelper", {}));
      this.robot = { sprite, x: gx, y: gy };
    }
    const robot = this.robot;
    if (Math.hypot(gx - robot.x, gy - robot.y) > 240) {
      robot.x = gx;
      robot.y = gy;
    } else {
      const k = 1 - Math.pow(1 - 0.09, Math.min(4, delta / 16.67));
      robot.x += (gx - robot.x) * k;
      robot.y += (gy - robot.y) * k;
    }
    const bob = this.reduced ? 0 : Math.round((Math.sin(time / 330 + robot.x * 0.01) * 1.6) / PX) * PX;
    robot.sprite.setPosition(robot.x, robot.y + bob).setDepth(robot.y + 1);
  }

  /**
   * A character who is in one place at a time (Dr. Vega) stands where the trainee needs her: at the station the gold
   * marker points to; otherwise at her spot in the area the trainee is in (to hear her again); otherwise where she was.
   * Her other spots are empty: no sprite, no name tag, nothing in the way.
   */
  private syncRoamers(objective: string | null): void {
    const whos = new Set(this.roamers.map((r) => r.who));
    for (const who of whos) {
      const spots = this.roamers.filter((r) => r.who === who);
      const wanted =
        spots.find((r) => r.id === objective) ?? spots.find((r) => r.zone !== null && r.zone === this.room) ?? spots.find((r) => r.id === this.roamAt.get(who)) ?? spots[0]!;
      if (this.roamAt.get(who) === wanted.id) continue;
      const first = !this.roamAt.has(who);
      this.roamAt.set(who, wanted.id);
      for (const r of spots) {
        const on = r === wanted;
        const st = this.stations.find((x) => x.id === r.id);
        if (st) st.on = on;
        this.tweens.killTweensOf(r.sprite);
        if (on && !first && !this.reduced) {
          r.sprite.setVisible(true).setAlpha(0);
          this.tweens.add({ targets: r.sprite, alpha: 1, duration: 450 });
        } else r.sprite.setVisible(on).setAlpha(1);
        r.tag.setVisible(on);
        if (this.grid[r.ty]) this.grid[r.ty]![r.tx] = on ? Cell.PROP : Cell.FLOOR;
        this.putCollision(on ? 1 : 0, r.tx, r.ty);
      }
      this.refreshCollision();
    }
  }

  private updateObjective(): void {
    if (!this.marker) return;
    const g = useStore.getState().game;
    const p = me(g);
    let target: string | null = null;
    if (p) {
      const intro = SEQUENCES.get(STATIONS.get("vega")?.sequence ?? "");
      if (intro && p.checkpoints.length === 0 && !sequenceDone(intro, p)) target = "vega";
      else {
        const next = CHECKPOINTS.find((c) => !p.checkpoints.includes(c.id));
        target = next ? stationForCheckpoint(next.id, p) : null;
      }
    }
    this.syncRoamers(target);
    if (target === this.objective) return;
    this.objective = target;
    const st = this.stations.find((s) => s.id === target);
    if (!st) {
      this.marker.setVisible(false);
      this.ring.setVisible(false);
      this.arrow.setVisible(false);
      return;
    }
    this.ring.setPosition(st.use.x, st.use.y + 6).setVisible(true);
  }

  // ------------------------------------------------------------ frame loop

  override update(time: number, delta: number): void {
    if (!this.player || !this.feet?.body) return;
    const body = this.feet.body as Phaser.Physics.Arcade.Body;
    const hatch = hatchAt({ tx: Math.floor(this.feet.x / T), ty: Math.floor(this.feet.y / T) });
    if (this.inputOn && hatch && this.doorState.get(doorId(hatch))) this.jumpToTile(hatch.landing);
    const k = this.keys;
    let vx = 0;
    let vy = 0;
    if (this.inputOn && !formFocused()) {
      if (k.A!.isDown || k.LEFT!.isDown) vx -= 1;
      if (k.D!.isDown || k.RIGHT!.isDown) vx += 1;
      if (k.W!.isDown || k.UP!.isDown) vy -= 1;
      if (k.S!.isDown || k.DOWN!.isDown) vy += 1;
    }
    const byKeys = vx !== 0 || vy !== 0;
    let slide = { x: 0, y: 0 };
    if (byKeys) {
      // the keys always win over a walk started by a click
      this.cancelWalk();
      slide = this.laneAssist(vx, vy);
    } else if (this.auto) {
      const step = this.stepWalk(delta);
      vx = step.x;
      vy = step.y;
    }
    const moving = vx !== 0 || vy !== 0;
    const len = Math.hypot(vx, vy) || 1;
    // ease the velocity: a short run-up and a short stop instead of an instant start and halt
    const ease = 1 - Math.exp(-delta / (moving ? 55 : 40));
    this.vel.x += ((vx / len) * PLAYER_SPEED - this.vel.x) * ease;
    this.vel.y += ((vy / len) * PLAYER_SPEED - this.vel.y) * ease;
    if (!moving && Math.hypot(this.vel.x, this.vel.y) < 8) this.vel = { x: 0, y: 0 };
    body.setVelocity(this.vel.x + slide.x, this.vel.y + slide.y);
    if (moving) this.facing = dirFrom(vx, vy, this.facing);
    const c = this.carrying() ? "c" : "";
    const anim = `${this.avatar}-${c}${moving ? "walk" : "idle"}-${this.facing}`;
    if (this.player.anims.currentAnim?.key !== anim) this.player.play(anim, true);
    const fx = this.feet.x;
    const fy = this.feet.y + 3;
    // a checkpoint just reached: two small hops, in whole art pixels
    const hopT = (time - this.hopAt) / 620;
    const hop = hopT >= 0 && hopT < 1 ? Math.round((Math.abs(Math.sin(hopT * Math.PI * 2)) * 7) / PX) * PX : 0;
    this.player.setPosition(fx, fy - hop).setDepth(fy);
    if (moving && body.speed > 10) this.kickDust(time, fx, fy);

    this.updateCourier(delta);
    this.updateRobot(time, delta);
    this.updatePackets(time);
    this.updateAmbient(time);
    this.updateCamera(delta);
    const cam = this.cameras.main;
    this.stars.tilePositionX = cam.scrollX * 0.25 * getRes();
    this.stars.tilePositionY = cam.scrollY * 0.25 * getRes();
    this.starsNear.tilePositionX = cam.scrollX * 0.45 * getRes();
    this.starsNear.tilePositionY = cam.scrollY * 0.45 * getRes();

    const tx = Math.floor(fx / T);
    const ty = Math.floor((fy - 2) / T);
    const room = roomAt(tx, ty);
    if (room && room !== this.room) {
      this.room = room;
      bus.emit("roomChanged", { roomId: room });
    }
    let nearest: string | null = null;
    let best = Infinity;
    for (const s of this.stations) {
      if (!s.on || !s.zone.contains(fx, fy)) continue;
      const d = Phaser.Math.Distance.Between(fx, fy, s.use.x, s.use.y);
      if (d < best) {
        best = d;
        nearest = s.id;
      }
    }
    if (nearest !== this.near) {
      this.near = nearest;
      bus.emit("nearStation", { stationId: nearest });
    }
    this.updateGuide(time);
    // name tags fade when the avatar walks behind them
    const me = new Phaser.Geom.Rectangle(fx - 9, fy - 46, 18, 46);
    // …and slide down to stay readable below the HUD while their station is still on screen
    const camNow = this.cameras.main;
    const hudTop = camNow.worldView.y + hudPx() / camNow.zoom + 2;
    for (const tg of this.tags) {
      const h = tg.img.displayHeight;
      const clear = hudTop + h;
      const y = tg.baseY < clear && tg.baseY + 56 > clear ? clear : tg.baseY;
      if (tg.img.y !== y) {
        tg.img.setY(y);
        tg.rect.y = y - h;
      }
      tg.img.setAlpha(Phaser.Geom.Rectangle.Overlaps(me, tg.rect) ? 0.25 : 0.95);
    }
    // the speech bubble beside whoever stands at the station in reach
    const nearSt = this.near && this.inputOn ? this.stations.find((s) => s.id === this.near) : undefined;
    let talker: Phaser.GameObjects.Sprite | null = null;
    if (nearSt) {
      let bestD = 130;
      for (const who of this.people) {
        if (!who.visible) continue;
        const d = Math.hypot(who.x - nearSt.use.x, who.y - nearSt.use.y);
        if (d < bestD) {
          bestD = d;
          talker = who;
        }
      }
    }
    if (talker) {
      const bob = this.reduced ? 0 : Math.round(Math.sin(time / 260) * 1.2) * PX;
      this.bubble.setPosition(Math.round((talker.x + 8) / PX) * PX, Math.round((talker.getTopCenter().y + 12) / PX) * PX + bob).setVisible(true);
    } else this.bubble.setVisible(false);
    this.turners.forEach((n, i) => {
      const dx = fx - n.x;
      const dy = fy - n.y;
      // far from the trainee, a keeper glances left or right now and then
      const beat = Math.floor(time / 1100 + i * 2.7) % 9;
      const idle: Dir = this.reduced ? "down" : beat === 3 ? "left" : beat === 6 ? "right" : "down";
      const want: Dir = Math.hypot(dx, dy) < 70 ? dirFrom(dx, dy, n.facing) : idle;
      if (want !== n.facing) {
        n.facing = want;
        n.sprite.play(`${n.key}-idle-${want}`);
      }
    });
  }

  /** A checkpoint was just reached: the trainee hops and a few sparkles fly (none with reduced motion). */
  private checkCelebrate(): void {
    const n = me(useStore.getState().game)?.checkpoints.length ?? 0;
    const more = this.nCheckpoints >= 0 && n > this.nCheckpoints;
    this.nCheckpoints = n;
    if (!more || this.reduced || !this.player || !this.textures.exists("sparkle")) return;
    this.hopAt = this.time.now + 250;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const x0 = this.player.x;
      const y0 = this.player.y - 26;
      const sp = this.add.image(x0, y0, "sparkle").setScale(PX).setDepth(9450).setAlpha(0);
      this.tweens.add({
        targets: sp,
        x: Math.round((x0 + Math.cos(a) * 30) / PX) * PX,
        y: Math.round((y0 + Math.sin(a) * 22) / PX) * PX,
        alpha: { from: 1, to: 0 },
        delay: 250 + (k % 2) * 90,
        duration: 620,
        ease: "Stepped",
        easeParams: [5],
        onComplete: () => sp.destroy(),
      });
    }
  }

  // ------------------------------------------------------------ click-to-move

  /** The station whose picture (footprint, machine, person or name tag) is under a world point. */
  private stationAt(x: number, y: number): StationRuntime | null {
    for (const tg of this.tags) {
      if (!tg.img.visible || !tg.rect.contains(x, y)) continue;
      const station = this.stations.find((s) => s.on && s.id === tg.id);
      if (station) return station;
    }
    return this.stations.find((s) => s.on && s.click.contains(x, y)) ?? null;
  }

  private hatchUnderPointer(x: number, y: number) {
    return HATCHES.find((h) => this.tags.some((tag) => tag.id === h.id && tag.img.visible && tag.rect.contains(x, y)));
  }

  private tileOpen(tx: number, ty: number): boolean {
    const { top } = mapFloorAt(ty);
    const tile = this.collisionLayers.get(top)?.getTileAt(tx, ty - top, true);
    return !!tile && tile.index !== 1;
  }

  /** Can the avatar's feet go straight from a to b? (samples the feet box along the way) */
  private clearLine(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(d / 5));
    for (let k = 0; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const y = a.y + ((b.y - a.y) * k) / n;
      for (const [dx, dy] of [[-8, -5], [8, -5], [-8, 5], [8, 5]] as const) if (this.blockedAt(x + dx, y + dy)) return false;
    }
    return true;
  }

  /** Start walking to a world point (a click or tap). On a station, walk to where it is used and use it. */
  private walkTo(wx: number, wy: number): void {
    if (!this.inputOn || formFocused() || !this.feet?.body) return;
    const clicked = { tx: Math.floor(wx / T), ty: Math.floor(wy / T) };
    const hatch = this.hatchUnderPointer(wx, wy) ?? hatchAt(clicked);
    const st = hatch ? null : this.stationAt(wx, wy);
    const hatchTile = hatch ? { tx: hatch.x, ty: hatch.y } : undefined;
    let goal: Tile = st ? { tx: Math.floor(st.use.x / T), ty: Math.floor(st.use.y / T) } : hatchTile ?? clicked;
    if (!this.tileOpen(goal.tx, goal.ty)) {
      // a click on furniture or a wall: go to the nearest free tile
      let best: Tile | null = null;
      for (let r = 1; r < 5 && !best; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !this.tileOpen(goal.tx + dx, goal.ty + dy)) continue;
            const cand = { tx: goal.tx + dx, ty: goal.ty + dy };
            const dist = (c: Tile) => Math.hypot(c.tx * T + T / 2 - wx, c.ty * T + T / 2 - wy);
            if (!best || dist(cand) < dist(best)) best = cand;
          }
      if (!best) return;
      goal = best;
    }
    const from = { tx: Math.floor(this.feet.x / T), ty: Math.floor(this.feet.y / T) };
    const path = findPath(this.grid, from, goal, (_c, x, y) => this.tileOpen(x, y) || (x === from.tx && y === from.ty));
    if (!path) return;
    // tile centres (a little low, where the feet stand), then drop every way point the feet can skip in a straight line
    const centres = path.map((t) => ({ x: t.tx * T + T / 2, y: t.ty * T + T / 2 + 2 }));
    if (!st && !hatch && path.length > 1 && this.tileOpen(clicked.tx, clicked.ty)) centres[centres.length - 1] = { x: wx, y: Phaser.Math.Clamp(wy, goal.ty * T + 6, goal.ty * T + T - 6) };
    const pts: Array<{ x: number; y: number }> = [];
    let cur = { x: this.feet.x, y: this.feet.y };
    let i = 0;
    while (i < centres.length - 1) {
      let j = centres.length - 1;
      while (j > i + 1 && !this.clearLine(cur, centres[j]!)) j--;
      pts.push(centres[j]!);
      cur = centres[j]!;
      i = j;
    }
    if (!pts.length) pts.push(centres[centres.length - 1]!);
    this.auto = { pts, i: 0, use: st?.id ?? null, stalled: 0 };
    const end = pts[pts.length - 1]!;
    this.moveMark.setPosition(Math.round(end.x / PX) * PX, Math.round((end.y + 4) / PX) * PX).setVisible(true);
  }

  private cancelWalk(): void {
    this.auto = null;
    this.moveMark?.setVisible(false);
  }

  /** One frame of a click-started walk: the direction to move in (zero when it has arrived). */
  private stepWalk(delta: number): { x: number; y: number } {
    const a = this.auto!;
    const body = this.feet.body as Phaser.Physics.Arcade.Body;
    for (;;) {
      const pt = a.pts[a.i]!;
      const dx = pt.x - this.feet.x;
      const dy = pt.y - this.feet.y;
      const last = a.i === a.pts.length - 1;
      // close enough = within one frame's step (so a slow frame rate cannot overshoot back and forth)
      const reach = Math.max(last ? 3 : 7, (PLAYER_SPEED * Math.min(delta, 100)) / 1000);
      if (Math.hypot(dx, dy) > reach) {
        // given up when something is in the way for half a second
        a.stalled = body.speed < 12 ? a.stalled + delta : 0;
        if (a.stalled > 500) break;
        return { x: dx, y: dy };
      }
      if (last) {
        const use = a.use;
        this.cancelWalk();
        if (use) {
          const st = this.stations.find((s) => s.id === use);
          if (st) this.facing = dirFrom(st.click.centerX - this.feet.x, st.click.centerY - this.feet.y, this.facing);
          bus.emit("interact", { stationId: use });
        }
        return { x: 0, y: 0 };
      }
      a.i++;
    }
    this.cancelWalk();
    return { x: 0, y: 0 };
  }

  /** Is the collision cell under this world point blocked? */
  private blockedAt(x: number, y: number): boolean {
    return !this.tileOpen(Math.floor(x / T), Math.floor(y / T));
  }

  /**
   * Corner sliding: when only one corner of the feet hits a door frame or a
   * table edge, nudge the avatar sideways into the gap instead of stopping dead.
   */
  private laneAssist(vx: number, vy: number): { x: number; y: number } {
    const fx = this.feet.x;
    const fy = this.feet.y;
    const push = PLAYER_SPEED * 0.85;
    if (vx !== 0 && vy === 0) {
      const ax = fx + Math.sign(vx) * 10;
      const top = this.blockedAt(ax, fy - 4);
      const bot = this.blockedAt(ax, fy + 4);
      if (top && !bot) return { x: 0, y: push };
      if (bot && !top) return { x: 0, y: -push };
    } else if (vy !== 0 && vx === 0) {
      const ay = fy + Math.sign(vy) * 7;
      const left = this.blockedAt(fx - 7, ay);
      const right = this.blockedAt(fx + 7, ay);
      if (left && !right) return { x: push, y: 0 };
      if (right && !left) return { x: -push, y: 0 };
    }
    return { x: 0, y: 0 };
  }

  /**
   * Camera: follows the avatar in the big lab; in a chamber that fits on
   * screen it frames the whole room (wall face below the HUD, room centred).
   */
  private updateCamera(delta: number, snap = false): void {
    const cam = this.cameras.main;
    if (!cam || !this.player) return;
    const vw = cam.width / cam.zoom;
    const vh = cam.height / cam.zoom;
    const hud = hudPx() / cam.zoom;
    let cx = this.player.x;
    let cy = this.player.y - 36;
    const tx = Math.floor(this.feet.x / T);
    const ty = Math.floor(this.feet.y / T);
    const room = ROOMS.find((r) => tx >= r.rect.x0 - 1 && tx <= r.rect.x1 + 1 && ty >= r.rect.y0 - 3 && ty <= r.rect.y1 + 1 && r.id !== "lab");
    if (room) {
      const left = (room.rect.x0 - 1) * T;
      const right = (room.rect.x1 + 2) * T;
      if (right - left <= vw) cx = (left + right) / 2;
      const faceTop = (room.rect.y0 - 2) * T;
      const bottom = (room.rect.y1 + 2) * T;
      const maxTop = faceTop - hud - 4; // the view's top edge may not go below this
      const minTop = bottom - vh; // …nor above this (keeps the bottom wall on screen)
      let top = cy - vh / 2;
      top = Math.min(top, maxTop);
      top = Math.max(top, Math.min(minTop, maxTop));
      cy = top + vh / 2;
    }
    const { top, bottom } = this.cameraLimits();
    cx = vw >= MAP_W * T ? MAP_W * T / 2 : Phaser.Math.Clamp(cx, vw / 2, MAP_W * T - vw / 2);
    cy = Phaser.Math.Clamp(cy, top + vh / 2, bottom - vh / 2);
    const goalX = cx - cam.width / 2;
    const goalY = cy - cam.height / 2;
    if (snap) {
      cam.setScroll(goalX, goalY);
      return;
    }
    const k = 1 - Math.pow(1 - 0.14, Math.min(4, delta / 16.67));
    cam.setScroll(cam.scrollX + (goalX - cam.scrollX) * k, cam.scrollY + (goalY - cam.scrollY) * k);
  }

  /**
   * Objective guide: the gold marker floats over the next station but never
   * hides under the HUD; when the station is off screen an edge arrow points to it.
   */
  private updateGuide(time: number): void {
    const station = this.objective ? this.stations.find((s) => s.id === this.objective) : undefined;
    if (!station) {
      this.marker.setVisible(false);
      this.arrow.setVisible(false);
      return;
    }
    const hatch = hatchToward(Math.floor(this.feet.y / T), Math.floor(station.use.y / T));
    // from Salmon Run or the MultiQC Room, the way to the hatch is the passage up to FASTQ Intake (ADR-0028)
    const leavingMultiqc = (this.room === "control" || this.room === "salmon") && hatch?.id === "launch_hatch";
    // and from FASTQ Intake, back down to the MultiQC Room and the Observatory Deck below it
    const returningToMultiqc = !hatch && this.room === "launch" && station.use.y >= (MULTIQC_PASSAGE.y + 3) * T;
    let st: Pick<StationRuntime, "id" | "use" | "top"> = station;
    if ((leavingMultiqc || returningToMultiqc) && this.doorState.get(doorId(MULTIQC_PASSAGE))) {
      const x = (MULTIQC_PASSAGE.x + 1) * T;
      const y = (MULTIQC_PASSAGE.y + (leavingMultiqc ? 3.5 : -0.5)) * T;
      st = { id: "multiqc_passage", use: { x, y }, top: { x, y: y - 28 } };
    } else if (hatch) {
      st = {
        id: hatch.id,
        use: { x: (hatch.x + (hatch.kind === "side" ? -0.5 : 1)) * T, y: (hatch.y + (hatch.kind === "side" ? 1 : -0.5)) * T },
        top: { x: (hatch.sign.tx + 0.5) * T, y: hatch.sign.ty * T - 35 },
      };
    }
    this.ring.setPosition(st.use.x, st.use.y + 6).setVisible(true);
    const cam = this.cameras.main;
    const v = cam.worldView;
    const hud = hudPx() / cam.zoom;
    const prompt = PROMPT_PX / cam.zoom;
    const safe = new Phaser.Geom.Rectangle(v.x + 14, v.y + hud + 8, v.width - 28, v.height - hud - prompt - 14);
    // bob in whole art pixels (sub-pixel motion shimmers in pixel art)
    const bob = this.reduced ? 0 : Math.round((Math.sin(time / 210) * 2.5) / PX) * PX;
    if (safe.contains(st.use.x, st.use.y - 8)) {
      // above the station's tag (which may have slid down below the HUD)
      const tg = this.tags.find((x) => x.id === st.id);
      const overTag = tg ? tg.img.y - tg.img.displayHeight - 16 : st.top.y;
      if (tg && overTag < safe.y + 8) {
        // no room above the tag (it is pinned under the HUD): the marker floats at its left end
        this.marker.setPosition(tg.img.x - tg.img.displayWidth / 2 - 12, tg.img.y - tg.img.displayHeight / 2 + bob).setVisible(true);
      } else this.marker.setPosition(st.top.x, Math.max(st.top.y, overTag, safe.y + 8) + bob).setVisible(true);
      // the place to stand is on screen but the machine and its tag are above it: point at the place itself
      if (this.marker.y < safe.y) this.marker.setPosition(st.use.x, Math.max(safe.y + 10, st.use.y - 44) + bob);
      this.arrow.setVisible(false);
      return;
    }
    this.marker.setPosition(st.top.x, st.top.y + bob).setVisible(true);
    const cx = safe.centerX;
    const cy = safe.centerY;
    const dx = st.use.x - cx;
    const dy = st.use.y - 8 - cy;
    const k = Math.min(Math.abs(safe.width / 2 / (dx || 1e-6)), Math.abs(safe.height / 2 / (dy || 1e-6)));
    this.arrow
      .setPosition(cx + dx * k, cy + dy * k)
      .setRotation(Math.atan2(dy, dx))
      .setVisible(this.inputOn);
  }

  /** Test helper: where a station (or a tile) is on screen, in CSS pixels of the canvas. */
  screenOf(target: string | Tile): { x: number; y: number } | null {
    const cam = this.cameras.main;
    const st = typeof target === "string" ? this.stations.find((s) => s.id === target) : null;
    const hatch = HATCHES.find((h) => h.id === target);
    const tile = hatch ? { tx: hatch.x, ty: hatch.y } : target;
    if (typeof tile === "string" && !st) return null;
    const wx = st ? st.click.centerX : (tile as Tile).tx * T + T / 2;
    const wy = st ? st.click.centerY : (tile as Tile).ty * T + T / 2;
    return { x: Math.round((wx - cam.worldView.x) * cam.zoom), y: Math.round((wy - cam.worldView.y) * cam.zoom) };
  }

  /** Test helper: where the avatar's feet are, in world units (walking-speed checks). */
  feetAt(): { x: number; y: number } | null {
    return this.feet ? { x: this.feet.x, y: this.feet.y } : null;
  }

  /** Test/GM helpers */
  teleportTo(roomId: string): void {
    bus.emit("teleport", { roomId });
  }

  describe(): string {
    const fx = this.feet?.x ?? 0;
    const fy = (this.feet?.y ?? 0) + 3;
    const tx = Math.floor(fx / T);
    const ty = Math.floor((fy - 2) / T);
    const doors = DOORS.filter((d) => d.cp).map((d) => `${HATCHES.find((h) => h === d)?.id ?? d.cp}:${this.doorState.get(doorId(d)) ? "open" : "closed"}`);
    const animKey = this.player?.anims.currentAnim?.key ?? "";
    const anim = animKey.includes("walk-") ? "walk" : "idle";
    // "carry" = both arms raised, holding the drive or the tube rack overhead
    const pose = /-c(idle|walk)-/.test(animKey) ? "carry" : "free";
    const cam = this.cameras.main;
    const markerY = this.marker?.visible ? Math.round((this.marker.y - cam.worldView.y) * cam.zoom) : "-";
    const guide = `markerY=${markerY} arrow=${this.arrow?.visible ? "on" : "off"}`;
    const robot = this.robot ? useStore.getState().game?.humanId : null;
    const conduit = `conduit=${this.conduitLit.split("|")[0] || "-"} robots=${this.robot ? 1 : 0} robot=${robot ?? "none"} drive=${this.drive?.visible ? this.driveKind : "none"} tubes=${this.rack?.visible ? SAMPLES.length : "none"} cart=${this.cartOn ? "on" : "off"}`;
    const ps = this.panelShown;
    const panels = `panels=${ps.rnaseq}/${ps.de} cartridge=${ps.docked ? "docked" : this.cartridge?.visible ? "moving" : "none"} screens=${this.screensLit ? "lit" : "dark"}`;
    const walk = this.auto ? `to:${this.auto.use ?? "floor"}:${this.auto.i + 1}/${this.auto.pts.length}` : "off";
    return `room=${roomAt(tx, ty) ?? "corridor"} tile=${tx},${ty} facing=${this.facing} anim=${anim} pose=${pose} walk=${walk} bubble=${this.bubble?.visible ? "on" : "off"} near=${this.near ?? "-"} objective=${this.objective ?? "-"} ${guide} ${conduit} ${panels} doors=[${doors.join(" ")}]`;
  }
}

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#050812",
    // pixel art (ADR-0011): nearest-neighbour sampling, no smoothing
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    // real-time clock from the first frame (no slow walk after start, load or a tab switch): see loop.ts
    fps: LOOP_FPS,
    physics: { default: "arcade", arcade: { debug: false } },
    scene: [WorldScene],
  });
}
