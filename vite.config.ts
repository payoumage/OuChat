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
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: 'index.html',
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return;

          if (id.includes('/react-virtuoso/')) return 'vendor-virtuoso';
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router-dom/') ||
            id.includes('/react-router/') ||
            id.includes('/scheduler/') ||
            id.includes('/use-sync-external-store/')
          ) {
            return 'vendor-react';
          }
          if (id.includes('/@tanstack/react-query')) return 'vendor-query';
          if (id.includes('/lucide-react/') || id.includes('/@radix-ui/')) return 'vendor-ui';
          if (id.includes('/three/') || id.includes('/@react-three/')) return 'vendor-three';
          if (id.includes('/framer-motion/')) return 'vendor-animation';
          if (id.includes('/recharts/') || id.includes('/chart.js/')) return 'vendor-charts';
          if (id.includes('/@supabase/')) return 'vendor-supabase';
          if (id.includes('/leaflet/') || id.includes('/react-leaflet/')) return 'vendor-maps';
          if (id.includes('/jspdf/')) return 'vendor-pdf';
          if (id.includes('/html5-qrcode/') || id.includes('/qrcode/')) return 'vendor-qr';
          if (id.includes('/hls.js/')) return 'vendor-hls';
        },
      },
    },
  },
});

