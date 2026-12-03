import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sparkles, BadgeCheck, LogOut, User, ShieldCheck, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Info = { email: string; type: "demo" | "real"; isAdmin: boolean } | null;

export function AccountBadge({ compact = false, mobile = false, avatarOnly = false, closeMenu }: { compact?: boolean; mobile?: boolean; avatarOnly?: boolean; closeMenu?: () => void }) {
  const [info, setInfo] = useState<Info>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const load = async (userId: string | null, email: string | null) => {
      if (!userId) {
        if (active) setInfo(null);
        return;
      }
      const [{ data: cust }, { data: role }] = await Promise.all([
        supabase.from("customers").select("account_type").eq("user_id", userId).maybeSingle(),
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userId)
          .eq("role", "admin")
          .maybeSingle(),
      ]);
      if (!active) return;
      setInfo({
        email: email ?? "",
        type: (cust?.account_type as "demo" | "real") ?? "demo",
        isAdmin: !!role,
      });
    };

    supabase.auth.getUser().then(({ data }) => {
      load(data.user?.id ?? null, data.user?.email ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      load(session?.user?.id ?? null, session?.user?.email ?? null);
    });

    // Poll every 30 seconds to pick up account_type changes (demo → real after deposit)
    let pollUserId: string | null = null;
    let pollEmail: string | null = null;
    supabase.auth.getUser().then(({ data }) => {
      pollUserId = data.user?.id ?? null;
      pollEmail = data.user?.email ?? null;
    });
    const interval = setInterval(() => {
      if (pollUserId) load(pollUserId, pollEmail);
    }, 30_000);

    return () => {
      active = false;
      sub.subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  if (!info) return null;

  const isDemo = info.type === "demo";
  const pill = info.isAdmin
    ? "border-gold/40 bg-gold/10 text-gold"
    : isDemo
      ? "border-success/40 bg-success/10 text-success"
      : "border-primary/40 bg-primary/10 text-primary";
  const Icon = info.isAdmin ? ShieldCheck : isDemo ? Sparkles : BadgeCheck;
  const label = info.isAdmin ? "Admin" : isDemo ? "Demo" : "Real";

  return (
    <div className={`relative ${mobile ? "w-full" : ""}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={avatarOnly ? "flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition border border-primary/20" : `flex items-center gap-2 rounded-xl glass px-2.5 py-1.5 hover:bg-white/5 transition ${
          mobile ? "w-full justify-center py-2.5" : ""
        }`}
      >
        {avatarOnly ? (
          <User className="w-4 h-4" />
        ) : (
          <>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${pill}`}
            >
              <Icon className="w-3 h-3" /> {label}
            </span>
            {!compact && !mobile && (
              <span className="hidden md:inline text-xs text-muted-foreground max-w-[140px] truncate">
                {info.email}
              </span>
            )}
            {mobile && (
              <span className="text-sm font-medium ml-2">{info.email}</span>
            )}
          </>
        )}
      </button>

      {open && (
        <div
          className={`mt-2 rounded-2xl glass-strong border border-border/40 p-2 z-50 ${
            mobile ? "w-full relative" : "w-64 absolute right-0"
          }`}
          onMouseLeave={() => !mobile && setOpen(false)}
        >
          <div className="px-3 py-2.5 border-b border-border/40">
            <p className="text-xs text-muted-foreground">Signed in as</p>
            <p className="text-sm font-medium truncate">{info.email}</p>
            <span
              className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${pill}`}
            >
              <Icon className="w-3 h-3" />
              {info.isAdmin ? "Administrator" : isDemo ? "Demo account" : "Real account"}
            </span>
          </div>
          {info.isAdmin ? (
            <Link
              to="/admin"
              onClick={() => { setOpen(false); closeMenu?.(); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-white/5"
            >
              <ShieldCheck className="w-4 h-4" /> Admin panel
            </Link>
          ) : (
            <>
              <Link
                to="/dashboard"
              onClick={() => { setOpen(false); closeMenu?.(); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-white/5"
              >
                <User className="w-4 h-4" /> Dashboard
              </Link>
              <Link
                to="/settings"
              onClick={() => { setOpen(false); closeMenu?.(); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-white/5"
              >
                <Settings className="w-4 h-4" /> Profile & Settings
              </Link>
            </>
          )}
          <button
            onClick={async () => {
              setOpen(false);
              closeMenu?.();
              await supabase.auth.signOut();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-destructive hover:bg-white/5"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function useIsSignedIn() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSignedIn(!!s?.user),
    );
    return () => sub.subscription.unsubscribe();
  }, []);
  return signedIn;
}

