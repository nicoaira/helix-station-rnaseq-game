/** Typed event bus between the Phaser world and the React overlay. */
type Events = {
  interact: { stationId: string };
  nearStation: { stationId: string | null };
  roomChanged: { roomId: string };
  teleport: { roomId: string };
  inputEnabled: { enabled: boolean };
  /** The player clicked their team's robot. */
  openHelper: Record<string, never>;
};

type Handler<T> = (payload: T) => void;

class Bus {
  private handlers = new Map<keyof Events, Set<Handler<never>>>();
  on<K extends keyof Events>(event: K, fn: Handler<Events[K]>): () => void {
    const set = this.handlers.get(event) ?? new Set();
    set.add(fn as Handler<never>);
    this.handlers.set(event, set);
    return () => set.delete(fn as Handler<never>);
  }
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    for (const fn of [...(this.handlers.get(event) ?? [])]) {
      try {
        (fn as Handler<Events[K]>)(payload);
      } catch (e) {
        // One failing listener (e.g. a scene being torn down) must not break the others.
        console.warn(`bus handler for "${String(event)}" failed`, e);
      }
    }
  }
}

export const bus = new Bus();
