import { useEffect, useRef, useCallback } from "react";
import { API_BASE } from "@ishavya/shared-api";
import { supabase, firebaseAuth } from "@ishavya/shared-services";

async function resolveAuthToken(): Promise<string | null> {
  if (firebaseAuth.currentUser) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {}
  }
  try {
    const t = localStorage.getItem("Ishavya_auth_token");
    if (t) return t;
  } catch {}
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) return session.access_token;
  } catch {}
  return null;
}

function getWsUrl(token: string) {
  const httpBase = API_BASE.replace(/\/api\/?$/, "");
  const wsBase = httpBase.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:");
  return `${wsBase}/ws?token=${encodeURIComponent(token)}`;
}

export function useConsultSocket(
  enabled: boolean,
  onEvent: (type: string, data: any) => void
) {
  const onEventRef = useRef(onEvent);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let backoffMs = 3000;

    const connect = async () => {
      if (cancelled) return;
      const token = await resolveAuthToken();
      if (!token || cancelled) return;

      try {
        const ws = new WebSocket(getWsUrl(token));
        wsRef.current = ws;

        ws.onopen = () => {
          backoffMs = 3000;
        };

        ws.onmessage = (evt) => {
          try {
            const parsed = JSON.parse(evt.data);
            if (parsed?.type) {
              onEventRef.current(parsed.type, parsed.data);
            }
          } catch {}
        };

        ws.onclose = () => {
          if (wsRef.current === ws) wsRef.current = null;
          if (!cancelled) {
            const delay = backoffMs;
            backoffMs = Math.min(backoffMs * 2, 30000);
            reconnectTimer = setTimeout(connect, delay);
          }
        };

        ws.onerror = () => {
          try { ws.close(); } catch {}
        };
      } catch {
        if (!cancelled) {
          const delay = backoffMs;
          backoffMs = Math.min(backoffMs * 2, 30000);
          reconnectTimer = setTimeout(connect, delay);
        }
      }
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        try { wsRef.current.close(); } catch {}
        wsRef.current = null;
      }
    };
  }, [enabled]);

  return useCallback((payload: Record<string, any>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);
}
