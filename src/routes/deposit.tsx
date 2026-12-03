import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Check, Loader2, ArrowLeft, Wallet, Zap, HelpCircle, ChevronDown } from "lucide-react";
import { GlassCard, Section } from "@/components/ui-bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { createDeposit, getDepositSettings, getMyDeposits, getMyProfile } from "@/lib/wallet.functions";
import { createOnChainDeposit, verifyOnChainDeposit } from "@/lib/web3/onchain.functions";
import { useConnectedWallet, useSendUsdt } from "@/lib/web3/wallet";

export const Route = createFileRoute("/deposit")({
  component: DepositPage,
  head: () => ({ meta: [{ title: "Deposit — Synexis" }] }),
  beforeLoad: async () => {
    if (typeof window === 'undefined') return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
});

type Settings = {
  usdt_trc20_address: string | null; usdt_bep20_address: string | null; usdt_erc20_address: string | null; binance_pay_id: string | null;
  deposit_binance_pay_enabled?: boolean | null;
  deposit_trc20_enabled?: boolean | null;
  deposit_bep20_enabled?: boolean | null;
  deposit_erc20_enabled?: boolean | null;
  deposit_onchain_wallet_enabled?: boolean | null;
};
type Deposit = { id: string; amount: number; currency: string; network: string | null; tx_hash: string | null; status: string; created_at: string; admin_notes: string | null };

const ALL_NETWORKS = [
  { id: "BINANCE_PAY", label: "Binance Pay ID", key: "binance_pay_id", flag: "deposit_binance_pay_enabled" },
  { id: "TRC20", label: "USDT · TRC20 (Tron)", key: "usdt_trc20_address", flag: "deposit_trc20_enabled" },
  { id: "BEP20", label: "USDT · BEP20 (BSC)", key: "usdt_bep20_address", flag: "deposit_bep20_enabled" },
  { id: "ERC20", label: "USDT · ERC20 (Ethereum)", key: "usdt_erc20_address", flag: "deposit_erc20_enabled" },
] as const;
type NetId = typeof ALL_NETWORKS[number]["id"];

function DepositPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [network, setNetwork] = useState<NetId>("BINANCE_PAY");
  const [amount, setAmount] = useState("");
  const [txHash, setTxHash] = useState("");
  const [fromAddress, setFromAddress] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [deposits, setDeposits] = useState<Deposit[]>([]);

  const refresh = async () => setDeposits(await getMyDeposits() as Deposit[]);

  useEffect(() => {
    (async () => {
      const [s, prof] = await Promise.all([getDepositSettings(), getMyProfile()]);
      const settingsData = s as Settings | null;
      setSettings(settingsData);
      
      const profile = prof as { binance_uid?: string | null; last_sender_address?: string | null } | null;
      if (profile?.binance_uid) setFromAddress(profile.binance_uid);
      else if (profile?.last_sender_address) setFromAddress(profile.last_sender_address);

      // Default-select first enabled network
      const firstEnabled = ALL_NETWORKS.find((n) =>
        n.id === "BINANCE_PAY"
          ? settingsData?.deposit_binance_pay_enabled !== false
          : settingsData?.[n.flag] === true,
      );
      if (firstEnabled) setNetwork(firstEnabled.id);
      await refresh();
    })();
  }, []);

  const enabledNetworks = ALL_NETWORKS.filter((n) => settings?.[n.flag] !== false && (n.id === "BINANCE_PAY" ? true : settings?.[n.flag] === true));
  const onchainEnabled = settings?.deposit_onchain_wallet_enabled === true;
  const activeNet = ALL_NETWORKS.find((n) => n.id === network);
  const destAddress = settings ? (settings[activeNet?.key as keyof Settings] as string | null) : null;

  const copyAddress = async () => {
    if (!destAddress) return;
    await navigator.clipboard.writeText(destAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      await createDeposit({
        data: {
          amount: Number(amount),
          network,
          tx_hash: txHash.trim(),
          from_address: fromAddress.trim(),
        },
      });
      setMsg({ ok: true, text: "Deposit submitted successfully! Our team will verify and credit your balance shortly." });
      setAmount("");
      setTxHash("");
      await refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Failed to submit deposit." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section className="!py-12 max-w-4xl">
      <Link to="/wallet" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-4"><ArrowLeft className="w-4 h-4" /> Back to wallet</Link>
      <h1 className="text-2xl md:text-3xl font-bold mb-2">Deposit funds</h1>
      <p className="text-muted-foreground mb-6">Send funds directly to the verified official address and submit your transaction details below.</p>

      {onchainEnabled && (
        <WalletPayCard
          settings={settings}
          defaultNetwork={network === "BINANCE_PAY" ? "TRC20" : (network as "TRC20" | "BEP20" | "ERC20")}
          onDone={refresh}
        />
      )}

      <HowToFindGuide network={network} />

      <GlassCard className="max-w-2xl">
        <form onSubmit={submit} className="space-y-6">
          <div>
            {enabledNetworks.length === 0 ? (
              <>
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">Network</Label>
                <p className="text-sm text-muted-foreground mt-3">Deposits are temporarily unavailable. Please contact support.</p>
              </>
            ) : enabledNetworks.length > 1 ? (
              <>
                <Label className="text-xs uppercase tracking-widest text-muted-foreground mb-3 block">Payment Method</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {enabledNetworks.map((n) => (
                    <button key={n.id} type="button" onClick={() => setNetwork(n.id)}
                      className={`px-3 py-3 rounded-lg text-xs font-medium transition ${network === n.id ? "bg-primary text-primary-foreground glow-primary" : "glass hover:bg-primary/10"}`}>
                      {n.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">{activeNet?.label ?? "Payment method"}</Label>
            )}
          </div>

          {destAddress ? (
            <div className="p-4 rounded-xl glass border border-primary/20 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold uppercase tracking-wider text-primary">
                  {network === "BINANCE_PAY" ? "Official Binance Pay ID" : `Send USDT (${network}) to`}
                </span>
                <span className="text-[10px] text-gold font-medium">Verify network carefully</span>
              </div>
              <div className="flex items-center justify-between gap-3 bg-black/30 px-3.5 py-3 rounded-lg border border-white/5">
                <span className="font-mono text-xs sm:text-sm text-foreground break-all select-all font-semibold">
                  {destAddress}
                </span>
                <button
                  type="button"
                  onClick={copyAddress}
                  className="shrink-0 p-2 rounded-lg bg-primary/20 hover:bg-primary/30 text-primary transition flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {network === "BINANCE_PAY"
                  ? "Open Binance App → Pay → Send to this Binance Pay ID."
                  : `Send only USDT via the ${network} network to this address.`}
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive">
              This deposit address is currently being updated. Please contact live support.
            </div>
          )}

          <div className="pt-2 border-t border-border/40 space-y-4">
            <div>
              <Label htmlFor="amount">Amount (USDT / USD)</Label>
              <Input id="amount" type="number" min="1" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100" className="mt-2 text-lg py-5" />
            </div>

            <div>
              <Label htmlFor="fromAddress">
                {network === "BINANCE_PAY" ? "Your Binance UID" : `Your Sending ${network} Wallet Address`}
              </Label>
              <Input
                id="fromAddress"
                type="text"
                required
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                placeholder={network === "BINANCE_PAY" ? "e.g. 123456789" : network === "TRC20" ? "T..." : "0x..."}
                className="mt-2 font-mono text-sm"
              />
            </div>

            <div>
              <Label htmlFor="txHash">
                {network === "BINANCE_PAY" ? "Binance Pay Order ID / Transaction ID" : "Transaction Hash (TxID)"}
              </Label>
              <Input
                id="txHash"
                type="text"
                required
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                placeholder={network === "BINANCE_PAY" ? "e.g. 2233445566..." : "Transaction hash / receipt ID"}
                className="mt-2 font-mono text-sm"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting || !amount || !txHash || !fromAddress || !destAddress} className="w-full rounded-xl px-4 py-4 font-semibold bg-[image:var(--gradient-gold)] text-gold-foreground glow-gold disabled:opacity-60 inline-flex items-center justify-center gap-2 text-base transition-all hover:scale-[1.02] cursor-pointer">
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />} Submit Deposit Confirmation
          </button>
          
          {msg && (
            <p className={`text-sm text-center ${msg.ok ? "text-success font-medium" : "text-destructive"}`}>{msg.text}</p>
          )}
        </form>
      </GlassCard>

      <GlassCard className="mt-8">
        <h3 className="font-semibold mb-3">My deposit history</h3>
        {deposits.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">No deposits yet.</p>
        ) : (
          <ul className="divide-y divide-border/40 text-sm">
            {deposits.map((d) => (
              <li key={d.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">
                    ${Number(d.amount).toLocaleString()} {d.currency} 
                    {d.network !== "GATEWAY" && <span className="text-xs text-muted-foreground"> · {d.network}</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleString()} {d.tx_hash ? `· ${d.tx_hash.slice(0, 16)}…` : ""}</p>
                  {d.admin_notes && <p className="text-xs text-muted-foreground mt-0.5">Admin: {d.admin_notes}</p>}
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${d.status === "approved" ? "bg-success/15 text-success" : d.status === "rejected" ? "bg-destructive/15 text-destructive" : "bg-gold/15 text-gold"}`}>{d.status}</span>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </Section>
  );
}

type WalletNet = "TRC20" | "BEP20" | "ERC20";

function WalletPayCard({ settings, defaultNetwork, onDone }: { settings: Settings | null; defaultNetwork: WalletNet; onDone: () => Promise<void> | void }) {
  const wallet = useConnectedWallet();
  const sendUsdt = useSendUsdt();
  const [net, setNet] = useState<WalletNet>(defaultNetwork);
  const [amt, setAmt] = useState("");
  const [phase, setPhase] = useState<"idle" | "sending" | "confirming" | "approved" | "error">("idle");
  const [reason, setReason] = useState<string>("");
  const [txHash, setTxHash] = useState<string>("");

  useEffect(() => { setNet(defaultNetwork); }, [defaultNetwork]);

  // Auto-pick a network the wallet supports
  useEffect(() => {
    if (!wallet) return;
    if (wallet.kind === "TRON" && net !== "TRC20") setNet("TRC20");
    if (wallet.kind === "EVM" && net === "TRC20") setNet("BEP20");
  }, [wallet, net]);

  const destAddress = settings
    ? net === "TRC20" ? settings.usdt_trc20_address
    : net === "BEP20" ? settings.usdt_bep20_address
    : settings.usdt_erc20_address
    : null;

  const compatible = wallet
    ? (wallet.kind === "TRON" ? net === "TRC20" : net !== "TRC20")
    : false;

  const pay = async () => {
    if (!wallet || !destAddress) return;
    setReason(""); setPhase("sending");
    try {
      const amount = Number(amt);
      if (!(amount > 0)) throw new Error("Enter an amount");
      const hash = await sendUsdt(net, destAddress, amount);
      setTxHash(hash);
      const dep = await createOnChainDeposit({
        data: { amount, network: net, tx_hash: hash, from_address: wallet.address },
      });
      setPhase("confirming");
      // poll up to 5 min
      for (let i = 0; i < 50; i++) {
        await new Promise((r) => setTimeout(r, 6000));
        const r = await verifyOnChainDeposit({ data: { deposit_id: dep.id } });
        if (r.status === "approved") {
          setPhase("approved");
          await onDone();
          return;
        }
        if (r.status === "rejected") {
          setPhase("error");
          setReason("Deposit rejected by admin.");
          return;
        }
        if ("reason" in r && r.reason) setReason(r.reason);
      }
      setReason("Still confirming — refresh later to see final status.");
    } catch (e) {
      setPhase("error");
      setReason(e instanceof Error ? e.message : "Payment failed");
    }
  };

  return (
    <GlassCard glow className="mb-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-gold" /> One-click on-chain deposit
          </p>
          <h3 className="font-semibold mt-1">Pay USDT directly from your wallet</h3>
        </div>
        {wallet && (
          <span className="text-[10px] uppercase tracking-widest px-2 py-1 rounded-full bg-success/15 text-success">
            <Wallet className="w-3 h-3 inline mr-1" />{wallet.chainName}
          </span>
        )}
      </div>

      {!wallet && (
        <p className="text-sm text-muted-foreground mt-3">
          Connect MetaMask, WalletConnect, or TronLink (top right) to pay in one click. Otherwise use the manual form below.
        </p>
      )}

      {wallet && (
        <div className="mt-4 grid sm:grid-cols-3 gap-3 items-end">
          <div className="sm:col-span-1">
            <Label className="text-xs">Network</Label>
            <div className="grid grid-cols-3 gap-1 mt-1.5">
              {(["TRC20", "BEP20", "ERC20"] as const).map((n) => {
                const ok = wallet.kind === "TRON" ? n === "TRC20" : n !== "TRC20";
                return (
                  <button key={n} type="button" disabled={!ok} onClick={() => setNet(n)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition ${net === n ? "bg-primary text-primary-foreground" : "glass hover:bg-primary/10"} ${!ok ? "opacity-40 cursor-not-allowed" : ""}`}>
                    {n}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-1">
            <Label htmlFor="wc-amt" className="text-xs">Amount (USDT)</Label>
            <Input id="wc-amt" type="number" min="1" step="0.01" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="100" className="mt-1.5" />
          </div>
          <button
            type="button"
            disabled={!compatible || !destAddress || !amt || phase === "sending" || phase === "confirming"}
            onClick={pay}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold bg-[image:var(--gradient-gold)] text-gold-foreground glow-gold disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {(phase === "sending" || phase === "confirming") && <Loader2 className="w-4 h-4 animate-spin" />}
            {phase === "sending" ? "Confirm in wallet…" : phase === "confirming" ? "Confirming on-chain…" : `Pay ${amt || "0"} USDT`}
          </button>
          {!compatible && wallet && (
            <p className="text-xs text-gold sm:col-span-3">
              Your {wallet.kind === "TRON" ? "TronLink" : "EVM"} wallet only supports {wallet.kind === "TRON" ? "TRC20" : "BEP20 / ERC20"}. Pick a compatible network.
            </p>
          )}
          {!destAddress && (
            <p className="text-xs text-destructive sm:col-span-3">
              {net} address not configured by admin yet. Use a different network or the manual form.
            </p>
          )}
          {phase === "approved" && (
            <p className="text-xs text-success sm:col-span-3 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> Confirmed! Your balance has been credited.
            </p>
          )}
          {phase === "confirming" && reason && (
            <p className="text-xs text-muted-foreground sm:col-span-3">Status: {reason}</p>
          )}
          {phase === "error" && (
            <p className="text-xs text-destructive sm:col-span-3">{reason}</p>
          )}
          {txHash && (
            <p className="text-[10px] text-muted-foreground sm:col-span-3 font-mono break-all">tx: {txHash}</p>
          )}
        </div>
      )}
    </GlassCard>
  );
}

function HowToFindGuide({ network }: { network: string }) {
  const [open, setOpen] = useState(true);
  const isBinance = network === "BINANCE_PAY";

  return (
    <GlassCard className="mb-5 border border-primary/20">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 text-left"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
            <HelpCircle className="w-4.5 h-4.5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">
              {isBinance
                ? "How to find your Binance UID & Pay transaction ID"
                : "How to find your wallet address & transaction hash"}
            </h3>
            <p className="text-xs text-muted-foreground">Step-by-step — takes 30 seconds</p>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="mt-4 grid md:grid-cols-2 gap-4">
          {isBinance ? (
            <>
              <GuideBlock
                title="🆔 Where is my Binance UID?"
                steps={[
                  "Open the Binance app and tap your profile picture (top-left).",
                  "Your UID is shown right under your name (e.g. 123456789).",
                  "Tap it to copy, then paste here in the Your Binance UID field.",
                ]}
                tip="Your UID is permanent and never changes. It's not your email or phone."
              />
              <GuideBlock
                title="🔗 Where is my Pay transaction ID?"
                steps={[
                  "After sending USDT via Binance Pay, open Wallet → Pay → History.",
                  "Tap the payment you just made.",
                  "Copy the Transaction ID (a long string of letters/numbers).",
                  "Paste it here in the Transaction hash field.",
                ]}
                tip="No transaction ID = no proof of payment. Always send first, then copy."
              />
            </>
          ) : (
            <>
              <GuideBlock
                title={`💳 Your sending ${network} wallet address`}
                steps={[
                  `Open your wallet app (Trust Wallet, MetaMask, TronLink, Binance app, etc.).`,
                  `Switch to the ${network} network.`,
                  `Copy your own USDT address (starts with ${network === "TRC20" ? "T" : "0x"}).`,
                  "Paste it here so we know the deposit came from you.",
                ]}
                tip={`This must match the wallet you sent the USDT from — not the destination address above.`}
              />
              <GuideBlock
                title="🔗 Where is the transaction hash?"
                steps={[
                  "Send the USDT first from your wallet to the address shown above.",
                  "After sending, open the transaction in your wallet's history.",
                  `Copy the Transaction Hash / TxID (${network === "TRC20" ? "starts with a long string" : "starts with 0x..."}).`,
                  "Paste it here in the Transaction hash field.",
                ]}
                tip="You can also find it on the blockchain explorer (Tronscan / BscScan / Etherscan) under your wallet's history."
              />
            </>
          )}
        </div>
      )}
    </GlassCard>
  );
}

function GuideBlock({ title, steps, tip }: { title: string; steps: string[]; tip: string }) {
  return (
    <div className="rounded-xl glass p-4">
      <h4 className="font-semibold text-sm mb-3">{title}</h4>
      <ol className="space-y-2 text-xs text-muted-foreground">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="shrink-0 w-5 h-5 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center">
              {i + 1}
            </span>
            <span className="leading-relaxed pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-gold mt-3 pt-3 border-t border-border/40">💡 {tip}</p>
    </div>
  );
}


