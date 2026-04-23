import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      input: 'index.html',
      output: {
        manualChunks: {
          'chat-heavy': ['src/components/features/MessageInput.tsx', 'src/components/features/MiniAppRenderer.tsx', 'src/components/features/ChatWindow.tsx'],
          'vendor': ['react', 'react-dom', '@tanstack/react-query']
        }
      }
    }
  },
});

