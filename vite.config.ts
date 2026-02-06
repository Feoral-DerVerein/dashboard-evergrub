import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import fs from "fs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8082,
    strictPort: true,
    https: (fs.existsSync(path.resolve(__dirname, ".cert/key.pem")) && fs.existsSync(path.resolve(__dirname, ".cert/cert.pem"))) ? {
      key: fs.readFileSync(path.resolve(__dirname, ".cert/key.pem")),
      cert: fs.readFileSync(path.resolve(__dirname, ".cert/cert.pem")),
    } : undefined,
    proxy: {
      '/square-api': {
        target: 'https://connect.squareup.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/square-api/, ''),
      },
    },
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    exclude: ['**/e2e/**', '**/node_modules/**', '**/dist/**', '**/cypress/**', '**/.{idea,git,cache,output,temp}/**'],
  },
}));
