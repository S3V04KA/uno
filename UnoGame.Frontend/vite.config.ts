import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000', // Backend runs on 5000 in dev
        changeOrigin: true,
        ws: true, // Enable WebSocket proxy for SignalR
      },
    },
  },
})
