import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: "src",
  plugins: [svelte({ configFile: "../svelte.config.js" }), tailwindcss()],
  // Preserve Rust compiler output in the shared terminal.
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**", "**/crates/**"] },
  },
  // The dev scanner starts in src/ and cannot use the package-relative build inputs.
  optimizeDeps: { entries: "*.html" },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      // The Palette opens on a Hotkey and cannot wait for other windows' code.
      input: {
        overlay: "src/overlay.html",
        palette: "src/palette.html",
        result: "src/result.html",
        settings: "src/settings.html",
        welcome: "src/welcome.html",
      },
    },
  },
});
