import { defineConfig } from "vite";
import { journalExportPlugin } from "./server/journal-export";
import { mapLibraryPlugin } from "./server/map-library";

export default defineConfig({
  plugins: [journalExportPlugin(), mapLibraryPlugin()],
  server: {
    port: 5173,
    watch: {
      ignored: ["**/maps/**"],
    },
  },
});
