import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState, lazy, Suspense } from "react";
import { Menu, X, ShieldCheck, BadgeCheck, Award, Lock, Globe2, Cpu, Phone, Twitter, Linkedin } from "lucide-react";
import staticLogo from "@/assets/novatrad-logo.webp";
import logoText from "@/assets/logo-text.png";
import { AccountBadge, useIsSignedIn } from "@/components/AccountBadge";
import { useBranding } from "@/hooks/useBranding";

const WhatsAppWidget = lazy(() => import("@/components/WhatsAppWidget").then((m) => ({ default: m.WhatsAppWidget })));
const SupportChatWidget = lazy(() => import("@/components/SupportChatWidget").then((m) => ({ default: m.SupportChatWidget })));

const nav = [
  { to: "/", label: "Home" },
  { to: "/mining", label: "Mining" },
  { to: "/staking", label: "Staking" },
  { to: "/ai-trading", label: "AI Trading" },
  { to: "/affiliate", label: "Affiliate" },
  { to: "/about", label: "About" },
  { to: "/faq", label: "FAQ" },
  { to: "/support", label: "Support" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const signedIn = useIsSignedIn();
  const branding = useBranding();
  const logo = branding?.logo_url || staticLogo;

  return (
    <header className="sticky top-0 z-50 glass-strong border-b border-border/40">
      <div className="mx-auto max-w-7xl px-5 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <img src={logoText} alt="AuraTrad.Ai" width={180} height={32} className="h-8 object-contain" />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {nav.map((n) => {
            const active = path === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`px-3.5 py-2 text-sm rounded-lg transition ${
                  active
                    ? "text-foreground bg-white/5"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          {signedIn ? (
            <AccountBadge />
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="relative px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition glow-primary"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {signedIn && <AccountBadge avatarOnly />}
          <button
            className="p-2 text-foreground"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden glass-strong border-t border-border/40 px-5 py-4 space-y-1">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="block px-3 py-2.5 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
            >
              {n.label}
            </Link>
          ))}
          {!signedIn && (
            <div className="pt-3 mt-3 border-t border-border/40 flex gap-2 w-full">
              <Link to="/login" onClick={() => setOpen(false)} className="flex-1 px-4 py-2.5 text-sm text-center rounded-lg border border-border">Sign in</Link>
              <Link to="/register" onClick={() => setOpen(false)} className="flex-1 px-4 py-2.5 text-sm text-center rounded-lg bg-primary text-primary-foreground">Get started</Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

const offices = [
  { country: "United States", city: "HQ", flag: "🇺🇸", address: "Empire State Building, 350 Fifth Ave, Suite 6510, New York, NY 10118", phone: "+1 (212) 918-4700" },
  { country: "Singapore", city: "APAC", flag: "🇸🇬", address: "Marina Bay Financial Centre, Tower 3, 12 Marina Blvd, #28-01, Singapore 018982", phone: "+65 6407 1800" },
  { country: "Saudi Arabia", city: "MENA", flag: "🇸🇦", address: "Kingdom Centre Tower, King Fahd Road, Level 37, Riyadh 11573", phone: "+966 11 461 9000" },
  { country: "Germany", city: "Berlin Hub", flag: "🇩🇪", address: "Potsdamer Platz 1, WeWork, 4th Floor, 10785 Berlin", phone: "+49 30 2021 9840" },
  { country: "Canada", city: "Americas", flag: "🇨🇦", address: "Bay Adelaide Centre, 333 Bay Street, Suite 2400, Toronto, ON M5H 2T6", phone: "+1 (416) 862-7600" },
  { country: "India", city: "Operations", flag: "🇮🇳", address: "One BKC, Tower C, 14th Floor, Bandra Kurla Complex, Mumbai 400051", phone: "+91 22 4090 7000" },
  { country: "United Kingdom", city: "Europe", flag: "🇬🇧", address: "The Gherkin, 30 St Mary Axe, Level 28, London EC3A 8BF", phone: "+44 20 7071 4000" },
  { country: "Norway", city: "Nordics", flag: "🇳🇴", address: "Filipstad Brygge 1, Aker Brygge, 0252 Oslo", phone: "+47 23 23 90 00" },
];

export function Footer() {
  const branding = useBranding();
  const logo = branding?.logo_url || staticLogo;
  const badges = [
    { icon: <ShieldCheck className="w-4 h-4" />, label: "ISO 27001" },
    { icon: <BadgeCheck className="w-4 h-4" />, label: "SOC 2 Type II" },
    { icon: <Lock className="w-4 h-4" />, label: "AES-256 Encrypted" },
    { icon: <Award className="w-4 h-4" />, label: "PCI DSS Level 1" },
    { icon: <Cpu className="w-4 h-4" />, label: "Binance Compatible" },
    { icon: <Globe2 className="w-4 h-4" />, label: "GDPR Compliant" },
  ];
  const marquee = [
    "AI Trading 24/7",
    "Daily Rewards",
    "Binance Verified Payouts",
    "Bank-grade Security",
    "Trusted by 240,000+ Investors",
    "Neural Strategy Engine",
  ];

  return (
    <footer className="mt-24 border-t border-border/40 bg-background/40">
      {/* Animated marquee strip */}
      <div className="border-b border-border/40 overflow-hidden bg-gradient-to-r from-primary/5 via-transparent to-primary/5">
        <div className="flex w-max animate-marquee py-4">
          {[...marquee, ...marquee].map((t, i) => (
            <div key={i} className="flex items-center gap-3 px-8 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-sm md:text-base font-semibold tracking-wide text-shimmer whitespace-nowrap">
                {t}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Certifications */}
      <div className="border-b border-border/40">
        <div className="mx-auto max-w-7xl px-5 py-8">
          <p className="text-center text-xs uppercase tracking-[0.25em] text-muted-foreground mb-5">
            Certifications & Compliance
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {badges.map((b) => (
              <div
                key={b.label}
                className="group flex items-center gap-2 px-4 py-2 rounded-full glass border border-border/60 hover:border-primary/40 hover:-translate-y-0.5 transition"
              >
                <span className="text-primary group-hover:scale-110 transition">{b.icon}</span>
                <span className="text-xs md:text-sm font-medium">{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Global offices */}
      <div className="border-b border-border/40 bg-background/40">
        <div className="mx-auto max-w-7xl px-5 py-12">
          <div className="text-center mb-8">
            <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground mb-2">Global Presence</p>
            <h3 className="text-2xl md:text-3xl font-bold">Our offices around the <span className="gradient-text">world</span></h3>
            <p className="text-sm text-muted-foreground mt-2">Local teams. 24/7 multilingual support.</p>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {offices.map((o) => (
              <div key={o.country} className="glass rounded-xl p-4 hover:border-primary/40 transition">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl leading-none">{o.flag}</span>
                  <p className="text-sm font-semibold">{o.country}</p>
                  <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 text-primary uppercase tracking-wider">{o.city}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{o.address}</p>
                <a href={`tel:${o.phone.replace(/\s/g, "")}`} className="mt-2 inline-flex items-center gap-1.5 text-xs text-success hover:underline font-mono">
                  <Phone className="w-3 h-3" /> {o.phone}
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-14 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-1">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <img src={logoText} alt="AuraTrad.Ai" width={180} height={32} className="h-8 object-contain" />
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Next-generation crypto investment platform for mining, staking and AI-assisted trading.
          </p>
          <p className="mt-3 text-xs text-muted-foreground/70 leading-relaxed">
            AuraTrade AI LLC · Registered in Delaware, USA<br />
            The Gherkin, 30 St Mary Axe, Level 28<br />
            London EC3A 8BF, United Kingdom
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-3">Platform</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/mining" className="hover:text-foreground">Mining Plans</Link></li>
            <li><Link to="/staking" className="hover:text-foreground">Staking</Link></li>
            <li><Link to="/ai-trading" className="hover:text-foreground">AI Trading</Link></li>
            <li><Link to="/affiliate" className="hover:text-foreground">Affiliate Program</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-3">Company</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about" className="hover:text-foreground">About Us</Link></li>
            <li><Link to="/faq" className="hover:text-foreground">FAQ</Link></li>
            <li><a href="/company-deck.pdf" target="_blank" rel="noopener noreferrer" className="hover:text-foreground flex items-center gap-1.5">Company Deck (PDF)</a></li>
            <li><Link to="/contact" className="hover:text-foreground">Contact</Link></li>
            <li><Link to="/dashboard" className="hover:text-foreground">Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-3">Legal</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/terms" className="hover:text-foreground">Terms & Conditions</Link></li>
            <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>

      {/* Regulatory disclaimer */}
      <div className="border-t border-border/40 bg-background/60">
        <div className="mx-auto max-w-7xl px-5 py-6 text-[10px] md:text-xs text-muted-foreground/60 leading-relaxed text-justify">
          <p className="mb-2">
            <strong className="text-muted-foreground/80">Regulatory Notice & Risk Disclosure:</strong> AuraTrade AI LLC is a non-custodial software and API infrastructure provider registered in the State of Delaware, USA (Entity No. 7284916). We operate in compliance with FinCEN (US) guidelines applicable to non-custodial software providers. AuraTrade AI LLC does <strong>not</strong> hold, custody, or manage user fiat funds. Digital assets are routed directly via decentralized protocols or partnered exchange APIs.
          </p>
          <p className="mb-2">
            Trading cryptocurrencies and utilizing algorithmic trading bots involves a high degree of risk and may not be suitable for all investors. You could lose some or all of your initial investment. The "AuraTrade" brand, its logo, and the proprietary AI trading engine are registered trademarks of AuraTrade AI LLC. The content on this site is for informational purposes only and does not constitute financial, investment, or legal advice.
          </p>
          <p>
            By using this website, you agree to our Terms of Service and Privacy Policy. Independent verified audits are available upon request. Past performance of AI trading models is not indicative of future results. Always invest responsibly.
          </p>
        </div>
      </div>

      <div className="border-t border-border/40">
        <div className="mx-auto max-w-7xl px-5 py-5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          {/* Socials & Legal */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-muted-foreground">
              <a href="https://twitter.com/auratradeai" target="_blank" rel="noreferrer" className="hover:text-primary transition p-2 rounded-full hover:bg-white/5">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="https://linkedin.com/company/auratradeai" target="_blank" rel="noreferrer" className="hover:text-primary transition p-2 rounded-full hover:bg-white/5">
                <Linkedin className="w-5 h-5" />
              </a>
            </div>
            <p>© {new Date().getFullYear()} AuraTrade AI LLC. All rights reserved.</p>
          </div>
          <p>Crypto investments carry risk. Always invest responsibly.</p>
        </div>
      </div>
    </footer>
  );
}

import { useEffect as _useEffect } from "react";
import { supabase as _supabase } from "@/integrations/supabase/client";

const WIDGET_FLAGS_EVENT = "auratrad:widget-flags-changed";

function useWidgetFlags() {
  const [flags, setFlags] = useState({ whatsapp: false, liveChat: false });
  _useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await _supabase
        .from("site_settings")
        .select("whatsapp_enabled,live_chat_enabled")
        .eq("id", 1)
        .maybeSingle();
      if (cancelled || !data) return;
      setFlags({
        whatsapp: (data as any).whatsapp_enabled !== false,
        liveChat: (data as any).live_chat_enabled !== false,
      });
    };
    load();
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<{ whatsapp?: boolean; liveChat?: boolean }>).detail;
      if (detail) setFlags((p) => ({ ...p, ...detail }));
    };
    window.addEventListener(WIDGET_FLAGS_EVENT, onChange);
    return () => {
      cancelled = true;
      window.removeEventListener(WIDGET_FLAGS_EVENT, onChange);
    };
  }, []);
  return flags;
}

export function Layout() {
  const flags = useWidgetFlags();
  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <Suspense fallback={null}>
        {flags.liveChat ? <SupportChatWidget /> : flags.whatsapp ? <WhatsAppWidget /> : null}
      </Suspense>
    </div>
  );
}
