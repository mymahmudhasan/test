import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/public/hooks/mature-investments")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Verify caller — must present the project's anon/publishable key
        const apikey = request.headers.get("apikey");
        const expected = process.env.SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
        if (!apikey || !expected || apikey !== expected) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        // Find active investments whose term has ended
        const { data: maturedInvs, error: findError } = await supabaseAdmin
          .from("investments")
          .select("*")
          .eq("status", "active")
          .not("ends_at", "is", null)
          .lte("ends_at", new Date().toISOString());

        if (findError) {
          return new Response(JSON.stringify({ error: findError.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        if (!maturedInvs || maturedInvs.length === 0) {
          return new Response(JSON.stringify({ ok: true, matured: 0 }), {
            headers: { "Content-Type": "application/json" },
          });
        }

        // Process each matured investment
        for (const inv of maturedInvs) {
          // 1. Mark as completed
          await supabaseAdmin
            .from("investments")
            .update({ status: "completed" })
            .eq("id", inv.id);

          // 2. Refund principal to customer balance
          const { data: cust } = await supabaseAdmin
            .from("customers")
            .select("balance")
            .eq("user_id", inv.user_id)
            .single();

          if (cust) {
            const newBalance = Number(cust.balance) + Number(inv.amount);
            await supabaseAdmin
              .from("customers")
              .update({ balance: newBalance })
              .eq("user_id", inv.user_id);
          }
        }

        return new Response(
          JSON.stringify({ ok: true, matured: maturedInvs.length }),
          { headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
