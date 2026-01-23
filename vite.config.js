import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // This includes all assets in your public folder in the service worker cache
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.png'],
      manifest: {
        name: 'CozyCoach Kerala',
        short_name: 'CozyCoach',
        description: 'Real-time train crowd mapping and PSC prep for Kerala commuters',
        theme_color: '#0056b3', // The color of the Android status bar
        background_color: '#ffffff', // The splash screen background color
        display: 'standalone', // Makes it look like a real app (hides browser bar)
        scope: '/',
        start_url: '/',
        orientation: 'portrait',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'maskable-icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable' // Vital for clean Android icons
          }
        ]
      },
      // Workbox options for offline support
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,json}'], // Cache these files for offline use
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api'), // If you eventually have an API
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 // 1 day
              }
            }
          }
        ]
      }
    })
  ]
})