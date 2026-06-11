import { useEffect, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

interface UseRealtimeRefreshOptions {
  channelName: string;
  tables: string[];
  onRefresh: () => void | Promise<void>;
  intervalMs?: number;
  enabled?: boolean;
}

export const useRealtimeRefresh = ({
  channelName,
  tables,
  onRefresh,
  intervalMs = 30_000,
  enabled = true,
}: UseRealtimeRefreshOptions) => {
  const refreshRef = useRef(onRefresh);
  const timeoutRef = useRef<number | null>(null);
  const tablesKey = useMemo(() => tables.join("|"), [tables]);

  useEffect(() => {
    refreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (!enabled) return;

    const runRefresh = () => {
      timeoutRef.current = null;
      if (document.visibilityState === "visible") {
        void refreshRef.current();
      }
    };

    const refreshIfVisible = () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(runRefresh, 250);
    };

    const channel = supabase.channel(channelName);
    tablesKey.split("|").filter(Boolean).forEach(table => {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, refreshIfVisible);
    });
    channel.subscribe();

    const intervalId = window.setInterval(refreshIfVisible, intervalMs);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    refreshIfVisible();

    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      supabase.removeChannel(channel);
    };
  }, [channelName, enabled, intervalMs, tablesKey]);
};