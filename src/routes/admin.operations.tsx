import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { Loader2, Check, X, Play, Plus, Filter } from "lucide-react";
import { GlassCard, Section } from "@/components/ui-bits";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/operations")({
  component: Ops,
  head: () => ({ meta: [{ title: "Operations — Admin" }, { name: "robots", content: "noindex" }] }),
});

type Tab = "deposits" | "withdrawals" | "investments";

function Ops() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("deposits");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [rows, setRows] = useState<any[]>([]);
  const [customerMap, setCustomerMap] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState<string | null>(null);

  // Modal State
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [selectedWithdrawRow, setSelectedWithdrawRow] = useState<any>(null);
  const [modalTxHash, setModalTxHash] = useState("");
  const [modalAdminNotes, setModalAdminNotes] = useState("");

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
    const { data } = await supabase.from(tab).select("*").order("created_at", { ascending: false }).limit(200);
    setRows(data ?? []);
    if (data && data.length > 0) {
      const cIds = Array.from(new Set(data.map(d => d.user_id)));
      const { data: profs } = await supabase.from("profiles").select("id, full_name, email").in("id", cIds);
      if (profs) {
        const pmap: any = {};
        for (const p of profs) pmap[p.id] = p;
        setCustomerMap(pmap);
      }
    }
  }, [tab]);

  useEffect(() => {
    if (ready) load();
    setStatusFilter("all"); // Reset filter on tab change
  }, [ready, load, tab]);

  const update = async (id: string, patch: Record<string, unknown>) => {
    setBusy(id);
    const { error } = await (supabase.from(tab) as any).update(patch).eq("id", id);
    if (error) alert(error.message);
    await load(); setBusy(null);
  };

  const handleRejectDeposit = async (id: string, userId: string) => {
    const reason = prompt("Reason?");
    if (reason === null) return;
    setBusy(id);
    try {
      const { rejectDepositAdmin } = await import("@/lib/wallet.functions");
      const res = await rejectDepositAdmin({ data: { deposit_id: id, reason } });
      if (res.strikes >= 5) {
        alert("Deposit rejected. User has hit 5 strikes and is now suspended.");
      } else {
        alert(`Deposit rejected. User now has ${res.strikes}/5 strikes.`);
      }
    } catch (err: any) {
      alert(err.message);
    }
    await load(); setBusy(null);
  };

  const creditEarning = async (inv: any) => {
    const amt = prompt(`Credit earning for ${inv.plan_name} (USDT):`);
    if (!amt) return;
    const note = prompt("Note (optional):") ?? "";
    const { error } = await supabase.from("investment_earnings").insert({
      investment_id: inv.id, user_id: inv.user_id, amount: Number(amt), note,
    });
    if (error) alert(error.message); else alert("Earning credited.");
  };

  const confirmWithdrawal = async () => {
    if (!selectedWithdrawRow) return;
    setBusy(selectedWithdrawRow.id);
    setIsWithdrawModalOpen(false);
    const { error } = await (supabase.from("withdrawals") as any).update({
      status: "paid",
      tx_hash: modalTxHash,
      admin_notes: modalAdminNotes
    }).eq("id", selectedWithdrawRow.id);
    if (error) alert(error.message);
    await load();
    setBusy(null);
  };

  if (!ready) return <div className="flex justify-center py-32"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  const filteredRows = rows.filter(r => {
    if (tab === "deposits" && r.network === "GATEWAY" && r.status === "pending") return false;
    return statusFilter === "all" || r.status === statusFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-gold/20 text-gold';
      case 'approved': 
      case 'paid':
      case 'active':
      case 'completed':
        return 'bg-success/20 text-success';
      case 'rejected': return 'bg-destructive/20 text-destructive';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Section className="!py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">Operations</h1>
        <Link to="/admin" className="text-sm text-primary hover:underline">← Admin overview</Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex gap-2">
          {(["deposits", "withdrawals", "investments"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-sm font-medium transition capitalize ${tab === t ? "bg-primary text-primary-foreground shadow-[0_0_15px_rgba(var(--primary),0.5)]" : "glass hover:bg-white/5"}`}>{t}</button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select 
            className="glass rounded-xl px-3 py-2 text-sm outline-none appearance-none cursor-pointer hover:bg-white/5 transition"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            {tab === "deposits" && (
              <>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </>
            )}
            {tab === "withdrawals" && (
              <>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
              </>
            )}
            {tab === "investments" && (
              <>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </>
            )}
          </select>
        </div>
      </div>

      <GlassCard>
        {filteredRows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-12 text-center flex flex-col items-center">
            <span className="text-4xl mb-3 opacity-20">📭</span>
            No {tab} found for this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground uppercase tracking-widest border-b border-border/40">
                <tr className="text-left">
                  <th className="py-3 pl-4 font-semibold">Created</th>
                  <th className="font-semibold">User</th>
                  <th className="font-semibold">Amount</th>
                  <th className="font-semibold">Detail</th>
                  <th className="font-semibold">Status</th>
                  <th className="font-semibold pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                {filteredRows.map((r) => (
                  <tr key={r.id} className="align-middle hover:bg-white/5 transition-colors">
                    <td className="py-4 pl-4 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(r.created_at).toLocaleDateString()}<br/>
                      <span className="text-[10px] opacity-70">{new Date(r.created_at).toLocaleTimeString()}</span>
                    </td>
                    <td className="text-xs pr-4 py-2">
                      <div className="flex flex-col gap-0.5 min-w-[120px]">
                        <span className="font-semibold text-foreground truncate max-w-[180px]" title={customerMap[r.user_id]?.email}>
                          {customerMap[r.user_id]?.email || "Unknown Email"}
                        </span>
                        <code className="text-[9px] text-muted-foreground bg-muted/30 px-1.5 py-0.5 mt-1 rounded border border-white/10 break-all max-w-[180px]" title="User ID">
                          {r.user_id}
                        </code>
                      </div>
                    </td>
                    <td className="font-bold text-foreground pr-4">${Number(r.amount).toLocaleString()}</td>
                    <td className="text-xs pr-4 py-2">
                      {tab === "deposits" && (
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-foreground">{r.network}</span>
                          <div className="flex flex-col gap-0.5 mt-0.5">
                            <span className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Sender UID / Address:</span>
                            <code className="text-[10px] bg-black/20 text-primary px-1.5 py-0.5 rounded border border-primary/20 break-all max-w-[200px]">{r.from_address || "N/A"}</code>
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Tx Hash:</span>
                            <code className="text-[10px] bg-black/20 text-muted-foreground px-1.5 py-0.5 rounded border border-white/5 break-all max-w-[200px]">{r.tx_hash}</code>
                          </div>
                        </div>
                      )}
                      {tab === "withdrawals" && (
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-foreground">{r.destination_type}</span>
                          <code className="text-[10px] bg-black/20 text-muted-foreground px-1.5 py-0.5 rounded border border-white/5 break-all max-w-[200px]">{r.destination}</code>
                          {(r.status === "paid" || r.status === "approved") && (r.tx_hash || r.admin_notes) && (
                            <div className="mt-2 flex flex-col gap-1 pt-2 border-t border-white/10">
                              {r.tx_hash && (
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Tx Hash:</span>
                                  <code className="text-[10px] bg-black/20 text-success px-1.5 py-0.5 rounded border border-success/20 break-all max-w-[200px]">{r.tx_hash}</code>
                                </div>
                              )}
                              {r.admin_notes && (
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Note:</span>
                                  <span className="text-[10px] text-muted-foreground">{r.admin_notes}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      {tab === "investments" && (
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-foreground">{r.service}</span>
                          <span className="text-muted-foreground">{r.plan_name}</span>
                          {r.external_ref && <span className="text-[10px] opacity-50 mt-1">Ref: {r.external_ref}</span>}
                        </div>
                      )}
                    </td>
                    <td className="pr-4">
                      <span className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full ${getStatusColor(r.status)}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="pr-4">
                      <div className="flex flex-wrap gap-2 items-center justify-end md:justify-start">
                        {tab === "deposits" && r.status === "pending" && (
                          <>
                            <button disabled={busy === r.id} onClick={() => update(r.id, { status: "approved" })} className="px-3 py-1.5 rounded-lg bg-success/20 hover:bg-success/30 text-success text-xs font-semibold transition inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5" />Approve</button>
                            <button disabled={busy === r.id} onClick={() => handleRejectDeposit(r.id, r.user_id)} className="px-3 py-1.5 rounded-lg bg-destructive/20 hover:bg-destructive/30 text-destructive text-xs font-semibold transition inline-flex items-center gap-1.5"><X className="w-3.5 h-3.5" />Reject</button>
                          </>
                        )}
                        {tab === "withdrawals" && r.status === "pending" && (
                          <>
                            <button disabled={busy === r.id} onClick={() => {
                              setSelectedWithdrawRow(r);
                              setModalTxHash("");
                              setModalAdminNotes("");
                              setIsWithdrawModalOpen(true);
                            }} className="px-3 py-1.5 rounded-lg bg-success/20 hover:bg-success/30 text-success text-xs font-semibold transition inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5" />Mark Paid</button>
                            <button disabled={busy === r.id} onClick={() => update(r.id, { status: "rejected", admin_notes: prompt("Reason?") ?? "" })} className="px-3 py-1.5 rounded-lg bg-destructive/20 hover:bg-destructive/30 text-destructive text-xs font-semibold transition inline-flex items-center gap-1.5"><X className="w-3.5 h-3.5" />Reject</button>
                          </>
                        )}
                        {tab === "investments" && (
                          <>
                            {r.status === "pending" && (
                              <button disabled={busy === r.id} onClick={() => update(r.id, { status: "active", external_provider: prompt("External provider:") ?? "", external_ref: prompt("External ref:") ?? "" })} className="px-3 py-1.5 rounded-lg bg-success/20 hover:bg-success/30 text-success text-xs font-semibold transition inline-flex items-center gap-1.5"><Play className="w-3.5 h-3.5" />Activate</button>
                            )}
                            {r.status === "active" && (
                              <>
                                <button onClick={() => creditEarning(r)} className="px-3 py-1.5 rounded-lg bg-gold/20 hover:bg-gold/30 text-gold text-xs font-semibold transition inline-flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" />Credit Earning</button>
                                <button disabled={busy === r.id} onClick={() => update(r.id, { status: "completed" })} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-foreground text-xs font-semibold transition">Complete</button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {isWithdrawModalOpen && selectedWithdrawRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border/50 rounded-2xl shadow-2xl p-6">
            <h3 className="text-xl font-bold mb-4">Approve Withdrawal</h3>
            
            <div className="bg-white/5 rounded-xl p-4 mb-5 space-y-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">User Info</p>
                <p className="font-medium text-sm">{customerMap[selectedWithdrawRow.user_id]?.email || "Unknown Email"}</p>
                <p className="text-[10px] text-muted-foreground truncate">{selectedWithdrawRow.user_id}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Amount</p>
                <p className="font-bold text-lg text-gold">${Number(selectedWithdrawRow.amount).toLocaleString()} {selectedWithdrawRow.currency || "USDT"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Destination ({selectedWithdrawRow.destination_type})</p>
                <code className="text-[10px] bg-black/20 text-primary px-2 py-1 rounded border border-primary/20 break-all w-full block">{selectedWithdrawRow.destination}</code>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Transaction Hash / Number</label>
                <input
                  type="text"
                  value={modalTxHash}
                  onChange={(e) => setModalTxHash(e.target.value)}
                  placeholder="e.g. 0x123..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none focus:border-primary/50 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Admin Note</label>
                <input
                  type="text"
                  value={modalAdminNotes}
                  onChange={(e) => setModalAdminNotes(e.target.value)}
                  placeholder="Internal note for this payout..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none focus:border-primary/50 transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 justify-end">
              <button 
                onClick={() => setIsWithdrawModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium hover:bg-white/5 transition"
              >
                Cancel
              </button>
              <button 
                onClick={confirmWithdrawal}
                disabled={busy === selectedWithdrawRow.id}
                className="px-4 py-2 rounded-xl text-sm font-bold bg-success text-success-foreground hover:bg-success/90 transition flex items-center gap-2 disabled:opacity-50"
              >
                {busy === selectedWithdrawRow.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

