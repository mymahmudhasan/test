import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getGlobalPoolSettings, updateGlobalPoolSettings } from "@/lib/pool.functions";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

export type PoolSettings = {
  poolTotal: number;
  winners: number;
};

export const DEFAULT_POOL_SETTINGS: PoolSettings = {
  poolTotal: 820000,
  winners: 100,
};

export function usePoolSettings() {
  const getPool = useServerFn(getGlobalPoolSettings);
  const updatePool = useServerFn(updateGlobalPoolSettings);
  const queryClient = useQueryClient();

  const { data = DEFAULT_POOL_SETTINGS } = useQuery({
    queryKey: ["poolSettings"],
    queryFn: () => getPool(),
    staleTime: 60 * 1000, // 1 minute cache
    refetchInterval: 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: async (next: Partial<PoolSettings>) => {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || "";
      const merged = { ...data, ...next };
      await updatePool({ data: { ...merged, token } });
      return merged;
    },
    onSuccess: (newSettings) => {
      queryClient.setQueryData(["poolSettings"], newSettings);
    }
  });

  const update = (next: Partial<PoolSettings>) => {
    mutation.mutate(next);
  };

  const perWinner = data.winners > 0 ? data.poolTotal / data.winners : 0;

  return { settings: data, update, perWinner };
}
