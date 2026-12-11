import { defineConfig } from "vite";
// base "./" keeps the build working from any folder or sub-path on a static host
export default defineConfig({ base: "./", build: { target: "es2022", chunkSizeWarningLimit: 900 } });
