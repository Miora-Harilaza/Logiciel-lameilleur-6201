import { defineConfig, loadEnv } from "vite";
import path from "node:path";
import electron from "vite-plugin-electron/simple";
import ports from "../../__ports.cjs";
import website from "../web/website.config.json";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, "../.."), "");
  const configuredUrl = env.WEBSITE_URL;
  const websiteUrl =
    configuredUrl && !/localhost|127\.0\.0\.1/.test(configuredUrl)
      ? configuredUrl
      : `https://${website.hostname}`;

  return {
    define: {
      "process.env.WEBSITE_URL": JSON.stringify(websiteUrl),
    },
    build: {
      rollupOptions: {
        input: path.join(__dirname, "electron/__no-renderer.ts"),
      },
    },
    plugins: [
      electron({
        main: {
          entry: "electron/main.ts",
        },
        preload: {
          input: path.join(__dirname, "electron/preload.ts"),
        },
      }),
    ],
    server: {
      port: ports.desktop,
      strictPort: true,
      allowedHosts: true,
    },
  };
});
