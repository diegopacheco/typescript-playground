import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const frontendPort = Number(process.env.FRONTEND_PORT ?? 5191);
const backendPort = Number(process.env.BACKEND_PORT ?? 3001);

export default defineConfig({
  plugins: [react()],
  server: {
    port: frontendPort,
    strictPort: true,
    proxy: { "/api": `http://localhost:${backendPort}` },
  },
});
