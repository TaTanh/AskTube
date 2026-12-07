import tailwind from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifestVersion: 3,
  manifest: {
    name: "TubeMind AI",
    description: "A transcript-first study companion for YouTube.",
    minimum_chrome_version: "114",
    permissions: ["sidePanel", "storage"],
    host_permissions: ["https://www.youtube.com/*"],
    action: { default_title: "Open TubeMind AI" },
  },
  vite: () => ({ plugins: [tailwind()], build: { target: "chrome114", cssTarget: "chrome114" } }),
});
