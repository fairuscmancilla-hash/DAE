import { useCallback, useEffect, useState } from "react";

import { buildHash, parseRoute } from "../lib/router.js";

export function useHashRoute() {
  const [route, setRoute] = useState(() =>
    parseRoute(typeof window === "undefined" ? "" : window.location.hash),
  );

  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = useCallback((name, params = {}) => {
    const nextHash = buildHash(name, params);
    if (window.location.hash === nextHash) {
      setRoute(parseRoute(nextHash));
      return;
    }
    window.location.hash = nextHash;
  }, []);

  return [route, navigate];
}
