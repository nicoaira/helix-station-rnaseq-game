/**
 * A speaking character's portrait (ADR-0011): blinks now and then, and moves
 * its mouth while `talking` (the dialogue text is still crawling). With
 * reduced motion the mouth stays closed and the eyes do not blink.
 * `mood="happy"` (after a right answer) shows ^‿^ eyes and a smile.
 */
import { useEffect, useMemo, useState } from "react";
import { portraitFrames, type Mood } from "../game/gfx/portraits";
import { useStore } from "../store";

/** Mouth shapes cycled while talking: closed → half → open → half … */
const TALK = ["half", "open", "half", "closed"] as const;

export function Portrait({ id, talking, size = 240, className = "", mood = "neutral" }: { id: string; talking: boolean; size?: number; className?: string; mood?: Mood }) {
  const reduced = useStore((s) => s.ui.reducedMotion);
  const frames = useMemo(() => portraitFrames(id), [id]);
  const [mouth, setMouth] = useState(0);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (!talking || reduced) {
      setMouth(-1);
      return;
    }
    let k = 0;
    setMouth(0);
    const t = window.setInterval(() => setMouth((k = (k + 1) % TALK.length)), 110);
    return () => window.clearInterval(t);
  }, [talking, reduced]);

  useEffect(() => {
    if (reduced) return;
    let alive = true;
    let timer = 0;
    const loop = () => {
      timer = window.setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        timer = window.setTimeout(() => {
          if (!alive) return;
          setBlink(false);
          loop();
        }, 130);
      }, 2200 + ((id.length * 977) % 1800));
    };
    loop();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [id, reduced]);

  const state = mouth >= 0 ? TALK[mouth]! : "closed";
  const src =
    mood === "happy" ? (state === "closed" ? frames.happy : frames.happyOpen) : blink && state === "closed" ? frames.blink : frames[state];
  return (
    <img
      className={`portrait-img ${className}`}
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      data-testid="portrait"
      data-talking={talking && !reduced ? "yes" : "no"}
      data-mood={mood}
      style={{ imageRendering: "pixelated" }}
    />
  );
}
