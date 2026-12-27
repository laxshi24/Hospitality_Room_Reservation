import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "./api";

// Loads data for a screen. Loads again when the path changes or on reload().
export function useData<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true; // false once a newer request has replaced this one
    api<T>(path)
      .then((result) => {
        if (!current) return;
        setData(result);
        setError("");
      })
      .catch((e) => {
        if (current) setError(errorText(e));
      });
    return () => {
      current = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, reload };
}
