import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true, // Forces Vite to stay on 5173 or error out
    proxy: {
      "^/api": {
        target: "http://127.0.0.1:5001", // Using explicit IPv4 loopback bypasses DNS resolution snags
        changeOrigin: true,
        secure: false,
        ws: true,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('Proxy Interception Error:', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            console.log('Forwarding Request to Target:', req.method, req.url);
          });
        },
      },
    },
  },
});