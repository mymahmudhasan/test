// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { nitro } from "nitro/vite";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// Cloudflare plugin is disabled so Nitro builds a Vercel-compatible SSR output.
export default defineConfig({
  cloudflare: false,
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    plugins: [
      nitro(),
      ViteImageOptimizer({
        webp: { quality: 75 },
        png: { quality: 75 },
        jpeg: { quality: 75 },
      }),
    ],
    build: {
      target: "es2022",
      cssTarget: "es2022",
      chunkSizeWarningLimit: 2000,
    },
  },
});
