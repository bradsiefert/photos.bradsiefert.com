import { defineConfig } from "vite";
import { journalExportPlugin } from "./server/journal-export";

export default defineConfig({
  plugins: [journalExportPlugin()],
  server: {
    port: 5173,
  },
});
