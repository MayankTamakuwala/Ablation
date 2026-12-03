import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// One package.json at the repository root now covers both the server and the
// client, so Vite is configured here rather than inside client/. The client
// source stays where it is: `root` points Vite at it, and `build.outDir` is
// resolved relative to that root, so the build still lands in client/dist,
// which is what vercel.json serves as the static output.
//
// In development the API runs as a separate process on 3000 and Vite serves the
// client on 5173. The proxy makes the browser see one origin, which keeps the
// session cookie working and means no CORS middleware anywhere. In production
// Vercel serves this build and the API from the same domain, so the proxy is a
// development-only concern.
export default defineConfig({
  root: "client",

  plugins: [react()],

  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: false,
      },
    },
  },

  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
  },
});
