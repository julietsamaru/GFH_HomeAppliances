
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  // Read Vercel environment variables first,
  // then fall back to local .env configuration.
  const portalSetting =
    process.env.VITE_PORTAL ?? env.VITE_PORTAL;

  const portal = portalSetting === "admin" ? "admin" : "staff";

  // Separate Vercel projects use the root of their own domain.
  // Unified Fly.io hosting uses /admin/ and /staff/.
  const isVercel = process.env.VERCEL === "1";

  const base = isVercel
    ? "/"
    : portal === "admin"
      ? "/admin/"
      : "/staff/";

  const portalBase =
    base === "/" ? "/" : base.replace(/\/$/, "");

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
      "import.meta.env.VITE_PORTAL_BASE": JSON.stringify(portalBase),
    },

    build: {
      outDir: portal === "admin" ? "dist-admin" : "dist-staff",
      emptyOutDir: true,
    },
  };
});
