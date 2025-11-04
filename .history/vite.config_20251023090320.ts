import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueJsx(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  // Configuração para funcionar no Laragon
  base: '/portaria/', // Altere para '/' se colocar na raiz do Laragon
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Gerar sourcemaps para debug (opcional, remova em produção)
    sourcemap: false,
    // Otimizações
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor': ['vue', 'vue-router'],
        }
      }
    }
  },
  server: {
    host: '0.0.0.0', // Permite acesso pela rede local
    port: 5173,
    strictPort: false,
    proxy: {
      // Se você tiver uma API Laravel, configure o proxy aqui
      '/api': {
        target: 'http://localhost', // Ou http://192.168.1.24
        changeOrigin: true,
        secure: false,
      }
    }
  }
})