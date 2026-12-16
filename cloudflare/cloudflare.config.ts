import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  accountId: "1ea6dc07153c2735e924955f4e86567a",
  worker: {
    name: "ai-study",
    entrypoint: "./src/worker.js",
    compatibilityDate: "2026-12-01",
    domains: ["study.coulson-finance.com"],
    assets: {
      runWorkerFirst: ["/api/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      STUDY_KV: bindings.kv({ id: "e9c5a7a495fe458eaf8c09e9b3a6eac4" }),
      STUDY_PASSCODE: bindings.secret(),
    },
  },
});
