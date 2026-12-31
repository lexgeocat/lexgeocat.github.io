import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import jsonldPlugin from './scripts/inject-jsonld.mjs'

/**
 * Convierte la hoja CSS principal generada por Vite en carga asíncrona no bloqueante
 * (preload + onload) manteniendo <noscript> de respaldo. El CSS crítico del hero y header
 * ya está inyectado inline en index.html para evitar FOUC y CLS.
 */
function asyncMainCssPlugin(): Plugin {
  return {
    name: 'lgc-async-main-css',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(
        /<link rel="stylesheet"([^>]*href="\/assets\/index-[^"]+\.css"[^>]*)>/g,
        '<link rel="preload" as="style"$1 onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link rel="stylesheet"$1></noscript>',
      )
    },
  }
}

export default defineConfig({
  plugins: [vue(), jsonldPlugin(), asyncMainCssPlugin()],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@supabase/') || id.includes('\\node_modules\\@supabase\\')) {
            return 'vendor-supabase'
          }
          if (
            /[\\/]node_modules[\\/](?:@vue|vue|vue-router|pinia|@unhead)[\\/]/.test(id)
          ) {
            return 'vendor-vue'
          }
          return undefined
        },
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: ``,
      },
    },
  },
})
