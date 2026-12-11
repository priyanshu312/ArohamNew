import { defineConfig } from 'vite'
import path from 'path'
import { pathToFileURL } from 'url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { scopeAgencyCss } from './vite-plugins/scopeCss'


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/imports', filename)
      }
    },
  }
}

// Fill %VITE_ROBOTS% in index.html. Default = crawlable (production); set
// VITE_ROBOTS="noindex, nofollow" in preview/staging Vercel scopes.
function htmlEnvDefaults() {
  return {
    name: 'html-env-defaults',
    transformIndexHtml(html: string) {
      return html.replace(/%VITE_ROBOTS%/g, process.env.VITE_ROBOTS || 'index, follow')
    },
  }
}

// After each production build: write a copy of index.html per public page
// with that page's SEO <head>, and the sitemap (scripts/prerender-seo.mjs).
function seoPrerender() {
  return {
    name: 'ishavya-seo-prerender',
    apply: 'build' as const,
    async closeBundle() {
      const mod = await import(pathToFileURL(path.resolve(__dirname, 'scripts/prerender-seo.mjs')).href + `?t=${Date.now()}`)
      await mod.prerenderSeo()
    },
  }
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    htmlEnvDefaults(),
    seoPrerender(),
    scopeAgencyCss(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  server: {
    fs: {
      allow: [path.resolve(__dirname, '../..')],
    },
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom', 'lucide-react'],
    alias: {
      '@ishavya/shared-types': path.resolve(__dirname, '../../packages/shared-types/src'),
      '@ishavya/shared-config': path.resolve(__dirname, '../../packages/shared-config/src'),
      '@ishavya/shared-utils': path.resolve(__dirname, '../../packages/shared-utils/src'),
      '@ishavya/shared-services': path.resolve(__dirname, '../../packages/shared-services/src'),
      '@ishavya/shared-api': path.resolve(__dirname, '../../packages/shared-api/src'),
      '@ishavya/shared-auth': path.resolve(__dirname, '../../packages/shared-auth/src'),
      '@ishavya/shared-state': path.resolve(__dirname, '../../packages/shared-state/src'),
      '@ishavya/shared-hooks': path.resolve(__dirname, '../../packages/shared-hooks/src'),
      '@ishavya/shared-validation': path.resolve(__dirname, '../../packages/shared-validation/src'),
      '@': path.resolve(__dirname, './src'),
      '@admin': path.resolve(__dirname, '../../admin/src'),
      'react': path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react-router': path.resolve(__dirname, 'node_modules/react-router'),
      'react-router-dom': path.resolve(__dirname, 'node_modules/react-router'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],

  build: {
    // The app entry and the firebase vendor chunk legitimately sit a little above
    // 500 kB (gzip ~150 kB / ~127 kB). Raise the warn threshold so real
    // regressions stand out instead of being lost in a permanent warning.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Split heavy third-party libs into their own chunks so the main app
        // bundle is smaller and vendor code stays cached across app deploys.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts'
          if (id.includes('@radix-ui')) return 'vendor-radix'
          if (id.includes('motion') || id.includes('framer-motion')) return 'vendor-motion'
          if (id.includes('i18next') || id.includes('react-i18next')) return 'vendor-i18n'
          if (id.includes('firebase/firestore') || id.includes('@firebase/firestore')) return 'vendor-firebase-firestore'
          if (id.includes('firebase') || id.includes('@firebase')) return 'vendor-firebase'
          if (id.includes('@supabase')) return 'vendor-supabase'
          if (id.includes('lucide-react')) return 'vendor-icons'
          if (id.includes('react-hook-form') || id.includes('@hookform')) return 'vendor-forms'
          if (id.includes('date-fns') || id.includes('react-day-picker')) return 'vendor-date'
          if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) return 'vendor-react'
        },
      },
    },
  },
})
