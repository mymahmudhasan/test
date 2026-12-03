import { useEffect, useState } from "react";
import { Loader2, Check, ExternalLink, X, RefreshCw, Trophy } from "lucide-react";
import { GlassCard } from "@/components/ui-bits";
import { supabase } from "@/integrations/supabase/client";

type Bonus = {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  referrer: { full_name: string; email: string; binance_wallet_address: string | null } | null;
  referred: { full_name: string; email: string } | null;
};

export function AdminReferralsTab({ onToast }: { onToast: (k: "ok" | "err", m: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [bonuses, setBonuses] = useState<Bonus[]>([]);

  const load = async () => {
    setLoading(true);
    // 1. Fetch bonuses
    const { data, error } = await supabase
      .from("referral_bonuses")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      onToast("err", error.message);
      setLoading(false);
      return;
    }

    // 2. Fetch customers for referrers and referred users
    const bonusesRaw = data || [];
    const userIds = new Set<string>();
    bonusesRaw.forEach(b => {
      if (b.referrer_id) userIds.add(b.referrer_id);
      if (b.referred_user_id) userIds.add(b.referred_user_id);
    });

    let customersMap: Record<string, any> = {};
    if (userIds.size > 0) {
      const { data: custs } = await supabase
        .from("customers")
        .select("user_id, full_name, email, binance_wallet_address")
        .in("user_id", Array.from(userIds));
        
      if (custs) {
        customersMap = custs.reduce((acc, c) => {
          if (c.user_id) acc[c.user_id] = c;
          return acc;
        }, {} as Record<string, any>);
      }
    }

    const mappedBonuses: Bonus[] = bonusesRaw.map(b => ({
      id: b.id,
      amount: b.amount,
      status: b.status,
      created_at: b.created_at,
      referrer: (b.referrer_id ? customersMap[b.referrer_id] : null) || null,
      referred: (b.referred_user_id ? customersMap[b.referred_user_id] : null) || null,
    }));

    setBonuses(mappedBonuses);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const markPaid = async (id: string) => {
    const { error } = await supabase.from("referral_bonuses").update({ status: "paid" }).eq("id", id);
    if (error) onToast("err", error.message);
    else {
      onToast("ok", "Bonus marked as paid.");
      void load();
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2"><Trophy className="w-5 h-5 text-gold" /> Referral Bonuses</h2>
        <button onClick={load} disabled={loading} className="px-3 py-1.5 glass rounded-lg text-sm inline-flex items-center gap-2 hover:border-primary/30">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <GlassCard className="p-0 overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-background/40 border-b border-border/40 text-muted-foreground">
            <tr>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Referrer</th>
              <th className="px-5 py-3 font-medium">Referred User</th>
              <th className="px-5 py-3 font-medium">Bonus</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/20">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-primary" /></td>
              </tr>
            ) : bonuses.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No referral bonuses yet.</td>
              </tr>
            ) : (
              bonuses.map((b) => (
                <tr key={b.id} className="hover:bg-muted/10 transition">
                  <td className="px-5 py-3 text-xs text-muted-foreground">
                    {new Date(b.created_at).toLocaleString()}
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-foreground">{b.referrer?.full_name}</p>
                    <p className="text-xs text-muted-foreground">{b.referrer?.email}</p>
                    {b.referrer?.binance_wallet_address && (
                      <p className="text-[10px] text-primary mt-0.5 max-w-[150px] truncate" title={b.referrer.binance_wallet_address}>
                        Wallet: {b.referrer.binance_wallet_address}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-foreground">{b.referred?.full_name}</p>
                    <p className="text-xs text-muted-foreground">{b.referred?.email}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-gold font-medium">
                    ${b.amount.toFixed(2)}
                  </td>
                  <td className="px-5 py-3">
                    {b.status === "pending" ? (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-gold/15 text-gold text-xs border border-gold/30">Pending</span>
                    ) : b.status === "paid" ? (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-success/15 text-success text-xs border border-success/30">Paid</span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 rounded-full bg-muted/20 text-muted-foreground text-xs">{b.status}</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {b.status === "pending" && (
                      <button onClick={() => markPaid(b.id)} className="px-3 py-1 rounded bg-success/20 text-success hover:bg-success/30 text-xs inline-flex items-center gap-1">
                        <Check className="w-3 h-3" /> Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}
