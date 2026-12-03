import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const getGlobalPoolSettings = createServerFn({ method: "POST" })
  .handler(async () => {
    const { data } = await supabaseAdmin
      .from("payment_providers")
      .select("config")
      .eq("slug", "pool_settings")
      .maybeSingle();

    if (data && data.config) {
      const conf = data.config as any;
      const poolTotal = Number(conf.poolTotal);
      const winners = Number(conf.winners);
      return {
        poolTotal: Number.isFinite(poolTotal) && poolTotal > 0 ? poolTotal : 820000,
        winners: Number.isFinite(winners) && winners > 0 ? winners : 100,
      };
    }
    return { poolTotal: 820000, winners: 100 };
  });

export const updateGlobalPoolSettings = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({
      token: z.string(),
      poolTotal: z.number().min(1),
      winners: z.number().min(1),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const { token, poolTotal, winners } = data;
    const { data: userData, error: verifyError } = await supabaseAdmin.auth.getUser(token);
    if (verifyError || !userData?.user) throw new Error("Unauthorized");

    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
      
    if (!roleData) throw new Error("Forbidden");

    const configData = { poolTotal, winners };

    const { data: existing } = await supabaseAdmin
      .from("payment_providers")
      .select("id")
      .eq("slug", "pool_settings")
      .maybeSingle();

    if (existing) {
      const { error } = await supabaseAdmin
        .from("payment_providers")
        .update({ config: configData as any })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("payment_providers")
        .insert({
          slug: "pool_settings",
          name: "Global Pool Settings (Hidden)",
          enabled: false,
          config: configData as any
        });
      if (error) throw new Error(error.message);
    }

    return { ok: true, data: configData };
  });
