import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  publicDir: "dist",
  build: { outDir: "out" },
  plugins: [cloudflare()],
});
