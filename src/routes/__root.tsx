import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect } from "react";
import appCss from "../styles.css?url";
import { Layout } from "@/components/Layout";
import { Web3Provider } from "@/components/Web3Provider";
import { useBranding } from "@/hooks/useBranding";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold gradient-text">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">This page doesn't exist or has been moved.</p>
        <a href="/" className="mt-6 inline-flex px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium glow-primary">Go home</a>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">Please try again.</p>
        <button onClick={() => { router.invalidate(); reset(); }} className="mt-6 inline-flex px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium">Try again</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "facebook-domain-verification", content: "fq9klp1l8vidps2egjn2mrsvote71u" },
      { title: "AuraTrade Ai — Premium Crypto Mining, Staking & AI Trading" },
      { name: "description", content: "AuraTrade Ai is the next-generation crypto investment platform for mining, Binance-style staking and AI-assisted trading. Earn passive crypto rewards securely." },
      { property: "og:title", content: "AuraTrade Ai — Premium Crypto Investment Platform" },
      { property: "og:description", content: "Mining, staking and AI trading in one premium dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "/og-image.jpg" },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "AuraTrade Ai — Premium Crypto Investment Platform" },
      { property: "og:image", content: "/og-image.webp" },
      { property: "og:image:type", content: "image/webp" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image", content: "/og-image.avif" },
      { property: "og:image:type", content: "image/avif" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: "/og-image.jpg" },
      { property: "og:site_name", content: "AuraTrade Ai" },
    ],
    links: [
      { rel: "dns-prefetch", href: "https://fonts.gstatic.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <Web3Provider>
        <DynamicFavicon />
        <Layout />
      </Web3Provider>
    </QueryClientProvider>
  );
}

function DynamicFavicon() {
  const branding = useBranding();
  useEffect(() => {
    if (!branding?.favicon_url) return;
    // Update existing favicon link tags
    const selectors = [
      'link[rel="icon"]',
      'link[rel="shortcut icon"]',
      'link[rel="apple-touch-icon"]',
    ];
    selectors.forEach((sel) => {
      const el = document.querySelector(sel) as HTMLLinkElement | null;
      if (el) {
        el.href = branding.favicon_url;
      } else {
        const link = document.createElement("link");
        link.rel = sel.includes("apple") ? "apple-touch-icon" : "icon";
        link.type = "image/png";
        link.href = branding.favicon_url;
        document.head.appendChild(link);
      }
    });
  }, [branding?.favicon_url]);
  return null;
}
