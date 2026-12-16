import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'


export default defineConfig(({ mode }) => {

  const backend = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'http://localhost:4000'
  const proxy = { '/api': { target: backend, changeOrigin: false } }
  return {
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  build: {
    minify: true, 
    sourcemap: false, 
    chunkSizeWarningLimit: 400, 
    rollupOptions: {
      output: {
      
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor'
        },
      },
    },
  },
}
})
