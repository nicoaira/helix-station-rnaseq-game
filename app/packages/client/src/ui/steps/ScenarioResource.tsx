import { useCallback, useEffect, useMemo, useState } from "react";
import { uiText } from "../../content";

/** A result belongs to one request, never to the previous allocation or retry. */
export function useScenarioResource<K, T>(key: K | null | undefined, load: (key: K) => Promise<T>, retryOnce = false) {
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const request = useMemo(() => ({ key, load, attempt }), [key, load, attempt]);
  const [result, setResult] = useState<{ request: typeof request; data: T | null; failed: boolean } | null>(null);

  useEffect(() => {
    if (request.key == null) return;
    const { key, load } = request;
    let active = true;
    let status: "pending" | "ready" | "failed" = "pending";
    let reconnectedWhilePending = false;
    const onOnline = () => {
      if (status === "failed") retry();
      // The offline fetch may reject after the browser goes back online.
      if (status === "pending") reconnectedWhilePending = true;
    };
    window.addEventListener("online", onOnline);
    const first = load(key);
    // Consumers without a Retry button get one quiet second attempt when online.
    const pending = retryOnce ? first.catch((error: unknown) => {
      if (!active || !navigator.onLine) throw error;
      reconnectedWhilePending = false;
      return load(key);
    }) : first;
    void pending.then(
      (data) => {
        if (!active) return;
        status = "ready";
        setResult({ request, data, failed: false });
      },
      () => {
        if (!active) return;
        status = "failed";
        if (reconnectedWhilePending) retry();
        else setResult({ request, data: null, failed: true });
      },
    );
    return () => {
      active = false;
      window.removeEventListener("online", onOnline);
    };
  }, [request, retry, retryOnce]);

  const current = result?.request === request ? result : null;
  return { data: current?.data ?? null, failed: current?.failed ?? false, retry };
}

export function ScenarioLoadError({ retry }: { retry: () => void }) {
  return (
    <div className="errorbox">
      <p role="alert" style={{ marginTop: 0 }}>{uiText("scenario_load_error")}</p>
      <button className="btn" type="button" data-testid="scenario-retry" onClick={retry}>
        {uiText("scenario_retry")}
      </button>
    </div>
  );
}
