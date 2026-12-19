import {defineConfig} from "vite"

// Relative base so the built site works when served from a GitHub
// Pages project URL (https://<user>.github.io/<repo>/).
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
})
