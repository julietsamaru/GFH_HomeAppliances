import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  // Read the Vercel environment variable first,
  // then fall back to the local .env configuration.
  const portalSetting =
    process.env.VITE_PORTAL ?? env.VITE_PORTAL;

  const portal = portalSetting === "admin" ? "admin" : "staff";

  // Separate Vercel projects use the root of their own domain.
  // Unified hosting keeps the /admin/ and /staff/ paths.
  const isVercel = process.env.VERCEL === "1";

  const base = isVercel
    ? "/"
    : portal === "admin"
      ? "/admin/"
      : "/staff/";

  return {
    base,

    plugins: [react(), tailwindcss()],

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },

    server: {
      host: "0.0.0.0",
      port: 3000,
      strictPort: true,
      fs: {
        allow: [path.resolve(__dirname, "../..")],
      },
    },

    define: {
      "import.meta.env.VITE_PORTAL": JSON.stringify(portal),
      "import.meta.env.VITE_PORTAL_BASE": JSON.stringify(
        base.replace(/\/$/, "")
      ),
    },

    build: {
      outDir: portal === "admin" ? "dist-admin" : "dist-staff",
      emptyOutDir: true,
    },
  };
});