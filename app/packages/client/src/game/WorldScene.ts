/**
 * The station world: one open-plan Act I lab plus the pipeline chambers,
 * drawn in 3/4 top-down view with procedural art (see gfx/). Characters
 * walk with animated legs; depth follows the feet so you can walk behind
 * benches. Text-heavy UI lives in the React overlay (ADR-0001).
 */
import * as Phaser from "phaser";
import { carriedDrive, CHECKPOINTS, CONTRAST, doorOpen, PARTNER_ID, PARTNER_NAME, robotTarget, SAMPLES, t, teamCheckpoints, teamOf, type DriveContent, type GameState } from "@ttt/shared";
import { bus } from "../bus";
import { CONTENT, SEQUENCES, STATIONS } from "../content";
import { simPositions, sim } from "../sim";
import { me, useStore } from "../store";
import { FH } from "./gfx/characters";
import { getRes, setRes } from "./gfx/paint";
import { wallColors } from "./gfx/environment";
import {
  buildGrid,
  CONDUIT_NODES,
  conduitSegment,
  Cell,
  type CellType,
  DECALS,
  type Dir,
  doorCells,
  type DoorDef,
  DOORS,
  EXTRAS,
  MAP_H,
  MAP_W,
  PROP_KINDS,
  PROPS,
  roomAt,
  roomCenter,
  ROOMS,
  SPAWN,
  STATION_SPOTS,
  TEAM_TABLES,
  TILE,
  WALL_DECOR,
  type Tile,
} from "./map";
import { BOT_KEYS, buildWorldTextures, DIRECTOR_KEY, doorKey, kmerTexture, PLAYER_KEY, propTexture, rackTexture, stationTexture, tableTexture, plainCharacter, tagTexture, teamCharacter, themeAt } from "./textures";

const PLAYER_SPEED = 150;
/** Extra camera room above the map so the HUD never hides the top wall. */
const TOP_PAD = 56;
/** Screen pixels covered by the HUD (top) and the interaction prompt (bottom). */
const HUD_PX = 60;
const PROMPT_PX = 74;

/** True while the keyboard belongs to a form control (Director console, title screen…). */
function formFocused(): boolean {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName) || el.isContentEditable);
}
/** Feet position inside a 48-unit character frame. */
const FEET = 45.5;
const T = TILE;

interface StationRuntime {
  id: string;
  /** Feet-space rectangle where pressing E uses the station. */
  zone: Phaser.Geom.Rectangle;
  use: { x: number; y: number };
  /** Anchor above which the name tag and the objective marker float. */
  top: { x: number; y: number };
}

interface Turner {
  sprite: Phaser.GameObjects.Sprite;
  key: string;
  x: number;
  y: number;
  facing: Dir;
}

interface BotSprite {
  sprite: Phaser.GameObjects.Sprite;
  key: string;
  label: Phaser.GameObjects.Text;
  flag: Phaser.GameObjects.Text;
  lastX: number;
  lastY: number;
  dir: Dir;
  still: number;
}

/** Conduit colours: dark until a station's tool has been run by hand, then green. */
const CONDUIT_OFF = 0x4b587c;
const CONDUIT_ON = 0x5df2a4;
const CART_SPEED = 95;
/** What the courier cart carries after passing each Conduit node. */
const CART_LOAD: readonly DriveContent[] = ["raw", "raw", "trimmed", "bam", "counts", "counts"];

const BLOCKING: readonly CellType[] = [Cell.VOID, Cell.WALL, Cell.PROP, Cell.WATER];

function stationForCheckpoint(cp: string): string | null {
  const seq = [...SEQUENCES.values()].find((s) => s.completes === cp);
  if (!seq) return null;
  return [...STATIONS.values()].find((st) => st.sequence === seq.id)?.id ?? null;
}

function dirFrom(dx: number, dy: number, current: Dir): Dir {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return current;
  if (Math.abs(dx) > Math.abs(dy) + 0.01) return dx < 0 ? "left" : "right";
  if (Math.abs(dy) > Math.abs(dx) + 0.01) return dy < 0 ? "up" : "down";
  return (current === "left" || current === "right") && Math.sign(dx) === (current === "left" ? -1 : 1) ? current : dx < 0 ? "left" : "right";
}

export class WorldScene extends Phaser.Scene {
  private feet!: Phaser.GameObjects.Zone;
  private player!: Phaser.GameObjects.Sprite;
  private facing: Dir = "down";
  /** Sprite sheet of the human avatar: a trainee (solo) or the Station Director (class rehearsal). */
  private avatar = PLAYER_KEY;
  private layer!: Phaser.Tilemaps.TilemapLayer;
  private stars!: Phaser.GameObjects.TileSprite;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private stations: StationRuntime[] = [];
  private turners: Turner[] = [];
  private bots = new Map<string, BotSprite>();
  private doorImgs: Array<{ door: DoorDef; img: Phaser.GameObjects.Image; theme: ReturnType<typeof themeAt> }> = [];
  private doorState = new Map<string, boolean>();
  private marker!: Phaser.GameObjects.Image;
  private ring!: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Image;
  private objective: string | null = null;
  private tags: Array<{ img: Phaser.GameObjects.Image; rect: Phaser.Geom.Rectangle }> = [];
  // the Conduit (ADR-0007)
  private conduit!: Phaser.GameObjects.Graphics;
  private conduitLit = "";
  private drive!: Phaser.GameObjects.Image;
  private driveKind: DriveContent | null = null;
  private cart!: Phaser.GameObjects.Sprite;
  private cartDrive!: Phaser.GameObjects.Image;
  /** Sample tubes carried in a rack during the wet lab (after the split, until they go into the sequencer). */
  private rack!: Phaser.GameObjects.Image;
  private rackKey = "";
  /** Solo play: the lab partner who follows the trainee and prepares the other four tubes. */
  private partner: { sprite: Phaser.GameObjects.Sprite; key: string; rack: Phaser.GameObjects.Image; tag: Phaser.GameObjects.Image; dir: Dir; still: number } | null = null;
  private trail: Array<{ x: number; y: number }> = [];
  private tables: Phaser.GameObjects.Image[] = [];
  private tableSig = "";
  /** One helper robot per team (only while the helper bot is switched on). */
  private robots = new Map<string, { sprite: Phaser.GameObjects.Sprite; x: number; y: number }>();
  private cartOn = false;
  private cartDist = 0;
  private cartPause = 0;
  private cartStop = 0;
  /** Courier route in world pixels, with the distance at which each node is reached. */
  private route: { pts: Array<[number, number]>; cum: number[]; stops: number[]; total: number } = { pts: [], cum: [], stops: [], total: 0 };
  private reduced = false;
  private inputOn = true;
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
    if (!this.textures.exists(PLAYER_KEY)) setRes(Math.min(3, Math.max(2, Math.round(zoom * (window.devicePixelRatio || 1)))));
    const R = getRes();
    const t0 = performance.now();
    buildWorldTextures(this, CONTENT.stations);
    if (import.meta.env.DEV) console.info(`[world] textures built in ${Math.round(performance.now() - t0)} ms at ${R}x`);
    this.physics.world.setBounds(0, 0, MAP_W * T, MAP_H * T);

    this.stars = this.add.tileSprite(-200, -200, MAP_W * T + 400, MAP_H * T + 400, "starfield").setOrigin(0).setTileScale(1 / R).setDepth(-1000);
    this.buildRooms(R);
    this.buildProps(R);
    this.buildStations(R);
    this.buildTables(R);
    this.buildCollision();

    // player: a small physics body at the feet + the animated sprite
    const start = this.startTile();
    const px = start.tx * T + T / 2;
    const py = start.ty * T + T / 2 + 4;
    this.feet = this.add.zone(px, py, 14, 8);
    this.physics.add.existing(this.feet);
    const body = this.feet.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    this.physics.add.collider(this.feet, this.layer);
    const st = useStore.getState();
    const myTeam = st.game ? teamOf(st.game, st.game.humanId) : null;
    this.avatar = st.game?.mode === "rehearsal" ? DIRECTOR_KEY : myTeam ? teamCharacter(this, st.ui.avatar, myTeam.color) : plainCharacter(this, st.ui.avatar);
    if (!this.textures.exists(this.avatar)) this.avatar = PLAYER_KEY;
    this.player = this.add.sprite(px, py + 3, this.avatar, 0).setOrigin(0.5, FEET / FH).setScale(1 / R);
    this.player.play(`${this.avatar}-idle-down`);

    // the Conduit: floor line + nodes, the carried data drive, the courier cart
    this.conduit = this.add.graphics().setDepth(-59);
    this.buildRoute();
    this.drive = this.add.image(px, py, "drive-raw").setOrigin(0.5, 1).setScale(1 / R).setVisible(false);
    this.rack = this.add.image(px, py, rackTexture(this, 0)).setOrigin(0.5, 1).setScale(1 / R).setVisible(false);
    if (st.game?.mode === "solo" && myTeam) {
      // the partner wears the same team coat, with a different face from the player's
      const face = st.ui.avatar === "trainee1" ? "trainee4" : "trainee1";
      const key = teamCharacter(this, face, myTeam.color);
      const sprite = this.add.sprite(px - 26, py + 3, key, 0).setOrigin(0.5, FEET / FH).setScale(1 / R);
      sprite.play(`${key}-idle-down`);
      const tag = tagTexture(this, "partner", PARTNER_NAME, myTeam.color);
      this.partner = {
        sprite,
        key,
        rack: this.add.image(px, py, rackTexture(this, 0)).setOrigin(0.5, 1).setScale(1 / R).setVisible(false),
        tag: this.add.image(px, py, tag.key).setOrigin(0.5, 1).setScale(1 / R).setAlpha(0.85),
        dir: "down",
        still: 0,
      };
    }
    this.cart = this.add.sprite(0, 0, "cart", 0).setOrigin(0.5, 0.9).setScale(1 / R).setVisible(false);
    this.cartDrive = this.add.image(0, 0, "drive-raw").setOrigin(0.5, 1).setScale(0.72 / R).setVisible(false);

    // objective marker + ring (no pulsing when the player prefers reduced motion)
    this.ring = this.add.image(0, 0, "ring").setScale(1 / R).setDepth(-85).setVisible(false);
    if (!this.reduced) this.tweens.add({ targets: this.ring, alpha: { from: 0.35, to: 1 }, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.marker = this.add.image(0, 0, "marker").setScale(1 / R).setDepth(9500).setVisible(false);
    this.arrow = this.add.image(0, 0, "arrow").setScale(1 / R).setDepth(9600).setVisible(false);

    const cam = this.cameras.main;
    cam.setBounds(0, -TOP_PAD, MAP_W * T, MAP_H * T + TOP_PAD);
    cam.setZoom(zoom);
    this.updateCamera(0, true);
    this.scale.on("resize", () => {
      if (!this.cameras.main) return;
      this.cameras.main.setZoom(this.zoomFor(this.scale.height));
      this.updateCamera(0, true);
    });

    const kb = this.input.keyboard!;
    kb.disableGlobalCapture();
    this.keys = kb.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE", false) as Record<string, Phaser.Input.Keyboard.Key>;
    const tryInteract = () => {
      if (this.inputOn && this.near && !formFocused()) bus.emit("interact", { stationId: this.near });
    };
    this.keys.E!.on("down", tryInteract);
    this.keys.SPACE!.on("down", tryInteract);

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
      }),
      bus.on("teleport", ({ roomId }) => {
        if (!this.feet?.body) return;
        const c = roomCenter(roomId);
        (this.feet.body as Phaser.Physics.Arcade.Body).reset(c.tx * T + T / 2, c.ty * T + T / 2 + 4);
        this.player?.setPosition(this.feet.x, this.feet.y + 3);
        this.updateCamera(0, true);
      }),
      useStore.subscribe(() => {
        this.syncDoors();
        this.syncConduit();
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
    this.syncDoors(true);
    this.syncConduit(true);
    this.updateObjective();
    this.ready = true;
  }

  // ------------------------------------------------------------ building

  private buildRooms(R: number): void {
    const caps = this.add.graphics().setDepth(-65);
    for (const room of ROOMS) {
      const { x0, y0, x1, y1 } = room.rect;
      const w = x1 - x0 + 1;
      const h = y1 - y0 + 1;
      this.add.tileSprite(x0 * T, y0 * T, w * T, h * T, `floor-${room.floor}`).setOrigin(0).setTileScale(1 / R).setDepth(-100);
      this.add.tileSprite(x0 * T, (y0 - 2) * T, w * T, 2 * T, `wall-${room.theme}`).setOrigin(0).setTileScale(1 / R).setDepth(-80);
      // soft shadow cast by the wall onto the floor
      const sh = this.add.graphics().setDepth(-95);
      sh.fillGradientStyle(0x0e1424, 0x0e1424, 0x0e1424, 0x0e1424, 0.18, 0.18, 0, 0);
      sh.fillRect(x0 * T, y0 * T, w * T, 10);
      const c = wallColors(room.theme);
      const cap = Phaser.Display.Color.HexStringToColor(c.cap).color;
      const edge = Phaser.Display.Color.HexStringToColor(c.capEdge).color;
      caps.fillStyle(cap, 1);
      caps.fillRect((x0 - 1) * T, (y0 - 3) * T, (w + 2) * T, T);
      caps.fillRect((x0 - 1) * T, (y0 - 3) * T, T, (h + 4) * T);
      caps.fillRect((x1 + 1) * T, (y0 - 3) * T, T, (h + 4) * T);
      caps.fillRect((x0 - 1) * T, (y1 + 1) * T, (w + 2) * T, T);
      caps.fillStyle(edge, 1);
      caps.fillRect(x0 * T - 3, (y0 - 2) * T - 3, w * T + 6, 3);
      caps.fillRect(x0 * T - 3, (y0 - 2) * T, 3, (h + 2) * T + 3);
      caps.fillRect((x1 + 1) * T, (y0 - 2) * T, 3, (h + 2) * T + 3);
      caps.fillRect(x0 * T - 3, (y1 + 1) * T, w * T + 6, 3);
    }
    for (const d of DOORS) {
      const theme = themeAt(d.kind === "side" ? d.x - 1 : d.x, d.kind === "side" ? d.y : d.y + 3);
      const img = this.add.image(d.x * T, d.y * T, doorKey(d.kind, d.len, false, theme)).setOrigin(0).setScale(1 / R).setDepth(-60);
      this.doorImgs.push({ door: d, img, theme });
    }
    for (const w of WALL_DECOR) this.add.image(w.tx * T, w.ty * T, `decor-${w.kind}-${w.w}`).setOrigin(0).setScale(1 / R).setDepth(-70);
    for (const d of DECALS) this.add.image(d.tx * T, d.ty * T, `decal-${d.kind}-${d.w}x${d.d}`).setOrigin(0).setScale(1 / R).setDepth(-90);
  }

  private buildProps(R: number): void {
    for (const p of PROPS) {
      const k = PROP_KINDS[p.kind];
      const tex = propTexture(p.kind);
      const bottom = (p.ty + k.d) * T;
      this.add
        .image(p.tx * T - tex.pad, p.ty * T - tex.rise, tex.key)
        .setOrigin(0)
        .setScale(1 / R)
        .setDepth(p.kind === "river" ? -88 : k.block ? bottom : bottom - 12);
    }
  }

  private buildStations(R: number): void {
    for (const st of CONTENT.stations) {
      const spot = STATION_SPOTS[st.id];
      if (!spot) continue;
      const cx = (spot.tx + Math.max(spot.w, 1) / 2) * T;
      let topY: number;
      if (spot.wall) {
        const img =
          spot.look === "screen_wall"
            ? this.add.sprite(spot.wall.tx * T, (spot.ty - 2) * T, stationTexture(st.id), 0).play(`${stationTexture(st.id)}-idle`)
            : this.add.image(spot.wall.tx * T, (spot.ty - 2) * T, stationTexture(st.id));
        img.setOrigin(0).setScale(1 / R).setDepth(-70);
        topY = (spot.ty - 2) * T + 6;
      } else if (spot.look === "tube_table") {
        // drawn with the other team tables (buildTables); only the name tag and the use zone are set here
        topY = spot.ty * T - 26;
      } else if (spot.look === "sequencer" || spot.look === "console") {
        const rise = spot.look === "sequencer" ? 90 : 80;
        const obj =
          spot.look === "sequencer"
            ? this.add.sprite(spot.tx * T - 2, spot.ty * T - rise, stationTexture(st.id), 0).play(`${stationTexture(st.id)}-idle`)
            : this.add.image(spot.tx * T - 2, spot.ty * T - rise, stationTexture(st.id));
        obj.setOrigin(0).setScale(1 / R).setDepth((spot.ty + spot.d) * T);
        topY = spot.ty * T - (spot.look === "sequencer" ? 84 : 66) + 6;
      } else {
        const key = `ch-${st.id}`;
        const fx = cx;
        const fy = spot.ty * T + 26;
        const s = this.add.sprite(fx, fy, key, 0).setOrigin(0.5, FEET / FH).setScale(1 / R).setDepth(fy);
        if (spot.look === "npc") {
          s.play(`${key}-idle-down`);
          this.turners.push({ sprite: s, key, x: fx, y: fy, facing: "down" });
        } else s.play(`${key}-idle`);
        if (spot.look === "oracle" && !this.reduced) this.tweens.add({ targets: s, y: fy - 3, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        topY = fy - (spot.look === "robot" ? 44 : 50);
      }
      // name tag (text from content)
      const tag = tagTexture(this, st.id, t(st.name), st.color ?? "#5ad1c8");
      const tagImg = this.add.image(cx, topY, tag.key).setOrigin(0.5, 1).setScale(1 / R).setDepth(9000).setAlpha(0.92);
      this.tags.push({ img: tagImg, rect: new Phaser.Geom.Rectangle(cx - tag.w / 2, topY - tag.h, tag.w, tag.h) });
      // where pressing E works: one tile around the footprint (or two rows in front of a wall
      // station), plus a little slack so nobody has to stand pixel-perfect
      const slack = 10;
      const zone = spot.wall
        ? new Phaser.Geom.Rectangle(spot.wall.tx * T - slack, spot.ty * T, spot.wall.w * T + 2 * slack, 2 * T + slack)
        : new Phaser.Geom.Rectangle((spot.tx - 1) * T - slack, (spot.ty - 1) * T - slack, (spot.w + 2) * T + 2 * slack, (spot.d + 2) * T + 2 * slack);
      this.stations.push({ id: st.id, zone, use: { x: spot.use.tx * T + T / 2, y: spot.use.ty * T + T / 2 }, top: { x: cx, y: topY - 12 } });
    }
    for (const e of EXTRAS) {
      const key = `ch-${e.id}`;
      if (!this.textures.exists(key)) continue;
      const fx = e.tx * T + T / 2;
      const fy = e.ty * T + 26;
      const s = this.add.sprite(fx, fy, key, 0).setOrigin(0.5, FEET / FH).setScale(1 / R).setDepth(fy);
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

  /** One sample table per team; tubes and team colours are set in syncConduit. */
  private buildTables(R: number): void {
    this.tables = TEAM_TABLES.map((tb) =>
      this.add
        .image(tb.tx * T, tb.ty * T - 30, tableTexture(this, null, false))
        .setOrigin(0)
        .setScale(1 / R)
        .setDepth((tb.ty + 1) * T),
    );
  }

  private buildCollision(): void {
    const grid = buildGrid();
    const data = grid.map((row) => row.map((c) => (BLOCKING.includes(c) || c === Cell.DOOR ? 1 : 0)));
    if (!this.textures.exists("coll")) {
      const c = document.createElement("canvas");
      c.width = T * 2;
      c.height = T;
      this.textures.addCanvas("coll", c);
    }
    const map = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const tileset = map.addTilesetImage("coll", "coll", T, T, 0, 0)!;
    this.layer = map.createLayer(0, tileset, 0, 0) as Phaser.Tilemaps.TilemapLayer;
    this.layer.setVisible(false);
    this.layer.setCollision([1]);
  }

  // ------------------------------------------------------------ state sync

  private startTile(): Tile {
    const g = useStore.getState().game;
    const room = g?.players[g.humanId]?.room;
    if (room && room !== "docking") return roomCenter(room);
    return SPAWN;
  }

  private zoomFor(h: number): number {
    return Math.max(1.5, Math.min(3.25, Math.round((h / (11 * T)) * 4) / 4));
  }

  private syncDoors(initial = false): void {
    const g = useStore.getState().game;
    if (!g || !this.layer) return;
    const R = getRes();
    for (const { door, img, theme } of this.doorImgs) {
      const open = door.cp === null || g.mode === "rehearsal" || doorOpen(g, g.humanId, door.cp);
      const key = `${door.x},${door.y}`;
      if (this.doorState.get(key) === open) continue;
      this.doorState.set(key, open);
      img.setTexture(doorKey(door.kind, door.len, open, theme)).setScale(1 / R);
      for (const c of doorCells(door)) this.layer.putTileAt(open ? 0 : 1, c.tx, c.ty);
      if (open && door.cp && !initial && !this.reduced) this.cameras.main.flash(160, 90, 209, 200);
    }
    this.layer.setCollision([1]);
  }

  // ------------------------------------------------------------ the Conduit

  private buildRoute(): void {
    const pts: Array<[number, number]> = [];
    const stops: number[] = [];
    const cum: number[] = [];
    let total = 0;
    CONDUIT_NODES.forEach((_, i) => {
      for (const [x, y] of conduitSegment(i)) {
        const p: [number, number] = [x * T, y * T];
        const last = pts[pts.length - 1];
        if (last && last[0] === p[0] && last[1] === p[1]) continue;
        if (last) total += Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]);
        pts.push(p);
        cum.push(total);
      }
      stops.push(total);
    });
    this.route = { pts, cum, stops, total };
  }

  /** Position on the courier route at distance `d` from its start. */
  private routeAt(d: number): { x: number; y: number } {
    const { pts, cum } = this.route;
    for (let i = 1; i < pts.length; i++) {
      if (d <= cum[i]!) {
        const span = cum[i]! - cum[i - 1]! || 1;
        const k = (d - cum[i - 1]!) / span;
        return { x: pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * k, y: pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * k };
      }
    }
    const end = pts[pts.length - 1] ?? [0, 0];
    return { x: end[0], y: end[1] };
  }

  /** Redraw the Conduit when a station is completed or a door opens; start the cart once the pipeline is automated. */
  private syncConduit(initial = false): void {
    if (!this.conduit) return;
    const g = useStore.getState().game;
    const p = me(g);
    const reached = p?.checkpoints ?? [];
    // Solo: one green lane. A class: one lane per team, in the team's colour, lit as far as the whole team has got.
    const lanes = this.conduitLanes(g, reached);
    const lit = CONDUIT_NODES.map((n, i) => lanes.every((lane) => lane.lit[i]));
    const closed = new Set<string>();
    for (const d of DOORS) if (!this.doorState.get(`${d.x},${d.y}`)) for (const c of doorCells(d)) closed.add(`${c.tx},${c.ty}`);
    const sig = lit.map((v) => (v ? 1 : 0)).join("") + "|" + lanes.map((l) => l.color.toString(16) + l.lit.map((v) => (v ? 1 : 0)).join("")).join(",") + "|" + [...closed].join(";");
    const before = this.conduitLit;
    if (sig !== before) {
      this.conduitLit = sig;
      const gfx = this.conduit;
      gfx.clear();
      const gap = lanes.length > 1 ? 4.2 : 0;
      const width = lanes.length > 1 ? 2.6 : 3.2;
      CONDUIT_NODES.forEach((n, i) => {
        const pts = conduitSegment(i).map(([x, y]) => [x * T, y * T] as [number, number]);
        this.strokeConduit(gfx, pts, 8 + gap * (lanes.length - 1), 0x0a1022, 0.5, closed);
        lanes.forEach((lane, k) => {
          const o = (k - (lanes.length - 1) / 2) * gap;
          const shifted = pts.map(([x, y]) => [x + o, y + o] as [number, number]);
          if (lane.lit[i]) this.strokeConduit(gfx, shifted, width + 5.5, lane.color, 0.16, closed);
          this.strokeConduit(gfx, shifted, width, lane.lit[i] ? lane.color : CONDUIT_OFF, lane.lit[i] ? 1 : 0.75, closed);
        });
      });
      CONDUIT_NODES.forEach((n, i) => {
        const x = n.x * T;
        const y = n.y * T;
        if (lit[i]) {
          gfx.fillStyle(CONDUIT_ON, 0.2);
          gfx.fillEllipse(x, y, 34, 26);
        }
        gfx.fillStyle(0x0a1022, 0.85);
        gfx.fillEllipse(x, y, 24, 18);
        gfx.lineStyle(2.2, lit[i] ? CONDUIT_ON : CONDUIT_OFF, 1);
        gfx.strokeEllipse(x, y, 24, 18);
        gfx.fillStyle(lit[i] ? CONDUIT_ON : CONDUIT_OFF, lit[i] ? 1 : 0.6);
        gfx.fillEllipse(x, y, 11, 8);
      });
      // a node that just lit up: one expanding ring
      if (!initial && !this.reduced && before && before.split("|")[0]!.length === lit.length) {
        const was = before.split("|")[0]!;
        lit.forEach((v, i) => {
          if (!v || was[i] === "1") return;
          const n = CONDUIT_NODES[i]!;
          const ring = this.add.ellipse(n.x * T, n.y * T, 24, 18).setStrokeStyle(2.5, CONDUIT_ON, 1).setDepth(-58);
          this.tweens.add({ targets: ring, scale: 3.2, alpha: 0, duration: 900, ease: "Cubic.easeOut", onComplete: () => ring.destroy() });
        });
      }
    }
    // sample tables: each team's table holds its eight tubes until the team has split them
    const teams = g?.teams ?? [];
    const tsig = teams.map((tm) => `${tm.color}${teamCheckpoints(g!, tm.id).includes("alloc") ? 0 : 1}`).join(",") + `|${g?.mode}|${reached.includes("alloc")}`;
    if (tsig !== this.tableSig && this.tables.length) {
      this.tableSig = tsig;
      this.tables.forEach((img, i) => {
        const team = teams[i];
        const taken = !team || (g!.mode === "solo" ? reached.includes("alloc") : teamCheckpoints(g!, team.id).includes("alloc"));
        img.setTexture(tableTexture(this, team?.color ?? null, !taken)).setScale(1 / getRes());
      });
    }
    // sample tubes carried in a rack during the wet lab: the player's four (Kit A), the partner's four (Kit B)
    const alloc = g?.allocation.locked;
    const carryTubes = g?.mode === "solo" && !!alloc && reached.includes("alloc") && !reached.includes("fastq");
    const maskOf = (kit: "A" | "B") =>
      SAMPLES.filter((smp) => alloc?.[smp.tube] === kit)
        .slice(0, 4)
        .reduce((m, smp, i) => m | (smp.condition === CONTRAST.target ? 1 << i : 0), 0);
    const key = carryTubes ? rackTexture(this, maskOf("A")) : "";
    if (key !== this.rackKey) {
      this.rackKey = key;
      if (key) {
        this.rack.setTexture(key).setScale(1 / getRes());
        this.partner?.rack.setTexture(rackTexture(this, maskOf("B"))).setScale(1 / getRes());
      }
    }
    // the carried drive
    const kind = g?.mode === "solo" ? carriedDrive(reached) : null;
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
      if (on && !this.reduced) this.cart.play("cart-roll");
    }
  }

  /** Lanes of the Conduit: one green lane in solo play; in a class, one per team in its colour. */
  private conduitLanes(g: GameState | null, reached: readonly string[]): Array<{ color: number; lit: boolean[] }> {
    const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
    const teams = g?.mode === "rehearsal" ? (g.teams ?? []).slice(0, 6) : [];
    if (!g || teams.length === 0) return [{ color: CONDUIT_ON, lit: CONDUIT_NODES.map((n) => reached.includes(n.cp)) }];
    return teams.map((team) => {
      const done = teamCheckpoints(g, team.id);
      return { color: hex(team.color), lit: CONDUIT_NODES.map((n) => done.includes(n.cp)) };
    });
  }

  /** Stroke an axis-aligned polyline, leaving out the parts under closed doors. */
  private strokeConduit(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, width: number, color: number, alpha: number, closed: Set<string>): void {
    g.lineStyle(width, color, alpha);
    g.fillStyle(color, alpha);
    const STEP = 4;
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
      // round the corners (Graphics lines have no joins)
      if (i < pts.length - 1 && !closed.has(`${Math.floor(x1 / T)},${Math.floor(y1 / T)}`)) g.fillCircle(x1, y1, width / 2);
    }
  }

  private updateCourier(time: number, delta: number): void {
    // drive held overhead while the pipeline is still run by hand
    const carrying = this.driveKind !== null && this.inputOn;
    this.drive.setVisible(carrying);
    if (carrying) {
      const moving = this.player.anims.currentAnim?.key.includes("-walk-");
      const bob = this.reduced ? 0 : Math.sin(time / (moving ? 95 : 420)) * (moving ? 1.4 : 0.7);
      this.drive.setPosition(this.player.x, this.player.y - 40 + bob).setDepth(this.player.depth + 0.5);
    }
    const tubes = this.rackKey !== "" && this.inputOn;
    this.rack.setVisible(tubes);
    if (tubes) {
      const moving = this.player.anims.currentAnim?.key.includes("-walk-");
      const bob = this.reduced ? 0 : Math.sin(time / (moving ? 95 : 420)) * (moving ? 1.2 : 0.6);
      this.rack.setPosition(this.player.x, this.player.y - 41 + bob).setDepth(this.player.depth + 0.5);
    }
    this.updatePartner(delta);
    this.updateRobots(time, delta);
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
    const load = CART_LOAD[Math.max(0, Math.min(CART_LOAD.length - 1, this.cartStop - 1))] ?? "raw";
    if (this.cartDrive.texture.key !== `drive-${load}`) this.cartDrive.setTexture(`drive-${load}`).setScale(0.72 / getRes());
    if (this.cartPause > 0 || this.reduced) this.cart.anims.pause();
    else this.cart.anims.resume();
    this.cart.setPosition(pos.x, pos.y + 6).setDepth(pos.y + 6);
    this.cartDrive.setPosition(pos.x, pos.y - 12).setDepth(pos.y + 6.5);
  }

  /** Where a robot's follow target is right now (the trainee, the lab partner, or a simulated trainee). */
  private followPoint(g: GameState, target: string): { x: number; y: number } | null {
    if (target === PARTNER_ID) return this.partner ? { x: this.partner.sprite.x, y: this.partner.sprite.y } : null;
    if (target === g.humanId) return { x: this.player.x, y: this.player.y };
    const bot = simPositions.get(target);
    return bot ? { x: bot.x, y: bot.y } : null;
  }

  /** Each team's K-mer hovers beside the member it follows (helper panel: "K-mer follows"). */
  private updateRobots(time: number, delta: number): void {
    const st = useStore.getState();
    const g = st.game;
    const teams = g && st.ui.helperOn ? (g.teams ?? []) : [];
    for (const [id, r] of this.robots) {
      if (!teams.some((tm) => tm.id === id)) {
        r.sprite.destroy();
        this.robots.delete(id);
      }
    }
    if (!g) return;
    for (const team of teams) {
      const target = robotTarget(g, team);
      const at = target ? this.followPoint(g, target) : null;
      if (!at) continue;
      let r = this.robots.get(team.id);
      if (!r) {
        const key = kmerTexture(this, team.color);
        const sprite = this.add.sprite(at.x + 18, at.y - 6, key, 0).setOrigin(0.5, 0.92).setScale(1 / getRes());
        sprite.play(`${key}-idle`);
        if (teamOf(g, g.humanId)?.id === team.id) {
          sprite.setInteractive({ useHandCursor: true });
          sprite.on("pointerdown", () => bus.emit("openHelper", {}));
        }
        r = { sprite, x: at.x + 18, y: at.y - 6 };
        this.robots.set(team.id, r);
      }
      // hover a little to the right of and behind the followed member; ease towards that spot
      const gx = at.x + 17;
      const gy = at.y - 5;
      if (Math.hypot(gx - r.x, gy - r.y) > 240) {
        r.x = gx;
        r.y = gy;
      } else {
        const k = 1 - Math.pow(1 - 0.09, Math.min(4, delta / 16.67));
        r.x += (gx - r.x) * k;
        r.y += (gy - r.y) * k;
      }
      const bob = this.reduced ? 0 : Math.sin(time / 330 + r.x * 0.01) * 1.6;
      r.sprite.setPosition(r.x, r.y + bob).setDepth(r.y + 1);
    }
  }

  /** The lab partner trails the trainee along the path the trainee walked. */
  private updatePartner(delta: number): void {
    const pn = this.partner;
    if (!pn) return;
    const px = this.player.x;
    const py = this.player.y;
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(px - last.x, py - last.y) > 4) this.trail.push({ x: px, y: py });
    const FOLLOW = 30;
    // drop trail points until the oldest one is about FOLLOW pixels behind the trainee (along the trail)
    let len = 0;
    for (let i = this.trail.length - 1; i > 0; i--) {
      len += Math.hypot(this.trail[i]!.x - this.trail[i - 1]!.x, this.trail[i]!.y - this.trail[i - 1]!.y);
      if (len >= FOLLOW) {
        this.trail.splice(0, i - 1);
        break;
      }
    }
    const target = this.trail[0] ?? { x: px - FOLLOW, y: py };
    const s = pn.sprite;
    let dx = target.x - s.x;
    let dy = target.y - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 220) {
      // the trainee was teleported (jump, summon): the partner arrives beside them
      s.setPosition(px - 22, py);
      this.trail = [];
      dx = dy = 0;
    } else if (dist > 1.5 && Math.hypot(px - s.x, py - s.y) > FOLLOW - 6) {
      const step = Math.min(dist, (PLAYER_SPEED * 1.08 * delta) / 1000);
      s.setPosition(s.x + (dx / dist) * step, s.y + (dy / dist) * step);
      pn.dir = dirFrom(dx, dy, pn.dir);
      pn.still = 0;
    } else pn.still += delta;
    const walking = pn.still < 110;
    const anim = `${pn.key}-${walking ? "walk" : "idle"}-${walking ? pn.dir : "down"}`;
    if (s.anims.currentAnim?.key !== anim) s.play(anim, true);
    s.setDepth(s.y);
    pn.tag.setPosition(s.x, s.y - 50).setDepth(9001);
    const tubes = this.rackKey !== "";
    pn.rack.setVisible(tubes);
    if (tubes) pn.rack.setPosition(s.x, s.y - 41).setDepth(s.depth + 0.5);
    if (tubes) pn.tag.setPosition(s.x, s.y - 64);
  }

  private updateObjective(): void {
    if (!this.marker) return;
    const g = useStore.getState().game;
    const p = me(g);
    let target: string | null = null;
    if (g && p && g.mode === "solo") {
      if (!p.cards.includes("airway-study") && p.checkpoints.length === 0) target = "vega";
      else {
        const next = CHECKPOINTS.find((c) => !p.checkpoints.includes(c.id));
        target = next ? stationForCheckpoint(next.id) : null;
      }
    }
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
    sim.tick();
    this.renderBots(delta);
    if (!this.player || !this.feet?.body) return;
    const body = this.feet.body as Phaser.Physics.Arcade.Body;
    const k = this.keys;
    let vx = 0;
    let vy = 0;
    if (this.inputOn && !formFocused()) {
      if (k.A!.isDown || k.LEFT!.isDown) vx -= 1;
      if (k.D!.isDown || k.RIGHT!.isDown) vx += 1;
      if (k.W!.isDown || k.UP!.isDown) vy -= 1;
      if (k.S!.isDown || k.DOWN!.isDown) vy += 1;
    }
    const moving = vx !== 0 || vy !== 0;
    const len = Math.hypot(vx, vy) || 1;
    const slide = moving ? this.laneAssist(vx, vy) : { x: 0, y: 0 };
    body.setVelocity((vx / len) * PLAYER_SPEED + slide.x, (vy / len) * PLAYER_SPEED + slide.y);
    if (moving) this.facing = dirFrom(vx, vy, this.facing);
    const anim = `${this.avatar}-${moving ? "walk" : "idle"}-${this.facing}`;
    if (this.player.anims.currentAnim?.key !== anim) this.player.play(anim, true);
    const fx = this.feet.x;
    const fy = this.feet.y + 3;
    this.player.setPosition(fx, fy).setDepth(fy);

    this.updateCourier(time, delta);
    this.updateCamera(delta);
    const cam = this.cameras.main;
    this.stars.tilePositionX = cam.scrollX * 0.25 * getRes();
    this.stars.tilePositionY = cam.scrollY * 0.25 * getRes();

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
      if (!s.zone.contains(fx, fy)) continue;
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
    for (const tg of this.tags) tg.img.setAlpha(Phaser.Geom.Rectangle.Overlaps(me, tg.rect) ? 0.25 : 0.92);
    for (const n of this.turners) {
      const dx = fx - n.x;
      const dy = fy - n.y;
      const want: Dir = Math.hypot(dx, dy) < 70 ? dirFrom(dx, dy, n.facing) : "down";
      if (want !== n.facing) {
        n.facing = want;
        n.sprite.play(`${n.key}-idle-${want}`);
      }
    }
  }

  /** Is the collision cell under this world point blocked? */
  private blockedAt(x: number, y: number): boolean {
    const tile = this.layer.getTileAtWorldXY(x, y, true);
    return !tile || tile.index === 1;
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
    const hud = HUD_PX / cam.zoom;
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
    cx = Phaser.Math.Clamp(cx, vw / 2, MAP_W * T - vw / 2);
    cy = Phaser.Math.Clamp(cy, -TOP_PAD + vh / 2, MAP_H * T - vh / 2);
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
    const st = this.objective ? this.stations.find((s) => s.id === this.objective) : undefined;
    if (!st) {
      this.marker.setVisible(false);
      this.arrow.setVisible(false);
      return;
    }
    const cam = this.cameras.main;
    const v = cam.worldView;
    const hud = HUD_PX / cam.zoom;
    const prompt = PROMPT_PX / cam.zoom;
    const safe = new Phaser.Geom.Rectangle(v.x + 14, v.y + hud + 8, v.width - 28, v.height - hud - prompt - 14);
    const bob = this.reduced ? 0 : Math.sin(time / 210) * 2.5;
    if (safe.contains(st.use.x, st.use.y - 8)) {
      this.marker.setPosition(st.top.x, Math.max(st.top.y, safe.y + 8) + bob).setVisible(true);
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

  private botKey(id: string): string {
    let h = 0;
    for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return BOT_KEYS[h % BOT_KEYS.length]!;
  }

  private renderBots(delta: number): void {
    const R = getRes();
    for (const [id, p] of simPositions) {
      let s = this.bots.get(id);
      if (!s) {
        const g = useStore.getState().game;
        const team = g ? teamOf(g, id) : null;
        const base = this.botKey(id);
        const key = team ? teamCharacter(this, base.replace("ch-", ""), team.color) : base;
        const sprite = this.add.sprite(p.x, p.y, key, 0).setOrigin(0.5, FEET / FH).setScale(1 / R);
        sprite.play(`${key}-idle-down`);
        const label = this.add
          .text(p.x, p.y - 48, p.name, { fontFamily: "system-ui, sans-serif", fontSize: "7px", color: "#ffffff", backgroundColor: "rgba(11,16,32,0.6)", padding: { x: 2, y: 1 }, resolution: R + 1 })
          .setOrigin(0.5, 1);
        const flag = this.add.text(p.x + 10, p.y - 56, "?", { fontFamily: "system-ui, sans-serif", fontSize: "12px", color: "#ffb454", fontStyle: "bold", resolution: R + 1 }).setOrigin(0.5, 1);
        s = { sprite, key, label, flag, lastX: p.x, lastY: p.y, dir: "down", still: 0 };
        this.bots.set(id, s);
      }
      const dx = p.x - s.lastX;
      const dy = p.y - s.lastY;
      const movingNow = Math.hypot(dx, dy) > 0.05;
      s.still = movingNow ? 0 : s.still + delta;
      if (movingNow) s.dir = dirFrom(dx, dy, s.dir);
      else if (p.phase === "work" || p.phase === "stuck") s.dir = "up";
      const walking = s.still < 120;
      const anim = `${s.key}-${walking ? "walk" : "idle"}-${s.dir}`;
      if (s.sprite.anims.currentAnim?.key !== anim) s.sprite.play(anim, true);
      s.sprite.anims.timeScale = walking ? 0.7 : 1;
      s.lastX = p.x;
      s.lastY = p.y;
      s.sprite.setPosition(p.x, p.y).setDepth(p.y);
      s.label.setPosition(p.x, p.y - 47).setDepth(9001);
      s.flag.setPosition(p.x + 9, p.y - 55).setDepth(9002).setVisible(p.help);
    }
    for (const [id, s] of this.bots) {
      if (!simPositions.has(id)) {
        s.sprite.destroy();
        s.label.destroy();
        s.flag.destroy();
        this.bots.delete(id);
      }
    }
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
    const doors = DOORS.filter((d) => d.cp).map((d) => `${d.cp}:${this.doorState.get(`${d.x},${d.y}`) ? "open" : "closed"}`);
    const anim = this.player?.anims.currentAnim?.key.includes("-walk-") ? "walk" : "idle";
    const cam = this.cameras.main;
    const markerY = this.marker?.visible ? Math.round((this.marker.y - cam.worldView.y) * cam.zoom) : "-";
    const guide = `markerY=${markerY} arrow=${this.arrow?.visible ? "on" : "off"}`;
    const lanes = (this.conduitLit.split("|")[1] ?? "").split(",").filter(Boolean).length;
    const gNow = useStore.getState().game;
    const myTeam = gNow ? teamOf(gNow, gNow.humanId) : null;
    const robot = myTeam && this.robots.has(myTeam.id) ? (robotTarget(gNow!, myTeam) ?? "?") : "none";
    const conduit = `conduit=${this.conduitLit.split("|")[0] || "-"} robots=${this.robots.size} robot=${robot} lanes=${lanes} drive=${this.drive?.visible ? this.driveKind : "none"} tubes=${this.rack?.visible ? this.rackKey.replace("rack-", "") : "none"} partner=${this.partner ? "yes" : "no"} cart=${this.cartOn ? "on" : "off"}`;
    return `room=${roomAt(tx, ty) ?? "corridor"} tile=${tx},${ty} facing=${this.facing} anim=${anim} near=${this.near ?? "-"} objective=${this.objective ?? "-"} ${guide} ${conduit} bots=${simPositions.size} doors=[${doors.join(" ")}]`;
  }
}

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#050812",
    antialias: true,
    pixelArt: false,
    roundPixels: false,
    scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    physics: { default: "arcade", arcade: { debug: false } },
    scene: [WorldScene],
  });
}
