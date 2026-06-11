import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export type LastAccessMap = Record<string, string>;

interface UseLastAccessResult {
  lastAccessMap: LastAccessMap;
  isLoading: boolean;
  refetch: () => Promise<void>;
}

/**
 * Hook that fetches the most recent access timestamp for each user
 * from the access_logs table.
 */
export const useLastAccess = (): UseLastAccessResult => {
  const [lastAccessMap, setLastAccessMap] = useState<LastAccessMap>({});
  const [isLoading, setIsLoading] = useState(true);

  const fetchLastAccess = async () => {
    try {
      setIsLoading(true);
      
      // Fetch all logs ordered by timestamp descending
      const { data, error } = await supabase
        .from("access_logs")
        .select("user_name, timestamp")
        .order("timestamp", { ascending: false });

      if (error) {
        console.error("Erro ao buscar últimos acessos:", error);
        return;
      }

      // Group by user, keeping only the most recent (first in sorted list)
      const accessMap = (data || []).reduce((acc, log) => {
        if (!acc[log.user_name]) {
          acc[log.user_name] = log.timestamp;
        }
        return acc;
      }, {} as LastAccessMap);

      setLastAccessMap(accessMap);
    } catch (error) {
      console.error("Erro ao buscar últimos acessos:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLastAccess();
  }, []);

  return {
    lastAccessMap,
    isLoading,
    refetch: fetchLastAccess,
  };
};
