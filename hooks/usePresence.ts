import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useCallback, useEffect, useRef } from "react";
import { useAuthStore } from "../stores/authStore";

const HEARTBEAT_INTERVAL = 2000; // 2 seconds

export function usePresence() {
  const authUser = useAuthStore((state) => state.user);
  const devToken = authUser?.email 
    ? `dev_${authUser.email.replace(/[^a-zA-Z0-9]/g, "_")}`
    : undefined;

  const updatePresence = useMutation(api.presence.updatePresence);
  const partnerPresence = useQuery(
    api.presence.getPartnerPresence,
    devToken ? { devToken } : "skip"
  );

  const lastUpdateRef = useRef(0);

  // Send heartbeat / cursor position (throttled)
  const sendPresence = useCallback(
    async (isDrawing: boolean, x?: number, y?: number) => {
      if (!devToken) return;

      const now = Date.now();
      // Throttle updates to ~100ms unless state changed (drawing/not drawing)
      if (now - lastUpdateRef.current > 100 || isDrawing) {
        lastUpdateRef.current = now;
        await updatePresence({
          devToken,
          isDrawing,
          currentX: x,
          currentY: y,
        });
      }
    },
    [devToken, updatePresence]
  );

  // Automatic heartbeat loop
  useEffect(() => {
    if (!devToken) return;

    const interval = setInterval(() => {
      sendPresence(false); // Just keep alive
    }, HEARTBEAT_INTERVAL);

    return () => clearInterval(interval);
  }, [devToken, sendPresence]);

  return {
    partnerPresence,
    sendPresence,
  };
}
