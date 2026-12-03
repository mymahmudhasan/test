import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { Loader2, UserCheck, RefreshCcw } from "lucide-react";
import { GlassCard, Section } from "@/components/ui-bits";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/blacklist")({
  component: BlacklistPage,
  head: () => ({ meta: [{ title: "Blacklist — Admin" }, { name: "robots", content: "noindex" }] }),
});

function BlacklistPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<any[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) return navigate({ to: "/login" });
      const { data: role } = await supabase.from("user_roles").select("role").eq("user_id", sess.session.user.id).eq("role", "admin").maybeSingle();
      if (!role) return navigate({ to: "/dashboard" });
      setReady(true);
    })();
  }, [navigate]);

  const load = useCallback(async () => {
    // Fetch users with strikes > 0 or who are suspended
    const { data: records } = await supabase
      .from("customers")
      .select("user_id, email, full_name")
      .eq("status", "suspended");
    setRows(records ?? []);
  }, []);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  const whitelistUser = async (userId: string) => {
    if (!confirm("Are you sure you want to whitelist this user and reset their strikes?")) return;
    setBusy(userId);
    const { error } = await supabase.from("customers").update({
      status: "active",
    }).eq("user_id", userId);
    if (error) alert(error.message);
    await load();
    setBusy(null);
  };

  if (!ready) return <div className="flex justify-center py-32"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <Section className="!py-10 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">Blacklisted Users</h1>
        <Link to="/admin" className="text-sm text-primary hover:underline">← Admin overview</Link>
      </div>

      <GlassCard>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-12 text-center flex flex-col items-center">
            <span className="text-4xl mb-3 opacity-20">🛡️</span>
            No users are currently on the blacklist or have active strikes.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground uppercase tracking-widest border-b border-border/40">
                <tr className="text-left">
                  <th className="py-3 pl-4 font-semibold">User</th>
                  <th className="font-semibold">Status</th>
                  <th className="font-semibold pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                {rows.map((r) => {
                  return (
                    <tr key={r.user_id} className="align-middle hover:bg-white/5 transition-colors">
                      <td className="py-4 pl-4 text-xs">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-foreground truncate">{r.email || r.full_name || "Unknown"}</span>
                          <code className="text-[9px] text-muted-foreground bg-muted/30 px-1.5 py-0.5 mt-1 rounded border border-white/10 break-all max-w-[200px]">
                            {r.user_id}
                          </code>
                        </div>
                      </td>
                      <td>
                        <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full bg-destructive/20 text-destructive inline-block">
                          Suspended
                        </span>
                      </td>
                      <td className="pr-4 text-right">
                        <button
                          disabled={busy === r.user_id}
                          onClick={() => whitelistUser(r.user_id)}
                          className="px-3 py-1.5 rounded-lg bg-success/20 hover:bg-success/30 text-success text-xs font-semibold transition inline-flex items-center gap-1.5"
                        >
                          {busy === r.user_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCcw className="w-3.5 h-3.5" />}
                          Whitelist & Reset
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </Section>
  );
}
