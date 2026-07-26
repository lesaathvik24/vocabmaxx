import type { MetadataRoute } from 'next'
import { siteName, siteTagline, siteDescription } from '@/lib/site'

/**
 * Served at /manifest.webmanifest. This is what turns the site into an
 * installable home-screen app: `display: standalone` drops the browser chrome,
 * and iOS 16.4+ only permits web push once the app is launched from the home
 * screen, so push depends on this file too.
 */
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: `${siteName} — ${siteTagline}`,
        short_name: siteName,
        description: siteDescription,
        id: '/dashboard',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f6f8fc',
        theme_color: '#f6f8fc',
        categories: ['education', 'productivity'],
        icons: [
            {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any',
            },
            {
                src: '/icons/icon-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any',
            },
            {
                // Padded into the 80% safe zone so Android can crop it to any shape.
                src: '/icons/maskable-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
            },
        ],
        shortcuts: [
            {
                name: 'Review due words',
                short_name: 'Review',
                url: '/review',
                icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
            },
            {
                name: 'Capture a word',
                short_name: 'Capture',
                url: '/capture',
                icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
            },
        ],
    }
}
