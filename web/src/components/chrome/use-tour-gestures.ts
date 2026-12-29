import { useEffect, useState } from "react";

// Each camera mounts a fresh lesson. Ignore programmatic flights, incidental
// touches and coasting after the user's fingers have left the screen.
export function useTourGestures(enabled: boolean) {
  const [gesture, setGesture] = useState<"drag" | "in" | "out" | "done">("drag");
  useEffect(() => {
    if (!enabled || gesture === "done") return;
    function handle(event: Event) {
      const action = (event as CustomEvent<string>).detail;
      if (action === gesture) setGesture(action === "drag" ? "in" : action === "in" ? "out" : "done");
    }
    document.addEventListener("tour-gesture", handle);
    return () => document.removeEventListener("tour-gesture", handle);
  }, [gesture, enabled]);
  return gesture;
}
