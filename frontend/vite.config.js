import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { readdirSync } from "fs";

import { ViteImageOptimizer } from "vite-plugin-image-optimizer";
import viteCompression from "vite-plugin-compression";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const appName = env.VITE_APP_NAME || "";

  // Public URL the browser uses to reach this dev server. When served through
  // ngrok, set VITE_DEV_SERVER_URL to the tunnel's HTTPS URL. The single tunnel
  // points at Vite (5173); Vite reverse-proxies the Django routes below to 8000,
  // so the whole app lives on one origin (no loopback/PNA block, no HMR issues).
  const devServerUrl = env.VITE_DEV_SERVER_URL || "http://localhost:5173";
  const devServer = new URL(devServerUrl);
  const isTunnel = devServer.protocol === "https:";

  // Everything is proxied to Django EXCEPT Vite's own dev-server paths. Those
  // are a fixed, closed set defined by Vite itself (they never grow as the
  // Django app adds routes), so we don't have to maintain a Django route list.
  const djangoTarget = env.VITE_DJANGO_TARGET || "http://localhost:8000";

  // Vite's root is ./src, so it serves app modules at bare root paths
  // (/App.jsx, /utils/crisp.jsx, /index.css, ...). Derive the owned top-level
  // names straight from src/ (and src/public) so this never needs maintaining
  // and never has to list a single Django route.
  const safeReaddir = (dir) => {
    try {
      return readdirSync(dir);
    } catch {
      return [];
    }
  };
  const viteRootNames = new Set([
    ...safeReaddir(resolve(__dirname, "src")),
    ...safeReaddir(resolve(__dirname, "public")),
  ]);
  const isViteOwned = (url) => {
    const path = (url || "").split("?")[0];
    if (
      path.startsWith("/@") || // /@vite, /@react-refresh, /@id, /@fs, plugins
      path.startsWith("/node_modules/") || // deps + optimized deps
      path.startsWith("/.vite/") // vite cache
    ) {
      return true;
    }
    const seg = path.split("/")[1]; // first path segment ("" for "/")
    return seg ? viteRootNames.has(seg) : false;
  };
  const djangoProxy = {
    // Catch-all: bypass returns the URL (serve via Vite) for Vite-owned paths,
    // otherwise the request is proxied to Django.
    "^/": {
      target: djangoTarget,
      changeOrigin: true,
      bypass: (req) => (isViteOwned(req.url) ? req.url : undefined),
    },
  };

  const config = {
    plugins: [react(), viteCompression(), ViteImageOptimizer()],
    root: "./src",
    // public dir lives at frontend/public, outside root (./src), so point Vite
    // at it explicitly — otherwise /favicon.ico (and other public assets) 404.
    publicDir: resolve(__dirname, "public"),
    envDir: process.cwd(),
    server: {
      host: true, // listen on 0.0.0.0 so the tunnel can reach Vite
      port: 5173,
      strictPort: true,
      cors: true,
      // Accept the tunnel's Host header (Vite blocks unknown hosts by default).
      allowedHosts: [
        "nutmeg-fidgeting-spindle.ngrok-free.dev",
        "localhost",
        "127.0.0.1",
      ],
      // Emit asset/module URLs against the public origin, not localhost.
      origin: devServerUrl.replace(/\/$/, ""),
      // Route HMR over the secure tunnel when one is configured.
      hmr: isTunnel
        ? { protocol: "wss", host: devServer.hostname, clientPort: 443 }
        : undefined,
      // Forward all Django-owned routes to the backend.
      proxy: djangoProxy,
    },
    build: {
      outDir: resolve(__dirname, "../static/react"),
      emptyOutDir: true,
      assetsDir: ".",
      manifest: true,
      cssMinify: "lightningcss",
      cssCodeSplit: false,
      sourcemap: false,
      minify: "terser",
      terserOptions: {
        parse: { html5_comments: false },
        compress: {
          arrows: false,
          drop_console: true,
          passes: 2,
        },
        format: {
          comments: false,
          indent_level: 1,
        },
      },
      rollupOptions: {
        output: {
          entryFileNames: "[name].js",
          chunkFileNames: "[name]-[hash].js",
          assetFileNames: "[name].[ext]",
          // put all node_modules into a separate vendor chunk
          manualChunks(id) {
            if (id.includes("node_modules")) {
              return "vendor";
            }
          },
        },
      },
    },
    define: {
      __APP_NAME__: JSON.stringify(appName),
    },
  };
  if (mode === "production") {
    config["base"] = "/static/react/";
  }

  return config;
});
