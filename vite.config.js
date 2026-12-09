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

  // React must appear in the bundle exactly once. `root` is client/, so Node
  // resolution starts there, and anything left in client/node_modules wins over
  // the real install at the repository root. Vercel restores a build cache
  // between deployments and `npm ci` only clears the root node_modules, so a
  // stale copy from before the two package.json files were merged survived
  // there and got bundled alongside the real one. Two Reacts means react-dom
  // sets the hook dispatcher on one copy while BrowserRouter reads it from the
  // other, which is null, and the client throws before it mounts. dedupe forces
  // every one of these to resolve to the root install whatever else is present.
  resolve: {
    dedupe: ["react", "react-dom", "react-router", "react-router-dom"],
  },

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
