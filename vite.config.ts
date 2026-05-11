import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, "index.html"),
        serviceWorker: resolve(__dirname, "src/background/service-worker.ts"),
        contentScript: resolve(__dirname, "src/content/content-script.ts"),
        pageBridge: resolve(__dirname, "src/content/page-bridge.ts")
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === "serviceWorker") {
            return "src/background/service-worker.js";
          }

          if (chunk.name === "contentScript") {
            return "src/content/content-script.js";
          }

          if (chunk.name === "pageBridge") {
            return "src/content/page-bridge.js";
          }

          return "assets/[name]-[hash].js";
        },
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]"
      }
    }
  }
});
